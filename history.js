/* Bedrock: browser-local and optional authenticated cloud vault history. */
(function(root){
 'use strict';
 const MAX=25, BUDGET=1500000, GAP=20000;
 const snapshot=v=>({folders:v.folders.map(String),notes:v.notes.map(({id,title,folder,body})=>({id,title,folder,body}))});
 const valid=v=>v&&Array.isArray(v.folders)&&v.folders.every(x=>typeof x==='string')&&Array.isArray(v.notes)&&v.notes.every(n=>n&&['id','title','folder','body'].every(k=>typeof n[k]==='string'));
 const serialized=v=>JSON.stringify(snapshot(v));
 const signature=v=>JSON.stringify([v.folders,v.notes.map(n=>[n.id,n.title,n.folder])]);
 const historyKey=k=>k+'.history.v1';
 function list(key,storage=root.localStorage){
  try{const a=JSON.parse(storage.getItem(historyKey(key))||'[]');return Array.isArray(a)?a.filter(x=>x&&Number.isFinite(x.at)&&valid(x.vault)).slice(0,MAX):[]}catch{return []}
 }
 function capture(key,v,{storage=root.localStorage,now=Date.now(),force=false,next=null}={}){
  if(!valid(v))return {ok:false,reason:'invalid'};
  if(valid(next)&&serialized(v)===serialized(next)&&!force)return {ok:true,stored:false};
  const old=list(key,storage),raw=serialized(v),first=old[0];
  if(first&&serialized(first.vault)===raw)return {ok:true,stored:false};
  const structural=valid(next)&&signature(v)!==signature(next);
  if(!force&&!structural&&first&&now-first.at<GAP)return {ok:true,stored:false};
  const entry={at:now,vault:snapshot(v)},a=[entry,...old].slice(0,MAX);
  while(a.length>1&&JSON.stringify(a).length>BUDGET)a.pop();
  if(JSON.stringify(a).length>BUDGET)return {ok:false,reason:'size'};
  while(a.length){
   try{storage.setItem(historyKey(key),JSON.stringify(a));return {ok:true,stored:true}}
   catch{if(a.length===1)return {ok:false,reason:'quota'};a.pop()}
  }
  return {ok:false,reason:'quota'};
 }
 function beforeSave(key,next,storage=root.localStorage){
  try{const old=JSON.parse(storage.getItem(key)||'null');if(!valid(old))return {ok:true,stored:false};return capture(key,old,{next,storage})}
  catch{return {ok:false,reason:'storage'}}
 }
 // Save the primary notes first so version history cannot prevent a write.
 function saveLocal(key,next,storage=root.localStorage){
  let old=null;try{old=JSON.parse(storage.getItem(key)||'null')}catch{}
  storage.setItem(key,JSON.stringify(next));
  return valid(old)?capture(key,old,{next,storage}):{ok:true,stored:false};
 }
 // The caller supplies fetch for the private site only. No public remote calls.
 async function cloudGet(rev){
  const res=await root.fetch('/api/history'+(rev==null?'':'?rev='+encodeURIComponent(rev)),{credentials:'same-origin',cache:'no-store',headers:{accept:'application/json'},signal:AbortSignal.timeout(10000)});
  if(res.redirected||res.status===401||res.status===403)throw Error('Для облачной истории нужен вход.');
  if(!res.ok)throw Error('Облачная история недоступна. Локальные версии остаются на устройстве.');
  return await res.json()
 }
 function open({key,get,apply,applyNote,cloud=false,modal,action,el,toast,close}){
  let token=0;
  const time=x=>{try{return new Date(x).toLocaleString('ru-RU')}catch{return 'Неизвестная дата'}};
  const paragraph=(box,text)=>box.append(el('p',text));
  function screen(source){
   const t=++token,[box,buttons]=modal('История версий');
   buttons.append(action('На устройстве',()=>screen('local'),source==='local'?'primary':'quiet'));
   if(cloud)buttons.append(action('В облаке',()=>screen('cloud'),source==='cloud'?'primary':'quiet'));
   buttons.append(action('Закрыть',()=>{++token;close()}));
   paragraph(box,source==='local'?'Снимки до изменений: до 25, с ограничением объёма. При редактировании текста сохраняются не чаще раза в 20 секунд, а при добавлении, удалении и переименовании — сразу.':'До 30 предыдущих принятых облачных версий. Дата — момент замены этой версии. Текущая версия не включена.');
   const content=el('div');content.className='history-list';box.append(content);
   function render(items){
    if(t!==token||box!==content.parentElement)return;
    content.replaceChildren();
    if(!items.length){paragraph(content,'Предыдущих версий пока нет.');return}
    for(const entry of items){
     const count=source==='cloud'?entry.count:entry.vault.notes.length;
     const row=el('div');row.className='history-row';
     row.append(el('span',time(source==='cloud'?entry.savedAt:entry.at)+' · '+count+' заметок'+(source==='cloud'?' · v'+entry.rev:'')));
     row.append(action('Просмотр',async()=>{
      try{const detail=source==='cloud'?await cloudGet(entry.rev):entry;if(t!==token)return;if(!valid(detail.vault))throw Error('Версия повреждена.');preview(detail.vault,source,source==='cloud'?entry.savedAt:entry.at)}
      catch(e){toast(e.message||'Не удалось открыть версию.')}
     }));content.append(row)
    }
   }
   if(source==='local')render(list(key));
   else{paragraph(content,'Загрузка…');cloudGet().then(r=>render(Array.isArray(r.versions)?r.versions:[])).catch(e=>{if(t!==token)return;content.replaceChildren();paragraph(content,e.message||'Облачная история недоступна.')})}
  }
  function preview(v,source,at){
   const t=++token,[box,buttons]=modal('Восстановление версии');
   paragraph(box,time(at)+' · '+v.notes.length+' заметок · '+v.folders.length+' категорий.');
   paragraph(box,'Восстановится весь набор заметок и категорий. Текущее состояние сначала сохранится в истории на этом устройстве. При включённой синхронизации восстановление отправится в облако только после проверки актуальности.');
   if(applyNote){
    paragraph(box,'Можно восстановить отдельно одну заметку, не меняя остальные.');
    const filter=el('input');filter.type='search';filter.placeholder='Найти заметку в версии';filter.setAttribute('aria-label','Найти заметку в версии');
    const list=el('div');list.className='history-items';box.append(filter,list);
    function notes(){list.replaceChildren();let visible=0;const q=filter.value.trim().toLocaleLowerCase('ru');for(const n of v.notes){if(q&&!n.title.toLocaleLowerCase('ru').includes(q))continue;if(visible++>=200)break;const row=el('div');row.className='history-item';row.append(el('span',n.title),action('Открыть',()=>single(n,v,source,at)));list.append(row)}if(!visible)list.append(el('p','Нет заметок по запросу.'));if(visible>200)list.append(el('p','Первые 200 заметок. Уточни поиск.'))}
    filter.oninput=notes;notes();
   }else{const ul=el('ul');for(const n of v.notes.slice(0,30))ul.append(el('li',n.title));box.append(ul);if(v.notes.length>30)paragraph(box,'И ещё '+(v.notes.length-30)+' заметок.');}
   buttons.append(action('Назад',()=>screen(source)),action('Восстановить',async()=>{
    const a=serialized(get()),bak=capture(key,get(),{force:true});
    if(!bak.ok){toast('Не удалось создать страховочную копию. Сохрани текущий JSON и освободи место в браузере.');return}
    const controls=[...buttons.querySelectorAll('button')];controls.forEach(b=>b.disabled=true);
    try{if(serialized(get())!==a)throw Error('Заметки изменились. Повтори восстановление.');
     await apply(snapshot(v));if(t===token){++token;close()}toast('Версия восстановлена.')}
    catch(e){controls.forEach(b=>b.disabled=false);toast(e.message||'Восстановление не выполнено.')}
   },'primary'));
  }
  function single(n,v,source,at){const t=++token,[box,buttons]=modal('Восстановить отдельную заметку');paragraph(box,n.title+(n.folder?' · '+n.folder:''));paragraph(box,'Другие заметки не изменятся. Текущая версия сначала сохраняется в истории. Название существующей заметки сохранится, чтобы не сломать входящие ссылки. Удалённая заметка восстановится под прежним или уникальным названием.');const pre=el('pre',n.body.slice(0,3000));pre.style.whiteSpace='pre-wrap';pre.style.overflowWrap='anywhere';box.append(pre);if(n.body.length>3000)paragraph(box,'Показано начало заметки. Восстановится весь текст.');buttons.append(action('Назад',()=>preview(v,source,at)),action('Восстановить заметку',async()=>{const controls=[...buttons.querySelectorAll('button')];controls.forEach(b=>b.disabled=true);try{await applyNote(n);if(t===token){++token;close()}toast('Заметка восстановлена.')}catch(e){controls.forEach(b=>b.disabled=false);toast(e.message||'Восстановление не выполнено.')}},'primary'))}
  screen('local')
 }
 const api={snapshot,valid,list,capture,beforeSave,saveLocal,open,cloudGet};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BedrockHistory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
