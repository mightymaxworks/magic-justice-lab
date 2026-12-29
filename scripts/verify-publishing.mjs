import assert from 'node:assert/strict';
import { mkdir,readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=process.env.SITE_BASE??'https://magic.ourown.one';
const token=process.env.PUBLISHING_TEST_TOKEN;
await mkdir('artifacts/phase3',{recursive:true});
const browser=await chromium.launch();
try {
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
  await page.goto(base+'/');
  await page.getByRole('heading',{name:'Latest from the Lab',exact:true}).waitFor();
  await page.getByRole('link',{name:/Lab update.*A clearer window into the Lab/}).click();
  await page.getByRole('heading',{name:'A clearer window into the Lab',exact:true}).waitFor();
  await page.locator('.editorial-hero img').evaluate(img=>img.decode());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`artifacts/phase3/${width}-story.png`,fullPage:true});
  await page.goto(base+'/publishing');
  if(token){await page.getByLabel('Editor credential').fill(token);await page.getByRole('button',{name:'Open workspace',exact:true}).click();await page.getByRole('button',{name:'New story or project'}).waitFor();}
  else {await page.getByRole('button',{name:'Try the editor preview'}).click();}
  await page.getByLabel('Title',{exact:true}).fill('Fictional workflow check');
  await page.getByLabel('URL name',{exact:true}).fill('workflow-check-'+width);
  await page.getByLabel('Short introduction',{exact:true}).fill('An automated workflow test, using fictional content.');
  await page.getByLabel('Story',{exact:true}).fill('This fictional story checks the publishing workflow.\n\nA second paragraph checks the page layout.');
  await page.getByRole('button',{name:'Save draft',exact:true}).click();
  await page.getByRole('status').filter({hasText:token?'Draft saved.':'Practice draft saved'}).waitFor();
  await page.getByRole('button',{name:'Preview page',exact:true}).click();
  await page.getByRole('heading',{name:'Fictional workflow check',exact:true}).waitFor();
  await page.screenshot({path:`artifacts/phase3/${width}-editor-preview.png`,fullPage:true});
  const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('main *')].map(e=>({tag:e.tagName,cls:e.className,width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right})).filter(e=>e.right>innerWidth+1)}));
  assert.ok(layout.scroll<=layout.width,JSON.stringify(layout));
  await page.getByRole('button',{name:'Back to editor',exact:true}).click();
  if(!token){assert.ok(await page.getByRole('button',{name:'Publish to website',exact:true}).isDisabled());}
  else {
   const apiHeaders={Authorization:'Bearer '+token,Origin:base};
   let publicContent=await (await page.request.get(base+'/api/content')).json();
   assert.ok(!publicContent.entries.some(e=>e.slug==='workflow-check-'+width));
   const unauthorized=await page.request.get(base+'/api/publishing');assert.equal(unauthorized.status(),401);
   const badUpload=await page.request.post(base+'/api/publishing/upload',{headers:{...apiHeaders,'Content-Type':'image/png'},data:'<svg>not an image</svg>'});assert.equal(badUpload.status(),400);
   const upload=await page.request.post(base+'/api/publishing/upload',{headers:{...apiHeaders,'Content-Type':'image/webp'},data:await readFile('media/publish/hero-magic-lab.webp')});assert.equal(upload.status(),201);
   const {path}=await upload.json();assert.equal((await page.request.get(base+path)).status(),404);
   const privateImage=await page.request.get(base+'/api/publishing/media/'+path.split('/').pop(),{headers:apiHeaders});assert.equal(privateImage.status(),200);
   await page.getByRole('button',{name:'Publish to website',exact:true}).click();
   await page.getByRole('button',{name:'Confirm publish',exact:true}).click();
   await page.getByRole('status').filter({hasText:'Published.'}).waitFor();
   publicContent=await (await page.request.get(base+'/api/content')).json();assert.ok(publicContent.entries.some(e=>e.slug==='workflow-check-'+width));
   const live=await page.request.get(base+'/journal/workflow-check-'+width);assert.equal(live.status(),200);assert.match(await live.text(),/Fictional workflow check/);
   await page.getByLabel('Title',{exact:true}).fill('Private revision');await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.getByRole('status').filter({hasText:'Draft saved.'}).waitFor();
   assert.equal((await (await page.request.get(base+'/api/content')).json()).entries.find(e=>e.slug==='workflow-check-'+width).title,'Fictional workflow check');
   const snapshot=await (await page.request.get(base+'/api/publishing',{headers:apiHeaders})).json();
   const item=snapshot.state.drafts.find(e=>e.slug==='workflow-check-'+width);
   const withImage=await page.request.post(base+'/api/publishing',{headers:apiHeaders,data:{action:'publish',entry:{...item,image:path},version:snapshot.version}});assert.equal(withImage.status(),200);
   assert.equal((await page.request.get(base+path)).status(),200);
   const stale=await page.request.post(base+'/api/publishing',{headers:apiHeaders,data:{action:'save',entry:item,version:snapshot.version}});assert.equal(stale.status(),409);
   await page.getByRole('button',{name:'Reload workspace',exact:true}).click();await page.getByRole('status').filter({hasText:'Workspace loaded.'}).waitFor();
   await page.getByRole('button',{name:'update · Published Private revision'}).click();
   await page.getByRole('button',{name:'Unpublish',exact:true}).click();await page.getByRole('button',{name:'Confirm unpublish',exact:true}).click();await page.getByRole('status').filter({hasText:'Unpublished.'}).waitFor();
   assert.equal((await page.request.get(base+'/journal/workflow-check-'+width)).status(),404);assert.equal((await page.request.get(base+path)).status(),404);
   await page.getByRole('button',{name:'Delete entry',exact:true}).click();await page.getByRole('button',{name:'Confirm delete',exact:true}).click();await page.getByRole('status').filter({hasText:'Entry removed.'}).waitFor();
   const projectState=await (await page.request.get(base+'/api/publishing',{headers:apiHeaders})).json();
   const project={...item,id:crypto.randomUUID(),kind:'project',slug:'fictional-project-'+width,title:'Fictional project check',stage:'Proposed'};
   const createdProject=await page.request.post(base+'/api/publishing',{headers:apiHeaders,data:{action:'publish',entry:project,version:projectState.version}});assert.equal(createdProject.status(),200);
   const projectVersion=(await createdProject.json()).version;
   const visitor=await browser.newPage({viewport:{width,height:900}});
   await visitor.goto(base+'/projects');await visitor.getByRole('link',{name:/Proposed Fictional project check/}).click();await visitor.getByRole('heading',{name:'Fictional project check',exact:true}).waitFor();await visitor.close();
   const deletedProject=await page.request.post(base+'/api/publishing',{headers:apiHeaders,data:{action:'delete',entry:project,version:projectVersion}});assert.equal(deletedProject.status(),200);
   await page.getByRole('button',{name:'Reload workspace',exact:true}).click();await page.getByRole('status').filter({hasText:'Workspace loaded.'}).waitFor();
  }
  await page.screenshot({path:`artifacts/phase3/${width}-workspace.png`,fullPage:true});
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await page.getByRole('heading',{name:'Welcome to the publishing desk'}).waitFor();
  await page.close();
  console.log(width,token?'Full publishing lifecycle passed against isolated local R2.':'Live stories and safe editor preview passed.');
 }
 const editor=await fetch(base+'/publishing');assert.equal(editor.headers.get('x-robots-tag'),'noindex, nofollow');
 const sitemap=await (await fetch(base+'/sitemap.xml')).text();assert.match(sitemap,/journal\/a-clearer-window-into-the-lab/);
}finally{await browser.close();}
