/* Bedrock knowledge tools. All processing is local. Metadata follows simple YAML frontmatter. */
(function(root){
'use strict';
const normalize=v=>String(v??'').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
const validKey=/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]{0,62}$/u;
const dangerous=new Set(['__proto__','prototype','constructor']);
const safeKey=k=>validKey.test(k)&&!dangerous.has(k.toLowerCase());
const keyOf=line=>line.match(/^([\p{L}\p{N}_-][\p{L}\p{N}_. -]{0,62}):(?:\s*(.*))$/u);
function readValue(raw){
 const s=raw.trim(); if(s==='')return '';
 if(s==='null'||s==='~')return null;if(/^(true|false)$/i.test(s))return s.toLowerCase()==='true';
 if(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s))return Number(s);
 if(s[0]==='"'||s[0]==='['){try{const v=JSON.parse(s);if(typeof v==='string'||(Array.isArray(v)&&v.every(x=>['string','number','boolean'].includes(typeof x)||x===null)))return v}catch{}
 if(s.startsWith('[')&&s.endsWith(']')&&!/[\[\]{}]/.test(s.slice(1,-1)))return s.slice(1,-1).trim()?s.slice(1,-1).split(',').map(x=>readValue(x)):[];
 return s;}
 if(s[0]==="'"&&s.endsWith("'"))return s.slice(1,-1).replace(/''/g,"'");
 return s.replace(/\s+#.*$/,'').trim();
}
function parseFrontmatter(body){
 const raw=String(body??'');const m=raw.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---(?:\r?\n|$)/);const properties=Object.create(null),blocks=[],unsupported=[];
 if(!m)return {body:raw,properties,blocks,unsupported,hasFrontmatter:false};
 const lines=(m[1]||'').split(/\r?\n/);for(let i=0;i<lines.length;){
  const line=lines[i],hit=keyOf(line);if(!hit||!safeKey(hit[1].trim())){blocks.push({lines:[line]});i++;continue}
  const k=hit[1].trim(),value=hit[2]||'',chunk=[line];i++;while(i<lines.length&&/^\s+\S/.test(lines[i]))chunk.push(lines[i++]);
  let parsed=readValue(value),complex=chunk.length>1||/^[|>{]/.test(value.trim())||(!value&&i<lines.length&&/^\s*-\s/.test(lines[i]));
  if(!value&&chunk.length>1&&chunk.slice(1).every(x=>/^\s+-\s+/.test(x))){parsed=chunk.slice(1).map(x=>readValue(x.replace(/^\s+-\s+/,'')));complex=false}
  if(complex||Object.hasOwn(properties,k)||unsupported.includes(k)){unsupported.push(k);delete properties[k];blocks.push({key:k,lines:chunk,complex:true});continue}
  properties[k]=parsed;blocks.push({key:k,lines:chunk,complex:false});
 }
 return {body:raw.slice(m[0].length),properties,blocks,unsupported,hasFrontmatter:true};
}
function serializeValue(v){if(v===null)return 'null';if(typeof v==='number'&&Number.isFinite(v))return String(v);if(typeof v==='boolean')return String(v);if(Array.isArray(v)&&v.every(x=>x===null||typeof x==='string'||typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x))))return JSON.stringify(v);return JSON.stringify(String(v??''))}
const DELETE=Symbol('delete');
function setProperties(raw,updates){
 const parsed=parseFrontmatter(raw),pending=new Map(Object.entries(updates));for(const k of pending.keys()){if(!safeKey(k))throw Error('Недопустимое имя свойства: '+k);if(parsed.unsupported.includes(k))throw Error('Сложное YAML-свойство «'+k+'» редактируется только в Markdown.');}
 let lines=[];for(const b of parsed.blocks){if(b.key&&pending.has(b.key)){let value=pending.get(b.key);pending.delete(b.key);if(value!==DELETE)lines.push(b.key+': '+serializeValue(value));}else lines.push(...b.lines)}
 for(const [k,v] of pending)if(v!==DELETE)lines.push(k+': '+serializeValue(v));
 if(!lines.some(x=>x.trim()))return parsed.body;
 return '---\n'+lines.join('\n')+'\n---\n'+parsed.body;
}
function formatValue(v){if(v===undefined||v===null||v==='')return '';return Array.isArray(v)?v.join(', '):String(v)}
const tokens=text=>normalize(text).match(/[\p{L}\p{N}]+/gu)||[];
const stop=new Set('а и в во на не но с за по для из это что как the of to a an for and or with by on in is are be from it this not нет no'.split(' '));
function wordSet(text){return new Set(tokens(text).filter(w=>w.length>=2&&!stop.has(w)).slice(0,1600))}
function similarity(a,b){if(!a.size||!b.size)return 0;let hit=0;for(const s of a)if(b.has(s))hit++;return hit/(a.size+b.size-hit)}
function cleanBody(s){return parseFrontmatter(s).body.replace(/```[\s\S]*?```/g,' ').replace(/https?:\/\/\S+/g,' ')}
function assertions(text){
 const result=[];for(const line of cleanBody(text).split(/\r?\n/).slice(0,240)){
  const original=line.trim().replace(/^[-*]\s+/,'');let hit=original.match(/^(.{2,85}?)\s*[:=]\s*(да|нет|yes|no|true|false|включено|выключено|enabled|disabled|разрешено|запрещено|активно|неактивно)[.!]?$/iu);
  if(hit){const key=normalize(hit[1]);const val=/^(да|yes|true|включено|enabled|разрешено|активно)$/iu.test(hit[2]);result.push({key,val,line:original});continue;}
  // Flag only exact same statement after removing one explicit negation. Avoid treating dates/measurements as contradictions.
  const phrase=normalize(original).replace(/[.!?]+$/,'');if(phrase.length<12||phrase.length>220)continue;
  if(!/\b(?:is|are|has|have|can|should|must)\b/u.test(phrase)&&!/(?:^|\s)(?:можно|нужно|будет|есть|должен|должна|работает|включен[оа]?|разреш[её]н[ао]?|поддерживает|содержит|является|требует)(?:$|\s)/u.test(phrase))continue;
  const neg=phrase.match(/(?:^|\s)(?:не|not)(?=\s)/gu)||[];if(neg.length>1)continue;
  const unsigned=phrase.replace(/(^|\s)(?:не|not)(?=\s)/gu,'$1').replace(/\s+/g,' ').trim();result.push({key:unsigned,val:neg.length===0,line:original});
 }
 return result;
}
function compare(source,notes,semantic){
 const body=cleanBody(source.body),sourceText=normalize(body).replace(/\s+/g,' '),sourceWords=wordSet(body),props=parseFrontmatter(source.body).properties;
 const sourceAssertions=new Map(assertions(body).map(x=>[x.key,x]));const duplicates=[],conflicts=[],related=[];const a=semantic?.profile?.(source);
 for(const note of notes){if(note.id===source.id)continue;const text=cleanBody(note.body),plain=normalize(text).replace(/\s+/g,' '),nextWords=wordSet(text),score=similarity(sourceWords,nextWords);const titleSame=normalize(source.title)===normalize(note.title);
  if((sourceText.length>=15&&sourceText===plain)||(score>=.8&&sourceWords.size>=5)||titleSame){duplicates.push({id:note.id,score:sourceText&&sourceText===plain?1:score,reason:titleSame?'Одинаковое название':sourceText===plain?'Одинаковый текст':'Совпадающие слова: '+Math.round(score*100)+'%',evidence:[body.trim().slice(0,150),text.trim().slice(0,150)]});}
  const seen=new Set();for(const candidate of assertions(text)){const previous=sourceAssertions.get(candidate.key);if(previous&&previous.val!==candidate.val&&!seen.has(candidate.key)){seen.add(candidate.key);conflicts.push({id:note.id,reason:'Возможное противоречие: противоположные утверждения',evidence:[previous.line,candidate.line]});if(seen.size>=3)break}}
  const nextProps=parseFrontmatter(note.body).properties;for(const key of Object.keys(props)){if(typeof props[key]==='boolean'&&typeof nextProps[key]==='boolean'&&props[key]!==nextProps[key]&&titleSame)conflicts.push({id:note.id,reason:'Противоположные логические свойства: '+key,evidence:[key+': '+props[key],key+': '+nextProps[key]]});}
  const s=a&&semantic?.related?.(a,semantic.profile(note));if(s?.strong||score>=.12){const parts=[...(s?.concepts||[]).slice(0,3),...(s?.themes||[]).slice(0,2)];const shared=[...sourceWords].filter(w=>nextWords.has(w)).slice(0,8);related.push({id:note.id,score:(s?.score||0)+score*10,reason:parts.length?'Общие понятия: '+parts.join(', '):'Пересечение текста: '+Math.round(score*100)+'%',evidence:shared.length?[shared.join(', ')]:[]});}
 }
 return {duplicates:duplicates.sort((a,b)=>b.score-a.score).slice(0,40),conflicts:conflicts.slice(0,40),related:related.sort((a,b)=>b.score-a.score).slice(0,40)};
}
const isoDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function calendarDays(year,month){const start=new Date(year,month,1),offset=(start.getDay()+6)%7,total=new Date(year,month+1,0).getDate();return Array.from({length:Math.ceil((offset+total)/7)*7},(_,i)=>{const d=new Date(year,month,i-offset+1);return {date:isoDate(d),day:d.getDate(),inMonth:d.getMonth()===month}})}
function expandTemplate(body,title,date=new Date()){return String(body).replace(/\{\{(date|title|time)\}\}/g,(_,k)=>k==='date'?isoDate(date):k==='title'?title:date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}))}
function install(ctx){
 if(document.getElementById('kbOpen'))return;
 const {get,getCurrent,persist,openNote,renderFiles,draw,renderBacklinks,getView,modal,action,el,toast,uid,foldersSelect,closeSheets,byId,find}=ctx;
 const q=id=>document.getElementById(id);const close=()=>q('dialog').close();const note=id=>get().notes.find(x=>x.id===id);
 const button=(label,fn,cls='quiet')=>action(label,fn,cls);
 const defaultProps=['status','priority','date','type','tags'];const labels={name:'Название',folder:'Папка',status:'Статус',priority:'Приоритет',date:'Дата',type:'Тип',tags:'Теги'};
 const say=k=>labels[k]||k;
 function refresh(n){renderFiles();if(n&&getCurrent()===n.id&&q('markdown'))q('markdown').value=n.body;root.BedrockWorkspace?.refreshSplit?.();if(getView()==='graph')draw();else renderBacklinks()}
 function setOnNote(n,updates){const live=note(n.id);if(!live||live.body!==n.body){toast('Заметка изменилась на другом устройстве. Открой её снова.');return false}const body=live.body;try{live.body=setProperties(body,updates);if(!persist()){live.body=body;return false}}catch(e){live.body=body;toast(e.message||'Не удалось сохранить свойство.');return false}try{refresh(live)}catch(e){toast('Свойство сохранено. Обнови интерфейс.')}return true}
 function makeNote(title,folder,body){if(find(title)){toast('Уже есть заметка с таким названием.');return null}if(!title.trim()||/[\[\]|\r\n]/.test(title)){toast('Укажи название без [, ] и |.');return null}
  const D=get(),newFolder=folder&&!D.folders.includes(folder);if(newFolder)D.folders.push(folder);const n={id:uid(),title,folder,body};D.notes.push(n);if(!persist()){D.notes.pop();if(newFolder)D.folders=D.folders.filter(x=>x!==folder);return null}foldersSelect('graphFolder',true,q('graphFolder').value);close();openNote(n.id,{edit:true});return n;
 }
 function panel(title,description){closeSheets();const [box,actions]=modal(title);const content=el('section');content.className='kbWorkspace';const nav=el('div');nav.className='kbNav';for(const [label,fn] of [['База',()=>base()],['Свойства',()=>properties()],['Анализ',()=>audit()],['Календарь',()=>calendar()],['Шаблоны',()=>templates()]])nav.append(button(label,fn));content.append(nav);if(description)content.append(el('p',description));box.append(content);actions.append(button('Закрыть',close));return content;}
 function select(parent,label,options,value,fn){const l=el('label',label),s=el('select');l.className='kbField';for(const [key,text] of options){const o=el('option',text);o.value=key;s.append(o)}if(options.some(x=>x[0]===value))s.value=value;s.onchange=()=>fn?.(s.value);l.append(s);parent.append(l);return s;}
 function input(parent,label,value,type='text'){const l=el('label',label),i=el('input');i.type=type;i.value=value??'';l.className='kbField';l.append(i);parent.append(l);return i;}
 function chosenPropertyValue(s){return readValue(s)}
 function properties(id=getCurrent()){
  const c=panel('Свойства заметки','Свойства хранятся внутри Markdown как YAML, сохраняются при синхронизации и экспорте.');const all=get().notes;if(!all.length){c.append(el('p','Создай первую заметку.'));return}
  const n=note(id)||all[0];select(c,'Заметка',all.map(x=>[x.id,x.title]),n.id,x=>properties(x));const parsed=parseFrontmatter(n.body),p=parsed.properties;const list=el('div');list.className='kbProps';
  for(const key of Object.keys(p)){
   const row=el('div');row.className='kbPropRow';const value=input(row,say(key),typeof p[key]==='string'?JSON.stringify(p[key]):serializeValue(p[key]));row.append(button('Сохранить',()=>{if(setOnNote(n,{[key]:chosenPropertyValue(value.value)})){toast('Свойство сохранено.');properties(n.id)}}),button('Удалить',()=>{if(setOnNote(n,{[key]:DELETE}))properties(n.id)}));list.append(row)
  }
  c.append(list);if(parsed.unsupported.length)c.append(el('p','Сложные свойства сохранены без изменений: '+[...new Set(parsed.unsupported)].join(', ')+'. Правь их в исходном Markdown.'));
  const add=el('div');add.className='kbFormline';const name=input(add,'Новое свойство (например status)','');const v=input(add,'Значение (текст, число, true/false или массив)','');add.append(button('Добавить',()=>{const key=name.value.trim();if(Object.hasOwn(p,key)){toast('Уже есть такое свойство.');return}if(setOnNote(n,{[key]:chosenPropertyValue(v.value)})){toast('Добавлено.');properties(n.id)}},'primary'));c.append(add);
  const hints=el('div');hints.className='kbNav';for(const key of defaultProps.filter(x=>!Object.hasOwn(p,x)))hints.append(button('+ '+say(key),()=>{name.value=key;v.focus()}));c.append(hints)
 }
 let baseView='table',filter='',sort='name',descending=false,group='status',limit=100,folder='';
 function base(){
  const c=panel('База знаний','Все заметки в динамических представлениях. Фильтруй, сортируй и меняй свойства прямо в базе.');const all=get().notes.map(n=>({note:n,p:parseFrontmatter(n.body).properties}));const names=[...new Set(all.flatMap(x=>Object.keys(x.p)))].sort((a,b)=>a.localeCompare(b,'ru'));const keys=[...new Set([...defaultProps,...names.filter(x=>x!=='name'&&x!=='folder')])];
  const toolbar=el('div');toolbar.className='kbNav';for(const [type,label] of [['table','Таблица'],['cards','Карточки'],['kanban','Канбан']])toolbar.append(button(label,()=>{baseView=type;limit=100;base()},type===baseView?'primary':'quiet'));c.append(toolbar);
  const controls=el('div');controls.className='kbControls';const f=input(controls,'Фильтр по названию, тексту или свойству',filter);const sortOpts=[...new Set(['name','folder',...keys])].map(k=>[k,say(k)]);if(!sortOpts.some(x=>x[0]===sort))sort='name';
  select(controls,'Сортировка',sortOpts,sort,v=>{sort=v;base()});select(controls,'Направление',[['up','По возрастанию'],['down','По убыванию']],descending?'down':'up',v=>{descending=v==='down';base()});select(controls,'Папка',[['','Все папки'],...get().folders.map(x=>[x,x])],folder,v=>{folder=v;limit=100;base()});
  if(baseView==='kanban')select(controls,'Группировка',keys.map(k=>[k,say(k)]),group,v=>{group=v;base()});c.append(controls);const output=el('div');output.className='kbOutput';c.append(output);
  const value=(row,key)=>key==='name'?row.note.title:key==='folder'?row.note.folder:row.p[key];const open=n=>{close();openNote(n.id)};
  const card=(row,kanban)=>{const n=row.note,b=el('article');b.className='kbCard';b.append(button(n.title,()=>open(n),'kbNoteTitle'));if(n.folder)b.append(el('small',n.folder));for(const k of keys.filter(k=>Object.hasOwn(row.p,k)).slice(0,8)){const s=el('small',say(k)+': '+formatValue(row.p[k]));b.append(s)}b.append(el('p',cleanBody(n.body).trim().slice(0,160)));b.append(button('Свойства',()=>properties(n.id)));if(kanban){const vals=[...new Set(all.map(x=>formatValue(x.p[group])).filter(Boolean))];if(group==='status')for(const v of ['Запланировано','В работе','Готово'])if(!vals.includes(v))vals.push(v);const opts=[['','Без значения'],...vals.map(v=>[v,v]),['__new__','Другое…']];select(b,'Переместить',opts,formatValue(row.p[group]),v=>{if(v==='__new__'){const rowEl=el('div');const i=input(rowEl,'Новое значение','');rowEl.append(button('Применить',()=>{if(i.value.trim()&&setOnNote(n,{[group]:chosenPropertyValue(i.value)}))base()}));b.append(rowEl)}else if(setOnNote(n,{[group]:v?chosenPropertyValue(v):DELETE}))base()})}return b};
  function display(){output.replaceChildren();let filtered=all.filter(x=>(!folder||x.note.folder===folder)&&(!filter||normalize(x.note.title+' '+x.note.body+' '+x.note.folder+' '+Object.entries(x.p).map(([k,v])=>k+' '+formatValue(v)).join(' ')).includes(normalize(filter))));filtered.sort((a,b)=>{const x=value(a,sort),y=value(b,sort);const order=typeof x==='number'&&typeof y==='number'?x-y:formatValue(x).localeCompare(formatValue(y),'ru',{numeric:true});return (descending?-1:1)*order||a.note.title.localeCompare(b.note.title,'ru')});output.append(el('p','Найдено: '+filtered.length+(filtered.length>limit?' · показано '+limit:'')));
   const rows=filtered.slice(0,limit);if(baseView==='table'){const wrap=el('div');wrap.className='kbTableWrap';const table=el('table');table.className='kbTable';const columns=['name','folder',...keys];const thead=el('thead'),header=el('tr');for(const col of columns){const th=el('th');th.append(button(say(col),()=>{if(sort===col)descending=!descending;else sort=col;base()},'kbTh'));header.append(th)}header.append(el('th',''));thead.append(header);table.append(thead);const body=el('tbody');for(const row of rows){const tr=el('tr');for(const k of columns){const td=el('td');if(k==='name')td.append(button(row.note.title,()=>open(row.note),'kbNoteTitle'));else td.textContent=formatValue(value(row,k));tr.append(td)}const td=el('td');td.append(button('Править',()=>properties(row.note.id)));tr.append(td);body.append(tr)}table.append(body);wrap.append(table);output.append(wrap)}else if(baseView==='cards'){const cards=el('div');cards.className='kbGrid';for(const row of rows)cards.append(card(row,false));output.append(cards)}else{const grid=el('div');grid.className='kbKanban';const groups=new Map();if(group==='status')for(const name of ['Запланировано','В работе','Готово'])groups.set(name,[]);for(const row of rows){const name=formatValue(row.p[group])||'Без значения';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(row)}for(const [name,rs] of groups){const col=el('section');col.className='kbColumn';col.append(el('h3',name+' · '+rs.length));for(const row of rs)col.append(card(row,true));grid.append(col)}output.append(grid)}
   if(!rows.length)output.append(el('p','Нет подходящих заметок.'));if(filtered.length>limit)output.append(button('Показать ещё 100',()=>{limit+=100;display()}));
  }
  f.oninput=()=>{filter=f.value;limit=100;display()};display();
 }
 function audit(id=getCurrent()){
  const c=panel('Проверка заметок','Локальный анализ: совпадения текста, возможные противоречия и смысловые связи. Это подсказки, а не утверждение об ошибке. Проверяй контекст самостоятельно.');const all=get().notes;if(!all.length){c.append(el('p','Нет заметок.'));return}const n=note(id)||all[0];select(c,'Проверяемая заметка',all.map(x=>[x.id,x.title]),n.id,x=>audit(x));const results=el('div');results.className='kbAudit';c.append(button('Найти совпадения',()=>{results.replaceChildren(el('p','Анализ…'));setTimeout(()=>{if(!results.isConnected)return;const data=compare(n,get().notes,root.BedrockSemantic);results.replaceChildren();for(const [label,items] of [['Возможные дубликаты',data.duplicates],['Возможные противоречия',data.conflicts],['Связанные идеи',data.related]]){results.append(el('h3',label+' · '+items.length));if(!items.length)results.append(el('p','Не найдено.'));for(const item of items){const other=note(item.id);if(!other)continue;const box=el('article');box.className='kbCard';box.append(button(other.title,()=>{close();openNote(other.id)},'kbNoteTitle'),el('p',item.reason));for(const line of item.evidence??[])if(line)box.append(el('blockquote',line));results.append(box)}}},25)},'primary'));c.append(results)
 }
 function templates(){
  const c=panel('Шаблоны','Шаблоны — обычные Markdown-заметки в папке «Шаблоны». Подстановки: {{title}}, {{date}}, {{time}}.');const all=get().notes.filter(n=>n.folder==='Шаблоны'||n.folder.startsWith('Шаблоны/'));
  const name=input(c,'Название нового шаблона','');const l=el('label','Markdown шаблона'),body=el('textarea');l.className='kbField';body.value='# {{title}}\n\nДата: {{date}}\n\n- [ ] ';l.append(body);c.append(l,button('Создать шаблон',()=>{if(makeNote(name.value.trim(),'Шаблоны',body.value))toast('Шаблон создан.')},'primary'));
  const n=note(getCurrent());if(n&&!all.includes(n))c.append(button('Сохранить текущую заметку как шаблон',()=>{name.value=n.title+' (шаблон)';body.value=n.body;name.focus()}));
  for(const t of all){const row=el('article');row.className='kbCard';row.append(button(t.title,()=>{close();openNote(t.id,{edit:true})},'kbNoteTitle'));const title=input(row,'Название новой заметки','');const target=select(row,'Папка',[['','Без папки'],...get().folders.filter(f=>!f.startsWith('Шаблоны')).map(x=>[x,x])],note(getCurrent())?.folder||'');row.append(button('Создать из шаблона',()=>{const s=title.value.trim();if(makeNote(s,target.value,expandTemplate(t.body,s)))toast('Заметка создана из шаблона.')},'primary'));c.append(row)}
 }
 function daily(date=isoDate(new Date())){const existing=get().notes.find(n=>n.title===date&&n.folder==='Дневник')||find(date);if(existing){close();openNote(existing.id);return}
  const template=get().notes.find(n=>n.title==='Ежедневная заметка'&&n.folder==='Шаблоны');const asDate=new Date(date+'T12:00:00');const body=template?expandTemplate(template.body,date,asDate):'# '+date+'\n\n## Задачи\n- [ ] \n\n## Заметки\n';makeNote(date,'Дневник',body);
 }
 let calendarMonth=new Date();
 function calendar(){const c=panel('Календарь','Открывай ежедневные заметки одним нажатием. Создай шаблон «Ежедневная заметка» в папке «Шаблоны», чтобы задавать структуру дневника.');const controls=el('div');controls.className='kbNav';controls.append(button('‹',()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);calendar()}),el('strong',calendarMonth.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})),button('›',()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);calendar()}),button('Сегодня',()=>daily(),'primary'));c.append(controls);
  const grid=el('div');grid.className='kbCalendar';for(const d of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'])grid.append(el('small',d));const dates=new Set(get().notes.filter(n=>n.folder==='Дневник').map(n=>n.title));for(const d of calendarDays(calendarMonth.getFullYear(),calendarMonth.getMonth())){const b=button(String(d.day),()=>daily(d.date),'kbDay');b.title=d.date+(dates.has(d.date)?' · Есть заметка':'');b.setAttribute('aria-label',b.title);if(!d.inMonth)b.classList.add('kbOtherMonth');if(dates.has(d.date))b.classList.add('kbHasNote');if(d.date===isoDate(new Date()))b.classList.add('kbToday');grid.append(b)}c.append(grid)
 }
 const sibling=q('categoryAssistant');if(sibling){const bar=el('div');bar.className='kbSidebar';const kb=button('База знаний',()=>base(),'quiet');kb.id='kbOpen';const today=button('Сегодня',()=>daily(),'quiet');today.id='kbToday';bar.append(kb,today);sibling.after(bar)}
 const tools=document.querySelector('.noteTools');if(tools){const props=button('Свойства',()=>properties(),'quiet');props.id='kbProperties';tools.append(props)}
 return {base,properties,audit,calendar,templates,daily};
}
const api={parseFrontmatter,setProperties,DELETE,compare,assertions,calendarDays,expandTemplate,isoDate,formatValue,install};if(typeof module==='object'&&module.exports)module.exports=api;else root.BedrockKnowledge=api;
})(typeof globalThis==='undefined'?this:globalThis);
