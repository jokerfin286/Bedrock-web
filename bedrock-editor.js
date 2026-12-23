/* Bedrock 2.1: local workspace enhancements. Loaded after app.js. */
(function(){
'use strict';
const doc=document, make=(tag,text,cls)=>{const a=el(tag,text);if(cls)a.className=cls;return a};
const localKey=KEY+'.workspace.v1';
let state={bookmarks:[],trash:[],tabs:[]};
try{const data=JSON.parse(localStorage.getItem(localKey)||'{}');for(const k of ['bookmarks','trash','tabs'])if(Array.isArray(data[k]))state[k]=data[k]}catch{}
state.bookmarks=state.bookmarks.filter(x=>typeof x==='string');state.tabs=state.tabs.filter(x=>typeof x==='string');
state.trash=state.trash.filter(x=>x&&x.note&&['id','title','folder','body'].every(k=>typeof x.note[k]==='string'));
const writeState=()=>{try{localStorage.setItem(localKey,JSON.stringify(state));return true}catch{toast('Не удалось сохранить данные рабочего пространства на устройстве.');return false}};
const controls=make('div',null,'br21-side-controls');
const tagsBtn=action('Теги',showTags),marksBtn=action('☆ Избранное',showBookmarks),trashBtn=action('Корзина',showTrash),cmdBtn=action('Команды',palette);
controls.append(tagsBtn,marksBtn,trashBtn,cmdBtn);$('categoryAssistant').after(controls);
function noteButton(n,fn=()=>openNote(n.id)){const b=make('button',n.title,'file');b.type='button';b.onclick=fn;b.title=n.title;return b}
function showTags(){
 const [box,b]=modal('Теги');const groups=new Map();
 for(const n of D.notes)for(const t of tags(n.body)){const k=norm(t);if(!groups.has(k))groups.set(k,{name:t,notes:[]});groups.get(k).notes.push(n)}
 const ordered=[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 function groupPage(start=0){for(const {name,notes} of ordered.slice(start,start+300)){
  const details=make('details',null,'br21-tagGroup');details.append(make('summary','#'+name+' · '+notes.length));details.ontoggle=()=>{if(details.open&&details.childElementCount===1){const appendPage=(at=0)=>{for(const n of notes.slice(at,at+200))details.append(noteButton(n,()=>{$('dialog').close();openNote(n.id)}));if(at+200<notes.length){const more=action('Показать ещё',()=>{more.remove();appendPage(at+200)});details.append(more)}};appendPage()}};box.append(details)
 }if(start+300<ordered.length){const more=action('Показать ещё теги',()=>{more.remove();groupPage(start+300)});box.append(more)}}groupPage()
 if(!groups.size)box.append(el('p','Добавь в текст заметки #тег или #родитель/дочерний.'));
 b.append(action('Закрыть',()=>$('dialog').close()));
}
function showBookmarks(){
 const [box,b]=modal('Избранное · на этом устройстве');const notes=state.bookmarks.map(byId).filter(Boolean);
 if(!notes.length)box.append(el('p','Нажми ☆ в редакторе заметки, чтобы добавить её в избранное.'));
 function page(start=0){for(const n of notes.slice(start,start+300))box.append(noteButton(n,()=>{$('dialog').close();openNote(n.id)}));if(start+300<notes.length){const more=action('Показать ещё',()=>{more.remove();page(start+300)});box.append(more)}}page()
 b.append(action('Закрыть',()=>$('dialog').close()))
}
function showTrash(){
 const [box,b]=modal('Корзина · на этом устройстве');
 box.append(el('p','Содержимое корзины хранится в этом браузере, отдельно от облачной синхронизации. Облачные снимки доступны в истории версий.'));
 if(!state.trash.length)box.append(el('p','Корзина пуста.'));
 for(const item of state.trash){
  const row=make('div',null,'br21-trash-item'), info=make('p',item.note.title+' · '+new Date(item.at).toLocaleDateString('ru-RU'));row.append(info);
  row.append(action('Восстановить',()=>{
   if(byId(item.note.id)||find(item.note.title)){toast('Заметка с таким именем или ID уже есть. Переименуй её перед восстановлением.');return}
   const previous=D.notes.slice(),folders=D.folders.slice();D.notes.push({...item.note});if(item.note.folder&&!D.folders.includes(item.note.folder))D.folders.push(item.note.folder);
   if(!persist()){D.notes=previous;D.folders=folders;return}
    state.trash=state.trash.filter(x=>x!==item);writeState();foldersSelect('graphFolder',true,$('graphFolder').value);$('dialog').close();openNote(item.note.id);toast('Заметка восстановлена.');
  }),action('Удалить копию',()=>{
   const [q,buttons]=modal('Удалить из корзины?');q.append(el('p','Локальная копия «'+item.note.title+'» будет удалена без возможности восстановления из корзины. История версий не изменится.'));
   buttons.append(action('Отмена',showTrash),action('Удалить',()=>{const old=state.trash;state.trash=old.filter(x=>x!==item);if(!writeState())state.trash=old;showTrash()},'primary'));
  }));box.append(row)
 }
 b.append(action('Закрыть',()=>$('dialog').close()))
}
$('remove').onclick=()=>{
 const n=byId(current);if(!n)return;const original={...n};const [box,b]=modal('Переместить в корзину?');box.append(el('p','«'+n.title+'» будет удалена из хранилища и останется в корзине этого устройства. Ссылки на неё сохранятся.'));
 b.append(action('Отмена',()=>$('dialog').close()),action('В корзину',()=>{
  const fresh=byId(original.id);if(!fresh||['title','folder','body'].some(k=>fresh[k]!==original[k])){$('dialog').close();toast('Заметка изменилась. Открой её заново перед удалением.');return}
  const priorTrash=state.trash;state.trash=[{note:{...fresh},at:Date.now()},...state.trash];if(!writeState()){state.trash=priorTrash;return}
  const prev=D.notes;D.notes=prev.filter(x=>x.id!==n.id);
  if(!persist()){D.notes=prev;state.trash=priorTrash;writeState();return}
  state.tabs=state.tabs.filter(id=>id!==n.id);writeState();current=null;scope='';$('dialog').close();setNoteTab(null);renderFiles();setView('graph');toast('Перемещено в корзину.')
 },'primary'))
};
// Keep the standard ranked semantic search; replace only folder browse with a real hierarchy.
let pageBudget=300,prevQuery='';
renderFiles=function(){
 const q=norm($('search').value);if(q!==prevQuery){pageBudget=300;prevQuery=q}
 if(q){const matches=BedrockSemantic.search(q,D.notes,relationships()),root=$('files');root.replaceChildren();$('fileCount').textContent=matches.length;for(const m of matches.slice(0,pageBudget)){const n=byId(m.id);if(!n)continue;const b=namedButton(n.title,'file',()=>openNote(n.id),n.id===current?'file selected':'file');b.classList.add('searchResult');if(m.reason){const reason=el('small',m.reason);reason.className='searchReason';b.append(reason)}BedrockGraphPlus.appendFileRow(root,b,n)}if(!matches.length)root.append(el('p','Ничего не найдено.'));if(matches.length>pageBudget)root.append(action('Показать ещё',()=>{pageBudget+=300;renderFiles()},'quiet full'));icons(root);return}
 const tree=new Map(), ensure=(parent,name,path)=>{if(!parent.has(name))parent.set(name,{name,path,children:new Map(),notes:[]});return parent.get(name)};
 const paths=new Map();
 for(const folder of [...D.folders,...D.notes.map(n=>n.folder)])if(folder){
  let map=tree,path='',node;
  for(const name of String(folder).split('/').filter(Boolean)){path+=(path?'/':'')+name;node=ensure(map,name,path);map=node.children}
  if(node)paths.set(folder,node);
 }
 for(const n of D.notes)if(paths.has(n.folder))paths.get(n.folder).notes.push(n);
 const root={name:'Без категории',path:'',children:new Map(),notes:[]};tree.set(Symbol('root'),root);root.notes=D.notes.filter(n=>!n.folder||!paths.has(n.folder));
 $('fileCount').textContent=D.notes.length;const fileRoot=$('files');fileRoot.replaceChildren();let visible=0,truncated=false;
 function renderNode(n,depth){
  if(visible>=pageBudget){truncated=true;return}
  if(!n.path&&!n.notes.length&&!n.children.size)return;
  const closed=collapsed.has(n.path), heading=namedButton((closed?'▸ ':'▾ ')+n.name,'folder',()=>{closed?collapsed.delete(n.path):collapsed.add(n.path);renderFiles()},'folder');heading.title=n.path||n.name;heading.setAttribute('aria-expanded',String(!closed));heading.style.paddingInlineStart=(8+Math.min(depth,7)*11)+'px';
  const dot=el('i');dot.style.setProperty('--color',color(n.path));heading.append(dot);fileRoot.append(heading);visible++;if(closed)return;
  for(const note of n.notes.slice().sort((a,b)=>a.title.localeCompare(b.title,'ru'))){if(visible>=pageBudget){truncated=true;break}const b=namedButton((state.bookmarks.includes(note.id)?'☆ ':'')+note.title,'file',()=>openNote(note.id),note.id===current?'file selected':'file');b.title=note.title;b.style.paddingInlineStart=(25+Math.min(depth,7)*11)+'px';BedrockGraphPlus.appendFileRow(fileRoot,b,note);visible++}
  for(const child of [...n.children.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru')))renderNode(child,depth+1);
 }
 for(const node of [...tree.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru')))renderNode(node,0);if(truncated)fileRoot.append(action('Показать ещё',()=>{pageBudget+=300;renderFiles()},'quiet full'));icons(fileRoot)
};
$('addFolder').onclick=()=>{
 const [box,b]=modal('Новая папка');const t=formField(box,'Название / путь (например Работа/Проекты)','');
 box.append(el('p','Используй /, чтобы создать вложенные папки.'));
 const go=()=>{
  const f=t.value.trim().split('/').map(x=>x.trim()).filter(Boolean).join('/');
  if(!f||f.split('/').some(x=>x==='.'||x==='..'||/[\\\r\n]/.test(x))){toast('Укажи корректный путь папки.');return}
  if(D.folders.some(x=>norm(x)===norm(f))){toast('Такая папка уже есть.');return}
  const old=D.folders.slice();let parts=f.split('/');for(let i=1;i<=parts.length;i++){const p=parts.slice(0,i).join('/');if(!D.folders.includes(p))D.folders.push(p)}
  if(!persist()){D.folders=old;return}
  foldersSelect('graphFolder',true,$('graphFolder').value);if(byId(current))foldersSelect('noteFolder',false,byId(current).folder);$('dialog').close();renderFiles();if(view==='graph')draw();
 };
 b.append(action('Отмена',()=>$('dialog').close()),action('Создать',go,'primary'));t.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};t.focus()
};
// Open-note tabs are presentation state only. The existing active tab is retained for core integrations.
let splitId=null,splitEdit=false,mode='live',splitStamp=null;
const tabRoot=make('div',null,'br21-tabs');$('noteTab').before(tabRoot);
function renderTabs(){
 const active=byId(current);state.tabs=state.tabs.filter(id=>byId(id));
 if(active&&!state.tabs.includes(active.id))state.tabs.push(active.id);
 state.tabs=state.tabs.slice(-24);tabRoot.replaceChildren();
 for(const id of state.tabs){const n=byId(id);if(!n)continue;const group=make('div',null,'br21-tab');const b=action(n.title,()=>openNote(id),'tab br21-tab-label');b.title=n.title;b.classList.toggle('selected',view==='note'&&current===id);
 const x=action('×',()=>{if(splitId===id&&!canLeaveSplit())return;state.tabs=state.tabs.filter(x=>x!==id);writeState();if(splitId===id){splitId=null;renderSplit()}if(current===id){const next=state.tabs.at(-1);if(next)openNote(next);else{current=null;scope='';setNoteTab(null);setView('graph')}}renderTabs()},'br21-tab-close');x.setAttribute('aria-label','Закрыть вкладку '+n.title);group.append(b,x);tabRoot.append(group)
 }
}
const baseOpenNote=openNote;openNote=function(id,options={}){
 if(splitId===id){if(!canLeaveSplit())return;splitId=null;splitEdit=false;renderSplit()}
 baseOpenNote(id,options);renderTabs();const active=tabRoot.querySelector?.('.br21-tab-label.selected');active?.scrollIntoView?.({block:'nearest',inline:'nearest'});writeState()
};
const baseSetNoteTab=setNoteTab;setNoteTab=function(n){baseSetNoteTab(n);renderTabs()};
const baseSetView=setView;setView=function(which){baseSetView(which);renderTabs()};
const toolbar=make('div',null,'br21-editor-tools'), markdown=$('markdown'), preview=$('preview'), editor=markdown.parentElement;
const mark=action('☆ Избранное',()=>{if(!byId(current))return;const old=state.bookmarks.slice();state.bookmarks=old.includes(current)?old.filter(x=>x!==current):[...old,current];if(!writeState())state.bookmarks=old;refreshTools();renderFiles()});
const modes=[['write','Текст'],['live','Текст + просмотр'],['read','Чтение']];const modeButtons=modes.map(([value,label])=>action(label,()=>{mode=value;editing=value!=='read';renderEditor();if(editing)markdown.focus()},'quiet'));
const split=action('Разделить экран',chooseSplit);
toolbar.append(...modeButtons,mark,split);markdown.before(toolbar);
const work=make('div',null,'br21-work'), primary=make('div',null,'br21-primary'), secondary=make('section',null,'br21-secondary');toolbar.after(work);work.append(primary,secondary);primary.append(markdown,preview);secondary.hidden=true;
const suggestions=make('div',null,'br21-suggestions');suggestions.hidden=true;suggestions.setAttribute('role','listbox');primary.append(suggestions);
function refreshTools(){
 const marked=state.bookmarks.includes(current);mark.textContent=marked?'★ Избранное':'☆ Избранное';mark.classList.toggle('selected',marked);for(let i=0;i<modeButtons.length;i++)modeButtons[i].classList.toggle('selected',editing?mode===modes[i][0]:modes[i][0]==='read')
}
function canLeaveSplit(){const field=secondary.querySelector?.('textarea');if(field?.dataset?.unsaved!=='true')return true;return !!globalThis.confirm?.('Во втором редакторе есть несохранённый текст. Продолжить и отбросить его?')}
function chooseSplit(){
 const [box,b]=modal('Заметка рядом');box.append(el('p','Выбери другую заметку для второго редактора.'));
 const input=make('input');input.placeholder='Найти заметку';input.setAttribute('aria-label','Поиск заметки для второго редактора');const list=make('div',null,'br21-picker');box.append(input,list);
 function refresh(){list.replaceChildren();const q=norm(input.value);for(const n of D.notes.filter(x=>x.id!==current&&norm(x.title).includes(q)).slice(0,100))list.append(noteButton(n,()=>{if(!canLeaveSplit())return;splitId=n.id;splitEdit=false;$('dialog').close();renderSplit();renderEditor()}));if(!list.childElementCount)list.append(el('p','Нет другой заметки.'))}
 input.oninput=refresh;refresh();b.append(action('Отмена',()=>$('dialog').close()));if(splitId)b.prepend(action('Закрыть второй редактор',()=>{if(!canLeaveSplit())return;splitId=null;$('dialog').close();renderSplit();renderEditor()}));input.focus()
}
function renderSplit(){
 const n=byId(splitId);secondary.hidden=!n;work.classList.toggle('split',!!n);secondary.replaceChildren();splitStamp=n?{id:n.id,title:n.title,body:n.body,folder:n.folder}:null;if(!n)return;
 const header=make('div',null,'br21-split-header');header.append(make('strong',n.title),action(splitEdit?'Читать':'Править',()=>{if(!canLeaveSplit())return;splitEdit=!splitEdit;renderSplit()}),action('×',()=>{if(!canLeaveSplit())return;splitId=null;renderSplit()}));secondary.append(header);
 if(splitEdit){const source=make('textarea');source.id='br21-secondary-text';source.dataset.noteId=n.id;source.setAttribute('aria-label','Текст второй заметки');source.value=n.body;let lastBody=n.body, conflicted=false;const id=n.id;source.oninput=()=>{const actual=byId(id);if(conflicted)return;if(!actual||actual.body!==lastBody){conflicted=true;source.dataset.conflict='true';source.dataset.unsaved='true';const warning=make('div',null,'br21-conflict');warning.append(el('p','Заметка изменилась на другом устройстве. Текст в этом поле пока не сохранён. Скопируй свою правку перед обновлением.'),action('Обновить из хранилища',()=>{if(globalThis.confirm?.('Обновить вторую заметку и отбросить несохранённый текст?'))renderSplit()},'quiet'));secondary.append(warning);toast('Изменение не сохранено: обнаружен конфликт.');return}const prior=actual.body;actual.body=source.value;if(!persist()){actual.body=prior;source.dataset.unsaved='true';toast('Не удалось сохранить второй редактор. Текст остался в поле.');return}source.dataset.unsaved='false';lastBody=actual.body;splitStamp={id,title:actual.title,body:actual.body,folder:actual.folder};renderBacklinks();if($('search').value)renderFiles()};secondary.append(source)}
 else{const article=make('article');renderMarkdown(article,n);secondary.append(article)}
}
function refreshSplit(){const n=byId(splitId),same=(!n&&!splitStamp)||(n&&splitStamp&&['id','title','body','folder'].every(k=>n[k]===splitStamp[k]));if(same)return;const field=secondary.querySelector?.('textarea');if(field?.dataset?.unsaved==='true'||(field&&doc.activeElement===field))return;renderSplit()}
function saveTask(n,index,line){
 const live=byId(n.id);if(!live||live.body!==n.body){toast('Заметка изменилась. Открой её заново перед правкой.');if(n.id===current)renderEditor();else refreshSplit();return}n=live;
 const lines=n.body.split('\n');if(lines[index]!==line)return;
 const before=n.body;lines[index]=line.replace(/^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\])/,(_,a,c,b)=>a+(c===' '?'x':' ')+b);n.body=lines.join('\n');
 if(!persist()){n.body=before;return}
 if(n.id===current){markdown.value=n.body;renderEditor()}else renderSplit();renderBacklinks();renderFiles()
}
function wikiDestination(raw,source){const direct=find(raw);if(direct)return {note:direct,anchor:''};const split=raw.indexOf('#'),title=split<0?raw:raw.slice(0,split),anchor=split<0?'':raw.slice(split+1).trim();const note=title?find(title)||D.notes.find(n=>norm((n.folder?n.folder+'/':'')+n.title)===norm(title.replace(/\.md$/i,''))):source;return {note,anchor,title}}
function openWiki(dest,fallback){if(!dest.note){openTitle(dest.title||fallback);return}openNote(dest.note.id);if(!dest.anchor)return;const headings=$('preview').querySelectorAll?.('h1,h2,h3,h4,h5,h6')||[];const heading=[...headings].find(h=>norm(h.textContent)===norm(dest.anchor));if(heading)heading.scrollIntoView({block:'start'});else toast('Заголовок не найден: '+dest.anchor)}
function inlineRich(target,s,source=null){const folder=source?.folder||'';
 // DOM text nodes only; raw HTML is intentionally inert.
 const re=/!?\[\[([^\]\n]+)\]\]|\x60([^\x60]+)\x60|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*\n]+)\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;let p=0,m;
 while((m=re.exec(s))){
  target.append(doc.createTextNode(s.slice(p,m.index)));
  if(m[1]){const [raw,label]=m[1].split('|'),title=raw.trim(),dest=wikiDestination(title,source);if(!dest.note&&globalThis.BedrockReliability?.previewAttachment){if(BedrockReliability.previewAttachment(target,title,folder,m[0].startsWith('!'))){p=re.lastIndex;continue}} const b=action((label||title).trim(),()=>openWiki(dest,title),'wiki');b.title=dest.note?title:'Создать: '+title;if(dest.note){b.onmouseenter=()=>showHover(b,dest.note);b.onmouseleave=hideHover;b.onfocus=()=>showHover(b,dest.note);b.onblur=hideHover}target.append(b)}
  else if(m[2])target.append(el('code',m[2]));else if(m[3]||m[4])target.append(el('strong',m[3]||m[4]));else if(m[5])target.append(el('del',m[5]));else if(m[6])target.append(el('em',m[6]));else{const a=el('a',m[7]);a.href=m[8];a.rel='noopener noreferrer';a.target='_blank';target.append(a)}
  p=re.lastIndex
 }target.append(doc.createTextNode(s.slice(p)))
}
const hoverCard=make('div',null,'br21-hover');hoverCard.hidden=true;doc.body.append(hoverCard);
function hideHover(){hoverCard.hidden=true}
function showHover(anchor,n){if(mobile()||!n)return;hoverCard.replaceChildren(el('strong',n.title),el('p',n.body.slice(0,260)+(n.body.length>260?'…':'')));const r=anchor.getBoundingClientRect();hoverCard.style.left=Math.max(8,Math.min(innerWidth-300,r.left))+'px';hoverCard.style.top=Math.max(8,Math.min(innerHeight-190,r.bottom+6))+'px';hoverCard.hidden=false}
function splitRow(s){let text=s.trim();if(text.startsWith('|'))text=text.slice(1);if(text.endsWith('|'))text=text.slice(0,-1);return text.split(/(?<!\\)\|/).map(x=>x.trim().replace(/\\\|/g,'|'))}
function renderMarkdown(target,n){
 target.replaceChildren();target.classList.add('br21-markdown');const raw=n.body;let content=raw,offset=0;try{const parsed=globalThis.BedrockKnowledge?.parseFrontmatter(raw);if(typeof parsed?.body==='string'&&raw.endsWith(parsed.body)){content=parsed.body;offset=raw.slice(0,raw.length-content.length).split('\n').length-1}}catch{}const rows=content.split('\n');let list=null,listType='';
 for(let i=0;i<rows.length;i++){
  const line=rows[i],fence=line.match(/^\s*```(.*)$/);if(fence){const block=[];while(i+1<rows.length&&!/^\s*```/.test(rows[i+1]))block.push(rows[++i]);if(i+1<rows.length)i++;const pre=el('pre'),code=el('code',block.join('\n'));if(fence[1].trim())pre.dataset.lang=fence[1].trim();pre.append(code);target.append(pre);list=null;continue}
  if(line.includes('|')&&i+1<rows.length&&splitRow(rows[i+1]).length>1&&splitRow(rows[i+1]).every(x=>/^:?-{3,}:?$/.test(x))){const headers=splitRow(line),table=el('table'),head=el('thead'),hr=el('tr'),body=el('tbody');for(const value of headers){const cell=el('th');inlineRich(cell,value,n);hr.append(cell)}head.append(hr);table.append(head,body);i++;
   while(i+1<rows.length&&rows[i+1].includes('|')&&rows[i+1].trim()){const values=splitRow(rows[++i]),row=el('tr');for(let j=0;j<headers.length;j++){const cell=el('td');inlineRich(cell,values[j]||'',n);row.append(cell)}body.append(row)}target.append(table);list=null;continue}
  const item=line.match(/^(\s*)([-*+]|\d+\.)\s+(.+)$/);if(item){const type=/\d/.test(item[2])?'ol':'ul';if(!list||listType!==type){list=el(type);listType=type;target.append(list)}const li=el('li'),task=item[3].match(/^\[([ xX])\]\s*(.*)$/);if(task){const cb=el('input');cb.type='checkbox';cb.checked=task[1]!==' ';cb.setAttribute('aria-label',task[2]||'Задача');const index=i+offset;cb.onchange=()=>saveTask(n,index,line);li.classList.add('br21-task');li.append(cb);inlineRich(li,task[2],n)}else inlineRich(li,item[3],n);list.append(li);continue}
  list=null;
  if(/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)){target.append(el('hr'));continue}
  const heading=line.match(/^(#{1,6})\s+(.+)$/),quote=line.match(/^>\s?(.*)$/);const node=el(heading?'h'+heading[1].length:quote?'blockquote':'p');inlineRich(node,heading?heading[2]:quote?quote[1]:line,n);if(!line.trim())node.append(el('br'));target.append(node)
 }
}
renderEditor=function(){const n=byId(current);if(!n)return;if(editing&&mode==='read')mode='live';const live=editing&&mode==='live';markdown.hidden=!editing;preview.hidden=editing&&!live;primary.classList.toggle('live',live);$('toggleEdit').textContent=editing?'Читать':'Редактировать';refreshTools();if(!preview.hidden)renderMarkdown(preview,n);refreshSplit();hideHover()};
const baseInput=markdown.oninput;markdown.oninput=e=>{baseInput(e);if(!preview.hidden){const n=byId(current);if(n)renderMarkdown(preview,n)}autocomplete()};
let matches=[],choice=0,token=null;
function hideSuggestions(){suggestions.hidden=true;token=null;matches=[];markdown.removeAttribute('aria-controls')}
suggestions.id='br21-wiki-list';
function autocomplete(){
 const end=markdown.selectionStart,prefix=markdown.value.slice(0,end),m=prefix.match(/\[\[([^\[\]\n]*)$/);
 if(!m){hideSuggestions();return}const q=norm(m[1]);matches=D.notes.filter(n=>n.id!==current&&norm(n.title).includes(q)).sort((a,b)=>a.title.localeCompare(b.title,'ru')).slice(0,8);if(!matches.length){hideSuggestions();return}token={start:end-m[0].length,end};choice=0;showSuggestions()
}
function showSuggestions(){suggestions.replaceChildren();for(let i=0;i<matches.length;i++){const n=matches[i],b=action(n.title,()=>accept(i),'file');b.setAttribute('role','option');b.setAttribute('aria-selected',String(i===choice));b.classList.toggle('selected',i===choice);b.onpointerdown=e=>e.preventDefault();suggestions.append(b)}suggestions.hidden=false;markdown.setAttribute('aria-controls',suggestions.id)}
function accept(i){if(!token||!matches[i])return;let end=token.end;if(markdown.value.slice(end,end+2)===']]')end+=2;markdown.setRangeText('[['+matches[i].title+']]',token.start,end,'end');hideSuggestions();markdown.dispatchEvent(new Event('input',{bubbles:true}));markdown.focus()}
markdown.addEventListener('keydown',e=>{if(suggestions.hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();choice=(choice+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;showSuggestions()}else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();accept(choice)}else if(e.key==='Escape'){e.preventDefault();hideSuggestions()}});
markdown.addEventListener('blur',hideSuggestions);markdown.addEventListener('click',autocomplete);
function palette(){closeSheets();const [box,b]=modal('Палитра команд');const input=make('input');input.placeholder='Команда или название заметки';input.setAttribute('aria-label','Поиск команды');const list=make('div',null,'br21-picker');box.append(input,list);let items=[],selected=0;
 const cmds=[['Новая заметка · Alt+N',()=>newNote()],['Быстрая заметка',quickNote],['Новая папка',()=>$('addFolder').click()],['Граф связей · Alt+G',()=>setView('graph')],['Локальный граф',()=>$('localGo').click()],['Избранное',showBookmarks],['Теги',showTags],['Корзина',showTrash],['Умные категории',categoryAssistant],['Настройки',help],['Разделить экран',chooseSplit],['Поиск в списке заметок',searchFocus]];
 function invoke(i){if(!items[i])return;$('dialog').close();items[i][1]()}
 function render(){list.replaceChildren();items.forEach(([label],i)=>{const q=action(label,()=>invoke(i),'file');q.classList.toggle('selected',i===selected);list.append(q)});if(!items.length)list.append(el('p','Ничего не найдено.'))}
 function update(){const q=norm(input.value);items=[...cmds.filter(x=>norm(x[0]).includes(q)),...D.notes.filter(n=>norm(n.title).includes(q)).slice(0,80).map(n=>['Заметка · '+n.title,()=>openNote(n.id)])];selected=0;render()}
 input.oninput=update;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();invoke(selected)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(items.length){selected=(selected+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;render();list.children[selected]?.scrollIntoView({block:'nearest'})}}};b.append(action('Закрыть',()=>$('dialog').close()));update();input.focus()
}
doc.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&key==='k'&&!$('dialog').open){e.preventDefault();e.stopImmediatePropagation();palette()}else if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!$('dialog').open&&(key==='n'||key==='g')){e.preventDefault();e.stopImmediatePropagation();if(key==='n')newNote();else setView('graph')}},true);
function refresh(){renderFiles();renderTabs()}
refresh();
window.BedrockWorkspace={renderMarkdown,splitRow,palette,showTrash,showBookmarks,showTags,refresh,refreshSplit,activeSplitId:()=>splitId};
})();
