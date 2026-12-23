/* Optional end-to-end test: npm i -D playwright; npx playwright install chromium;
   node tests/graph-workflow-browser.cjs [static app directory]. If using a system
   Chromium, set BEDROCK_CHROMIUM_PATH. Only synthetic notes and loopback are used. */
'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium,devices}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep))throw Error();let data=await fs.readFile(f);res.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');res.end(data)}catch{res.writeHead(404);res.end()}});
const folders=['Переправа','Сад','Пекарня','Дневник'];
const notes=Array.from({length:28},(_,i)=>({id:`id-${i}`,title:`${['Маршрут','Огород','Закваска'][i%3]} ${i}`,folder:folders[i%3],body:'Заметка для обсуждения. Общий шаблон проекта: чек-лист, статус и план.'}));
notes.push({id:'solo',title:'Тихий остров',folder:'Дневник',body:'Янтарная бирюлька.'});
// Manually curated wiki links, including reciprocal and duplicate mentions.
notes[0].body+=' [[Огород 1]] [[Огород 1|Повтор]] [[Закваска 2]]';notes[1].body+=' [[Маршрут 0]]';
// Anchored explicit links must retain their hand-authored solid-line style.
notes[1].body+=' [[Маршрут 3#План|раздел]]';
const canon=(links)=>Array.from(new Set(links.map(([a,b])=>[a,b].sort().join('::')))).sort();
const launch={...(process.env.BEDROCK_CHROMIUM_PATH?{executablePath:process.env.BEDROCK_CHROMIUM_PATH}:{}),headless:true};
async function snapshot(page){return page.evaluate(()=>{let m=model();return {shown:m.keep.map(n=>n.id),edges:m.es.map(v=>Array.from(v)),automatic:[...m.inferred.keys()],vault:D.notes.map(n=>[n.id,n.title,n.folder,n.body]),nodes:[...document.querySelectorAll('#nodes .node')].map(e=>e.getAttribute('aria-label')),lines:document.querySelectorAll('#edges line').length,drag:document.querySelectorAll('#files [draggable=true]').length}})}
async function into(page){await page.goto(origin);await page.locator('#nodes .node[aria-label="Тихий остров"]').waitFor();await page.locator('#files .file').first().waitFor();}
let origin,browser;
async function ctxFor(opts={}){const c=await browser.newContext({...opts,serviceWorkers:'block'});await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await c.addInitScript(data=>{let k='bedrock.pages.notes.v1';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(data))},{notes,folders});c.setDefaultTimeout(7500);return c;}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch(launch);
 const ctx=await ctxFor({viewport:{width:1440,height:940}});const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await into(page);await page.locator('#showAuto').uncheck();let start=await snapshot(page);
 assert.equal(start.nodes.length,notes.length);const manual=canon([['id-0','id-1'],['id-0','id-2'],['id-1','id-3']]);assert.deepEqual(canon(start.edges),manual);assert.equal(start.lines,3);
 await page.locator('#showAuto').check();const auto=await snapshot(page);assert.equal(auto.shown.length,notes.length);assert.equal(auto.edges.length,canon(auto.edges).length,'duplicate edges');const inferred=auto.automatic.map(a=>JSON.parse(a));assert(inferred.length<=Math.ceil(notes.length/5),'auto web exceeds overlay budget');assert(canon(inferred).every(k=>!manual.includes(k)),'typed links were marked as automatic');assert.equal(auto.lines,manual.length+inferred.length);
 // The sidebar search is not a graph filter. Explicit graph filters still work.
 await page.locator('#search').fill('Тихий остров');assert.equal((await snapshot(page)).nodes.length,notes.length);await page.locator('#search').fill('');
 await page.locator('#graphFolder').selectOption({label:'Пекарня'});let filtered=await snapshot(page);assert(!filtered.shown.includes('solo'));assert(filtered.nodes.length>0&&filtered.nodes.length<notes.length);
 await page.locator('#global').click();assert.equal((await snapshot(page)).nodes.length,notes.length);
 // Hide a real linked note. The note, its text and other notes' backlinks survive.
 const row=page.locator('#files .br-graph-file-row').filter({has:page.locator('.file',{hasText:/^Огород 1$/})});const toggle=row.locator('.br-graph-toggle');await toggle.click();let hid=await snapshot(page);assert(!hid.shown.includes('id-1'));assert.deepEqual(hid.vault,start.vault);
 await page.reload();await row.waitFor();assert(!(await snapshot(page)).shown.includes('id-1'),'hidden state did not survive reload');
 // Real browser drag-and-drop from the note list, with same-page DataTransfer.
 await row.locator('.file').dragTo(page.locator('#map'),{targetPosition:{x:120,y:190}});await page.locator('#nodes .node[aria-label="Огород 1"]').waitFor();let shown=await snapshot(page);assert.deepEqual(shown.vault,start.vault);assert.equal(shown.shown.length,notes.length);assert(canon(shown.edges).includes(manual[0]));
 // The reciprocal gesture removes only from the graph: drag a real SVG disc back onto the list.
 const solo=page.locator('#nodes .node[aria-label="Тихий остров"] circle:not(.halo)'),disc=await solo.boundingBox(),files=await page.locator('#files').boundingBox();
 await page.mouse.move(disc.x+disc.width/2,disc.y+disc.height/2);await page.mouse.down();await page.mouse.move(files.x+files.width/2,files.y+20,{steps:10});await page.mouse.up();assert(!(await snapshot(page)).shown.includes('solo'));assert.deepEqual((await snapshot(page)).vault,start.vault);
 await page.locator('#files .br-graph-toggle[aria-label="Добавить на граф: Тихий остров"]').click();
 await toggle.click();await toggle.click();assert.equal((await snapshot(page)).shown.filter(id=>id==='id-1').length,1);assert.deepEqual(errors,[]);await ctx.close();
 const phone=await ctxFor({...devices['iPhone 13'],defaultBrowserType:undefined});const tab=await phone.newPage();await tab.goto(origin);await tab.locator('#nodes .node[aria-label="Тихий остров"]').waitFor();
 await tab.locator('#navFiles').tap();const pr=tab.locator('#files .br-graph-file-row').filter({has:tab.locator('.file',{hasText:/^Тихий остров$/})}),pt=pr.locator('.br-graph-toggle');await pt.tap();assert(!(await snapshot(tab)).shown.includes('solo'));if(!(await pt.isVisible()))await tab.locator('#navFiles').tap();await pt.tap();assert((await snapshot(tab)).shown.includes('solo'));assert.deepEqual((await snapshot(tab)).vault,start.vault);await phone.close();
 console.log('PASS real Chromium: graph across topics, isolated note, explicit links + capped auto overlay, global and sidebar filters, real desktop drop + persistence, touch hide/restore; no note text changed.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(async()=>{await browser?.close();server.closeAllConnections();server.close();});
