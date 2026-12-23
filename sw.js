/* Bedrock public offline shell. Change VERSION whenever release assets change. */
'use strict';
const VERSION='2.4.4';
const ROOT=new URL(self.registration.scope);
const PREFIX='bedrock-web:'+ROOT.pathname+':';
const CACHE=PREFIX+VERSION;
const shell=new URL('index.html',ROOT).href;
const base=['manifest.webmanifest','pwa.js','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
function isAppAsset(value) {
  const u=new URL(value,ROOT);
  return u.origin===ROOT.origin&&u.pathname.startsWith(ROOT.pathname)&&(!u.search||u.search==='?v='+VERSION)&&!u.hash&&
    /\.(?:css|js|mjs|png|svg|webmanifest|woff2?)$/i.test(u.pathname);
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    // Only the static same-app shell and its explicitly linked assets; no arbitrary
    // API, user requests, imported documents, or content from other projects.
    const response=await fetch(shell,{cache:'reload',credentials:'omit'});
    if(!response.ok||response.redirected)throw Error('Bedrock shell unavailable');
    const html=await response.clone().text();
    const urls=[...new Set(base.map(name=>new URL(name,ROOT).href).concat(
      [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map(m=>new URL(m[1],ROOT).href).filter(isAppAsset)))];
    const entries=await Promise.all(urls.map(async url=>{
      const r=await fetch(url,{cache:'reload',credentials:'omit'});
      if(!r.ok||r.redirected)throw Error('Bedrock asset unavailable');
      return [url,r];
    }));
    const cache=await caches.open(CACHE);
    await cache.put(shell,response);
    for(const [url,r] of entries)await cache.put(url,r);
    // Keep old tabs on their original worker until they close to avoid mixed releases.
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname))return;
  if(req.mode==='navigate'&&(u.pathname===ROOT.pathname||u.pathname===new URL(shell).pathname)){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(req,{cache:'no-cache'});if(response.ok)return response}catch{}return await cache.match(shell)||new Response('Bedrock offline',{status:503})})());
  }else if(isAppAsset(u.href)){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(req);if(hit)return hit;const r=await fetch(req);if(r.ok&&!r.redirected&&['semantic-worker.js','transformers-2.17.2.min.js'].some(n=>u.pathname===new URL(n,ROOT).pathname)&&!u.search)await cache.put(req,r.clone());return r})());
  }
});
