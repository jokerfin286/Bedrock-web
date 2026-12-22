/* Bedrock on-device model; only static model/runtime downloads occur during warmup.
   Notes and queries are accepted only after successful warmup. */
import {pipeline, env} from './transformers-2.17.2.min.js';
const MODEL='Xenova/multilingual-e5-small';
const REV='761b726dd34fb83930e26aab4e9ac3899aa1fa78';
env.allowLocalModels=false;env.useBrowserCache=true;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
env.backends.onnx.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/';
let extractor=null, ready=false, queue=Promise.resolve(), desired=new Map(), indexed=new Map(), store=null, enableEpoch=0;
const opts={pooling:'mean',normalize:true};
function reply(type,extra={}){self.postMessage({type,...extra})}
const cacheName='bedrock-neural-e5-v1';
async function openCache(){
 if(!self.indexedDB)return null;
 return new Promise(resolve=>{let r=indexedDB.open(cacheName,1);r.onupgradeneeded=()=>r.result.createObjectStore('vectors',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>resolve(null)});
}
async function loadCache(d){
 if(!d)return [];
 return new Promise(resolve=>{try{let r=d.transaction('vectors').objectStore('vectors').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve([])}catch{resolve([])}});
}
function dbWrite(changes,del=[]){if(!store)return;try{let t=store.transaction('vectors','readwrite'),o=t.objectStore('vectors');for(const id of del)o.delete(id);for(const row of changes)o.put(row)}catch{}}
function dbClear(){if(store){try{store.close()}catch{}store=null;}if(self.indexedDB)try{indexedDB.deleteDatabase(cacheName)}catch{}}
async function embed(texts){
 const out=await extractor(texts.map(t=>'query: '+t),opts);
 const d=out.dims.at(-1),v=out.data;if(d!==384||v.length!==d*texts.length)throw Error('Unexpected embedding shape');
 return texts.map((_,i)=>new Float32Array(v.slice(i*d,(i+1)*d)));
}
function disableNetwork(){
 const denied=()=>Promise.reject(new Error('Network disabled after local model warmup'));
 self.fetch=denied;
 for(const name of ['XMLHttpRequest','WebSocket','EventSource','WebTransport'])if(name in self)try{self[name]=class{constructor(){throw Error('Network disabled after local model warmup')}}}catch{}
}
async function init(){
 if(ready)return;
 extractor=await pipeline('feature-extraction',MODEL,{revision:REV,quantized:true,progress_callback:e=>{if(e.status==='progress'&&Number.isFinite(e.progress))reply('download',{file:e.file||'',progress:Math.round(e.progress)})}});
 let warmup=await embed(['Bedrock model test. Проверка модели.']);if(!warmup[0].every(Number.isFinite)||warmup[0].reduce((a,v)=>a+v*v,0)<.95)throw Error('Model warmup failed');
 disableNetwork();
 store=await openCache();for(const row of await loadCache(store))if(row.vector?.length===384)indexed.set(row.id,row);
 ready=true;reply('ready');
}
let syncScheduled=false, queryQueue=[];
function schedule(){
 if(syncScheduled||!ready)return;syncScheduled=true;
 queue=queue.then(async()=>{
  syncScheduled=false;const epoch=enableEpoch,deletions=[];
  for(const id of indexed.keys())if(!desired.has(id)){indexed.delete(id);deletions.push(id)}dbWrite([],deletions);
  // Handle a current user query before another batch of notes.
  const queries=queryQueue.splice(0);if(queries.length){try{const vs=await embed(queries.map(x=>x.text));queries.forEach((q,i)=>reply('query',{key:q.key,vector:vs[i]}))}catch{for(const q of queries)reply('queryError',{key:q.key})}}
  const out=[],batch=[];
  for(const row of desired.values()){const old=indexed.get(row.id);if(old?.sig===row.sig){if(!row.sent){row.sent=true;out.push({id:row.id,sig:row.sig,vector:old.vector})}}else if(batch.length<4)batch.push(row)}
  if(out.length)reply('vectors',{rows:out});
  if(batch.length){const values=await embed(batch.map(n=>n.text));if(epoch!==enableEpoch)return;
    const rows=batch.map((n,i)=>({id:n.id,sig:n.sig,vector:values[i]})).filter(n=>desired.get(n.id)?.sig===n.sig);for(const row of rows){indexed.set(row.id,row);desired.get(row.id).sent=true}dbWrite(rows);reply('vectors',{rows});}
  reply('progress',{done:[...desired.values()].filter(n=>indexed.get(n.id)?.sig===n.sig).length,total:desired.size});
  if(queryQueue.length||[...desired.values()].some(n=>indexed.get(n.id)?.sig!==n.sig))setTimeout(schedule,0);
 }).catch(e=>{ready=false;reply('error',{message:'Локальный анализ прерван. Можно повторить запуск.'})})
}
self.onmessage=e=>{
 const m=e.data||{};if(m.type==='init'){queue=queue.then(init).catch(()=>reply('error',{message:'Не удалось загрузить модель. Проверьте сеть и свободную память.'}));return}
 if(m.type==='clear'){enableEpoch++;desired.clear();indexed.clear();dbClear();return}
 if(!ready)return;
 if(m.type==='sync'){for(const id of m.remove||[])desired.delete(id);for(const row of m.rows||[]){const old=desired.get(row.id);desired.set(row.id,{...row,sent:old?.sig===row.sig&&old.sent})}schedule()}
 if(m.type==='query'){queryQueue=queryQueue.filter(q=>q.key!==m.key);queryQueue.push({key:m.key,text:m.text});if(queryQueue.length>5){const dropped=queryQueue.shift();reply('queryError',{key:dropped.key})}schedule()}
};
