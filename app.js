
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
 if(q){for(const m of matches){const n=byId(m.id);if(!n)continue;const b=namedButton(n.title,'file',()=>openNote(n.id),n.id===current?'file selected':'file');b.classList.add('searchResult');if(m.reason){const reason=el('small',m.reason);reason.className='searchReason';b.append(reason)}BedrockGraphPlus.appendFileRow($('files'),b,n)}if(!shown.length)$('files').append(el('p','Ничего не найдено.'));icons($('files'));return} 
 for(const f of [...D.folders,'']){
 const ns=shown.filter(n=>n.folder===f).sort((a,b)=>a.title.localeCompare(b.title,'ru'));if((q||!f)&&!ns.length)continue;
 const heading=namedButton((collapsed.has(f)&&!q?'▸  ':'▾  ')+(f||'Без категории'),'folder',()=>{if(collapsed.has(f))collapsed.delete(f);else collapsed.add(f);renderFiles()},'folder');heading.setAttribute('aria-expanded',String(!collapsed.has(f)||!!q));const dot=el('i');dot.style.setProperty('--color',color(f));heading.append(dot);$('files').append(heading);
 if(!collapsed.has(f)||q)for(const n of ns){let b=namedButton(n.title,'file',()=>openNote(n.id),n.id===current?'file selected':'file');b.title=n.title;BedrockGraphPlus.appendFileRow($('files'),b,n)}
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
 box.append(th,el('p','На GitHub Pages заметки хранятся в браузере. Для синхронизации между ПК и телефоном нажми «Облачный профиль». Резервный JSON всегда доступен.'));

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
 const visibleNotes=D.notes.filter(n=>!BedrockGraphPlus.isHidden(n.id));
 const smart=$('clusterMode').checked, items=new Map(visibleNotes.map(n=>{const group=smart?(suggested(n)||n.folder||'Без темы'):n.folder;return [n.id,{...n,label:n.title,kind:'note',group,color:BedrockGraphPlus.nodeColor(smart?themeColor(group):color(n.folder))}]})), titles=new Map(D.notes.map(n=>[norm(n.title),n])), es=[],seen=new Set();
 function connect(a,b){if(a===b||!items.has(a)||!items.has(b))return false;const k=BedrockAuto.pair(a,b);if(seen.has(k))return false;seen.add(k);es.push([a,b]);return true}
 for(const n of visibleNotes){for(const title of links(n.body)){let target=titles.get(norm(title));if(target){connect(n.id,target.id)}else if($('showUnresolved').checked){let id='missing:'+norm(title);if(!items.has(id))items.set(id,{id,label:title,folder:n.folder,kind:'missing',color:'#9a8ba9'});connect(n.id,id)}}
 if($('showTags').checked)for(const tag of tags(n.body)){let id='tag:'+norm(tag);if(!items.has(id))items.set(id,{id,label:'#'+tag,folder:'',kind:'tag',color:'#f0a3dd'});connect(n.id,id)}}
 const inferred=new Map();
 if($('showAuto').checked)for(const e of BedrockAuto.sparse(visibleNotes,es,autoLinks)){if(connect(e.a,e.b))inferred.set(e.k,e.reason)}
 const nn=new Map([...items.keys()].map(id=>[id,new Set()]));for(const [a,b] of es){nn.get(a).add(b);nn.get(b).add(a)}
 let vicinity=null;if(scope&&items.has(scope)){vicinity=new Set([scope]);let layer=[scope];for(let i=0;i<Number($('depth').value);i++){let next=[];for(const id of layer)for(const other of nn.get(id))if(!vicinity.has(other)){vicinity.add(other);next.push(other)}layer=next}}
 const q=norm($('graphSearch').value),f=$('graphFolder').value, found=q?new Set(BedrockSemantic.search(q,D.notes,relationships()).map(x=>x.id)):null;
 let keep=[...items.values()].filter(n=>(!vicinity||vicinity.has(n.id))&&(!f||n.folder===f)&&(!q||found?.has(n.id)||norm(n.label+' '+(n.kind==='note'?tags(n.body).map(s=>'#'+s).join(' '):'')).includes(q))&&($('showUnlinked').checked||nn.get(n.id).size||n.id===scope));
 return {...BedrockGraphPlus.limit(keep,es,nn,vicinity,scope),nn,inferred};
}
function graphNodeRadius(n,degree){
 const d=Math.max(0,Number(degree)||0), role=n.kind==='missing'?.80:n.kind==='tag'?.9:1;
 return ((3.1+Math.min(14,1.9*Math.sqrt(d)))*role+(n.id===scope?1.5:0))*BedrockGraphPlus.settings().radius
}
function positions(keep,es){
 const gp=BedrockGraphPlus.settings(),sp=gp.spacing,ix=new Map(),N=keep.length;if(!N)return ix;
 // Folder is metadata, not a physical cage: use communities only when the user asks.
 const cluster=!!$('clusterMode').checked, group=n=>n.group??n.folder??'';
 const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^(h>>>16),0x85ebca6b);return(h^(h>>>13))>>>0};
 const nodes=keep.map((n,i)=>({n,i,id:n.id,h:hash(n.id),x:0,y:0,dx:0,dy:0,ax:0,ay:0,r:0,adj:[],children:[],parent:null,depth:0,load:1,group:group(n)}));
 const ids=new Map(nodes.map(p=>[p.id,p])),edges=[];
 for(const [a,b] of es){const u=ids.get(a),v=ids.get(b);if(!u||!v||u===v)continue;u.adj.push(v);v.adj.push(u);edges.push([u,v])}
 for(const p of nodes){p.r=graphNodeRadius(p.n,p.adj.length);p.adj.sort((a,b)=>a.h-b.h||a.i-b.i)}
 const parts=[],visited=new Set();
 function flood(seed){
  const q=[seed],dist=new Map([[seed,0]]);
  for(let i=0;i<q.length;i++){const u=q[i];for(const v of u.adj)if(!dist.has(v)){dist.set(v,dist.get(u)+1);q.push(v)}}
  return {q,dist}
 }
 for(const p of nodes)if(!visited.has(p)){let {q}=flood(p);for(const n of q)visited.add(n);parts.push({ns:q,es:[],key:Math.min(...q.map(n=>n.h))})}
 for(const a of parts)for(const p of a.ns)p.part=a;for(const e of edges)e[0].part.es.push(e);
 const TAU=Math.PI*2, PHI=2.39996323;
 for(const part of parts){
  const list=part.ns, m=list.length;if(m<2)continue;
  // A central hub roots the topology. Equivalent choices in a plain chain prefer its middle.
  const a=flood(list[list.length-1]),b=flood(a.q[a.q.length-1]);
  const root=list.slice().sort((x,y)=>y.adj.length-x.adj.length||
    Math.max(a.dist.get(x),b.dist.get(x))-Math.max(a.dist.get(y),b.dist.get(y))||x.h-y.h)[0];
  const order=[root],seen=new Set(order);
  for(let i=0;i<order.length;i++){
   const p=order[i];for(const q of p.adj)if(!seen.has(q)){seen.add(q);q.parent=p;q.depth=p.depth+1;p.children.push(q);order.push(q)}
  }
  for(let i=m-1;i>=0;i--){const p=order[i];p.load=p.children.length?p.children.reduce((s,n)=>s+n.load,0):1}
  const layers=[],before=[];for(const p of order)layers[p.depth]=(layers[p.depth]||0)+1;for(let i=0,total=0;i<layers.length;i++){before[i]=total;total+=layers[i]}
  root.angle=(root.h/4294967296)*TAU;root.arc=TAU;
  for(const p of order){
   const dep=p.depth;
   if(dep){const t=p.angle+dep*.13+(p.h/4294967296-.5)*.11;
    const limit=(65+40*Math.sqrt(m))*sp, ring=limit*(1-Math.exp(-100*sp*dep/limit));
    // A 399-leaf hub must start on a disc, not a circle of 399 near-coincident points.
    const u=p.h/4294967296, coverage=34*sp*Math.sqrt(before[dep]+layers[dep]*u);
    const r=Math.max(ring*(.93+.14*u),coverage);p.x=Math.cos(t)*r*1.1;p.y=Math.sin(t)*r}
   let start=p.angle-p.arc/2;
   for(const q of p.children){q.arc=p.arc*q.load/p.load;q.angle=start+q.arc/2;start+=q.arc}
  }
  const pitch=Math.max(100*sp,2*Math.max(...list.map(p=>p.r))+16), bins=new Map(),next=new Int32Array(N);
  const key=(x,y)=>x*1048576+y;
  const near=34*sp,personal=78*sp;
  function local(project){
   let peak=0;bins.clear();
   for(const p of list){let gx=Math.floor(p.x/pitch),gy=Math.floor(p.y/pitch);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     let k=bins.get(key(gx+i,gy+j));
     for(;k!==undefined&&k>=0;k=next[k]){const q=nodes[k],pairR=p.r+q.r+11,hard=pairR>near?pairR:near,soft=hard>personal?hard:personal;
      const d0=project?hard:soft;let dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;if(d2>=d0*d0)continue;
      let d=Math.sqrt(d2);if(d<.00001){const t=(p.i+1)*PHI+q.i;dx=Math.cos(t);dy=Math.sin(t)}else{dx/=d;dy/=d}
      const force=(d0-d)*(project?.51:.27);
      if(project){if(force>peak)peak=force;p.x+=dx*force;p.y+=dy*force;q.x-=dx*force;q.y-=dy*force}
      else{p.ax+=dx*force;p.ay+=dy*force;q.ax-=dx*force;q.ay-=dy*force}
     }
    }
    const k=key(Math.floor(p.x/pitch),Math.floor(p.y/pitch));next[p.i]=bins.get(k)??-1;bins.set(k,p.i)
   }
   return peak
  }
  const rounds=m<65?46:m<180?28:14,cosets=new Map();
  if(cluster)for(const p of list){if(!cosets.has(p.group))cosets.set(p.group,{x:0,y:0,n:0});cosets.get(p.group).n++}
  const ropes=part.es.map(([u,v])=>({u,v,rest:sp*(83+Math.min(170,(Math.sqrt(u.adj.length)+Math.sqrt(v.adj.length))*6)),
   k:.11*Math.min(1.7,gp.physics)/Math.sqrt(Math.max(1,Math.min(u.adj.length,v.adj.length)))}));
  for(let turn=0;turn<rounds;turn++){
   for(const p of list){p.ax=-p.x*.0009;p.ay=-p.y*.0011}
   if(cluster&&cosets.size>1){
    for(const c of cosets.values())c.x=c.y=0;
    for(const p of list){const c=cosets.get(p.group);c.x+=p.x;c.y+=p.y}
    for(const p of list){const c=cosets.get(p.group);p.ax+=(c.x/c.n-p.x)*.012;p.ay+=(c.y/c.n-p.y)*.012}
   }
   for(const {u,v,rest,k} of ropes){
    const dx=v.x-u.x,dy=v.y-u.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    const f=Math.max(-28,Math.min(38,(d-rest)*k))/d, wu=1/Math.sqrt(u.adj.length),wv=1/Math.sqrt(v.adj.length);
    u.ax+=dx*f*wu;u.ay+=dy*f*wu;v.ax-=dx*f*wv;v.ay-=dy*f*wv
   }
   local(false);const cap=sp*(turn<rounds*.55?18:8);
   for(const p of list){p.dx=(p.dx+p.ax)*.67;p.dy=(p.dy+p.ay)*.67;
    p.x+=Math.max(-cap,Math.min(cap,p.dx));p.y+=Math.max(-cap,Math.min(cap,p.dy))}
  }
  for(let i=0;i<12&&local(true)>.18;i++){}
  // Turn the longest axis toward a landscape screen. A topology, not a folder ring, sets the shape.
  let mx=0,my=0;for(const p of list){mx+=p.x;my+=p.y}mx/=m;my/=m;
  let xx=0,yy=0,xy=0;for(const p of list){p.x-=mx;p.y-=my;xx+=p.x*p.x;yy+=p.y*p.y;xy+=p.x*p.y}
  const angle=.5*Math.atan2(2*xy,xx-yy),c=Math.cos(angle),s=Math.sin(angle);
  for(const p of list){const x=p.x,y=p.y;p.x=(c*x+s*y)*1.10;p.y=-s*x+c*y}
 }
 // Pack independent islands near one another without fake edges or isolated rows.
 parts.sort((a,b)=>b.ns.length-a.ns.length||a.key-b.key);
 const packed=[],occ=new Map(),cursors=new Map(),pitch=96*sp,key=(x,y)=>x*1048576+y;
 function cells(box,fn){for(let x=Math.floor(box.x1/pitch);x<=Math.floor(box.x2/pitch);x++)for(let y=Math.floor(box.y1/pitch);y<=Math.floor(box.y2/pitch);y++){if(fn(key(x,y)))return true}return false}
 function busy(box){return cells(box,k=>{for(const r of occ.get(k)||[])if(box.x1<r.x2&&r.x1<box.x2&&box.y1<r.y2&&r.y1<box.y2)return true;return false})}
 for(const part of parts){
  let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
  for(const p of part.ns){x1=Math.min(x1,p.x-p.r);x2=Math.max(x2,p.x+p.r);y1=Math.min(y1,p.y-p.r);y2=Math.max(y2,p.y+p.r)}
  let mx=(x1+x2)/2,my=(y1+y2)/2,wx=(x2-x1)/2+19*sp,wy=(y2-y1)/2+18*sp,box,x=0,y=0;
  const footprint=wx+','+wy;
  for(let k=cursors.get(footprint)||0;;k++){
   if(k){let a=k*PHI,rad=Math.sqrt(k)*29*sp;x=1.19*rad*Math.cos(a);y=.91*rad*Math.sin(a)}
   box={x1:x-wx,x2:x+wx,y1:y-wy,y2:y+wy};if(!busy(box)){cursors.set(footprint,k+1);break}
  }
  cells(box,k=>{let a=occ.get(k);if(!a)occ.set(k,a=[]);a.push(box)});packed.push(box);
  for(const p of part.ns)ix.set(p.id,{id:p.id,x:p.x-mx+x,y:p.y-my+y,cx:x,cy:y})
 }
 const cx=(Math.min(...packed.map(v=>v.x1))+Math.max(...packed.map(v=>v.x2)))/2;
 const cy=(Math.min(...packed.map(v=>v.y1))+Math.max(...packed.map(v=>v.y2)))/2;
 const spanX=Math.max(...packed.map(v=>v.x2))-Math.min(...packed.map(v=>v.x1)),spanY=Math.max(...packed.map(v=>v.y2))-Math.min(...packed.map(v=>v.y1));
 const portrait=typeof map!=='undefined'&&map.clientHeight>map.clientWidth&&map.clientWidth>0;
 const stretchX=portrait?1:Math.min(1.35,Math.max(1,1.42*spanY/Math.max(1,spanX)));
 for(const p of ix.values()){p.x=(p.x-cx)*stretchX;p.y-=cy;p.cx=(p.cx-cx)*stretchX;p.cy-=cy;p.restX=p.x;p.restY=p.y}
 return BedrockGraphPlus.applyPins(ix)
}
function transform(){world.setAttribute('transform','translate('+tx+' '+ty+') scale('+scale+')');BedrockGraphPlus.refreshLabels()}
function boundsFit(){if(view!=='graph')return;const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;if(!rendered.length){scale=1;tx=w/2;ty=h/2;return transform()}
 // Stable screen-space margin for full labels; use the available stage rather than a fixed world-space border.
 let lo=Infinity,hi=-Infinity,top=Infinity,bottom=-Infinity;
 for(const n of rendered){const p=coords.get(n.id);if(!p)continue;const r=n.graphRadius??graphNodeRadius(n,12);lo=Math.min(lo,p.x-r);hi=Math.max(hi,p.x+r);top=Math.min(top,p.y-r);bottom=Math.max(bottom,p.y+r)}
 const mx=Math.min(55,w*.12),my=Math.min(42,h*.12);
 scale=Math.max(.06,Math.min(2.15,(w-2*mx)/Math.max(1,hi-lo),(h-2*my)/Math.max(1,bottom-top)));tx=w/2-(hi+lo)/2*scale;ty=h/2-(top+bottom)/2*scale;transform()
}
function draw(){
 if(view!=='graph')return;
 BedrockGraphPlus.stopMotion();map.dataset.palette=BedrockGraphPlus.settings().palette;
 if(scope&&!byId(scope))scope='';
 const {keep,es,nn,inferred,total,edgeTotal}=model();rendered=keep;BedrockGraphPlus.syncRows(keep);const sig=JSON.stringify([keep.map(n=>[n.id,n.folder,n.group]),es,scope,$('clusterMode').checked]);if(sig!==graphMode){coords=positions(keep,es);graphMode=sig}
 $('edges').replaceChildren();$('nodes').replaceChildren();$('legend').replaceChildren();
 const autos=es.reduce((i,[a,b])=>i+ +inferred.has(BedrockAuto.pair(a,b)),0);
 $('stat').textContent=keep.filter(x=>x.kind==='note').length+' заметок · '+(es.length-autos)+' ручн. · '+autos+' авто'+(scope?' · '+byId(scope).title:'')+(total>keep.length?' · показано '+keep.length+' из '+total+' узлов, уточни фильтр':'')+(edgeTotal>es.length?' · '+es.length+' из '+edgeTotal+' связей':'');$('emptyGraph').hidden=!!keep.length;
 $('local').disabled=!byId(current);$('global').classList.toggle('selected',!scope);$('local').classList.toggle('selected',!!scope);$('depthWrap').hidden=!scope;
 for(const f of new Set(keep.filter(n=>n.kind==='note').map(n=>n.group??n.folder))){let l=el('span'),i=el('i');i.style.setProperty('--color',keep.find(n=>(n.group??n.folder)===f&&n.kind==='note').color);l.append(i,document.createTextNode(f||'Без категории'));$('legend').append(l)}
 if(autos){const l=el('span'),i=el('i');i.className='autoLegend';l.append(i,document.createTextNode('Автосвязь'));$('legend').append(l)}
 const nodeEls=new Map(), edgeEls=[], labelRows=[], radii=new Map();let hoveredId=null,focusedId=null;
 for(const [a,b] of es){const p=coords.get(a),q=coords.get(b),line=svg('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,class:'edge'});const reason=inferred.get(BedrockAuto.pair(a,b));if(reason){const tt=svg('title',{});tt.textContent=reason;line.classList.add('autoEdge');line.append(tt)}edgeEls.push([a,b,line]);$('edges').append(line)}
 for(const n of keep){let p=coords.get(n.id),r=graphNodeRadius(n,nn.get(n.id).size);n.graphRadius=r;
 let g=svg('g',{class:'node'+(n.kind==='note'&&nn.get(n.id).size>=Math.max(3,Math.ceil(es.length/Math.max(keep.length,1)*2))?' hubNode':''),transform:'translate('+p.x+' '+p.y+')',tabindex:'0',role:'button','aria-label':n.label}),h=svg('circle',{r:r+6,fill:n.color,class:'halo'}),c=svg('circle',{r,fill:n.kind==='missing'?'#27202f':n.color,stroke:n.color,'stroke-width':n.kind==='missing'?2:1,'stroke-dasharray':n.kind==='missing'?'3 3':'none'}),t=svg('text',{class:'graph-node-label',x:0,y:0,'aria-hidden':'true',visibility:'hidden'});t.style.fontSize='14px';t.textContent=n.label;
 labelRows.push({id:n.id,label:n.label,t,p,radius:r,priority:(n.id===scope?100:0)+(n.id===current?40:0)+(n.kind==='note'?10:0)+Math.min(25,nn.get(n.id).size)});
 const details=svg('title',{});details.textContent=n.label+' · связей: '+nn.get(n.id).size;
 const go=()=>{if(n.kind==='note')openNote(n.id);else if(n.kind==='missing')newNote(n.label);else{$('graphSearch').value=n.label;draw()}};
 const hover=(on,kind)=>{BedrockGraphPlus.attentionLabel(n.id,kind,on);
  if(kind==='focus'){if(on)focusedId=n.id;else if(focusedId===n.id)focusedId=null}
  else{if(on)hoveredId=n.id;else if(hoveredId===n.id)hoveredId=null}
  const active=hoveredId||focusedId,neighbors=active?nn.get(active):null;
  for(const [id,e] of nodeEls){const self=active===id,adj=!!neighbors?.has(id);e.classList.toggle('dim',!!active&&!self&&!adj);e.classList.toggle('is-active',!!active&&self);e.classList.toggle('is-neighbor',!!active&&!self&&adj)}
  for(const [a,b,e] of edgeEls){const adj=a===active||b===active;e.classList.toggle('dim',!!active&&!adj);e.classList.toggle('is-active',!!active&&adj)}};
 g.onclick=()=>{if(Date.now()-draggedAt>420)go()};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}};g.onmouseenter=()=>hover(true,'hover');g.onmouseleave=()=>hover(false,'hover');g.onfocus=()=>hover(true,'focus');g.onblur=()=>hover(false,'focus');
 g.append(details,h,c,t);$('nodes').append(g);nodeEls.set(n.id,g);radii.set(n.id,r);BedrockGraphPlus.bindNode(g,n,p)}
 BedrockGraphPlus.startMotion(coords,nodeEls,edgeEls,radii,labelRows);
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
$('graphTab').onclick=()=>{closeSheets();setView('graph')};$('navGraph').onclick=()=>{closeSheets();showWholeVault()};$('noteTab').onclick=()=>{if(current)setView('note')};
function showWholeVault(){scope='';$('graphSearch').value='';$('graphFolder').value='';$('showUnlinked').checked=true;setView('graph')}
$('global').onclick=showWholeVault;$('local').onclick=$('localGo').onclick=()=>{if(current){scope=current;$('graphSearch').value='';$('graphFolder').value='';setView('graph')}};
$('add').onclick=()=>{closeSheets();newNote()};$('phoneNew').onclick=quickNote;$('categoryAssistant').onclick=categoryAssistant;$('addFolder').onclick=newFolder;$('help').onclick=help;$('modalX').onclick=()=>$('dialog').close();
$('search').oninput=renderFiles;$('graphSearch').oninput=draw;for(const id of ['graphFolder','showTags','showUnlinked','showUnresolved','depth','clusterMode'])$(id).onchange=draw;$('showAuto').checked=D.showAuto===true;$('showAuto').onchange=()=>{D.showAuto=$('showAuto').checked;persist();draw()};
$('noteTitle').onchange=rename;$('noteTitle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};
$('noteFolder').onchange=e=>{const n=byId(current);if(!n)return;n.folder=e.target.value;collapsed.delete(n.folder);persist();renderFiles()};
$('markdown').oninput=e=>{const n=byId(current);if(!n)return;n.body=e.target.value;persist();clearTimeout(autoTimer);autoTimer=setTimeout(()=>{if(view==='note')renderBacklinks();else draw()},210);if($('search').value)renderFiles()};
$('toggleEdit').onclick=()=>{editing=!editing;renderEditor();if(editing)$('markdown').focus()};
$('remove').onclick=()=>{let n=byId(current);if(!n)return;let [box,b]=modal('Удалить заметку?');box.append(el('p','«'+n.title+'» будет удалена. Ссылки на неё останутся в тексте.'));b.append(action('Отмена',()=>$('dialog').close()),action('Удалить',()=>{D.notes=D.notes.filter(x=>x!==n);current=null;scope='';persist();$('dialog').close();setNoteTab(null);renderFiles();setView('graph')},'primary'))};
$('importFiles').onchange=e=>{let files=[...e.target.files];e.target.value='';if(files.length)imports(files)};

BedrockGraphPlus.init();icons(document);foldersSelect('graphFolder',true,'');setView('graph');boundsFit();

// Bedrock 2.4: additive ZIP import, local attachments and note-level restore.
const reliability=BedrockReliability.install({get:()=>D,commit:restoreHistory,modal,action,el,toast,close:()=>$('dialog').close(),key:KEY});
