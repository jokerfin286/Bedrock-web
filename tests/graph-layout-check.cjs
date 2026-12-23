/* node graph-layout-check.cjs <web-root> [--old] [--fixture /tmp/geometry.json]
 * No network, no third-party packages, no personal notes. Optional fixture: keep=[{id,label,folder}], es=[[id,id],...].
 * Coordinates and collisions are measured in graph units; projected label boxes in CSS pixels. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),old=process.argv.includes('--old'),idx=process.argv.indexOf('--fixture');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8'), gp=require(path.join(root,'graph-plus.js')), fluid=require(path.join(root,'graph-fluid.js'));
let keep=[],es=[],fontWidths={};
if(idx>=0)({keep,es,fontWidths={}}=JSON.parse(fs.readFileSync(process.argv[idx+1],'utf8')));
else{
 keep=Array.from({length:27},(_,i)=>({id:'id'+i,label:i===1?'Очень длинное заглавие заметки для проверки без потери полного названия':('Тема '+i+' · заметка'),folder:'Папка '+(i%9)}));
 const pairs=new Set;function link(i,j){if(i===j)return;const key=[i,j].sort((a,b)=>a-b).join(',');if(!pairs.has(key)){pairs.add(key);es.push([keep[i].id,keep[j].id]);}}
 for(let i=1;i<23;i++)link(0,i);for(let i=2;i<16;i++)link(1,i);for(let i=0;i<27;i++)link(i,(i+1)%27);
 for(let d=2;es.length<75;d++)for(let i=0;i<27&&es.length<75;i++)link(i,(i+d)%27);
}
for(const n of keep)Object.assign(n,{kind:'note',title:n.label,group:n.folder});
const degree=new Map(keep.map(n=>[n.id,0]));for(const[a,b]of es){degree.set(a,degree.get(a)+1);degree.set(b,degree.get(b)+1);}
const gps={spacing:1,radius:1,physics:1,pins:{}},ctx=vm.createContext({BedrockGraphPlus:{...gp,settings:()=>gps},scope:'',$:()=>({checked:false}),console});
const left=app.indexOf('function model()'), right=app.indexOf('function transform()',left);A.ok(left>=0&&right>left,'layout function boundaries');
vm.runInContext(app.slice(left,right),ctx);
const positions=ctx.positions(keep,es),getR=n=>ctx.graphNodeRadius?ctx.graphNodeRadius(n,degree.get(n.id)):Math.min(15,5.5+Math.sqrt(degree.get(n.id))*2.5);
const bodies=keep.map(n=>({id:n.id,point:positions.get(n.id),radius:getR(n)}));A.equal(positions.size,keep.length);
const total=(a)=>a.reduce((s,n)=>s+n,0),quant=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*q)],round=n=>+n.toFixed(2);
function metrics(){
 const p=bodies.map(b=>b.point),xs=p.map(n=>n.x),ys=p.map(n=>n.y),mx=total(xs)/p.length,my=total(ys)/p.length;
 const xx=total(xs.map(x=>(x-mx)**2)),yy=total(ys.map(y=>(y-my)**2)),xy=total(xs.map((x,i)=>(x-mx)*(ys[i]-my))),eig=Math.hypot(xx-yy,2*xy);
 const iso=Math.sqrt(Math.max(0,xx+yy-eig)/(xx+yy+eig||1)), near=p.map(()=>Infinity);let overlap=0,worst=0;
 for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
  const d=Math.hypot(xs[i]-xs[j],ys[i]-ys[j]);near[i]=Math.min(near[i],d);near[j]=Math.min(near[j],d);
  const pen=bodies[i].radius+bodies[j].radius-d;if(pen>.25){overlap++;worst=Math.max(worst,pen);}
 }
 return {box:[round(Math.max(...xs)-Math.min(...xs)),round(Math.max(...ys)-Math.min(...ys))],isotropy:round(iso),nearestMedian:round(quant(near,.5)),nearestP10:round(quant(near,.1)),overlap,worst:round(worst)};
}
const initial=metrics(), s=fluid.create(bodies,es,{spacing:1,physics:1});for(let i=0;i<1200&&s.step(1/60);i++){}const idle=metrics();
A.ok(bodies.every(b=>Number.isFinite(b.point.x)&&Number.isFinite(b.point.y)&&b.radius>0));
console.log(JSON.stringify({version:old?'before':'after',nodes:keep.length,links:es.length,folders:new Set(keep.map(n=>n.folder)).size,initial,idle}));

function projection(W,H){
 const from=app.indexOf('function boundsFit()'),to=app.indexOf('function draw()',from);A.ok(from>=0&&to>from);
 Object.assign(ctx,{scale:1,tx:0,ty:0,view:'graph',map:{clientWidth:W,clientHeight:H},coords:new Map(bodies.map(b=>[b.id,b.point])),rendered:keep,transform:()=>{}});
 vm.runInContext(app.slice(from,to)+';boundsFit()',ctx);
 return {k:ctx.scale,tx:ctx.tx,ty:ctx.ty};
}
const screen=[[695,539],[1024,650],[360,535]];
for(const [w,h] of screen){const {k}=projection(w,h);console.log('camera '+w+'x'+h+' · scale '+k.toFixed(3)+' · nearest median '+(idle.nearestMedian*k).toFixed(2)+'px · nearest P10 '+(idle.nearestP10*k).toFixed(2)+'px');}

if(old)process.exit(0);
A.equal(initial.overlap,0,'circles overlap before idle');A.equal(idle.overlap,0,'circles overlap once settled');
A.ok(initial.isotropy>=.29&&idle.isotropy>=.29,'degenerate/narrow graph');
A.ok(idle.nearestMedian>=Math.max(...bodies.map(b=>b.radius))*2,'locked at roughly disc spacing after simulation');
A.ok(idle.nearestMedian>=initial.nearestMedian*.73,'fluid simulation collapsed layout');
const lo=keep.reduce((a,b)=>degree.get(a.id)<degree.get(b.id)?a:b),hi=keep.reduce((a,b)=>degree.get(a.id)>degree.get(b.id)?a:b);
A.ok(getR(hi)>getR(lo),'hub has no visual hierarchy');
const seed=ctx.positions(keep,es),seq=ctx.positions(keep,es);
for(const nd of keep){const a=seed.get(nd.id),b=seq.get(nd.id);A.ok(Math.hypot(a.x-b.x,a.y-b.y)<.06,'layout is not stable');}
A.equal(typeof gp.layoutLabels,'function','missing public label layout API');
function labelTest(W,H){
 const xs=bodies.map(v=>v.point.x),ys=bodies.map(v=>v.point.y),minx=Math.min(...xs),miny=Math.min(...ys);
 const {k,tx,ty}=projection(W,H);
 const mx=(Math.max(...xs)+minx)/2,my=(Math.max(...ys)+miny)/2;
 const measure=v=>Object.prototype.hasOwnProperty.call(fontWidths,v)?fontWidths[v]:Array.from(v).length*7.1,wrap=Math.min(W<=420?98:258,W-18);
 const records=keep.map((nd,i)=>{const lines=gp.wrapLabel(nd.label,wrap,measure);A.equal(lines.join(''),nd.label,'truncated note title');return {id:nd.id,x:xs[i]*k+tx,y:ys[i]*k+ty,r:k*bodies[i].radius,w:Math.ceil(Math.max(...lines.map(v=>measure(v.trimEnd()))))+4,h:lines.length*18,priority:degree.get(nd.id),slot:null,force:false};});
 const rects=gp.layoutLabels(records,W,H),visible=records.filter(r=>rects.get(r.id));
 A.ok(visible.length>=Math.min(4,records.length),'lost all titles');
 for(let i=0;i<visible.length;i++){const a=visible[i],aa=rects.get(a.id);
  A.ok(aa.x>=0&&aa.y>=0&&aa.x+a.w<=W+.01&&aa.y+a.h<=H+.01,'ordinary label extends beyond viewport');
  for(const circle of records){const nearX=Math.max(aa.x,Math.min(circle.x,aa.x+a.w)),nearY=Math.max(aa.y,Math.min(circle.y,aa.y+a.h));A.ok(Math.hypot(nearX-circle.x,nearY-circle.y)>=circle.r-.01,'label conceals another circle');}
  for(let j=i+1;j<visible.length;j++){const b=visible[j],bb=rects.get(b.id);
   A.ok(!(aa.x<bb.x+b.w-.1&&bb.x<aa.x+a.w-.1&&aa.y<bb.y+b.h-.1&&bb.y<aa.y+a.h-.1),'visible labels intersect: '+a.id+' / '+b.id);}
 }
 // Deliberately use a hidden title if available: keyboard/hover must reveal even a crowded node.
 const focal=records.find(r=>!rects.get(r.id))||records[1];focal.force=true;
 A.ok(gp.layoutLabels(records,W,H).get(focal.id),'focus did not prioritize full label');
 console.log('labels '+W+'x'+H+': '+visible.length+'/'+records.length+' visible, no text overlap; focus reveals hidden title');
}
for(const [w,h] of screen)labelTest(w,h);
console.log('PASS geometry, overlap, hub hierarchy, deterministic layout, quiet + discoverable labels');

for(const title of ['Очень длинное название заметки: сохранение структуры справочной базы и истории изменений', '🟣'+'ДлинноеСлово'.repeat(30)]){
 const lines=gp.wrapLabel(title,150,s=>Array.from(s).length*7.15);A.equal(lines.join(''),title,'full title was truncated');A.ok(lines.length>1);
}
A.equal(gp.settings().palette,'original');
A.equal(gp.nodeColor('#ff0000'),'#ff0000');
A.equal(gp.nodeColor('#128801'),'#128801');
const saved={styleVersion:1,palette:'neutral',spacing:1.75,physics:0,radius:1.6,pins:{a:{x:42,y:-17}}};
const migrated=gp.safeSettings(saved);
A.equal(migrated.palette,'original');A.equal(migrated.styleVersion,2);
A.deepEqual(migrated.pins,saved.pins);A.equal(migrated.spacing,saved.spacing);A.equal(migrated.physics,0);A.equal(migrated.radius,1.6);
A.equal(gp.safeSettings({...saved,styleVersion:2}).palette,'neutral');
for(const palette of ['original','purple','mono'])A.equal(gp.safeSettings({...saved,palette}).palette,palette);
A.ok(!app.includes("n.label.slice(0,24)+'…'"),'old SVG label truncation still active');
const css=fs.readFileSync(path.join(root,'graph-plus.css'),'utf8'),rgb=h=>h.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)),L=c=>c.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const colors=[...css.matchAll(/(?:^|\n)(?:\:root\[data-theme=dark\]\s+)?#graphView\s*\{([^}]+)\}/g)].map(m=>Object.fromEntries([...m[1].matchAll(/--graph-(paper|line|node|label)\s*:\s*#([\da-f]{6})/gi)].map(b=>[b[1],rgb(b[2])]))).filter(t=>t.paper);
A.equal(colors.length,2,'missing light or dark graph theme');for(const t of colors){
 for(const [key,c]of Object.entries(t))A.ok(Math.max(...c)-Math.min(...c)<=18,'default graph colour is saturated: '+key);
 const a=L(t.paper),b=L(t.label),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);A.ok(ratio>=4.5,'label contrast too low; '+ratio);console.log('label-to-paper contrast '+ratio.toFixed(2)+':1');
}
console.log('PASS full titles, colored default, palette migration and light/dark graph label contrast');
