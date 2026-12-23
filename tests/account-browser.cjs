/* Optional full-stack browser regression. From a matching pair of release trees:
   node web/tests/account-browser.cjs web private
   Requires Node 24, Playwright and Chromium (BEDROCK_CHROMIUM_PATH optional).
   This test NEVER goes to the live sites. It intercepts ALL requests, serves the
   release assets from disk, and supplies mock hosting identities to the real
   worker backed by an ephemeral in-memory SQLite DB. It does not test the IdP. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite'),{chromium,devices}=require('playwright');
const web=path.resolve(process.argv[2]||path.join(__dirname,'..')),priv=path.resolve(process.argv[3]||path.join(web,'../private'));
const webOrigin='https://jokerfin286.github.io',source=webOrigin+'/Bedrock-web/';
const example={folders:['Кухня'],notes:[{id:'one-synthetic',title:'Тестовая булочная',folder:'Кухня',body:'Два багета.'}]};
const types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/manifest+json',png:'image/png',svg:'image/svg+xml',txt:'text/plain'};
const json=(worker,env,host,user,pathName='/api/vault')=>worker.fetch(new Request(host+pathName,{headers:user?{'oai-authenticated-user-id':user}:{}}),env).then(r=>r.json());
let browser,db;
(async()=>{
 const code=await fs.readFile(path.join(web,'cloud-profile.js'),'utf8'),cloud=code.match(/\bORIGIN='(https:\/\/[^']+)'/)[1];
 const assets={};for(const f of await fs.readdir(path.join(priv,'public'))){const ext=f.split('.').pop(),type=types[ext];if(!type)continue;assets['/'+f]=[type,await fs.readFile(path.join(priv,'public',f),ext==='png'?'base64':'utf8')]}
 const workerCode='const ASSETS='+JSON.stringify(assets)+';\n'+await fs.readFile(path.join(priv,'worker/entry.mjs'),'utf8');const worker=(await import('data:text/javascript;base64,'+Buffer.from(workerCode).toString('base64'))).default;
 db=new DatabaseSync(':memory:');for(const f of (await fs.readdir(path.join(priv,'drizzle'))).filter(x=>x.endsWith('.sql')).sort())db.exec(await fs.readFile(path.join(priv,'drizzle',f),'utf8'));
 const env={DB:{prepare(q){return{bind(...p){return{async first(){return db.prepare(q).get(...p)},async all(){return {results:db.prepare(q).all(...p)}},async run(){return {meta:db.prepare(q).run(...p)}}}}}}}};
 browser=await chromium.launch({...(process.env.BEDROCK_CHROMIUM_PATH?{executablePath:process.env.BEDROCK_CHROMIUM_PATH}:{}),headless:true});
 const errors=[];
 async function device(identity,phone=false){
  const ctx=await browser.newContext({...phone?devices['iPhone 13']:{viewport:{width:1280,height:840}},serviceWorkers:'block'});ctx.setDefaultTimeout(7500);let signedIn=identity,offline=false;
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(String(e))));
  await ctx.route('**/*',async r=>{const req=r.request(),url=new URL(req.url());try{
   if(url.origin===webOrigin&&url.pathname.startsWith('/Bedrock-web/')){const f=decodeURIComponent(url.pathname.slice('/Bedrock-web/'.length))||'index.html';if(!/^[a-zA-Z0-9._-]+$/.test(f))return r.abort();return r.fulfill({contentType:types[f.split('.').pop()]||'application/octet-stream',body:await fs.readFile(path.join(web,f))})}
   if(url.origin!==cloud||offline&&url.pathname.startsWith('/api/'))return r.abort();const h=new Headers(await req.allHeaders());if(signedIn)h.set('oai-authenticated-user-id',signedIn);
   const resp=await worker.fetch(new Request(url,{method:req.method(),headers:h,...req.postData()!==null?{body:req.postDataBuffer()}:{}}),env);
   return r.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:Buffer.from(await resp.arrayBuffer())});
  }catch(e){if(!String(e).includes('Target page, context or browser has been closed'))errors.push(String(e));return r.abort().catch(()=>{})}});
  return {ctx,setIdentity:x=>signedIn=x,setOffline:x=>offline=x}
 }
 const pc=await device('synthetic-A');await pc.ctx.addInitScript(({webOrigin,example})=>{if(location.origin===webOrigin&&!localStorage.getItem('bedrock.pages.notes.v1'))localStorage.setItem('bedrock.pages.notes.v1',JSON.stringify(example));window.__inbox=[];window.addEventListener('message',e=>{if(e.data?.type==='bedrock-cloud-transfer-v1')window.__inbox.push(e.data.step)})},{webOrigin,example});
 const page=await pc.ctx.newPage();await page.goto(source);await page.locator('#cloudOpen').click();
 const [target]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:'Скопировать заметки в облако'}).click()]);await target.waitForLoadState();
 await target.getByRole('button',{name:'Добавить и синхронизировать'}).waitFor();assert.equal((await json(worker,env,cloud,'synthetic-A')).vault,null,'incoming notes must wait for user confirmation');
 await target.getByRole('button',{name:'Добавить и синхронизировать'}).click();await page.waitForFunction(()=>window.__inbox.includes('done'));const saved=await json(worker,env,cloud,'synthetic-A');assert.deepEqual(saved.vault,example);assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('bedrock.pages.notes.v1')).notes),example.notes);
 const phone=await device('synthetic-A',true),p2=await phone.ctx.newPage();await p2.goto(cloud);await p2.waitForFunction(()=>D.notes.some(n=>n.id==='one-synthetic'));assert.equal(await p2.evaluate(()=>D.notes.find(x=>x.id==='one-synthetic').body),'Два багета.');
 // While the phone is disconnected, both edit the same note through the actual editor.
 async function edit(p,text){await p.locator('#nodes .node[aria-label="Тестовая булочная"]').focus();await p.locator('#nodes .node[aria-label="Тестовая булочная"]').press('Enter');if(!await p.locator('#markdown').isVisible())await p.locator('#toggleEdit').click();await p.locator('#markdown').fill(text);await p.locator('#markdown').blur()}
 phone.setOffline(true);await edit(p2,'Три багета на телефоне.');await edit(target,'Четыре багета на ПК.');await target.waitForFunction(()=>document.querySelector('#syncOpen')?.textContent==='Синхронизировано');assert.equal((await json(worker,env,cloud,'synthetic-A')).vault.notes[0].body,'Четыре багета на ПК.');
 phone.setOffline(false);await p2.evaluate(()=>window.dispatchEvent(new Event('online')));await p2.waitForFunction(()=>document.querySelector('#syncOpen')?.textContent==='Сверить версии');assert.equal(await p2.locator('#markdown').inputValue(),'Три багета на телефоне.');await p2.locator('#syncOpen').click();await p2.getByRole('button',{name:'Взять с устройства'}).click();await p2.waitForFunction(()=>document.querySelector('#syncOpen')?.textContent==='Синхронизировано');assert.equal((await json(worker,env,cloud,'synthetic-A')).vault.notes[0].body,'Три багета на телефоне.');
 const afterConflict=(await json(worker,env,cloud,'synthetic-A')).vault;
 // In the same browser, a different authorized identity never renders the old profile's notes.
 phone.setIdentity('synthetic-B');await p2.reload();await p2.locator('#syncOpen.sync-ok').waitFor({state:'attached'});assert.equal(await p2.evaluate(()=>D.notes.some(n=>n.id==='one-synthetic')),false);assert.equal((await json(worker,env,cloud,'synthetic-B')).vault,null);
 // No account: decline before receiving the payload, not merely before PUT.
 pc.setIdentity(null);await target.close();await page.locator('#cloudOpen').click();const [guest]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:'Скопировать заметки в облако'}).click()]);await page.waitForFunction(()=>window.__inbox.includes('cancel'));assert(!await guest.evaluate(()=>window.__inbox.includes('notes')),'note payload reached a signed-out page');assert.deepEqual((await json(worker,env,cloud,'synthetic-A')).vault,afterConflict);
 assert.deepEqual(errors,[]);console.log('PASS real Chromium: explicit copy between isolated Origins, no PUT before consent, real worker + in-memory SQLite, fresh phone pulls on login, offline editing conflict resolved by user, different profile sees no notes, signed-out popup gets no payload, original preserved. Identity provider simulated.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(async()=>{await browser?.close();db?.close()});
