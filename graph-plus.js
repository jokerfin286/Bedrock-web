/* Bedrock 2.2 graph controls and local visual board; no network access. */
(function(root){
'use strict';
const defaults={spacing:1,physics:1,radius:1,palette:'original',pins:{}};
const storageName=()=>KEY+'.graph.v2';
const boardKey=()=>KEY+'.canvas.v1';
function read(key,fallback){try{const x=JSON.parse(localStorage.getItem(key));return x&&typeof x==='object'?x:fallback}catch{return fallback}}
let settings={...defaults,pins:{}};
const cap=(x,min,max)=>Math.max(min,Math.min(max,x));
function safeSettings(x){
 return {spacing:cap(Number(x.spacing)||1,.55,2),physics:cap(Number(x.physics)||0,0,2),radius:cap(Number(x.radius)||1,.6,1.8),palette:['original','purple','mono'].includes(x.palette)?x.palette:'original',pins:Object.fromEntries(Object.entries(x.pins||{}).filter(([id,p])=>id.length<256&&p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<100000&&Math.abs(p.y)<100000).slice(0,2500))};
}
function writeSettings(){try{localStorage.setItem(storageName(),JSON.stringify(settings));return true}catch{toast('Не удалось сохранить настройки графа');return false}}
function pin(id,p){settings.pins[id]={x:p.x,y:p.y};writeSettings()}
function unpin(id){delete settings.pins[id];writeSettings()}
function pinned(id){return Object.prototype.hasOwnProperty.call(settings.pins,id)}
function applyPins(positions){for(const [id,p] of positions){if(pinned(id)){p.x=settings.pins[id].x;p.y=settings.pins[id].y}}return positions}
function nodeColor(original){return settings.palette==='purple'?'#9b80e8':settings.palette==='mono'?'#7b9ba8':original}
function limit(keep,es,nn,vicinity,scopeId,maxNodes=400,maxEdges=3000){
 const total=keep.length;
 if(keep.length>maxNodes){
  if(vicinity){const order=new Map([...vicinity].map((id,i)=>[id,i]));keep=keep.slice().sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity)).slice(0,maxNodes)}
  else keep=keep.slice().sort((a,b)=>(b.id===scopeId)-(a.id===scopeId)||(nn.get(b.id)?.size||0)-(nn.get(a.id)?.size||0)||String(a.id).localeCompare(String(b.id))).slice(0,maxNodes);
 }
 const allowed=new Set(keep.map(x=>x.id)),visible=es.filter(([a,b])=>allowed.has(a)&&allowed.has(b));
 return {keep,es:visible.slice(0,maxEdges),total,edgeTotal:visible.length};
}
let motion=null, cancelCurrentGrab=null;
// One live controller per graph view. No storage writes in the animation loop.
function cancelGrab(){if(cancelCurrentGrab)cancelCurrentGrab()}
function stopMotion(){cancelGrab();if(motion){motion.dispose();motion=null}}
function startMotion(coords,nodeEls,edgeEls,radii){
 if(!nodeEls.size)return;
 const media=root.matchMedia?.('(prefers-reduced-motion: reduce)');
 const bodies=[...coords].filter(([id])=>nodeEls.has(id)).map(([id,point])=>({id,point,radius:radii.get(id),pinned:pinned(id)}));
 const sim=root.BedrockFluid.create(bodies,edgeEls,{spacing:settings.spacing,physics:settings.physics,reducedMotion:!!media?.matches});
 const visuals=new Map(bodies.map(({id,point})=>[id,{el:nodeEls.get(id),point,x:point.x,y:point.y,ends:[]}]));
 for(const [a,b,line] of edgeEls){visuals.get(a).ends.push([line,'x1','y1']);visuals.get(b).ends.push([line,'x2','y2'])}
 let raf=0,last=null,dead=false;
 function paint(){
  for(const v of visuals.values()){
   const x=Math.round(v.point.x*100)/100,y=Math.round(v.point.y*100)/100;
   if(x===v.x&&y===v.y)continue;
   v.x=x;v.y=y;v.el.setAttribute('transform','translate('+x+' '+y+')');
   for(const [e,xa,ya] of v.ends){e.setAttribute(xa,x);e.setAttribute(ya,y)}
  }
 }
 function frame(now){
  raf=0;if(dead||document.hidden)return;
  const dt=last===null?1/60:Math.min(.05,Math.max(0,(now-last)/1000));
  last=now;const more=sim.step(dt);paint();
  if(more)schedule();else last=null;
 }
 function schedule(){if(!dead&&!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
 function pause(){if(raf)cancelAnimationFrame(raf);raf=0;last=null}
 function visibility(){if(document.hidden){cancelGrab();pause()}else schedule()}
 function resume(){last=null;schedule()}
 function changeMotion(){rebuild()}
 function hide(){cancelGrab();pause()}
 document.addEventListener('visibilitychange',visibility);
 root.addEventListener('pagehide',hide);root.addEventListener('pageshow',resume);
 media?.addEventListener?.('change',changeMotion);
 motion={sim,schedule,dispose(){dead=true;pause();document.removeEventListener('visibilitychange',visibility);
  root.removeEventListener('pagehide',hide);root.removeEventListener('pageshow',resume);media?.removeEventListener?.('change',changeMotion)}};
 schedule();
}
function bindNode(g,n,point){
 if(n.kind!=='note')return;
 function paint(){g.classList.toggle('graph-pinned',pinned(n.id))}
 function toggle(){if(pinned(n.id))unpin(n.id);else pin(n.id,point);
  if(motion){motion.sim.setPinned(n.id,pinned(n.id));motion.schedule()}paint()}
 paint();let move=null;
 function graphPoint(e){
  const ctm=world.getScreenCTM?.();
  if(ctm){const p=map.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(ctm.inverse())}
  const box=map.getBoundingClientRect();return {x:(e.clientX-box.left-tx)/scale,y:(e.clientY-box.top-ty)/scale};
 }
 function finish(success){
  if(!move)return;
  const m=move;move=null;cancelCurrentGrab=null;
  if(m.active&&motion){
   if(m.wasPinned&&!success){const old=settings.pins[n.id];if(old)motion.sim.drag(n.id,old.x,old.y)}
   motion.sim.release(n.id);
   if(m.wasPinned&&success)pin(n.id,point);
   motion.schedule();draggedAt=Date.now();
  }
  g.classList.remove('graph-moving');if(g.hasPointerCapture?.(m.id))g.releasePointerCapture(m.id);paint()
 }
 g.addEventListener('pointerdown',e=>{
  if(e.button!==0||move||cancelCurrentGrab||!motion||(e.pointerType==='touch'&&touches.size>1))return;
  if(e.shiftKey){toggle();draggedAt=Date.now();e.stopPropagation();return}
  const wp=graphPoint(e);
  move={id:e.pointerId,x:e.clientX,y:e.clientY,ox:point.x-wp.x,oy:point.y-wp.y,wasPinned:pinned(n.id),active:false};
  cancelCurrentGrab=()=>finish(false);g.setPointerCapture?.(e.pointerId);e.stopPropagation()
 });
 g.addEventListener('pointermove',e=>{
  if(!move||move.id!==e.pointerId)return;
  if(e.pointerType==='touch'&&touches.has(e.pointerId))touches.set(e.pointerId,localPoint(e));
  e.stopPropagation();
  if(!move.active&&Math.hypot(e.clientX-move.x,e.clientY-move.y)<6)return;
  move.active=true;draggedAt=Date.now();g.classList.add('graph-moving');
  const wp=graphPoint(e);motion.sim.drag(n.id,wp.x+move.ox,wp.y+move.oy);motion.schedule()
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])g.addEventListener(type,e=>{
  if(move?.id!==e.pointerId)return;
  if(type==='pointerup'&&move.active&&motion){const wp=graphPoint(e);motion.sim.drag(n.id,wp.x+move.ox,wp.y+move.oy)}
  finish(type==='pointerup')
 });
 g.addEventListener('contextmenu',e=>{e.preventDefault();cancelGrab();toggle();toast(pinned(n.id)?'Узел закреплён':'Узел откреплён')});
 g.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='p'&&!e.repeat){e.preventDefault();toggle()}})
}
function rebuild(){graphMode='';graphSizes='';draw()}
function controls(){
 const block=el('section');block.className='graph-extra';block.append(el('div'));block.firstChild.className='divider';const label=el('p','ВНЕШНИЙ ВИД');label.className='side-label';block.append(label);
 for(const [key,name,min,max,step] of [['spacing','Расстояние',.55,2,.05],['physics','Сила связей',0,2,.1],['radius','Размер узлов',.6,1.8,.1]]){
  const row=el('label',name),output=el('output',settings[key].toFixed(2)),input=el('input');row.className='field graph-range';input.type='range';input.min=min;input.max=max;input.step=step;input.value=settings[key];input.oninput=()=>output.textContent=Number(input.value).toFixed(2);input.onchange=()=>{settings[key]=Number(input.value);writeSettings();rebuild()};row.append(output,input);block.append(row)
 }
 const row=el('label','Цветовая схема'), select=el('select');row.className='field';
 for(const [value,title] of [['original','Темы / категории'],['purple','Фиолетовый'],['mono','Графитовый']]){const opt=el('option',title);opt.value=value;select.append(opt)}select.value=settings.palette;select.onchange=()=>{settings.palette=select.value;writeSettings();rebuild()};row.append(select);block.append(row);
 block.append(action('Открепить все узлы',()=>{settings.pins={};writeSettings();rebuild()},'quiet full'),el('p','Потяни заметку: связанные узлы последуют за ней. Правый клик / Shift+клик / клавиша P переключает закрепление. Настройки на этом устройстве.'));block.lastChild.className='autoHint';document.querySelector('#config .rightInner').append(block);
 const footer=document.querySelector('.graphfooter');if(footer?.firstElementChild)footer.firstElementChild.textContent='Нажми узел для заметки · потяни, чтобы сдвинуть связанные узлы';
 const open=action('Canvas',openBoard,'quiet');open.id='boardOpen';open.title='Бесконечная визуальная доска';document.querySelector('#graphView .viewhead').append(open);
}
const emptyBoard=()=>({cards:[],arrows:[],view:{x:120,y:100,k:1}});
function cleanBoard(v){
 if(!v||!Array.isArray(v.cards)||!Array.isArray(v.arrows))return emptyBoard();
 const ids=new Set(),cards=[];
 for(const raw of v.cards.slice(0,300)){
  if(!raw||typeof raw.id!=='string'||raw.id.length>120||ids.has(raw.id)||!['text','image','note'].includes(raw.kind)||!Number.isFinite(raw.x)||!Number.isFinite(raw.y))continue;
  const c={id:raw.id,kind:raw.kind,x:cap(raw.x,-100000,100000),y:cap(raw.y,-100000,100000)};
  if(raw.kind==='note'){if(typeof raw.noteId!=='string')continue;c.noteId=raw.noteId}
  if(raw.kind==='text')c.text=typeof raw.text==='string'?raw.text.slice(0,8000):'';
  if(raw.kind==='image'){if(typeof raw.src!=='string'||raw.src.length>1200000||!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw.src))continue;c.src=raw.src;c.name=String(raw.name||'Изображение').slice(0,120)}
  cards.push(c);ids.add(c.id)
 }
 const seen=new Set(),arrows=v.arrows.filter(a=>a&&ids.has(a.from)&&ids.has(a.to)&&a.from!==a.to&&!seen.has(a.from+'>'+a.to)&&seen.add(a.from+'>'+a.to)).map(({from,to})=>({from,to})).slice(0,600);
 const z=v.view||{};return {cards,arrows,view:{x:cap(Number(z.x)||0,-100000,100000),y:cap(Number(z.y)||0,-100000,100000),k:cap(Number(z.k)||1,.15,3)}}
}
let board,dialog,viewport,plane,lines,status,selectNotes,connectBtn,connectFrom=null,connecting=false,activeCards=new Map(),moving=null,pan=null,saveTimer,boardSaveFailed=false;
function saveBoard(){
 clearTimeout(saveTimer);
 try{localStorage.setItem(boardKey(),JSON.stringify(board));boardSaveFailed=false;return true}catch{boardSaveFailed=true;if(status)status.textContent='Хранилище переполнено: изменения доски не сохранены. Удалите лишние изображения.';return false}
}
function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(saveBoard,350)}
function center(){const {x,y,k}=board.view,cx=(viewport.clientWidth/2-x)/k-110,cy=(viewport.clientHeight/2-y)/k-60;
 const free=(px,py)=>board.cards.every(c=>Math.abs(c.x-px)>=265||Math.abs(c.y-py)>=230);
 if(free(cx,cy))return {x:cx,y:cy};
 for(let r=1;r<22;r++){const candidates=[];for(let i=-r;i<=r;i++){candidates.push([i,-r],[i,r]);if(Math.abs(i)<r)candidates.push([-r,i],[r,i]);}candidates.sort((a,b)=>Math.hypot(a[0]*265,a[1]*230)-Math.hypot(b[0]*265,b[1]*230));for(const [a,b] of candidates){const px=cx+a*270,py=cy+b*240;if(free(px,py))return {x:px,y:py}}}
 return {x:cx+board.cards.length*270,y:cy};}
function addCard(c){if(board.cards.length>=300){status.textContent='Достигнут предел 300 карточек.';return}board.cards.push({id:uid(),...center(),...c});saveBoard();renderBoard();fitBoard()}
function removeCard(id){board.cards=board.cards.filter(c=>c.id!==id);board.arrows=board.arrows.filter(a=>a.from!==id&&a.to!==id);if(connectFrom===id)connectFrom=null;saveBoard();renderBoard()}
function updateTransform(){const {x,y,k}=board.view;plane.style.transform='translate('+x+'px,'+y+'px) scale('+k+')';viewport.style.backgroundSize=24*k+'px '+24*k+'px';viewport.style.backgroundPosition=x+'px '+y+'px'}
function cardPoint(id){const c=board.cards.find(x=>x.id===id),e=activeCards.get(id);return c&&e?{x:c.x+e.offsetWidth/2,y:c.y+e.offsetHeight/2,w:e.offsetWidth,h:e.offsetHeight}:null}
function endpoint(a,b){const dx=b.x-a.x,dy=b.y-a.y,m=Math.max(Math.abs(dx)/(a.w/2||1),Math.abs(dy)/(a.h/2||1),1);return {x:a.x+dx/m,y:a.y+dy/m}}
function drawArrows(){
 const defs=svg('defs',{}),marker=svg('marker',{id:'br-board-arrow',viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'8',markerHeight:'8',orient:'auto-start-reverse'});marker.append(svg('path',{d:'M0 0 L10 5 L0 10 z',fill:'#a78bfa'}));defs.append(marker);lines.replaceChildren(defs);
 for(const a of board.arrows){const p=cardPoint(a.from),q=cardPoint(a.to);if(!p||!q)continue;const start=endpoint(p,q),end=endpoint(q,p);lines.append(svg('line',{x1:start.x,y1:start.y,x2:end.x,y2:end.y,'stroke':'#a78bfa','stroke-width':'2','marker-end':'url(#br-board-arrow)'}))}
}
function chooseCard(c){if(!connecting)return;if(!connectFrom){connectFrom=c.id;status.textContent='Выбери вторую карточку.';renderBoard(false);return}
 if(connectFrom===c.id){connectFrom=null;renderBoard(false);return}
 if(!board.arrows.some(a=>a.from===connectFrom&&a.to===c.id)&&board.arrows.length<600)board.arrows.push({from:connectFrom,to:c.id});
 connecting=false;connectFrom=null;saveBoard();renderBoard()
}
function renderBoard(refreshNotes=true){
 if(refreshNotes){const old=selectNotes.value;selectNotes.replaceChildren();let prompt=el('option','Выбери заметку…');prompt.value='';selectNotes.append(prompt);for(const n of D.notes){const opt=el('option',n.title);opt.value=n.id;selectNotes.append(opt)}selectNotes.value=old}
 activeCards.clear();plane.querySelectorAll('.br-board-card').forEach(e=>e.remove());
 for(const c of board.cards){
  const item=el('div');item.className='br-board-card';item.dataset.id=c.id;item.style.left=c.x+'px';item.style.top=c.y+'px';if(connectFrom===c.id)item.classList.add('br-board-selected');
  const head=el('header'), grab=el('button',c.kind==='note'?'↕ Заметка':c.kind==='image'?'↕ Изображение':'↕ Текст');grab.type='button';grab.className='br-grab';grab.title='Перетащить карточку';head.append(grab);
  const x=action('×',()=>removeCard(c.id),'br-board-delete');x.title='Удалить карточку с доски';x.setAttribute('aria-label',x.title);head.append(x);item.append(head);
  if(c.kind==='text'){const input=el('textarea');input.value=c.text||'';input.placeholder='Мысль или идея…';input.setAttribute('aria-label','Текст карточки');input.maxLength=8000;input.oninput=()=>{c.text=input.value;saveSoon()};item.append(input)}
  else if(c.kind==='image'){const img=el('img');img.src=c.src;img.alt=c.name;img.draggable=false;img.onload=drawArrows;item.append(img,el('small',c.name))}
  else{const n=byId(c.noteId),btn=action(n?.title||'Заметка отсутствует',()=>{if(connecting){chooseCard(c);return}if(n){dialog.close();openNote(n.id)}},'br-board-note');btn.disabled=!n&&!connecting;item.append(btn,el('p',n?.body?.slice(0,180)||'Нет текста'))}
  // A dedicated connector permits links even when interacting with text or note cards.
  item.append(action(connectFrom===c.id?'Начало стрелки':'Выбрать для стрелки',()=>{if(!connecting){connecting=true;connectFrom=null}chooseCard(c)},'br-board-connect'));
  grab.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();moving={id:e.pointerId,c,x:e.clientX,y:e.clientY,px:c.x,py:c.y};grab.setPointerCapture(e.pointerId)};
  grab.onpointermove=e=>{if(!moving||moving.id!==e.pointerId)return;const m=moving,k=board.view.k;m.c.x=m.px+(e.clientX-m.x)/k;m.c.y=m.py+(e.clientY-m.y)/k;item.style.left=m.c.x+'px';item.style.top=m.c.y+'px';drawArrows()};
  const end=e=>{if(moving?.id===e.pointerId){moving=null;saveBoard()}};grab.onpointerup=grab.onpointercancel=end;
  plane.append(item);activeCards.set(c.id,item)
 }
 connectBtn.classList.toggle('selected',connecting);
 if(connecting){status.textContent=connectFrom?'Выбери вторую карточку.':'Выбери первую карточку.'}
 else status.textContent=boardSaveFailed?'Хранилище переполнено: изменения доски не сохранены. Удалите лишние изображения.':board.cards.length+' карточек · '+board.arrows.length+' стрелок · сохранение только на этом устройстве';
 const list=dialog.querySelector('.br-board-links');list.replaceChildren();if(board.arrows.length){for(const a of board.arrows){const from=board.cards.find(c=>c.id===a.from),to=board.cards.find(c=>c.id===a.to);const name=c=>c.kind==='note'?(byId(c.noteId)?.title||'Заметка'):c.kind==='text'?(c.text.slice(0,18)||'Текст'):c.name;const row=el('div',name(from)+' → '+name(to));row.append(action('×',()=>{board.arrows=board.arrows.filter(x=>x!==a);saveBoard();renderBoard(false)}));list.append(row)}}
 updateTransform();drawArrows()
}
function zoomBoard(f,cx,cy){const old=board.view.k,k=cap(old*f,.15,3);board.view.x=cx-(cx-board.view.x)*k/old;board.view.y=cy-(cy-board.view.y)*k/old;board.view.k=k;updateTransform();saveSoon()}
function fitBoard(){if(!board.cards.length){board.view={x:120,y:100,k:1}}else{let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;for(const c of board.cards){const e=activeCards.get(c.id);loX=Math.min(loX,c.x);loY=Math.min(loY,c.y);hiX=Math.max(hiX,c.x+(e?.offsetWidth||220));hiY=Math.max(hiY,c.y+(e?.offsetHeight||160))}const k=cap(Math.min((viewport.clientWidth-60)/(hiX-loX||1),(viewport.clientHeight-60)/(hiY-loY||1)),.15,1);board.view={k,x:viewport.clientWidth/2-(loX+hiX)/2*k,y:viewport.clientHeight/2-(loY+hiY)/2*k}}updateTransform();saveSoon()}
function openBoard(){
 if(!dialog){
  dialog=el('dialog');dialog.id='br-board';dialog.setAttribute('aria-label','Визуальная доска Canvas');document.body.append(dialog);
  const title=el('header');title.append(el('h2','Canvas'));const close=action('Закрыть',()=>dialog.close(),'quiet');title.append(close);dialog.append(title);
  const toolbar=el('div');toolbar.className='br-board-tools';selectNotes=el('select');selectNotes.setAttribute('aria-label','Заметка на доску');
  toolbar.append(selectNotes,action('Добавить заметку',()=>{if(byId(selectNotes.value))addCard({kind:'note',noteId:selectNotes.value})},'quiet'),action('+ Текст',()=>addCard({kind:'text',text:''}),'quiet'));
  const input=el('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif';input.hidden=true;
  input.onchange=()=>{const f=input.files[0];input.value='';if(!f)return;if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)||f.size>850000){status.textContent='PNG/JPG/WebP/GIF до 850 КБ.';return}if(board.cards.filter(c=>c.kind==='image').reduce((s,c)=>s+c.src.length,0)+f.size*1.35>2400000){status.textContent='Лимит изображений на доске 2,4 МБ.';return}const reader=new FileReader();reader.onload=()=>{if(dialog.open)addCard({kind:'image',src:String(reader.result),name:f.name})};reader.onerror=()=>status.textContent='Не удалось прочитать изображение';reader.readAsDataURL(f)};
  toolbar.append(action('+ Изображение',()=>input.click(),'quiet'),input);
  connectBtn=action('Стрелка',()=>{connecting=!connecting;connectFrom=null;renderBoard(false)},'quiet');toolbar.append(connectBtn,action('−',()=>zoomBoard(.8,viewport.clientWidth/2,viewport.clientHeight/2),'quiet'),action('+',()=>zoomBoard(1.25,viewport.clientWidth/2,viewport.clientHeight/2),'quiet'),action('Вписать',fitBoard,'quiet'));
  dialog.append(toolbar);
  const wrap=el('div');wrap.className='br-board-wrap';viewport=el('div');viewport.className='br-board-viewport';plane=el('div');plane.className='br-board-plane';lines=svg('svg',{class:'br-board-arrows','aria-hidden':'true'});plane.append(lines);viewport.append(plane);wrap.append(viewport);
  const details=el('details');details.className='br-board-details';details.append(el('summary','Стрелки'),el('div'));details.lastChild.className='br-board-links';wrap.append(details);dialog.append(wrap);
  status=el('p');status.className='br-board-status';status.setAttribute('role','status');dialog.append(status);
  viewport.addEventListener('wheel',e=>{e.preventDefault();const b=viewport.getBoundingClientRect();zoomBoard(Math.exp(-e.deltaY*.0015),e.clientX-b.left,e.clientY-b.top)},{passive:false});
  viewport.onpointerdown=e=>{if(e.target.closest('.br-board-card')||e.button!==0)return;pan={id:e.pointerId,x:e.clientX,y:e.clientY,px:board.view.x,py:board.view.y};viewport.setPointerCapture(e.pointerId)};
  viewport.onpointermove=e=>{if(!pan||pan.id!==e.pointerId)return;board.view.x=pan.px+e.clientX-pan.x;board.view.y=pan.py+e.clientY-pan.y;updateTransform()};
  viewport.onpointerup=viewport.onpointercancel=e=>{if(pan?.id===e.pointerId){pan=null;saveBoard()}};
  dialog.addEventListener('close',()=>{saveBoard();moving=pan=null;connecting=false;connectFrom=null});
  root.addEventListener?.('pagehide',()=>{if(board)saveBoard()});
 }
 if(!boardSaveFailed||!board)board=cleanBoard(read(boardKey(),emptyBoard()));dialog.showModal();renderBoard();
}
function init(){settings=safeSettings({...defaults,...read(storageName(),{})});controls()}
const api={init,limit,bindNode,startMotion,stopMotion,cancelGrab,applyPins,nodeColor,settings:()=>settings,cleanBoard,endpoint,safeSettings};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BedrockGraphPlus=api;
})(typeof globalThis==='object'?globalThis:this);
