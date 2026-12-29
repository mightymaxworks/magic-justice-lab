import { useEffect, useState } from 'react';
import { editorialImages, entryPath, initialEditorial, type EditorialEntry } from './content';
export function usePublishedContent() {
  const [entries,setEntries] = useState<EditorialEntry[]>(initialEditorial.published);
  useEffect(() => { const abort = new AbortController(); fetch('/api/content',{signal:abort.signal}).then(r => {if (!r.ok) throw new Error();return r.json<{entries:EditorialEntry[]}>();}).then(data => setEntries(data.entries)).catch(() => {});return () => abort.abort(); },[]);
  return entries;
}
export function EditorialCards({entries}:{entries:EditorialEntry[]}) {
  return <div className="editorial-grid">{entries.map(entry => <a className="editorial-card" href={entryPath(entry)} key={entry.id}>
    <img src={entry.image} alt={entry.imageAlt} loading="lazy" width="828" height="466"/>
    <div><p className="eyebrow">{entry.stage}</p><h2>{entry.title}</h2><p>{entry.summary}</p><span className="text-link">{entry.kind === 'project' ? 'Explore project' : 'Read story'} →</span></div>
  </a>)}</div>;
}
export function LatestFromLab() {
  const entries=usePublishedContent().filter(e => e.kind === 'update').slice(0,3);
  if (!entries.length) return null;
  return <section className="latest-section" aria-labelledby="latest-heading"><div className="section-heading"><div><p className="eyebrow">Notes, ideas and progress</p><h2 id="latest-heading">Latest from the Lab</h2></div><a href="/insights-and-events" className="text-link">All Lab updates →</a></div><EditorialCards entries={entries}/></section>;
}
export function PublishedProjects() {return <EditorialCards entries={usePublishedContent().filter(e => e.kind === 'project')}/>;}
export function LabUpdates() {return <EditorialCards entries={usePublishedContent().filter(e => e.kind === 'update')}/>;}
export function StoryBody({entry,coverUrl}:{entry:EditorialEntry;coverUrl?:string}) {
  const image=editorialImages.find(i => i.path === entry.image);
  return <><p className="eyebrow">{entry.stage}</p><h1>{entry.title}</h1><p className="page-lead">{entry.summary}</p><p className="story-byline">{entry.author} · {new Date(entry.updatedAt).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Thimphu'})}</p><figure className="editorial-hero"><img src={coverUrl??entry.image} alt={entry.imageAlt} width="1500" height="844"/>{image?.label.includes('artist impression') && <figcaption>Artist impression · Proposed facility</figcaption>}</figure><div className="story-body">{entry.body.split(/\n\s*\n/).map((paragraph,i) => <p key={i}>{paragraph}</p>)}</div></>;
}
export function PublishedStory() {
  const entries=usePublishedContent();
  const path=window.location.pathname.replace(/\/$/,'');
  const entry=entries.find(e => entryPath(e) === path);
  useEffect(() => {if (entry) document.title=entry.title+' | MAGIC JusTICe Lab';},[entry]);
  return <article className="page editorial-story"><a className="back-link" href={path.startsWith('/projects/') ? '/projects' : '/insights-and-events'}>← Back to {path.startsWith('/projects/') ? 'projects' : 'Lab updates'}</a>{entry ? <StoryBody entry={entry}/> : <><h1>Story unavailable</h1><p>This page may be unpublished. Please return to the catalogue.</p></>}</article>;
}
