/* Bedrock public-to-private handoff. No notes in the URL or in GitHub. */
(()=>{
'use strict';
const ORIGIN='https://bedrock-cloud.velvethedgehog512.chatgpt.site', TYPE='bedrock-cloud-transfer-v1';
let pending=null;
function snapshot(){
 const example=new Map(samples().notes.map(n=>[n.id,JSON.stringify([n.title,n.folder,n.body])]));
 const notes=D.notes.filter(n=>example.get(n.id)!==JSON.stringify([n.title,n.folder,n.body])).map(({id,title,folder,body})=>({id,title,folder:folder||'',body:body||''}));
 const folders=[...new Set(notes.map(n=>n.folder).filter(Boolean).concat(D.folders.filter(f=>!samples().folders.includes(f))))];
 return {folders,notes};
}
function cancel(){
 if(pending){clearTimeout(pending.timer);pending=null}
}
function move(){
 cancel();
 const vault=snapshot();
 if(new TextEncoder().encode(JSON.stringify(vault)).byteLength>849000){toast('Хранилище превышает текущий лимит облака (850 КБ). Исходные заметки сохранены.');return}
 if(!vault.notes.length){window.open(ORIGIN,'_blank','noopener');return}
 const nonce=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
 const pop=window.open(ORIGIN+'/?transfer='+encodeURIComponent(nonce),'bedrockCloudTransfer');
 if(!pop){toast('Разреши открытие окна Bedrock и повтори.');return}
 pending={pop,nonce,vault,sent:false,timer:setTimeout(()=>{cancel();toast('Перенос не подтверждён. Войди в облако и повтори. Исходные заметки сохранены.')},180000)};
 $('dialog').close();
 toast('Подтверди перенос в открытом облачном Bedrock.');
}
window.addEventListener('message',e=>{
 const p=pending,m=e.data;
 if(!p||e.origin!==ORIGIN||e.source!==p.pop||!m||m.type!==TYPE||m.nonce!==p.nonce)return;
 if(m.step==='ready'&&!p.sent){p.sent=true;p.pop.postMessage({type:TYPE,nonce:p.nonce,step:'notes',vault:p.vault},ORIGIN)}
 else if(m.step==='done'&&p.sent){cancel();toast(m.synced?'Заметки скопированы и синхронизированы. Исходные заметки сохранены.':'Копия сохранена в облачном приложении; проверь статус синхронизации.')}
 else if(m.step==='cancel'){cancel();toast('Перенос отменён. Исходные заметки сохранены.')}
});
function open(){
 closeSheets();const [box,buttons]=modal('Облачный профиль Bedrock');
 const count=snapshot().notes.length;
 box.append(el('p','Личное облачное хранилище с входом через ChatGPT. На ПК и телефоне открывай один и тот же облачный адрес, и изменения заметок будут синхронизироваться автоматически.'));
 box.append(el('p',count?'На этом устройстве '+count+' заметок для переноса. Копирование один раз, без скачивания файлов. Существующие заметки не удаляются. Вложения и локальные настройки не переносятся.':'На этом устройстве нет пользовательских заметок для переноса.'));
 const a=el('a','Открыть облако');a.href=ORIGIN;a.target='_blank';a.rel='noopener noreferrer';a.className='quiet sync-sign-in';buttons.append(a);
 if(count)buttons.append(action('Скопировать заметки в облако',move,'primary'));
 else buttons.append(action('Закрыть',()=>$('dialog').close()));
}
$('cloudOpen').onclick=open;
})();
