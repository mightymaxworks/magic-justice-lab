import { timingSafeEqual, webcrypto } from 'node:crypto';
import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest';
import { handlePublishing } from '../worker/publishing';
import { launchUpdate,validateEntry } from '../src/content';
const token='test-only-publishing-token-at-least-32-characters';
const base='https://lab.example.org';
function environment() {
  let record:{value:string;etag:string}|null=null;
  let revision=0;
  const keys:string[]=[];
  const bucket={get:async()=>record?{...record,json:async()=>JSON.parse(record!.value)}:null,
    put:async(key:string,value:string,options:{onlyIf:{etagMatches?:string;etagDoesNotMatch?:string}})=>{
      if(options.onlyIf.etagMatches && options.onlyIf.etagMatches!==record?.etag)return null;
      if(options.onlyIf.etagDoesNotMatch && record)return null;
      keys.push(key);record={value,etag:String(++revision)};return{etag:record.etag};
    }};
  return {LAB_ASSETS:bucket as unknown as R2Bucket,PUBLISHING_ADMIN_TOKEN:token,keys};
}
const entry={...launchUpdate,id:'11111111-2222-4333-8444-555555555555',slug:'a-new-story',title:'A new story'};
function request(action:string,version:string|null,data:unknown=entry,origin=base) {return new Request(base+'/api/publishing',{method:'POST',headers:{Authorization:'Bearer '+token,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({action,entry:data,version})});}
describe('private publishing and public projection',()=>{
 beforeEach(()=>vi.stubGlobal('crypto',{subtle:{digest:webcrypto.subtle.digest.bind(webcrypto.subtle),timingSafeEqual:(a:ArrayBuffer,b:ArrayBuffer)=>timingSafeEqual(Buffer.from(a),Buffer.from(b))}}));
 afterEach(()=>vi.unstubAllGlobals());
 it('fails closed until configured and authenticates every read and write',async()=>{
  const env=environment();
  expect((await handlePublishing(new Request(base+'/api/publishing'),{...env,PUBLISHING_ADMIN_TOKEN:undefined})).status).toBe(503);
  expect((await handlePublishing(new Request(base+'/api/publishing'),env)).status).toBe(401);
  expect((await handlePublishing(new Request(base+'/api/publishing',{method:'POST'}),env)).status).toBe(401);
  expect((await handlePublishing(request('save',null,entry,'https://other.example.org'),env)).status).toBe(403);
 });
 it('keeps drafts private, publishes explicitly, rejects stale edits, and unpublishes',async()=>{
  const env=environment();
  const publicRead=async()=> (await handlePublishing(new Request(base+'/api/content'),env)).json<{entries:typeof entry[]}>();
  const saved=await handlePublishing(request('save',null),env);
  expect(saved.status).toBe(200);
  let {version}=await saved.json<{version:string}>();
  expect((await publicRead()).entries.some(e=>e.id===entry.id)).toBe(false);
  expect((await handlePublishing(request('publish',null),env)).status).toBe(409);
  const published=await handlePublishing(request('publish',version),env);
  version=(await published.json<{version:string}>()).version;
  expect((await publicRead()).entries.find(e=>e.id===entry.id)?.title).toBe(entry.title);
  const changed={...entry,title:'Private revision'};
  const revised=await handlePublishing(request('save',version,changed),env);
  version=(await revised.json<{version:string}>()).version;
  expect((await publicRead()).entries.find(e=>e.id===entry.id)?.title).toBe(entry.title);
  expect((await handlePublishing(request('publish',version,{...changed,slug:'changed-url'}),env)).status).toBe(409);
  const removed=await handlePublishing(request('unpublish',version,changed),env);
  version=(await removed.json<{version:string}>()).version;
  expect((await publicRead()).entries.some(e=>e.id===entry.id)).toBe(false);
  expect((await handlePublishing(request('delete',version,changed),env)).status).toBe(200);
  expect(env.keys.every(k=>k==='editorial/magic-justice-lab/state.json')).toBe(true);
 });
 it('reserves existing URLs, limits images and content, and catches duplicate slugs',async()=>{
  expect(()=>validateEntry({...entry,slug:'wpu-living-laboratory'})).toThrow();
  expect(()=>validateEntry({...entry,image:'https://outside.example.org/image.jpg'})).toThrow();
  expect(()=>validateEntry({...entry,body:'x'.repeat(20001)})).toThrow();
  const env=environment();const saved=await handlePublishing(request('save',null),env);
  const {version}=await saved.json<{version:string}>();
  expect((await handlePublishing(request('save',version,{...entry,id:'11111111-2222-4333-8444-666666666666'}),env)).status).toBe(409);
 });
});
