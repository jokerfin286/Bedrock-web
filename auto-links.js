/* Content-derived links. Never writes notes or uses the network. */
(function(root){
const semantic=typeof module==='object'&&module.exports?require('./semantic.js'):root.BedrockSemantic;
const stop=new Set('это как для что где или если уже еще есть весь все так тут там вот про при над под без был была были быть будет будут после перед между можно надо нужно себя свой свои наш моя мои тебя тебя этих этот этих этих здесь текст заметка заметки название связь связи общий общая новое новые проект проекты работа работой итог итоги данные пункт пример вариант глава раздел формат шаг этап который которая которые такое просто только также того чем сам самой why when what where the and for with from are was were have has this that then your not all can note notes title project work will into about'.split(' '));
const raw=s=>(String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').match(/[\p{L}\d]+/gu)||[]);
function stem(w){
 if(/^[а-я]{5,}$/u.test(w)){
  let m=w.match(/(иями|ями|ами|иями|ого|ему|ому|ыми|ими|ая|яя|ое|ее|ые|ие|ую|юю|ой|ей|ий|ый|ым|им|ых|их|ам|ям|ах|ях|ов|ев|ам|ем|ом|а|я|ы|и|у|ю|е|о|ь)$/u);
  if(m&&w.length-m[0].length>=4)return w.slice(0,-m[0].length);
 }
 if(/^[a-z]{6,}$/u.test(w)&&w.endsWith('s')&&!w.endsWith('ss'))return w.slice(0,-1);
 return w;
}
const tidy=s=>String(s||'').replace(/(^|\n)\s*\x60{3,}[^\n]*[\s\S]*?(?:\n\s*\x60{3,}|$)/g,' ').replace(/\[\[[^\]\n]*\]\]/g,' ').replace(/https?:\/\/[^\s)]+/g,' ');
const tokens=(s,short=new Set())=>raw(s).filter(w=>(w.length>=4||short.has(w))&&/[\p{L}]/u.test(w)&&!stop.has(w)).slice(0,5000);
const dict=(ts)=>new Map(ts.map(t=>[stem(t),t]));
const titlekey=s=>String(s||'').trim().toLocaleLowerCase('ru');
const pair=(a,b)=>a<b?JSON.stringify([a,b]):JSON.stringify([b,a]);
function infer(notes,ignored=[]){
 const short=new Set(notes.flatMap(n=>raw(n.title)).filter(w=>w.length===3&&/^[\p{L}]+$/u.test(w)&&!stop.has(w)));
 const reject=new Set(ignored), byTitle=new Map(notes.map(n=>[titlekey(n.title),n])), items=[], index=new Map(), manual=new Set();
 for(const n of notes){
  for(const a of String(n.body||'').matchAll(/\[\[([^\]\n]+)\]\]/g)){const rawTarget=titlekey(a[1].split('|')[0]);const x=byTitle.get(rawTarget)||byTitle.get(rawTarget.split('#')[0].trim());if(x&&x.id!==n.id)manual.add(pair(n.id,x.id))}
  const body=tidy(n.body), heading=dict(tokens(n.title,short)), terms=dict(tokens(n.title+' '+body,short)), full=' '+raw(n.title+' '+body).slice(0,6000).join(' ')+' ', titleRaw=raw(n.title);
  const titlePhrase=titleRaw.length<=8&&titleRaw.join('').length>=3&&heading.size? ' '+titleRaw.join(' ')+' ':null;
  const x={n,heading,terms,full,titlePhrase,i:items.length};items.push(x);
  for(const t of terms.keys()){if(!index.has(t))index.set(t,[]);index.get(t).push(x.i)}
 }
 const scores=new Map(), large=items.length>400, pairDegree=new Uint16Array(items.length);
 function row(i,j){const k=i<j?i+','+j:j+','+i;const old=scores.get(k);if(old)return old;if(large&&(pairDegree[i]>=48||pairDegree[j]>=48))return null;const fresh={a:items[Math.min(i,j)],b:items[Math.max(i,j)],common:[],exact:null};scores.set(k,fresh);pairDegree[i]++;pairDegree[j]++;return fresh}
 for(const [term,refs] of index){
  if(refs.length<2||refs.length>Math.max(4,Math.min(45,Math.ceil(items.length*.65))))continue;
  const idf=Math.log(1+items.length/refs.length);
  for(let i=0;i<refs.length;i++)for(let j=i+1;j<refs.length;j++){let a=items[refs[i]],b=items[refs[j]];let title=+a.heading.has(term)+ +b.heading.has(term);
   row(a.i,b.i)?.common.push({word:a.terms.get(term),title,score:idf*(title===2?2.45:title===1?1.9:1)});
  }
 }
 for(const source of items){
  if(!source.titlePhrase)continue;
  const matches=[...source.heading.keys()].map(k=>index.get(k)||[]).sort((a,b)=>a.length-b.length)[0]||[];
  if(matches.length>128||(source.heading.size===1&&matches.length>Math.max(5,Math.min(24,Math.ceil(items.length*.55)))))continue;
  for(const j of matches){if(j===source.i)continue;const target=items[j];if(target.full.includes(source.titlePhrase)){
    const r=row(source.i,j);if(r&&(!r.exact||r.exact.length<source.n.title.length))r.exact=source.n.title;
  }}
 }
 if(semantic){
  const profiles=items.map(x=>semantic.profile(x.n)), keys=new Map();
  for(let i=0;i<profiles.length;i++)for(const key of [...profiles[i].concepts.keys(), ...profiles[i].themes.keys()]){if(!keys.has(key))keys.set(key,[]);keys.get(key).push(i)}
  for(const refs of keys.values()){
    const limit=items.length>400?72:Math.max(30,Math.ceil(items.length*.65));
    if(refs.length>limit){if(items.length>400){ // Narrow candidates to those sharing a rare lexical clue.
      // Existing lexical candidate pairs evaluated below; don't cross all common-theme references.
    }continue}
    for(let i=0;i<refs.length;i++)for(let j=i+1;j<refs.length;j++){let a=refs[i],b=refs[j];const sem=semantic.related(profiles[a],profiles[b]);if(sem.strong){const r=row(a,b);if(r)r.sem=sem;}}
  }
  if(items.length>400)for(const r of scores.values()){if(r.sem)continue;const sem=semantic.related(profiles[r.a.i],profiles[r.b.i]);if(sem.strong)r.sem=sem;}
 }
 const output=[];
 for(const r of scores.values()){
  const a=r.a.n.id,b=r.b.n.id,k=pair(a,b);
  if(reject.has(k)||manual.has(k))continue;
  r.common.sort((x,y)=>y.score-x.score);
  const top=r.common.slice(0,5), strength=top.reduce((s,t)=>s+t.score,0), grounded=top.some(t=>t.title);
  const related=grounded ? (top.length>=2&&strength>=2.6) : (top.length>=3&&strength>=3.0);
  if(!r.exact&&!related&&!r.sem)continue;
  // The sidebar may offer broad semantic matches; the overview is deliberately quieter.
  // A folder, a common topic, or a boilerplate vocabulary alone is not evidence.
  const rare=top.filter(t=>(index.get(stem(t.word))?.length||Infinity)<=Math.max(2,Math.ceil(items.length*.18)));
  const graphCandidate=!!r.exact||(rare.length>=2&&grounded)||(rare.length>=3&&strength>=6)||(r.sem?.concepts?.length>=2&&rare.length>=1);
  output.push({a,b,k,graphCandidate,score:(r.exact?20:0)+strength+(r.sem?.score||0),reason:r.exact?'Упоминание названия: '+r.exact:related?'Общие слова: '+top.slice(0,3).map(t=>t.word).join(', '):'Смысл: '+[...r.sem.concepts,...r.sem.themes].slice(0,3).join(', ')});
 }
 const neural=(root.BedrockNeural?.edges(notes,ignored)||[]).filter(e=>!reject.has(e.k)&&!manual.has(e.k));
 const existing=new Map(output.map(e=>[e.k,e]));for(const e of neural){const prev=existing.get(e.k);if(prev){prev.score+=e.score;prev.reason+=' · '+e.reason;if(e.score>=10)prev.graphCandidate=true}else output.push({...e,graphCandidate:e.score>=10})}
 output.sort((a,b)=>b.score-a.score||a.k.localeCompare(b.k));const count=new Map();
 return output.filter(x=>{const a=count.get(x.a)||0,b=count.get(x.b)||0;if(a>=6||b>=6)return false;count.set(x.a,a+1);count.set(x.b,b+1);return true});
}
// Draw a small forest between real note components, not every candidate from the
// suggestions panel. The explicit graph itself is never reduced or rewritten.
function sparse(notes,manualEdges,suggestions){
 const parents=new Map(notes.map(n=>[n.id,n.id])),size=new Map(),used=new Set(),out=[];let componentCount=parents.size;
 function root(id){let p=id;while(parents.get(p)!==p)p=parents.get(p);while(id!==p){const next=parents.get(id);parents.set(id,p);id=next}return p}
 function join(a,b){if(!parents.has(a)||!parents.has(b))return false;
  let x=root(a),y=root(b);if(x===y)return false;
  if((size.get(x)||1)<(size.get(y)||1))[x,y]=[y,x];
  parents.set(y,x);size.set(x,(size.get(x)||1)+(size.get(y)||1));componentCount--;return true}
 for(const [a,b] of manualEdges)join(a,b);
 if(componentCount<2)return out;
 const budget=Math.ceil(notes.length/5);
 for(const e of typeof suggestions==='function'?suggestions():suggestions){if(out.length>=budget)break;
  if(e.graphCandidate!==true||used.has(e.a)||used.has(e.b)||!join(e.a,e.b))continue;
  used.add(e.a);used.add(e.b);out.push(e);
 }
 return out;
}
const api={infer,pair,sparse};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.BedrockAuto=api;
})(typeof globalThis==='object'?globalThis:this);

