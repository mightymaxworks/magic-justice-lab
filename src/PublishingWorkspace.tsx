import { useEffect, useState } from 'react';
import { editorialImages, entryPath, initialEditorial, validateEntry, type EditorialEntry, type EditorialState } from './content';
import { StoryBody } from './Editorial';
const fresh = ():EditorialEntry => ({id:crypto.randomUUID(),kind:'update',slug:'',title:'',summary:'',body:'',image:editorialImages[2].path,imageAlt:editorialImages[2].alt,stage:'Lab update',author:'MAGIC JusTICe Lab',updatedAt:new Date().toISOString()});
export function PublishingWorkspace() {
  const [credential,setCredential]=useState('');
  const [token,setToken]=useState('');
  const [demo,setDemo]=useState(false);
  const [state,setState]=useState<EditorialState>({drafts:[],published:[]});
  const [version,setVersion]=useState<string|null>(null);
  const [entry,setEntry]=useState<EditorialEntry>(fresh);
  const [saved,setSaved]=useState(()=>JSON.stringify(entry));
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [preview,setPreview]=useState(false);
  const [confirm,setConfirm]=useState('');
  const [coverUrl,setCoverUrl]=useState('');
  useEffect(()=>{
    if(!entry.image.startsWith('/editorial-media/') || !token){setCoverUrl('');return;}
    let blobUrl='';let cancelled=false;
    fetch('/api/publishing/media/'+entry.image.split('/').pop(),{headers:{Authorization:'Bearer '+token}}).then(r=>{if(!r.ok)throw new Error('Image could not be loaded.');return r.blob();}).then(blob=>{if(!cancelled){blobUrl=URL.createObjectURL(blob);setCoverUrl(blobUrl);}}).catch(error=>{if(!cancelled)setMessage(error.message);});
    return()=>{cancelled=true;if(blobUrl)URL.revokeObjectURL(blobUrl);};
  },[entry.image,token]);
  const upload=async(file:File)=>{
    if(file.size>5*1024*1024){setMessage('Choose an image under 5 MB.');return;}
    setBusy(true);
    try {const response=await fetch('/api/publishing/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':file.type},body:file});const data=await response.json<{path:string;error?:string}>();if(!response.ok)throw new Error(data.error);setEntry({...entry,image:data.path,imageAlt:''});setMessage('Image uploaded privately. Add an image description before saving.');}catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
  };
  const dirty=JSON.stringify(entry)!==saved;
  useEffect(() => {const warn=(event:BeforeUnloadEvent) => {if(dirty && (token || demo)){event.preventDefault();}};window.addEventListener('beforeunload',warn);return () => window.removeEventListener('beforeunload',warn);},[dirty,token,demo]);
  const load=async (secret=token) => {
    setBusy(true);setMessage('');
    try {const response=await fetch('/api/publishing',{headers:{Authorization:'Bearer '+secret}});const data=await response.json<{state:EditorialState;version:string|null;error?:string}>();if(!response.ok) throw new Error(data.error);setState(data.state);setVersion(data.version);setToken(secret);setCredential('');setMessage('Workspace loaded.');}catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
  };
  const select=(next:EditorialEntry) => {setEntry(next);setSaved(JSON.stringify(next));setConfirm('');setMessage('');setPreview(false);};
  const act=async(action:string) => {
    setMessage('');
    if(demo && action!=='save'){setMessage('Preview mode cannot change the live site.');return;}
    if(['publish','unpublish','delete'].includes(action) && confirm!==action){setConfirm(action);return;}
    setBusy(true);
    try {
      const valid=validateEntry(entry);
      if(demo){const next={...state,drafts:[valid,...state.drafts.filter(e=>e.id!==valid.id)]};setState(next);select(valid);setMessage('Practice draft saved in memory. It disappears when you leave.');return;}
      const response=await fetch('/api/publishing',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,entry:valid,version})});
      const data=await response.json<{state:EditorialState;version:string|null;error?:string}>();if(!response.ok)throw new Error(data.error);
      setState(data.state);setVersion(data.version);select(action==='delete'?fresh():data.state.drafts.find((e:EditorialEntry)=>e.id===entry.id)??valid);
      setMessage(action==='publish'?'Published. Your story is now on the website.':action==='unpublish'?'Unpublished. The draft is retained.':action==='delete'?'Entry removed.':'Draft saved. The public version is unchanged.');
    }catch(error){setMessage((error as Error).message);}finally{setBusy(false);setConfirm('');}
  };
  const active=token || demo;
  return <div className="page publishing-workspace"><a href="/" className="back-link">← Back to website</a><p className="eyebrow">OurOwn · Editorial workspace</p><div className="section-heading"><div><h1>Make the work visible.</h1><p>Projects and stories, from first draft to publication.</p></div>{active && <button className="editor-button" disabled={dirty || busy} onClick={()=>{setToken('');setDemo(false);setState({drafts:[],published:[]});setCredential('');select(fresh());}}>Sign out</button>}</div>
    <p role="status" className="editor-status">{message}</p>
    {!active ? <div className="editor-login content-card"><h2>Welcome to the publishing desk</h2><p>Editor access is private. Your credential is used for this session only and is never saved in the browser.</p><form onSubmit={e=>{e.preventDefault();void load(credential);}}><label>Editor credential<input type="password" value={credential} onChange={e=>setCredential(e.target.value)} required autoComplete="off" maxLength={500}/></label><button className="cta" disabled={busy}>Open workspace</button></form><p>Want to explore the layout first?</p><button className="editor-button" onClick={()=>{setDemo(true);setState(structuredClone(initialEditorial));select(fresh());setMessage('Preview mode · Changes stay in memory and cannot be published.');}}>Try the editor preview</button></div> : <>
    {demo && <p className="notice">Editor preview · Changes stay in this tab. Publishing is unavailable.</p>}
    <div className="editor-layout"><aside className="editor-sidebar"><div className="editor-actions"><button className="cta" disabled={dirty} onClick={()=>select(fresh())}>New story or project</button>{!demo && <button className="editor-button" disabled={busy} onClick={()=>void load()}>Reload workspace</button>}</div><p>Save or discard your changes before opening another entry.</p>{state.drafts.map(item=><button className="editor-entry" key={item.id} disabled={dirty} aria-pressed={entry.id===item.id} onClick={()=>select(item)}><span>{item.kind} · {state.published.some(e=>e.id===item.id)?'Published':'Draft'}</span><strong>{item.title}</strong></button>)}</aside>
    <div><div className="editor-toolbar"><span>{dirty?'Unsaved changes':'Draft ready'}</span><button className="editor-button" onClick={()=>setPreview(!preview)}>{preview?'Back to editor':'Preview page'}</button></div>
    {preview ? <article className="editor-preview"><p className="notice">Unpublished preview</p><StoryBody entry={entry} coverUrl={coverUrl || undefined}/></article> : <form className="editor-form" onSubmit={e=>{e.preventDefault();void act('save');}}><div className="editor-two"><label>Content type<select value={entry.kind} onChange={e=>setEntry({...entry,kind:e.target.value as EditorialEntry['kind'],stage:e.target.value==='project'?'Proposed':'Lab update'})}><option value="update">Lab update</option><option value="project">Project</option></select></label><label>Stage or category<select value={entry.stage} onChange={e=>setEntry({...entry,stage:e.target.value})}>{['Lab update','Research','Event','Proposed','Concept','Prototype','Pilot','Operational'].map(stage=><option key={stage}>{stage}</option>)}</select></label></div>
    <label>Title<input value={entry.title} maxLength={140} required onChange={e=>setEntry({...entry,title:e.target.value})}/></label>
    <label>URL name<input aria-label="URL name" value={entry.slug} maxLength={80} required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="a-clearer-path-to-justice" onChange={e=>setEntry({...entry,slug:e.target.value})}/><small>{entry.kind==='project'?'/projects/':'/journal/'}{entry.slug || 'your-story'}</small></label>
    <label>Short introduction<textarea rows={3} maxLength={300} required value={entry.summary} onChange={e=>setEntry({...entry,summary:e.target.value})}/></label>
    <label>Cover image<select value={entry.image} onChange={e=>{const image=editorialImages.find(i=>i.path===e.target.value)!;setEntry({...entry,image:image.path,imageAlt:image.alt});}}>{entry.image.startsWith('/editorial-media/') && <option value={entry.image}>Uploaded image</option>}{editorialImages.map(image=><option key={image.path} value={image.path}>{image.label}</option>)}</select></label><img className="editor-cover" src={coverUrl || entry.image} alt={entry.imageAlt}/><p className="editor-help">Select from approved images. Original artist impressions are preserved.</p><label>Or upload a cover image<input type="file" accept="image/webp,image/png,image/jpeg" disabled={busy || demo} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value="";}}/><small>WebP, PNG or JPEG · up to 5 MB. Uploaded images stay private until the story is published.</small></label>
    <label>Image description<input maxLength={250} required value={entry.imageAlt} onChange={e=>setEntry({...entry,imageAlt:e.target.value})}/></label>
    <label>Story<textarea aria-label="Story" rows={12} maxLength={20000} required value={entry.body} onChange={e=>setEntry({...entry,body:e.target.value})}/><small>Separate paragraphs with a blank line. Text is published without HTML.</small></label>
    <label>Byline<input maxLength={120} required value={entry.author} onChange={e=>setEntry({...entry,author:e.target.value})}/></label><div className="editor-actions"><button className="cta" disabled={busy}>Save draft</button><button type="button" className="editor-button" disabled={!dirty} onClick={()=>select(state.drafts.find(e=>e.id===entry.id)??fresh())}>Discard changes</button></div></form>}
    <div className="editor-publish"><h2>Ready to share?</h2><p>Check the facts, image, project stage and publication approval before making this page public.</p><div className="editor-actions"><button className="cta" disabled={busy || demo} onClick={()=>void act('publish')}>Publish to website</button>{state.published.some(e=>e.id===entry.id) && <><a href={entryPath(state.published.find(e=>e.id===entry.id)!)} target="_blank" rel="noreferrer">View live page ↗</a><button className="editor-button" disabled={busy || demo} onClick={()=>void act('unpublish')}>Unpublish</button></>}<button className="editor-button" disabled={busy || demo || !state.drafts.some(e=>e.id===entry.id)} onClick={()=>void act('delete')}>Delete entry</button></div>{confirm && <div className="notice"><p>{confirm==='publish'?'This makes your current text visible to everyone.':confirm==='unpublish'?'This removes the public page and keeps your draft.':'This removes the draft and any published version.'}</p><button className="cta" disabled={busy} onClick={()=>void act(confirm)}>Confirm {confirm}</button> <button className="editor-button" onClick={()=>setConfirm('')}>Cancel</button></div>}</div>
    </div></div></>}
  </div>;
}
