/* Integration smoke: real graph-plus pointer handlers, solver and RAF lifecycle; in-memory SVG. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=process.argv[2]||path.resolve(__dirname,'..');
function target(){
 const ls=new Map(), attrs={}, classes=new Set(), cap=new Set();
 return {attrs,classes,ls,addEventListener(k,f){if(!ls.has(k))ls.set(k,new Set);ls.get(k).add(f)},
 removeEventListener(k,f){ls.get(k)?.delete(f)},fire(k,d={}){const e={button:0,pointerId:1,pointerType:'mouse',clientX:0,clientY:0,key:'',preventDefault(){},stopPropagation(){},...d};
 for(const f of [...(ls.get(k)||[])])f(e);return e},setAttribute(k,v){attrs[k]=String(v)},classList:{add(x){classes.add(x)},remove(x){classes.delete(x)},toggle(x,y){if(y)classes.add(x);else classes.delete(x)}},
 setPointerCapture(id){cap.add(id)},releasePointerCapture(id){cap.delete(id)},hasPointerCapture(id){return cap.has(id)}}}
const root=target(),doc=target(),map=target(),pending=new Map(),media=target(),writes=[];
let id=0,t=0;
Object.assign(root,{document:doc,map,matchMedia:()=>media,KEY:'test',localStorage:{setItem:(k,v)=>writes.push([k,v])},toast:()=>{},draggedAt:0,scale:2,tx:30,ty:40,touches:new Map(),
 world:{getScreenCTM:()=>({inverse:()=>({})})},localPoint:e=>({x:e.clientX,y:e.clientY}),
 requestAnimationFrame:cb=>{const key=++id;pending.set(key,cb);return key},cancelAnimationFrame:key=>pending.delete(key)});
map.createSVGPoint=()=>({x:0,y:0,matrixTransform(){return {x:(this.x-root.tx)/root.scale,y:(this.y-root.ty)/root.scale}}});
function frame(n=1){for(let j=0;j<n;j++){t+=1000/60;const batch=[...pending.values()];pending.clear();for(const f of batch)f(t)}}
const cx=vm.createContext(root);
for(const name of ['graph-fluid.js','graph-plus.js'])vm.runInContext(fs.readFileSync(path.join(base,name),'utf8'),cx,{filename:name});
const gp=root.BedrockGraphPlus,points=new Map(['a','b','c'].map((k,i)=>[k,{x:80*i,y:0}])),el=new Map([...points.keys()].map(k=>[k,target()])),edges=[['a','b',target()],['b','c',target()]];
for(const [k,g] of el)gp.bindNode(g,{id:k,kind:'note'},points.get(k));
const start=()=>gp.startMotion(points,el,edges,new Map([['a',10],['b',10],['c',10]]));
start();frame(30);assert.equal(pending.size,0);
const a=el.get('a'),pos=()=>({clientX:root.tx+points.get('a').x*2,clientY:root.ty+points.get('a').y*2});
let p=pos();a.fire('pointerdown',p);a.fire('pointermove',{clientX:p.clientX+3,clientY:p.clientY+1});assert(!a.classes.has('graph-moving'));
a.fire('pointermove',{clientX:p.clientX,clientY:p.clientY+120});assert.equal(points.get('a').y,60);
frame(30);assert(points.get('b').y>3);assert(points.get('c').y>0);assert(a.attrs.transform);assert.equal(edges[0][2].attrs.y1,'60');a.fire('pointerup',{clientX:p.clientX,clientY:p.clientY+120});assert(root.draggedAt>0);assert.equal(writes.length,0);assert(!a.classes.has('graph-moving'));frame(600);assert.equal(pending.size,0);
a.fire('keydown',{key:'p'});assert(a.classes.has('graph-pinned'));assert.equal(writes.length,1);
p=pos();const stored={...gp.settings().pins.a};a.fire('pointerdown',p);a.fire('pointermove',{clientX:p.clientX+66,clientY:p.clientY});a.fire('pointercancel');assert.deepEqual({...gp.settings().pins.a},stored);assert.equal(points.get('a').x,stored.x);assert.equal(writes.length,1);
p=pos();a.fire('pointerdown',p);a.fire('pointermove',{clientX:p.clientX+66,clientY:p.clientY});a.fire('pointerup',{clientX:p.clientX+66,clientY:p.clientY});assert.equal(points.get('a').x,stored.x+33);assert.equal(gp.settings().pins.a.x,stored.x+33);frame(120);assert.equal(points.get('a').x,stored.x+33);
p=pos();a.fire('pointerdown',p);a.fire('pointermove',{clientX:p.clientX+80,clientY:p.clientY});gp.cancelGrab();assert.equal(points.get('a').x,gp.settings().pins.a.x);
gp.stopMotion();assert.equal(pending.size,0);assert.equal(doc.ls.get('visibilitychange').size,0);assert.equal(root.ls.get('pageshow').size,0);
media.matches=true;start();doc.hidden=true;doc.fire('visibilitychange');assert.equal(pending.size,0);doc.hidden=false;doc.fire('visibilitychange');assert.equal(pending.size,1);frame(1600);assert.equal(pending.size,0);gp.stopMotion();

const source=fs.readFileSync(path.join(base,'app.js'),'utf8'),startAt=source.indexOf('// Register all fingers'),endAt=source.indexOf("$('fit').onclick",startAt);
assert(startAt>=0&&endAt>startAt,'missing gesture plumbing');
Object.assign(root,{gesturePair:([a,b])=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}),changedByTouch:false,drag:null,transform:()=>{},zoom:(f,x,y)=>{const nk=root.scale*f;root.tx=x-(x-root.tx)*f;root.ty=y-(y-root.ty)*f;root.scale=nk}});
vm.runInContext(source.slice(startAt,endAt),cx,{filename:'map-gesture.js'});
start();p=pos();const first={pointerId:5,pointerType:'touch',...p};map.fire('pointerdown',first);a.fire('pointerdown',first);
const moved={...first,clientX:first.clientX+56,clientY:first.clientY+24};a.fire('pointermove',moved);assert.equal(root.touches.get(5).x,moved.clientX);
const second={pointerId:6,pointerType:'touch',clientX:moved.clientX+90,clientY:moved.clientY};map.fire('pointerdown',second);assert(!a.classes.has('graph-moving'));assert(map.hasPointerCapture(5)&&map.hasPointerCapture(6));
const oldTx=root.tx,oldScale=root.scale;map.onpointermove(second);assert.equal(root.tx,oldTx);assert.equal(root.scale,oldScale);
map.onpointermove({...second,clientX:second.clientX+20});assert(root.scale>oldScale);map.onpointerup(first);map.onpointerup(second);assert.equal(root.touches.size,0);assert(!map.classes.has('grabbing'));gp.stopMotion();

console.log('PASS graph motion DOM adapter (including node drag → two-finger pinch with no jump): drag threshold, zoom, connected nodes + SVG edges, ordinary release, explicit pins, cancel/gesture, sleep, reduced-motion init, visibility, stale RAF and listener disposal');
