/* Run against the same JS that ships on Pages, without external services or real vault data. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=process.argv[2]||path.resolve(__dirname,'..');
const files=new Map();let reject=false;
function boot(){const root={KEY:'test',localStorage:{getItem:k=>files.get(k)||null,setItem:(k,v)=>{if(reject)throw Error('quota');files.set(k,v)}},toast:()=>{}};
vm.runInNewContext(fs.readFileSync(path.join(dir,'graph-plus.js'),'utf8'),root);return root.BedrockGraphPlus}
let g=boot();
const keep=Array.from({length:650},(_,i)=>({id:'h'+i,folder:'Много',kind:'note'}));
keep.push({id:'alone',folder:'Другая тема',kind:'note'},{id:'small',folder:'Работа/Новости',kind:'note'},{id:'tag:a',kind:'tag'});
const nn=new Map(keep.map((x,i)=>[x.id,{size:x.folder==='Много'?650-i:0}]));
const e=[['h0','h1'],['h0','alone'],['alone','small']];
let s=g.limit(keep,e,nn,null,'',400,3000);
assert.equal(s.total,653);assert.equal(s.keep.length,400);
assert(s.keep.some(x=>x.id==='alone'));assert(s.keep.some(x=>x.id==='small'));assert(!s.keep.some(x=>x.id==='h649'));assert(!s.keep.some(x=>x.id==='tag:a'));
assert.equal(g.setHidden('h649',false),true);s=g.limit(keep,e,nn,null,'',400,3000);assert(s.keep.some(x=>x.id==='h649'));assert.equal(s.keep.length,400);
assert.equal(g.setHidden('small',true),true);assert(g.isHidden('small'));assert(!g.isHidden('h0'));
assert.deepEqual(JSON.parse(files.get('test.graph.v2')).hiddenNotes,['small']);
assert(!JSON.stringify([...files.values()]).includes('Новости')); // metadata has IDs only
reject=true;assert.equal(g.setHidden('small',false),false);assert(g.isHidden('small'));reject=false;
assert.equal(g.setHidden('small',false),true);assert(!g.isHidden('small'));assert.deepEqual(JSON.parse(files.get('test.graph.v2')).hiddenNotes,[]);
const filtered=g.safeSettings({hiddenNotes:[null,1,'', 'x','x','y'.repeat(257)],priorityNotes:['y','y',{}]});assert.deepEqual([...filtered.hiddenNotes],['x']);assert.deepEqual([...filtered.priorityNotes],['y']);
const order=new Set(['h644','h643','h642',...keep.map(n=>n.id)]);assert.deepEqual(g.limit(keep,e,nn,order,'h644',3).keep.map(n=>n.id),['h644','h643','h642']);
console.log('PASS graph membership: reversible IDs only, write failure, settings validation, priority, balanced topic sampling, local BFS');
