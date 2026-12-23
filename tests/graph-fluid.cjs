/* node tests/graph-fluid.cjs ./graph-fluid.js; only uses node built-ins. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {performance} = require('node:perf_hooks');
const api = require(path.resolve(process.argv[2] || './graph-fluid.js'));
const n = (id,x,y,radius=6,pinned=false)=>({id,point:{x,y},radius,pinned});
const frame = 1 / 60;
const dist = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near = (a,b,tol,msg)=>assert.ok(dist(a,b)<=tol, msg+' (delta '+dist(a,b)+')');
function run(s, count, dt=frame){let awake; for(let i=0;i<count;i++) awake=s.step(dt); return awake;}
function stable(s, ns) {
  let i=0;
  while (i++ < 3600 && s.step(frame)) {}
  assert.ok(i<3600,'did not sleep within 60 seconds');
  const ps=ns.map(n=>({...n.point}));
  for(let f=0;f<10;f++) assert.ok(!s.step(frame),'sleeping solver woke without new input');
  ns.forEach((nd,j)=>near(nd.point,ps[j],1e-8,'sleeping node moved'));
}
function finite(ns){for(const nd of ns){assert.ok(Number.isFinite(nd.point.x)&&Number.isFinite(nd.point.y),'invalid coordinates: '+nd.id);}}
const chain = ()=>[n('a',100,180),n('b',190,180),n('c',280,180),n('z',-1000,-1000)];
const links=[['a','b'],{from:'b',to:'c'}];
function drift(a,b){return a.point.x-b.point.x;}
function caseTest(name,body){
  try{body(); console.log('PASS '+name);}
  catch(e){process.exitCode=1; console.error('FAIL '+name+'\n'+e.stack);}
}
caseTest('drag acts immediately only on held node; neighbors follow over time',()=>{
 const nodes=chain(), ctrl=chain(), sim=api.create(nodes,links), ref=api.create(ctrl,links);
 run(sim,30); run(ref,30);
 const start=nodes.map(nd=>({...nd.point}));
 sim.drag('a',start[0].x-145,start[0].y);
 near(nodes[0].point,{x:start[0].x-145,y:start[0].y},1e-6,'cursor lock');
 near(nodes[1].point,start[1],1e-6,'neighbor teleported in same event');
 run(sim,1); run(ref,1); const first=Math.abs(drift(nodes[1],ctrl[1]));
 run(sim,119); run(ref,119);
 assert.ok(drift(nodes[1],ctrl[1]) < -4,'direct neighbor did not follow');
 assert.ok(drift(nodes[2],ctrl[2]) < -1,'link chain did not follow');
 assert.ok(Math.abs(drift(nodes[1],ctrl[1])) > first+1,'motion was not progressive');
 near(nodes[3].point,ctrl[3].point,1e-5,'remote unconnected node moved');
 sim.release('a'); stable(sim,nodes);
});
caseTest('large circles have larger personal space; exact coincidence does not produce NaN',()=>{
 function separation(r) {
  const ns=[n('one',100,90,r),n('two',100,90,8)], s=api.create(ns,[]);
  stable(s,ns); finite(ns);
  const gap = dist(ns[0].point,ns[1].point);
  assert.ok(gap>=r+8-0.1,'visible circles overlap ('+gap+' < '+(r+8)+')');
  return gap;
 }
 assert.ok(separation(35)>separation(8)+10,'increasing radius did not increase clearance');
});
caseTest('pinned obstacle does not drift through collision, drag, or idle; unpin wakes',()=>{
 const ns=[n('fixed',100,100,24,true),n('free',100,100,8),n('moving',220,100,9)];
 const s=api.create(ns,[['fixed','moving'],['free','moving']]);
 s.drag('moving',360,160); run(s,90); s.release('moving'); stable(s,ns);
 near(ns[0].point,{x:100,y:100},1e-8,'pinned point moved');
 assert.ok(dist(ns[0].point,ns[1].point)>=31.8,'pinned overlap');
 s.setPinned('fixed',false); s.drag('moving',420,150); run(s,120);
 assert.ok(dist(ns[0].point,{x:100,y:100})>.5,'unpin did not restore movement');
});
caseTest('hub 48 branches remains finite and followers move towards the drag',()=>{
 const ns=[n('hub',0,0,16)], es=[];
 for(let i=0;i<48;i++){const a=i*2*Math.PI/48; ns.push(n('l'+i,120*Math.cos(a),120*Math.sin(a),4));es.push(['hub','l'+i]);}
 const s=api.create(ns,es); run(s,60);
 const initialMean=ns.slice(1).reduce((a,b)=>a+b.point.x,0)/48;
 s.drag('hub',150,0); run(s,120); finite(ns);
 near(ns[0].point,{x:150,y:0},1e-6,'hub lost lock');
 const mean=ns.slice(1).reduce((a,b)=>a+b.point.x,0)/48;
 assert.ok(mean>initialMean+2,'hub left neighbors behind');
 s.release('hub'); stable(s,ns); finite(ns);
});
caseTest('frame rate and long interruption keep coordinates bounded',()=>{
 function at(hz){const ns=chain(),s=api.create(ns,links);s.drag('a',0,160);
  run(s,hz,hz**-1); finite(ns); return ns[1].point;}
 near(at(30),at(120),24,'simulation diverged between 30 and 120Hz');
 const ns=chain(),s=api.create(ns,links);
 s.drag('a',35,125); run(s,4); s.release('a'); s.step(60); finite(ns);
 assert.ok(Math.abs(ns[1].point.x)<1500,'huge resume jump');
});
caseTest('stress: 400 nodes, 3,000 unique links, repeated drag and release',()=>{
 const ns=Array.from({length:400},(_,i)=>n(String(i),100+(i%20)*54,80+Math.floor(i/20)*54,5+i%9));
 const es=[]; for(const d of [1,2,3,7,17,19,20,21])for(let i=0;i<400 && es.length<3000;i++)es.push([String(i),String((i+d)%400)]);
 assert.equal(es.length,3000); const s=api.create(ns,es); run(s,5);
 const times=[]; for(let i=0;i<60;i++){
  if(i<30)s.drag('107',420+i*2,300+i*1.5); else if(i===30)s.release('107');
  const t=performance.now();s.step(frame);times.push(performance.now()-t);
 }
 finite(ns); for(const nd of ns)assert.ok(Math.abs(nd.point.x)<5000&&Math.abs(nd.point.y)<5000,'runaway '+nd.id);
 times.sort((a,b)=>a-b);console.log('  physics step only (no rendering): median '+times[30].toFixed(2)+' ms, p95 '+times[56].toFixed(2)+' ms');
});

caseTest('dense connected cluster separates the visible discs before going to sleep',()=>{
 const ns=Array.from({length:400},(_,i)=>n(String(i),(i%20)*10,Math.floor(i/20)*10,6+i%9)), es=[];
 for(const d of [1,2,3,7,17,19,20,21])for(let i=0;i<400&&es.length<3000;i++)es.push([String(i),String((i+d)%400)]);
 const s=api.create(ns,es); stable(s,ns);finite(ns);
 let worst=0,overlaps=0;
 for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++){
  const p=ns[i].radius+ns[j].radius-dist(ns[i].point,ns[j].point);
  if(p>.25){overlaps++;worst=Math.max(worst,p);}
 }
 assert.equal(overlaps,0,'visible overlaps: '+overlaps+'; worst depth: '+worst.toFixed(2));
});
caseTest('free node glides after release; reduced motion avoids fling; zero link strength disables spring',()=>{
  let nodes=[n('a',0,0),n('b',200,0)];
  let s=api.create(nodes,[['a','b']],{physics:0});
  s.drag('a',100,0);s.step(frame);s.drag('a',112,0);s.release('a');
  for(let i=0;i<8;i++)s.step(frame);
  assert.ok(nodes[0].point.x>112,'release has no momentum');
  assert.equal(nodes[1].point.x,200,'zero-strength link pulled distant node');
  nodes=[n('a',0,0)];s=api.create(nodes,[],{reducedMotion:true});
  s.drag('a',100,0);s.step(frame);s.release('a');for(let i=0;i<8;i++)s.step(frame);
  assert.equal(nodes[0].point.x,100,'reduced motion flung a free node');
});
