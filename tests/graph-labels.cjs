/* node tests/graph-labels.cjs [asset-root]. No browser or user notes needed. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),vm=require('node:vm');
const base=path.resolve(process.argv[2]||path.resolve(__dirname,'..')),plus=require(path.join(base,'graph-plus.js'));
const rows=Array.from({length:27},(_,i)=>({id:String(i),x:65+Math.cos(i*2.399+1)*(i%4)*8+i%6*158,y:43+Math.sin(i*2.399+1)*(i%3)*7+Math.floor(i/6)*84,r:4+i%6,w:102+i%4*11,h:18,priority:i%5,force:false}));
function checkNonOverlap(records,out,width,height){
 const indices=new Map(records.map(n=>[n.id,n])),areas=[];
 for(const [id,p] of out){const n=indices.get(id);const a={x:p.x,y:p.y,w:n.w,h:n.h};A(a.x>=0&&a.y>=0&&a.x+a.w<=width&&a.y+a.h<=height,'out of stage: '+id);
  for(const z of areas)A(!(a.x<z.x+z.w&&a.x+a.w>z.x&&a.y<z.y+z.h&&a.y+a.h>z.y),'labels overlap: '+id);areas.push(a)}
}
const spacious=plus.layoutLabels(rows,990,500);A.equal(spacious.size,27);checkNonOverlap(rows,spacious,990,500);
for(const n of rows)n.slot=spacious.get(n.id).slot;
A.deepEqual([...plus.layoutLabels(rows,990,500)],[...spacious]); // no random label hopping
const crowd=Array.from({length:400},(_,i)=>({id:String(i),x:40+i%24*19,y:20+Math.floor(i/24)*18,r:2+i%4,w:100+i%7*9,h:18,priority:i%6}));
const t=performance.now();let out;for(let i=0;i<15;i++)out=plus.layoutLabels(crowd,800,550);
checkNonOverlap(crowd,out,800,550);A(out.size<crowd.length);const hidden=crowd.find(n=>!out.has(n.id));hidden.force=true;
const forced=plus.layoutLabels(crowd,800,550);A(forced.has(hidden.id));checkNonOverlap(crowd,forced,800,550);
console.log('PASS geometry: 27/27 in spaced reference fixture; stable placements, stage bounds, no label overlaps, forced hovered full entry; 400-node placement avg',((performance.now()-t)/16).toFixed(2),'ms');
const title='Обновление Polygon Siege: бонусы за прохождение разлома и мировой рейтинг · ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const measure=t=>[...t].length*7;const wrapped=plus.wrapLabel(title,118,measure);
A(wrapped.length>1);A.equal(wrapped.join(''),title);for(const line of wrapped)A(measure(line.trimEnd())<=118);
const emoji='🪨'.repeat(43);A.equal(plus.wrapLabel(emoji,65,measure).join(''),emoji);A.deepEqual(plus.wrapLabel('Ядро',80,measure),['Ядро']);
function elem(){const attrs={},children=[],style={};return {attrs,children,style,textContent:'',append(child){children.push(child)},setAttribute(k,v){attrs[k]=String(v)},replaceChildren(){children.length=0}}}
const media={matches:false,addEventListener(){},removeEventListener(){}},doc={hidden:false,addEventListener(){},removeEventListener(){},createElement(){return {getContext(){return {measureText:s=>({width:measure(s)})}}}},createElementNS(){return elem()}};
let seq=0,now=0;const queue=new Map(),root={document:doc,getComputedStyle:()=>({fontFamily:'sans-serif',fontWeight:'500'}),matchMedia:()=>media,requestAnimationFrame:cb=>{queue.set(++seq,cb);return seq},cancelAnimationFrame:id=>queue.delete(id),addEventListener(){},removeEventListener(){},map:{clientWidth:960,clientHeight:600},scale:1,tx:380,ty:230};const view=vm.createContext(root);
for(const name of ['graph-fluid.js','graph-plus.js'])vm.runInContext(fs.readFileSync(path.join(base,name),'utf8'),view);
function frame(){const batch=[...queue.values()];queue.clear();now+=1000/60;for(const f of batch)f(now)}
const g=elem(),text=elem(),point={x:11,y:7},labels=[{id:'one',label:title,p:point,t:text,radius:8,priority:1}];
root.BedrockGraphPlus.startMotion(new Map([['one',point]]),new Map([['one',g]]),[],new Map([['one',8]]),labels);
frame();A.equal(text.attrs.visibility,'visible');A.equal(text.children.map(s=>s.textContent).join(''),title);A(text.children.length>1);A.match(text.attrs.transform,/scale\(1\.00000\)/);
root.scale=.2;root.BedrockGraphPlus.refreshLabels();frame();A.match(text.attrs.transform,/scale\(5\.00000\)/);
root.tx=5000;root.BedrockGraphPlus.refreshLabels();frame();A.equal(text.attrs.visibility,'hidden');root.tx=200;root.BedrockGraphPlus.attentionLabel('one','focus',true);frame();A.equal(text.attrs.visibility,'visible');
root.BedrockGraphPlus.stopMotion();A.equal(queue.size,0);console.log('PASS DOM adapter: preserves complete original name across tspans, readable inverse zoom, viewport reculling, focus, RAF cleanup');

