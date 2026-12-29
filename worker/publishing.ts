/// <reference types="@cloudflare/workers-types" />
import { initialEditorial, entryPath, validateEntry, type EditorialState } from '../src/content';
export interface PublishingEnv { LAB_ASSETS: R2Bucket; PUBLISHING_ADMIN_TOKEN?: string }
const key = 'editorial/magic-justice-lab/state.json';
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers });
export async function readEditorial(env: PublishingEnv) {
  const object = await env.LAB_ASSETS.get(key);
  return { state: object ? await object.json<EditorialState>() : structuredClone(initialEditorial), version: object?.etag ?? null };
}
async function authorized(request: Request, secret: string) {
  const bearer = request.headers.get('Authorization') ?? '';
  if (!bearer.startsWith('Bearer ') || bearer.length > 512) return false;
  const [a,b] = await Promise.all([bearer.slice(7), secret].map(value => crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
  return (crypto.subtle as SubtleCrypto & { timingSafeEqual(a: ArrayBuffer,b: ArrayBuffer): boolean }).timingSafeEqual(a,b);
}
export async function handlePublishing(request: Request, env: PublishingEnv) {
  const url = new URL(request.url);
  if (url.pathname === '/api/content') {
    if (request.method !== 'GET') return json({error:'Method not allowed'},405);
    const {state} = await readEditorial(env);
    return json({ entries: state.published });
  }
  if (url.pathname !== '/api/publishing' && url.pathname !== '/api/publishing/upload' && !url.pathname.startsWith('/api/publishing/media/')) return json({ error:'Not found' },404);
  if (!env.PUBLISHING_ADMIN_TOKEN || env.PUBLISHING_ADMIN_TOKEN.length < 32) return json({error:'Editor access is not activated. Ask the platform administrator to configure publishing access.'},503);
  if (!await authorized(request,env.PUBLISHING_ADMIN_TOKEN)) return json({error:'Access denied. Check your editor credential.'},401);
  if(url.pathname.startsWith('/api/publishing/media/') && request.method==='GET') {
    return mediaResponse(request,env,url.pathname.replace('/api/publishing/media/','/editorial-media/'),false);
  }
  if (url.pathname === '/api/publishing' && request.method === 'GET') return json(await readEditorial(env));
  if (request.method !== 'POST') return json({error:'Method not allowed'},405);
  if (request.headers.get('Origin') !== url.origin) return json({error:'Invalid request origin or format.'},403);
  if(url.pathname==='/api/publishing/upload') {
    let bytes;
    try {bytes=await limitedBody(request,5*1024*1024);} catch {return json({error:'Choose an image under 5 MB.'},413);}
    const type=imageType(bytes);
    if(!type)return json({error:'Choose a valid WebP, PNG or JPEG image.'},400);
    const path='/editorial-media/'+crypto.randomUUID()+'.'+type.extension;
    await env.LAB_ASSETS.put('editorial/magic-justice-lab/media/'+path.split('/').pop(),bytes,{httpMetadata:{contentType:type.mime}});
    return json({path},201);
  }
  if(url.pathname!=='/api/publishing')return json({error:'Not found'},404);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({error:'Invalid request format.'},403);
  if (Number(request.headers.get('Content-Length') ?? 0) > 40000) return json({error:'Entry is too large.'},413);
  let input: { action?: string; entry?: unknown; version?: string | null };
  try { const text = new TextDecoder().decode(await limitedBody(request,40000)); input = JSON.parse(text); } catch {return json({error:'Invalid content.'},400);}
  if (!['save','publish','unpublish','delete'].includes(input.action ?? '')) return json({error:'Unknown action.'},400);
  let entry;
  try {entry = validateEntry(input.entry);} catch(error) {return json({error:(error as Error).message},400);}
  if (entry.image.startsWith('/editorial-media/') && !await env.LAB_ASSETS.head('editorial/magic-justice-lab/media/'+entry.image.split('/').pop())) return json({error:'Upload the image before saving.'},400);
  const {state,version} = await readEditorial(env);
  if (input.version !== version) return json({error:'Someone changed the workspace. Reload before saving; your unsaved text is still in the editor.'},409);
  if ([...state.drafts,...state.published].some(item => item.id !== entry.id && entryPath(item) === entryPath(entry))) return json({error:'That URL is already used.'},409);
  if (state.drafts.length >= 100 && !state.drafts.some(item => item.id === entry.id)) return json({error:'Workspace limit reached. Remove an unused draft.'},400);
  // Published URLs are stable: change the content without breaking shared links.
  const live = state.published.find(item => item.id === entry.id);
  if (live && entryPath(live) !== entryPath(entry)) return json({error:'Unpublish before changing the URL or content type.'},409);
  state.drafts = state.drafts.filter(item => item.id !== entry.id);
  if (input.action !== 'delete') state.drafts.unshift(entry);
  if (['publish','unpublish','delete'].includes(input.action!)) state.published = state.published.filter(item => item.id !== entry.id);
  if (input.action === 'publish') state.published.unshift(entry);
  const written = await env.LAB_ASSETS.put(key, JSON.stringify(state), { onlyIf: version ? {etagMatches:version} : {etagDoesNotMatch:'*'}, httpMetadata:{contentType:'application/json'} });
  if (!written) return json({error:'Someone changed the workspace. Reload before saving.'},409);
  return json({state,version:written.etag});
}

async function limitedBody(request:Request,limit:number) {
  const reader=request.body?.getReader(); if(!reader)return new Uint8Array();
  const chunks:Uint8Array[]=[];let length=0;
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>limit){await reader.cancel();throw new Error('Too large');}chunks.push(value);}
  const result=new Uint8Array(length);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;
}
export function imageType(bytes:Uint8Array) {
  if(bytes.length<12)return null;
  if(bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff)return {extension:'jpg',mime:'image/jpeg'};
  if([137,80,78,71,13,10,26,10].every((value,i)=>bytes[i]===value))return {extension:'png',mime:'image/png'};
  const ascii=new TextDecoder().decode(bytes.slice(0,12));
  if(ascii.startsWith('RIFF') && ascii.slice(8)==='WEBP')return {extension:'webp',mime:'image/webp'};
  return null;
}
export async function mediaResponse(request:Request,env:PublishingEnv,path:string,requirePublished=true) {
  if(!/^\/editorial-media\/[a-f0-9-]{36}\.(webp|png|jpg)$/.test(path))return new Response('Not found',{status:404});
  if(requirePublished){const {state}=await readEditorial(env);if(!state.published.some(e=>e.image===path))return new Response('Not found',{status:404});}
  const object=await env.LAB_ASSETS.get('editorial/magic-justice-lab/media/'+path.split('/').pop());
  if(!object)return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:object.body,{headers:{'Content-Type':object.httpMetadata?.contentType??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
}
