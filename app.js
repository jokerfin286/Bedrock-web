
'use strict';
const $=id=>document.getElementById(id), KEY='bedrock.pages.notes.v1', C=['#bd9bfa','#79d9be','#83baff','#f4bd86','#ec9bc7','#a8d87d','#d5a5a1'];
const ico={sync:'<path d="M5 10a7 7 0 0 1 11-4l3 2m0-4v4h-4M19 14a7 7 0 0 1-11 4l-3-2m0 4v-4h4"/>',link:'<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',folderPlus:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 11v5m-2.5-2.5h5"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',network:'<circle cx="12" cy="4" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/><path d="m11 6-6 10m8-10 6 10M6 18h12"/>',settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="#26232e"/><circle cx="15" cy="12" r="2" fill="#26232e"/><circle cx="10" cy="18" r="2" fill="#26232e"/>',panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',fit:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><circle cx="12" cy="12" r="2"/>',focus:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/>',file:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',edit:'<path d="m4 20 4-1 12-12-3-3L5 16z"/>',trash:'<path d="M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7"/>'};
function icons(root){for(const e of root.querySelectorAll('[data-icon]')){if(!e.querySelector('.icon')) e.insertAdjacentHTML('afterbegin','<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+ico[e.dataset.icon]+'</svg>');}}
function el(tag,txt){let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e}
function svg(tag,attrs){let e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e}
const norm=s=>s.trim().toLocaleLowerCase('ru'), links=s=>[...s.matchAll(/\[\[([^\]\n]+)\]\]/g)].map(m=>linkTarget(m[1].split('|')[0])).filter(Boolean), tags=s=>[...new Set([...s.matchAll(/(?:^|\s)#([\p{L}\d_/-]+)/gu)].map(m=>m[1]))];
const demo=[
['Bedrock','Хранилище','# Моё хранилище\nЗдесь маленькие заметки собираются в большую картину.\n\n- [[Атлас прогулок]]\n- [[Идеи игр]]\n- [[Рабочие заметки]]\n\nПоменяй текст или создай свою заметку. Это пример, а не импорт твоих данных.'],
["Атлас прогулок", "Проекты", "# Атлас прогулок\nВсе маршруты: [[Парк]], [[Набережная]] и [[Старый город]]."],
["Парк", "Проекты", "# Парк\nТенистый маршрут через парк и сад. Сравнить с заметкой [[Старый город]]. #маршрут"],
["Набережная", "Проекты", "# Набережная\nМаршрут вдоль воды. Подходы к мосту, скамейки и смотровая площадка. #маршрут"],
["Старый город", "Проекты", "# Старый город\nМаршрут между площадью, улочками и мостом. #маршрут"],
["Чек-лист прогулки", "Проекты", "# Чек-лист прогулки\nПроверить прогноз и взять воду перед прогулкой в тенистый парк и сад."],
['Идеи игр','Идеи','# Идеи игр\nВ этом оглавлении: [[Пятиминутный забег]], [[Карта фермы]], [[Визуальный стиль]]. #идеи'],
['Пятиминутный забег','Идеи','# Пятиминутный забег\nОдин короткий цикл с заметным итогом. Рядом: [[Визуальный стиль]]. #идеи'],
['Карта фермы','Идеи','# Карта фермы\nМастерская, склад, поля и дороги. #идеи'],
['Визуальный стиль','Идеи','# Визуальный стиль\nПодбирать референсы под каждую игру отдельно.'],
['Рабочие заметки','Работа','# Рабочие заметки\n[[Чек-лист релиза]], [[Идеи интерфейса]], [[Протокол теста]].'],
['Чек-лист релиза','Работа','# Чек-лист релиза\n- Проверить запуск\n- Заполнить [[Протокол теста]]\n- Сделать резервную копию'],
['Идеи интерфейса','Работа','# Идеи интерфейса\nСравнить с заметкой [[Визуальный стиль]].'],
['Протокол теста','Работа','# Протокол теста\nСреда, версия, ожидаемое поведение и фактический результат.']
];
const samples=()=>({folders:['Хранилище','Проекты','Идеи','Работа'],notes:demo.map(([title,folder,body],i)=>({id:'demo-'+i,title,folder,body})),sample:true});
let D,storageOK=true;try{const raw=localStorage.getItem(KEY);D=raw?JSON.parse(raw):samples();if(!Array.isArray(D.notes)||!Array.isArray(D.folders))throw Error();if(raw===null)localStorage.setItem(KEY,JSON.stringify(D))}catch{D=samples();storageOK=false}
let autoCache=null, autoTimer;
function autoLinks(){return autoCache??=(BedrockAuto.infer(D.notes,Array.isArray(D.autoIgnored)?D.autoIgnored:[]))}
let current=null,view='graph',editing=true,scope='', collapsed=new Set(),toastTimer;
const shell=document.querySelector('.shell'), mobileQuery=matchMedia('(max-width:820px)'), mobile=()=>mobileQuery.matches;
const themeMedia=matchMedia('(prefers-color-scheme: dark)');let theme='system';try{theme=localStorage.getItem('bedrock.pages.theme')||'system'}catch{}
if(!['system','light','dark'].includes(theme))theme='system';
function applyTheme(){const dark=theme==='dark'||(theme==='system'&&themeMedia.matches);document.documentElement.dataset.theme=dark?'dark':'light';document.querySelector('meta[name=theme-color]').content=dark?'#15161c':'#f3f4f8'}
applyTheme();themeMedia.addEventListener?.('change',applyTheme);
if(matchMedia('(min-width:821px) and (max-width:1000px)').matches)shell.classList.add('no-right');
function closeSheets(){shell.classList.remove('mobile-files','mobile-right');syncNav()}
function syncNav(){
 const fi=shell.classList.contains('mobile-files'),ri=shell.classList.contains('mobile-right');
 $('sheetShade').hidden=!(fi||ri);$('navFiles').classList.toggle('selected',mobile()?fi:!shell.classList.contains('no-left')&&view==='note');
 $('navGraph').classList.toggle('selected',view==='graph'&&!fi);$('navFiles').setAttribute('aria-expanded',String(mobile()?fi:!shell.classList.contains('no-left')));
 $('settingsToggle').setAttribute('aria-expanded',String(mobile()?ri:!shell.classList.contains('no-right')));
 $('showLinks').setAttribute('aria-expanded',String(ri));
}
mobileQuery.addEventListener?.('change',closeSheets);
function toast(message){$('toast').hidden=false;$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3300)}
function persist(){globalThis.BedrockNeural?.sync();autoCache=null;noteIndexRef=null;try{BedrockHistory.saveLocal(KEY,D);storageOK=true;return true}catch{storageOK=false;toast('Не удалось сохранить в браузере. Экспортируй резервную копию.');return false}}
let noteIndexRef=null,noteIndexLength=-1,noteById=new Map(),noteByTitle=new Map();
function refreshNoteIndex(){if(noteIndexRef!==D.notes||noteIndexLength!==D.notes.length){noteIndexRef=D.notes;noteIndexLength=D.notes.length;noteById=new Map(D.notes.map(n=>[n.id,n]));noteByTitle=new Map(D.notes.map(n=>[norm(n.title),n]));}}
function find(title){refreshNoteIndex();const q=norm(title);let n=noteByTitle.get(q);if(n&&norm(n.title)!==q){noteIndexRef=null;refreshNoteIndex();n=noteByTitle.get(q)}return n;}
function color(f){let i=D.folders.indexOf(f);return i<0?'#aaa4b2':C[i%C.length]}
const byId=id=>{refreshNoteIndex();return noteById.get(id)};
function action(label,fn,cls='quiet'){let b=el('button',label);b.type='button';b.className=cls;b.onclick=fn;return b}
function namedButton(label,icon,fn,cls){let b=action('',fn,cls);b.dataset.icon=icon;b.append(el('span',label));return b}
function foldersSelect(id,all,sel){const s=$(id);s.replaceChildren();let top=el('option',all?'Все категории':'Без категории');top.value='';s.append(top);for(const f of D.folders){let o=el('option',f);o.value=f;s.append(o)}if([...s.options].some(o=>o.value===sel))s.value=sel}
function relationships(){const es=[...autoLinks()];const titles=new Map(D.notes.map(n=>[norm(n.title),n]));for(const n of D.notes)for(const t of links(n.body)){const other=titles.get(norm(t));if(other&&other.id!==n.id)es.push({a:n.id,b:other.id})}return es}
function suggested(n){return BedrockSemantic.category(BedrockSemantic.profile(n))}
function themeColor(t){let hash=0;for(const c of t)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;return 'hsl('+hash%360+' 59% 64%)'}
function categoryAssistant(){closeSheets();const [box,buttons]=modal('Умные категории');box.append(el('p','Темы предлагаются по содержанию и заголовку. Ничего не переместится без твоего подтверждения.'));const choices=[];const groups=new Map();
 for(const n of D.notes){const name=suggested(n);if(name&&norm(name)!==norm(n.folder||'')){if(!groups.has(name))groups.set(name,[]);groups.get(name).push(n)}}
 for(const [name,ns] of groups){const block=el('section');block.className='suggestGroup';block.append(el('strong',name+' · '+ns.length));for(const n of ns){const row=el('label');row.className='check';const input=el('input');input.type='checkbox';input.checked=!n.folder;choices.push({input,id:n.id,name});row.append(input,document.createTextNode(n.title+(n.folder?' · '+n.folder:'')));block.append(row)}box.append(block)}
 if(!choices.length)box.append(el('p','Нет уверенных рекомендаций. Добавьте больше текста в заметки.'));
 const apply=()=>{let changed=0;for(const {input,id,name} of choices)if(input.checked){const n=byId(id);if(!n)continue;const folder=D.folders.find(f=>norm(f)===norm(name))||name;if(!D.folders.includes(folder))D.folders.push(folder);n.folder=folder;collapsed.delete(folder);changed++}if(!changed){toast('Выбери заметки для перемещения.');return}if(!persist())return;foldersSelect('graphFolder',true,$('graphFolder').value);if(byId(current))foldersSelect('noteFolder',false,byId(current).folder);$('dialog').close();renderFiles();if(view==='graph')draw();else renderBacklinks();toast('Перемещено заметок: '+changed)};
 buttons.append(action('Отмена',()=>$('dialog').close()),action('Применить выбранное',apply,'primary'));}
function quickNote(){closeSheets();const date=new Date(), base='Быстрая заметка '+date.toLocaleDateString('ru-RU')+' '+date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});let title=base,i=2;while(find(title))title=base+' ('+i+++')';const n={id:uid(),title,folder:'',body:''};D.notes.push(n);collapsed.delete('');persist();openNote(n.id,{edit:true});}
function renderFiles(){
 const q=norm($('search').value), es=q?relationships():[], matches=q?BedrockSemantic.search(q,D.notes,es):[], shown=q?matches.map(m=>byId(m.id)).filter(Boolean):D.notes;$('fileCount').textContent=shown.length;$('files').replaceChildren();
 if(q){for(const m of matches){const n=byId(m.id);if(!n)continue;const b=namedButton(n.title,'file',()=>openNote(n.id),n.id===current?'file selected':'file');b.classList.add('searchResult');if(m.reason){const reason=el('small',m.reason);reason.className='searchReason';b.append(reason)}$('files').append(b)}if(!shown.length)$('files').append(el('p','Ничего не найдено.'));icons($('files'));return} 
 for(const f of [...D.folders,'']){
 const ns=shown.filter(n=>n.folder===f).sort((a,b)=>a.title.localeCompare(b.title,'ru'));if((q||!f)&&!ns.length)continue;
 const heading=namedButton((collapsed.has(f)&&!q?'▸  ':'▾  ')+(f||'Без категории'),'folder',()=>{if(collapsed.has(f))collapsed.delete(f);else collapsed.add(f);renderFiles()},'folder');heading.setAttribute('aria-expanded',String(!collapsed.has(f)||!!q));const dot=el('i');dot.style.setProperty('--color',color(f));heading.append(dot);$('files').append(heading);
 if(!collapsed.has(f)||q)for(const n of ns){let b=namedButton(n.title,'file',()=>openNote(n.id),n.id===current?'file selected':'file');b.title=n.title;$('files').append(b)}
 }
 if(q&&!shown.length)$('files').append(el('p','Ничего не найдено.'));
 icons($('files'));
}
function setView(which){
 view=which;const g=which==='graph';if(!g)BedrockGraphPlus.stopMotion();$('graphView').hidden=!g;$('noteView').hidden=g;$('config').hidden=!g;$('backlinks').hidden=g;
 $('graphTab').classList.toggle('selected',g);$('navGraph').classList.toggle('selected',g);$('noteTab').classList.toggle('selected',!g);
 syncNav();if(g)draw();else renderBacklinks()
}
function setNoteTab(n){const b=$('noteTab');b.hidden=!n;b.replaceChildren();if(n)b.append(el('span',n.title));icons($('graphTab').parentElement)}
function openNote(id,options={}){
 let n=byId(id);if(!n)return;current=id;editing=!!options.edit;$('noteHeading').textContent=n.title;$('noteTitle').value=n.title;
 foldersSelect('noteFolder',false,n.folder);$('markdown').value=n.body;setNoteTab(n);renderEditor();renderFiles();closeSheets();setView('note');if(options.edit&&options.focus!==false)$('markdown').focus()
}
function linkTarget(raw){const t=String(raw||'').trim();if(!t.includes('#')||find(t))return t;return t.slice(0,t.indexOf('#')).trim()}
function openTitle(t){const base=linkTarget(t),anchor=!find(t)&&t.includes('#')?t.slice(t.indexOf('#')+1):'';let n=base?find(base):byId(current);if(n){openNote(n.id);if(anchor)requestAnimationFrame(()=>{const h=[...$('preview').querySelectorAll('h1,h2,h3,h4,h5,h6')].find(x=>norm(x.textContent)===norm(anchor));h?.scrollIntoView?.({block:'start'});});}else if(base)newNote(base)}
function inline(target,s){const re=/\[\[([^\]\n]+)\]\]|\x60([^\x60]+)\x60|\*\*([^*]+)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;let off=0,m;while((m=re.exec(s))){target.append(document.createTextNode(s.slice(off,m.index)));if(m[1]){let [t,label]=m[1].split('|');t=t.trim();const b=action((label||t).trim(),()=>openTitle(t),'wiki');b.title=find(t)?t:'Создать: '+t;target.append(b)}else if(m[2])target.append(el('code',m[2]));else if(m[3])target.append(el('strong',m[3]));else{let a=el('a',m[4]);a.href=m[5];a.rel='noopener noreferrer';a.target='_blank';target.append(a)}off=re.lastIndex}target.append(document.createTextNode(s.slice(off)))}
function renderEditor(){const n=byId(current);if(!n)return;$('markdown').hidden=!editing;$('preview').hidden=editing;let t=$('toggleEdit');t.textContent=editing?'Просмотр':'Редактировать';icons(t.parentElement);if(!editing){let p=$('preview');p.replaceChildren();for(const line of n.body.split('\n')){let m=line.match(/^(#{1,6})\s+(.+)$/), e=m?el(m[1].length===1?'h2':'h3'):el(/^\s*[-*] /.test(line)?'li':'p');inline(e,m?m[2]:line.replace(/^\s*[-*] /,''));if(!e.textContent)e.append(el('br'));p.append(e)}}}
function renderBacklinks(){
 const n=byId(current);if(!n)return;const incoming=D.notes.filter(x=>x.id!==n.id&&links(x.body).some(t=>norm(t)===norm(n.title)));
 const box=$('linkLists');box.replaceChildren();$('linkCount').textContent=incoming.length;
 box.append(el('p','ОБРАТНЫЕ ССЫЛКИ'));box.lastChild.className='linkLabel';
 if(!incoming.length)box.append(el('p','Пока нет входящих ссылок.'));
 for(const x of incoming)box.append(namedButton(x.title,'file',()=>openNote(x.id),'file'));
 box.append(el('p','ИСХОДЯЩИЕ ССЫЛКИ'));box.lastChild.className='linkLabel';const out=[...new Set(links(n.body))];
 if(!out.length)box.append(el('p','Нет ручных ссылок.'));
 for(const title of out)box.append(namedButton(title,'file',()=>openTitle(title),'file'));
 box.append(el('p','АВТОМАТИЧЕСКИЕ СВЯЗИ'));box.lastChild.className='linkLabel';
 const auto=autoLinks().filter(e=>e.a===n.id||e.b===n.id);
 if(!auto.length)box.append(el('p','Похожих заметок пока нет.'));
 for(const e of auto){
  const other=byId(e.a===n.id?e.b:e.a);if(!other)continue;
  const card=el('div'),why=el('p',e.reason), controls=el('div');
  card.className='autoCard';why.className='autoReason';controls.className='autoControls';
  card.append(namedButton(other.title,'file',()=>openNote(other.id),'file'),why,controls);
  const pin=action('Закрепить',()=>{n.body=n.body.trimEnd()+(n.body.trim()?'\n\n':'')+'[['+other.title+']]';$('markdown').value=n.body;persist();renderEditor();renderFiles();renderBacklinks();toast('Добавлена ручная ссылка.');});
  pin.title='Добавить в текст как ручную ссылку';const hide=action('Скрыть',()=>{if(!Array.isArray(D.autoIgnored))D.autoIgnored=[];if(!D.autoIgnored.includes(e.k))D.autoIgnored.push(e.k);persist();renderBacklinks();toast('Автосвязь скрыта. Её можно вернуть в настройках.')});
  controls.append(pin,hide);box.append(card)
 }
 icons(box)
}
function modal(title){$('modalTitle').textContent=title;$('modalBody').replaceChildren();$('modalActions').replaceChildren();$('form').onsubmit=e=>e.preventDefault();if(!$('dialog').open)$('dialog').showModal();return [$('modalBody'),$('modalActions')]}
function formField(parent,label,value){let l=el('label',label),i=el('input');l.className='field';i.value=value||'';l.append(i);parent.append(l);return i}
function newNote(pref=''){const [box,buttons]=modal('Новая заметка');let t=formField(box,'Название',pref);let l=el('label','Категория'),s=el('select');l.className='field';l.append(s);box.append(l);let o=el('option','Без категории');o.value='';s.append(o);for(const f of D.folders){let o=el('option',f);o.value=f;s.append(o)}s.value=byId(current)?.folder||'';const go=()=>{
 const title=t.value.trim();if(!title){t.focus();return}if(find(title)){toast('Заметка с таким названием уже есть.');return}
 if(/[\[\]|\r\n]/.test(title)){toast('В названии нельзя использовать [, ] или |.');return}
 const n={id:uid(),title,folder:s.value,body:''};D.notes.push(n);collapsed.delete(n.folder);persist();$('dialog').close();openNote(n.id,{edit:true});};
 buttons.append(action('Отмена',()=>$('dialog').close()),action('Создать',go,'primary'));$('form').onsubmit=e=>{e.preventDefault();go()};t.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};t.focus()}
function newFolder(){const [box,buttons]=modal('Новая категория');const i=formField(box,'Название');const go=()=>{let f=i.value.trim();if(!f)return;if(D.folders.some(x=>norm(x)===norm(f)))return toast('Такая категория уже есть.');D.folders.push(f);persist();foldersSelect('graphFolder',true,$('graphFolder').value);$('dialog').close();renderFiles();if(view==='note')foldersSelect('noteFolder',false,byId(current).folder);else draw()};buttons.append(action('Создать',go,'primary'));i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};i.focus()}
function uid(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
function download(name,data,type){let url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function backup(){download('Bedrock-backup.json',JSON.stringify({...D,format:'bedrock-1'},null,2),'application/json')}
async function restoreHistory(v){
 const old=D;D={...D,folders:v.folders,notes:v.notes};
 if(!persist()){D=old;autoCache=null;throw Error('Не удалось сохранить восстановленную версию. Исходные заметки сохранены.')}
 current=null;scope='';setNoteTab(null);foldersSelect('graphFolder',true,'');renderFiles();setView('graph');
}
function help(){closeSheets();const [box,b]=modal('Настройки Bedrock');BedrockNeural.settings(box,b,{action});const th=el('label','Оформление'), sl=el('select');th.className='field';th.append(sl);
 for(const [id,title] of [['system','Как на устройстве'],['light','Светлое'],['dark','Тёмное']]){const opt=el('option',title);opt.value=id;sl.append(opt)}sl.value=theme;sl.onchange=()=>{theme=sl.value;try{localStorage.setItem('bedrock.pages.theme',theme)}catch{}applyTheme()};
 box.append(th,el('p','Заметки хранятся в этом браузере. Чтобы перенести их на другое устройство, экспортируй копию JSON и импортируй её там. На GitHub Pages облачной синхронизации нет.'));

 b.append(action('Obsidian ZIP и вложения',()=>reliability.open()));
 b.append(action('История версий',()=>BedrockHistory.open({key:KEY,get:()=>D,apply:restoreHistory,applyNote:n=>reliability.restoreOne(n),cloud:false,modal,action,el,toast,close:()=>$('dialog').close()})));
 b.append(action('Импорт .md / JSON',()=>{$('dialog').close();$('importFiles').click()}),action('Экспорт JSON',backup,'primary'));if(D.autoIgnored?.length)b.prepend(action('Вернуть скрытые автосвязи',()=>{D.autoIgnored=[];persist();$('dialog').close();if(view==='note')renderBacklinks();else draw();toast('Скрытые связи снова доступны.')}));
 const n=byId(current);if(n)b.prepend(action('Скачать заметку .md',()=>download(n.title.replace(/[<>:"/\\|?*]/g,'_')+'.md',n.body,'text/markdown')));if(D.notes.some(n=>n.id.startsWith('demo-')))b.prepend(action('Убрать примеры',()=>{
 const [body,bs]=modal('Убрать примеры?');body.append(el('p','Удалятся демонстрационные заметки, включая правки в них. Твои новые заметки останутся.'));bs.append(action('Отмена',()=>$('dialog').close()), action('Удалить примеры',()=>{D.notes=D.notes.filter(n=>!n.id.startsWith('demo-'));persist();$('dialog').close();if(!byId(current)){current=null;scope='';setNoteTab(null);setView('graph')}renderFiles();if(view==='graph')draw();else renderBacklinks()},'primary'));
 }));}
async function imports(files){
 let n=0,skips=0;
 function add(title,folder,body){if(typeof title!=='string'||typeof body!=='string'||!title.trim()||/[\[\]|\r\n]/.test(title)||find(title)){skips++;return}title=title.trim();folder=typeof folder==='string'?folder.trim():'';if(folder&&!D.folders.includes(folder))D.folders.push(folder);D.notes.push({id:uid(),title,folder,body});n++;}
 for(const f of files){try{if(f.size>4000000){skips++;continue}const body=await f.text();if(/\.json$/i.test(f.name)){const data=JSON.parse(body);if(data.format!=='bedrock-1'||!Array.isArray(data.notes)||!data.notes.every(row=>row&&typeof row.title==='string'&&typeof row.body==='string'))throw Error();for(const q of (Array.isArray(data.folders)?data.folders:[]))if(typeof q==='string'&&q.trim()&&!D.folders.includes(q.trim()))D.folders.push(q.trim());for(const row of data.notes)add(row.title,row.folder,row.body)}else if(/\.(md|markdown)$/i.test(f.name)){add(f.name.replace(/\.(md|markdown)$/i,''),'',body)}else skips++}catch{skips++}}
 const ok=persist();foldersSelect('graphFolder',true,$('graphFolder').value);if(current)foldersSelect('noteFolder',false,byId(current).folder);renderFiles();if(view==='graph')draw();else renderBacklinks();if(ok)toast('Добавлено: '+n+(skips?' · пропущено: '+skips:''));}
function rename(){const n=byId(current);if(!n)return;let val=$('noteTitle').value.trim(),collision=find(val);
 if(!val||/[\[\]|\r\n]/.test(val)||(collision&&collision.id!==n.id)){$('noteTitle').value=n.title;toast('Нужно уникальное название без [, ] и |.');return}
 const old=n.title;if(val===old)return;n.title=val;noteIndexRef=null;
 for(const x of D.notes)x.body=x.body.replace(/\[\[([^\]\n]+)\]\]/g,(m,inside)=>{const i=inside.indexOf('|'),t=i<0?inside:inside.slice(0,i);const hash=t.indexOf('#'),base=hash>=0?t.slice(0,hash):t,anchored=hash>=0&&!find(t)&&norm(base)===norm(old);return norm(t)===norm(old)||anchored?'[['+val+(anchored?t.slice(hash):'')+(i<0?'':inside.slice(i))+']]':m});
 $('markdown').value=n.body;$('noteHeading').textContent=val;setNoteTab(n);persist();renderEditor();renderFiles();renderBacklinks();
}

let scale=1,tx=0,ty=0,drag=null,draggedAt=0,coords=new Map(), rendered=[], graphMode='', graphSizes='';
const map=$('map'), world=$('world');
function model(){
 const smart=$('clusterMode').checked, items=new Map(D.notes.map(n=>{const group=smart?(suggested(n)||n.folder||'Без темы'):n.folder;return [n.id,{...n,label:n.title,kind:'note',group,color:BedrockGraphPlus.nodeColor(smart?themeColor(group):color(n.folder))}]})), titles=new Map(D.notes.map(n=>[norm(n.title),n])), es=[],seen=new Set();
 function connect(a,b){if(a===b)return;const k=[a,b].sort().join('\u0000');if(!seen.has(k)){seen.add(k);es.push([a,b])}}
 for(const n of D.notes){for(const title of links(n.body)){let target=titles.get(norm(title));if(target){connect(n.id,target.id)}else if($('showUnresolved').checked){let id='missing:'+norm(title);if(!items.has(id))items.set(id,{id,label:title,folder:n.folder,kind:'missing',color:'#9a8ba9'});connect(n.id,id)}}
 if($('showTags').checked)for(const tag of tags(n.body)){let id='tag:'+norm(tag);if(!items.has(id))items.set(id,{id,label:'#'+tag,folder:'',kind:'tag',color:'#f0a3dd'});connect(n.id,id)}}
 const inferred=new Map();
 if($('showAuto').checked)for(const e of autoLinks()){connect(e.a,e.b);inferred.set(e.k,e.reason)}
 const nn=new Map([...items.keys()].map(id=>[id,new Set()]));for(const [a,b] of es){nn.get(a).add(b);nn.get(b).add(a)}
 let vicinity=null;if(scope&&items.has(scope)){vicinity=new Set([scope]);let layer=[scope];for(let i=0;i<Number($('depth').value);i++){let next=[];for(const id of layer)for(const other of nn.get(id))if(!vicinity.has(other)){vicinity.add(other);next.push(other)}layer=next}}
 const q=norm($('graphSearch').value),f=$('graphFolder').value, found=q?new Set(BedrockSemantic.search(q,D.notes,relationships()).map(x=>x.id)):null;
 let keep=[...items.values()].filter(n=>(!vicinity||vicinity.has(n.id))&&(!f||n.folder===f)&&(!q||found?.has(n.id)||norm(n.label+' '+(n.kind==='note'?tags(n.body).map(s=>'#'+s).join(' '):'')).includes(q))&&($('showUnlinked').checked||nn.get(n.id).size||n.id===scope));
 return {...BedrockGraphPlus.limit(keep,es,nn,vicinity,scope),nn,inferred};
}
function positions(keep,es){
 const gp=BedrockGraphPlus.settings();
 const groups=[...new Set(keep.map(n=>n.group??n.folder))], pockets=new Map(), data=[];
 for(const n of keep){const key=n.group??n.folder;if(!pockets.has(key))pockets.set(key,[]);pockets.get(key).push(n)}
 for(const [j,g] of groups.entries()){
  let ns=pockets.get(g), aa=j*2*Math.PI/groups.length-.8, spread=groups.length===1?0:Math.min(500,126+keep.length*4)*gp.spacing;
  const cx=Math.cos(aa)*spread,cy=Math.sin(aa)*spread*.72;
  ns.forEach((n,i)=>{const a=i*2.399963, r=ns.length===1?0:42*Math.sqrt(i+.45)*gp.spacing;data.push({id:n.id,x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,cx,cy})});
 }
 const ix=new Map(data.map(n=>[n.id,n]));const linked=es.map(([a,b])=>[ix.get(a),ix.get(b)]);
 if(data.length<=260&&gp.physics>0)for(let k=0;k<88;k++){
  for(let i=0;i<data.length;i++){let p=data[i];p.x+=(p.cx-p.x)*.012;p.y+=(p.cy-p.y)*.012;
   for(let j=i+1;j<data.length;j++){let q=data[j],dx=q.x-p.x,dy=q.y-p.y,d2=dx*dx+dy*dy+.01,d=Math.sqrt(d2);if(d>370)continue;let v=Math.min(4,4700/d2)*(k<65?1:.6);dx*=v/d;dy*=v/d;p.x-=dx;p.y-=dy;q.x+=dx;q.y+=dy}}
  for(const [p,q] of linked){let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1,v=(d-(p.cx===q.cx&&p.cy===q.cy?104:225)*gp.spacing)*.015*gp.physics/d;p.x+=dx*v;p.y+=dy*v;q.x-=dx*v;q.y-=dy*v}
 }
 return BedrockGraphPlus.applyPins(ix)
}
function transform(){world.setAttribute('transform','translate('+tx+' '+ty+') scale('+scale+')')}
function boundsFit(){if(view!=='graph')return;const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;if(!rendered.length){scale=1;tx=w/2;ty=h/2;return transform()}
 let lo=Infinity,hi=-Infinity,top=Infinity,bottom=-Infinity;for(const n of rendered){const p=coords.get(n.id);lo=Math.min(lo,p.x-76);hi=Math.max(hi,p.x+76);top=Math.min(top,p.y-48);bottom=Math.max(bottom,p.y+43)}
 scale=Math.max(.08,Math.min(1.42,(w-22)/Math.max(1,hi-lo),(h-54)/Math.max(1,bottom-top)));tx=w/2-(hi+lo)/2*scale;ty=h*.46-(top+bottom)/2*scale;transform()
}
function draw(){
 if(view!=='graph')return;
 BedrockGraphPlus.stopMotion();
 if(scope&&!byId(scope))scope='';
 const {keep,es,nn,inferred,total,edgeTotal}=model();rendered=keep;const sig=JSON.stringify([keep.map(n=>[n.id,n.folder,n.group]),es,scope]);if(sig!==graphMode){coords=positions(keep,es);graphMode=sig}
 $('edges').replaceChildren();$('nodes').replaceChildren();$('legend').replaceChildren();
 const autos=es.reduce((i,[a,b])=>i+ +inferred.has(BedrockAuto.pair(a,b)),0);
 $('stat').textContent=keep.filter(x=>x.kind==='note').length+' заметок · '+(es.length-autos)+' ручн. · '+autos+' авто'+(scope?' · '+byId(scope).title:'')+(total>keep.length?' · показано '+keep.length+' из '+total+' узлов, уточни фильтр':'')+(edgeTotal>es.length?' · '+es.length+' из '+edgeTotal+' связей':'');$('emptyGraph').hidden=!!keep.length;
 $('local').disabled=!byId(current);$('global').classList.toggle('selected',!scope);$('local').classList.toggle('selected',!!scope);$('depthWrap').hidden=!scope;
 for(const f of new Set(keep.filter(n=>n.kind==='note').map(n=>n.group??n.folder))){let l=el('span'),i=el('i');i.style.setProperty('--color',keep.find(n=>(n.group??n.folder)===f&&n.kind==='note').color);l.append(i,document.createTextNode(f||'Без категории'));$('legend').append(l)}
 if(autos){const l=el('span'),i=el('i');i.className='autoLegend';l.append(i,document.createTextNode('Автосвязь'));$('legend').append(l)}
 const nodeEls=new Map(), edgeEls=[], labelBoxes=[], radii=new Map();
 for(const [a,b] of es){const p=coords.get(a),q=coords.get(b),line=svg('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,class:'edge'});const reason=inferred.get(BedrockAuto.pair(a,b));if(reason){const tt=svg('title',{});tt.textContent=reason;line.classList.add('autoEdge');line.append(tt)}edgeEls.push([a,b,line]);$('edges').append(line)}
 for(const n of keep){let p=coords.get(n.id),r=(Math.min(15,5.5+Math.sqrt(nn.get(n.id).size)*2.5)+(n.id===scope?2:0))*BedrockGraphPlus.settings().radius;
 let g=svg('g',{class:'node'+(n.kind==='note'&&nn.get(n.id).size>=Math.max(3,Math.ceil(es.length/Math.max(keep.length,1)*2))?' hubNode':''),transform:'translate('+p.x+' '+p.y+')',tabindex:'0',role:'button','aria-label':n.label}),h=svg('circle',{r:r+6,fill:n.color,class:'halo'}),c=svg('circle',{r,fill:n.kind==='missing'?'#27202f':n.color,stroke:n.color,'stroke-width':n.kind==='missing'?2:1,'stroke-dasharray':n.kind==='missing'?'3 3':'none'}),t=svg('text',{x:0,y:r+15});t.textContent=n.label.length>26?n.label.slice(0,24)+'…':n.label;
 const half=t.textContent.length*(mobile()?4.15:3.65)+3;for(const y of [r+15,-r-9,r+30,-r-24,r+44]){const box=[p.x-half,p.y+y-12,p.x+half,p.y+y+4];if(labelBoxes.some(b=>box[0]<b[2]&&b[0]<box[2]&&box[1]<b[3]&&b[1]<box[3])&&y!==r+44)continue;labelBoxes.push(box);t.setAttribute('y',y);break;}
 const details=svg('title',{});details.textContent=n.label+' · связей: '+nn.get(n.id).size;
 const go=()=>{if(n.kind==='note')openNote(n.id);else if(n.kind==='missing')newNote(n.label);else{$('graphSearch').value=n.label;draw()}};
 const hover=on=>{for(const [id,e] of nodeEls)e.classList.toggle('dim',on&&n.id!==id&&!nn.get(n.id).has(id));for(const [a,b,e] of edgeEls)e.classList.toggle('dim',on&&a!==n.id&&b!==n.id)};
 g.onclick=()=>{if(Date.now()-draggedAt>420)go()};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}};g.onmouseenter=()=>hover(true);g.onmouseleave=()=>hover(false);g.onfocus=()=>hover(true);g.onblur=()=>hover(false);
 g.append(details,h,c,t);$('nodes').append(g);nodeEls.set(n.id,g);radii.set(n.id,r);BedrockGraphPlus.bindNode(g,n,p)}
 BedrockGraphPlus.startMotion(coords,nodeEls,edgeEls,radii);
 if(sig!==graphSizes){graphSizes=sig;boundsFit()}else if(!scale)boundsFit()
}
function zoom(f,x=map.clientWidth/2,y=map.clientHeight/2){let newK=Math.min(5,Math.max(.06,scale*f));tx=x-(x-tx)*newK/scale;ty=y-(y-ty)*newK/scale;scale=newK;transform()}
map.addEventListener('wheel',e=>{e.preventDefault();let b=map.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-b.left,e.clientY-b.top)},{passive:false});
const touches=new Map();let changedByTouch=false;
function gesturePair(items){const [a,b]=items;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
function localPoint(e){const b=map.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
// Register all fingers before nodes capture their own drags, so pinch works over a note.
map.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 if(!touches.size)changedByTouch=false;
 touches.set(e.pointerId,localPoint(e));
 if(touches.size>=2){
  changedByTouch=true;draggedAt=Date.now();BedrockGraphPlus.cancelGrab();map.classList.add('grabbing');
  for(const id of touches.keys())if(!map.hasPointerCapture?.(id))map.setPointerCapture?.(id);
 }
},true);
map.onpointerdown=e=>{
 if(e.pointerType==='touch')return;
 if(e.button!==0||e.target.closest('.node'))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx,ty};map.setPointerCapture(e.pointerId);map.classList.add('grabbing')
};
map.onpointermove=e=>{
 if(touches.has(e.pointerId)){
  const prev=[...touches.values()];const x=localPoint(e);const old=touches.get(e.pointerId);
  if(prev.length===1&&!changedByTouch&&Math.hypot(x.x-old.x,x.y-old.y)<5)return;
  touches.set(e.pointerId,x);
  if(prev.length>=2){const a=gesturePair(prev),b=gesturePair([...touches.values()]);tx+=b.x-a.x;ty+=b.y-a.y;if(a.d>1)zoom(b.d/a.d,b.x,b.y);else transform()}
  else{tx+=x.x-old.x;ty+=x.y-old.y;transform()}
  changedByTouch=true;draggedAt=Date.now();map.classList.add('grabbing');return
 }
 if(!drag||drag.id!==e.pointerId)return;tx=drag.tx+e.clientX-drag.x;ty=drag.ty+e.clientY-drag.y;transform()
};
map.onpointerup=map.onpointercancel=e=>{
 if(touches.delete(e.pointerId)&&changedByTouch)draggedAt=Date.now();
 if(drag?.id===e.pointerId)drag=null;if(!touches.size&&!drag)map.classList.remove('grabbing')
};
$('fit').onclick=boundsFit;$('plus').onclick=()=>zoom(1.23);$('minus').onclick=()=>zoom(1/1.23);
if(globalThis.ResizeObserver)new ResizeObserver(()=>{if(view==='graph')boundsFit()}).observe($('stage'));
function filesOpen(force){if(mobile()){shell.classList.toggle('mobile-files',force===undefined?!shell.classList.contains('mobile-files'):force);if(shell.classList.contains('mobile-files'))shell.classList.remove('mobile-right')}else shell.classList.toggle('no-left',force===undefined?!shell.classList.contains('no-left'):!force);syncNav()}
function rightOpen(force){if(mobile()){shell.classList.toggle('mobile-right',force===undefined?!shell.classList.contains('mobile-right'):force);if(shell.classList.contains('mobile-right'))shell.classList.remove('mobile-files')}else shell.classList.toggle('no-right',force===undefined?!shell.classList.contains('no-right'):!force);syncNav()}
$('navFiles').onclick=$('mobFiles').onclick=()=>filesOpen();$('hideFiles').onclick=()=>filesOpen(false);$('settingsToggle').onclick=()=>rightOpen();$('closeConfig').onclick=$('closeNotesLinks').onclick=()=>rightOpen(false);$('sheetShade').onclick=closeSheets;$('showLinks').onclick=()=>rightOpen();
const searchFocus=()=>{filesOpen(true);$('search').focus();$('search').select()};$('navSearch').onclick=searchFocus;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&mobile())closeSheets();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('dialog').open){e.preventDefault();searchFocus()}});
$('graphTab').onclick=$('navGraph').onclick=()=>{closeSheets();setView('graph')};$('noteTab').onclick=()=>{if(current)setView('note')};
$('global').onclick=()=>{scope='';draw()};$('local').onclick=$('localGo').onclick=()=>{if(current){scope=current;$('graphSearch').value='';$('graphFolder').value='';setView('graph')}};
$('add').onclick=()=>{closeSheets();newNote()};$('phoneNew').onclick=quickNote;$('categoryAssistant').onclick=categoryAssistant;$('addFolder').onclick=newFolder;$('help').onclick=help;$('modalX').onclick=()=>$('dialog').close();
$('search').oninput=renderFiles;$('graphSearch').oninput=draw;for(const id of ['graphFolder','showTags','showUnlinked','showUnresolved','depth','clusterMode'])$(id).onchange=draw;$('showAuto').checked=D.showAuto!==false;$('showAuto').onchange=()=>{D.showAuto=$('showAuto').checked;persist();draw()};
$('noteTitle').onchange=rename;$('noteTitle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};
$('noteFolder').onchange=e=>{const n=byId(current);if(!n)return;n.folder=e.target.value;collapsed.delete(n.folder);persist();renderFiles()};
$('markdown').oninput=e=>{const n=byId(current);if(!n)return;n.body=e.target.value;persist();clearTimeout(autoTimer);autoTimer=setTimeout(()=>{if(view==='note')renderBacklinks();else draw()},210);if($('search').value)renderFiles()};
$('toggleEdit').onclick=()=>{editing=!editing;renderEditor();if(editing)$('markdown').focus()};
$('remove').onclick=()=>{let n=byId(current);if(!n)return;let [box,b]=modal('Удалить заметку?');box.append(el('p','«'+n.title+'» будет удалена. Ссылки на неё останутся в тексте.'));b.append(action('Отмена',()=>$('dialog').close()),action('Удалить',()=>{D.notes=D.notes.filter(x=>x!==n);current=null;scope='';persist();$('dialog').close();setNoteTab(null);renderFiles();setView('graph')},'primary'))};
$('importFiles').onchange=e=>{let files=[...e.target.files];e.target.value='';if(files.length)imports(files)};

BedrockGraphPlus.init();icons(document);foldersSelect('graphFolder',true,'');setView('graph');boundsFit();

// Bedrock 2.4: additive ZIP import, local attachments and note-level restore.
const reliability=BedrockReliability.install({get:()=>D,commit:restoreHistory,modal,action,el,toast,close:()=>$('dialog').close(),key:KEY});
