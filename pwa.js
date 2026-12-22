/* Bedrock install UX. Standalone, no app globals or user-data access. */
(() => {
  'use strict';
  let pendingPrompt=null, registration=null, failed=false;
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
  const iOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function openStatus() {
    const button=document.getElementById('bedrockInstallButton');
    if (!button) return;
    button.textContent=standalone()?'Bedrock уже установлен':registration?.waiting?'Обновление Bedrock готово':pendingPrompt?'Установить Bedrock':'Установка приложения';
    button.disabled=standalone()&&!registration?.waiting;
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    pendingPrompt=event;
    openStatus();
  });
  window.addEventListener('appinstalled',()=>{pendingPrompt=null;openStatus();});
  const media=window.matchMedia('(display-mode: standalone)');
  if(media.addEventListener)media.addEventListener('change',openStatus);
  async function installInfo(button) {
    let accepted=false;
    if (pendingPrompt && !registration?.waiting) {
      const event=pendingPrompt; pendingPrompt=null;
      try { await event.prompt(); accepted=(await event.userChoice)?.outcome==='accepted'; }
      catch { /* The browser may have expired the event; show manual instructions below. */ }
      finally { openStatus(); }
      if(standalone())return;
    }
    const pane=document.getElementById('bedrockInstallInfo');
    if(!pane)return;
    const blocks=[];
    if(registration?.waiting)blocks.push('Обновление загружено. Сохраните изменения и закройте все открытые окна Bedrock. После повторного запуска загрузится новая версия.');
    else if(accepted)blocks.push('Запрос установки принят. Дождитесь окончания установки браузером и откройте Bedrock в меню приложений.');
    else if(standalone())blocks.push('Приложение уже открыто в отдельном окне.');
    else if(iOS())blocks.push('На iPhone и iPad: откройте Bedrock в Safari, нажмите «Поделиться» → «На экран Домой» → «Добавить». Если такой команды нет, откройте страницу во внешнем Safari.');
    else blocks.push('На Windows: откройте Bedrock в Chrome или Edge. В меню браузера выберите «Установить приложение» / «Установить этот сайт как приложение». Также можно использовать значок установки в адресной строке.');
    if(failed)blocks.push('Браузер заблокировал регистрацию офлайн-режима. Обычная веб-версия продолжит работать; возможность установки зависит от браузера.');
    blocks.push(PRIVACY_MESSAGE);
    pane.replaceChildren(...blocks.map(value=>{const el=document.createElement('p');el.textContent=value;return el;}));
    pane.hidden=false;
    button.setAttribute('aria-expanded','true');
  }
  function inject() {
    const title=document.getElementById('modalTitle'),body=document.getElementById('modalBody');
    if(!title||!body||title.textContent.trim()!=='Настройки Bedrock'||document.getElementById('bedrockInstallButton'))return;
    const group=document.createElement('section');
    group.setAttribute('aria-label','Установка Bedrock');
    const button=document.createElement('button');
    button.id='bedrockInstallButton';button.className='quiet full';button.type='button';
    button.setAttribute('aria-controls','bedrockInstallInfo');button.setAttribute('aria-expanded','false');
    button.addEventListener('click',()=>installInfo(button));
    const pane=document.createElement('div');pane.id='bedrockInstallInfo';pane.hidden=true;pane.setAttribute('role','status');
    group.append(button,pane);body.append(group);openStatus();
  }
  const d=document.getElementById('dialog');
  if(d){new MutationObserver(inject).observe(d,{childList:true,subtree:true,characterData:true});inject();}
  if('serviceWorker' in navigator&&window.isSecureContext) {
    const swUrl=new URL('sw.js',document.baseURI);
    navigator.serviceWorker.register(swUrl,{scope:new URL('./',swUrl).pathname,updateViaCache:'none'}).then(reg=>{
      registration=reg;openStatus();
      reg.addEventListener('updatefound',()=>{
        reg.installing?.addEventListener('statechange',openStatus);
      });
    }).catch(()=>{failed=true;openStatus();});
  }else failed=true;
  const PRIVACY_MESSAGE='После первого успешного открытия публичная версия может работать без интернета. Заметки остаются в текущем браузере; экспортируйте резервные копии.';
})();
