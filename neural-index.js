/* Bedrock Neural index: local-only embeddings and bounded approximate nearest neighbours. */
(function(root){
'use strict';
const DIM=384, LIMIT=10000, KEY='bedrock.neural.enabled.v1', MODEL='multilingual-e5-small';
const norm=s=>String(s||'').trim().toLowerCase();
function fingerprint(s){let a=2166136261,b=0x9e3779b9;for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=(Math.imul(b,31)+s.charCodeAt(i))|0}return (a>>>0).toString(16)+(b>>>0).toString(16)+':'+s.length}
function textOf(n){const body=String(n.body||'').replace(/https?:\/\/[^\s]+/g,' ');const excerpt=body.length<=1500?body:body.slice(0,750)+' … '+body.slice(Math.floor(body.length/2)-180,Math.floor(body.length/2)+180)+' … '+body.slice(-390);return (String(n.title||'').slice(0,200)+'\n'+excerpt).trim()}
function cosine(a,b){if(!a||!b||a.length!==b.length)return 0;let v=0;for(let i=0;i<a.length;i++)v+=a[i]*b[i];return v}
function pair(a,b){return a<b?JSON.stringify([a,b]):JSON.stringify([b,a])}
function topSearch(q,rows,limit=60,threshold=.80){let best=[];for(const [id,v] of rows){let score=cosine(q,v);if(score<threshold)continue;best.push({id,score})}best.sort((a,b)=>b.score-a.score);return best.slice(0,limit)}
// Sparse random projections bound candidate work in big collections.
// Small vaults use exact comparison, larger vaults use a six-table LSH.
const projections=Array.from({length:6},(_,t)=>Array.from({length:11},(_,b)=>Array.from({length:12},(_,i)=>{let x=(Math.imul(t+1,73856093)^Math.imul(b+1,19349663)^Math.imul(i+1,83492791))>>>0;x^=x>>>16;x=Math.imul(x,0x45d9f3b)>>>0;x^=x>>>16;return [x%DIM,(x&1)?1:-1]})));
function signature(v,planes){let key=0;for(const terms of planes){let s=0;for(const [d,sign] of terms)s+=v[d]*sign;key=(key<<1)|+(s>=0)}return key}
function approximateEdges(rows,maxDegree=6,threshold=.88,ignored=new Set(),manual=new Set()){
 const a=[...rows.entries()],n=a.length,buckets=projections.map(()=>new Map()),sigs=[];
 if(n>300)for(let i=0;i<n;i++){let ss=projections.map(p=>signature(a[i][1],p));sigs.push(ss);for(let t=0;t<ss.length;t++){let bucket=buckets[t].get(ss[t]);if(!bucket)buckets[t].set(ss[t],bucket=[]);bucket.push(i)}}
 const pairs=new Map();
 for(let i=0;i<n;i++){let candidates=[];
  if(n<=300)candidates=Array.from({length:n-i-1},(_,j)=>i+j+1);
  else {const set=new Set();for(let t=0;t<projections.length;t++){const bucket=buckets[t].get(sigs[i][t]);if(!bucket)continue;
     // Uniform bounded sample + adjacent members; deterministic, no all-pairs.
     const start=Math.floor(((Math.imul(i+1,2654435761)>>>0)/4294967296)*bucket.length);
     for(let j=0;j<Math.min(bucket.length,12);j++){const v=bucket[(start+j)%bucket.length];if(v!==i)set.add(v)}
     for(let j=-2;j<=2;j++){const v=bucket[Math.floor((i/n)*bucket.length+j+bucket.length)%bucket.length];if(v!==i)set.add(v)}
   }candidates=[...set].slice(0,72)}
  const best=[];for(const j of candidates){if(j===i)continue;const k=pair(a[i][0],a[j][0]);if(ignored.has(k)||manual.has(k))continue;const score=cosine(a[i][1],a[j][1]);if(score>=threshold)best.push({a:a[i][0],b:a[j][0],k,score})}
  best.sort((a,b)=>b.score-a.score);for(const e of best.slice(0,maxDegree)){if(!pairs.has(e.k))pairs.set(e.k,e)}
 }
 const degree=new Map();return [...pairs.values()].sort((a,b)=>b.score-a.score).filter(e=>{let x=degree.get(e.a)||0,y=degree.get(e.b)||0;if(x>=maxDegree||y>=maxDegree)return false;degree.set(e.a,x+1);degree.set(e.b,y+1);return true})
}
const api={cosine,topSearch,approximateEdges,fingerprint,textOf};
if(typeof module==='object'&&module.exports){module.exports=api;return}
let worker,ready=false,enabled=false,sigMap=new Map(),vectors=new Map(),qCache=new Map(),qPending=new Set(),batchTimer,renderTimer,version=0,edgeCache={version:-1,time:0,values:[]},complete=false,status='Модель выключена';const sigCache=new WeakMap();
let context=null, listeners=new Set();
try{enabled=localStorage.getItem(KEY)==='yes'}catch{}
function notify(repaint=true,fast=false){for(const fn of listeners)fn(status);if(repaint&&context){if(fast)clearTimeout(renderTimer);else if(renderTimer)return;renderTimer=setTimeout(()=>{renderTimer=null;context.refresh()},fast?150:1400)}}
function setStatus(s,refresh=false){status=s;notify(refresh)}
function invalidate(reset=false){version++;if(reset)edgeCache={version:-1,time:0,values:[]};}
function syncNow(){
 if(!ready||!context)return;const notes=context.getNotes().slice(0,LIMIT),next=new Map(),rows=[],remove=[];
 for(const n of notes){let c=sigCache.get(n);if(!c||c.title!==n.title||c.body!==n.body){const text=textOf(n);c={title:n.title,body:n.body,text,sig:fingerprint(text)};sigCache.set(n,c)}next.set(n.id,c.sig);if(sigMap.get(n.id)!==c.sig)rows.push({id:n.id,sig:c.sig,text:c.text})}
 for(const id of sigMap.keys())if(!next.has(id))remove.push(id);
 if(!rows.length&&!remove.length)return;complete=false;
 let changed=false;for(const id of vectors.keys())if(next.get(id)!==sigMap.get(id)){vectors.delete(id);changed=true}sigMap=next;if(changed){invalidate(true);notify()}
 worker.postMessage({type:'sync',rows,remove});
}
function sync(){if(!ready)return;clearTimeout(batchTimer);batchTimer=setTimeout(syncNow,320)}
function start(){
 if(worker)return;enabled=true;try{localStorage.setItem(KEY,'yes')}catch{}
 setStatus('Загрузка локальной модели…');
 try{worker=new Worker(new URL('semantic-worker.js',document.baseURI),{type:'module'});
  worker.onerror=()=>fail();worker.onmessage=e=>{const m=e.data;
   if(m.type==='download')setStatus('Загрузка: '+m.progress+'% ('+(m.file?.split('/').at(-1)||'модель')+')');
   else if(m.type==='ready'){ready=true;setStatus('Модель готова. Индексация…');sigMap=new Map();syncNow()}
   else if(m.type==='vectors'){let added=false;for(const row of m.rows){if(sigMap.get(row.id)!==row.sig)continue;vectors.set(row.id,row.vector);added=true}if(added){invalidate();notify()}}
   else if(m.type==='query'){qPending.delete(m.key);qCache.set(m.key,m.vector);if(qCache.size>30)qCache.delete(qCache.keys().next().value);notify(true,true)}
   else if(m.type==='queryError'){qPending.delete(m.key);}
   else if(m.type==='progress'){const done=m.done===m.total;if(done&&!complete){complete=true;notify(true,true)}setStatus('Локальная модель: '+m.done+' из '+m.total+' заметок')}
   else if(m.type==='error')fail(m.message)
  };worker.postMessage({type:'init'});
 }catch{fail()}
}
function fail(s){worker?.terminate();worker=null;ready=false;enabled=false;invalidate(true);vectors.clear();qCache.clear();qPending.clear();try{localStorage.removeItem(KEY)}catch{}setStatus(s||'Не удалось запустить локальную модель. Словарный поиск работает.',true)}
function stop(){
 const w=worker;worker=null;ready=false;enabled=false;vectors.clear();qCache.clear();qPending.clear();invalidate(true);if(w){try{w.postMessage({type:'clear'})}catch{}setTimeout(()=>w.terminate(),150)}
 try{localStorage.removeItem(KEY);indexedDB.deleteDatabase('bedrock-neural-e5-v1')}catch{}setStatus('Модель выключена; словарный поиск работает.',true)
}
function search(query,notes){
 if(!ready||!vectors.size||!query?.trim())return [];
 const key=norm(query).slice(0,400);let q=qCache.get(key);
 if(!q&&!qPending.has(key)){if(qPending.size>4)qPending.clear();qPending.add(key);worker.postMessage({type:'query',key,text:query.slice(0,400)})}
 if(!q)return [];
 return topSearch(q,vectors).map(r=>({id:r.id,score:Math.round(13+Math.max(0,r.score-.80)*100),reason:'Нейросеть (сходство '+Math.round(r.score*100)+'%)'}))
}
function edges(notes,ignored=[]){
 if(!ready||vectors.size<2)return [];
 if(edgeCache.version!==version&&(complete||edgeCache.version<0||Date.now()-edgeCache.time>8000)){edgeCache={version,time:Date.now(),values:approximateEdges(vectors)}}
 const valid=new Set(notes.map(n=>n.id)),rejected=new Set(ignored);return edgeCache.values.filter(e=>valid.has(e.a)&&valid.has(e.b)&&vectors.has(e.a)&&vectors.has(e.b)&&!rejected.has(e.k)).map(e=>({...e,score:Math.round(e.score*10),reason:'Нейросеть: '+Math.round(e.score*100)+'% сходства'}))
}
function settings(box,buttons,helpers){
 const label=document.createElement('p');label.textContent='Нейросетевые связи и поиск: multilingual-e5-small (русский/английский). Модель работает на устройстве; тексты и поисковые запросы не передаются в сеть. При включении скачиваются открытая модель, токенизатор и WebAssembly (вместе около 145 МБ). Для длинных заметок нейромодель берёт заголовок и начало, середину, конец текста; словарный поиск охватывает весь текст. До 10 000 заметок. На телефоне запуск может занять время.';
 const state=document.createElement('p');state.setAttribute('role','status');state.textContent=status;
 const button=helpers.action(enabled?'Выключить локальную модель':'Включить локальную модель',()=>{if(enabled)stop();else start();button.textContent=enabled?'Выключить локальную модель':'Включить локальную модель'});
 box.append(label,state,button);const listener=s=>{if(!state.isConnected){listeners.delete(listener);return}state.textContent=s;button.textContent=enabled?'Выключить локальную модель':'Включить локальную модель'};listeners.add(listener)
}
function install(c){context=c;if(enabled)setTimeout(start,1000)}
root.BedrockNeural={...api,install,sync,search,edges,settings};
})(typeof globalThis==='object'?globalThis:this);
