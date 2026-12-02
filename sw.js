// ZaryadGo service worker — ilovani oflayn ishlatish uchun kesh.
// Yangi versiya chiqarilganda VERSION ni o'zgartiring.
const VERSION='zaryadgo-v3';
const SHELL=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'];
const TILES='zaryadgo-tiles',MAX_TILES=400;
const CDN=['cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==VERSION&&k!==TILES).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
async function trim(name,max){
  const c=await caches.open(name),keys=await c.keys();
  for(let i=0;i<keys.length-max;i++)await c.delete(keys[i]);
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  // sahifaning o'zi: avval internet (yangi versiya), bo'lmasa kesh
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(r=>{const cp=r.clone();caches.open(VERSION).then(c=>c.put('./index.html',cp));return r;})
      .catch(()=>caches.match('./index.html')));
    return;
  }
  // xarita plitalari: keshdan darhol, fonda yangilash
  if(url.hostname==='server.arcgisonline.com'){
    e.respondWith(caches.open(TILES).then(async c=>{
      const hit=await c.match(req);
      const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque'){c.put(req,r.clone());trim(TILES,MAX_TILES);}return r;}).catch(()=>hit);
      return hit||net;
    }));
    return;
  }
  // kutubxonalar va shriftlar: kesh, bo'lmasa internet
  if(CDN.includes(url.hostname)){
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{const cp=r.clone();caches.open(VERSION).then(c=>c.put(req,cp));return r;})));
    return;
  }
  // o'z fayllarimiz: keshdan darhol, fonda yangilash
  if(url.origin===self.location.origin){
    e.respondWith(caches.match(req).then(hit=>{
      const net=fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(VERSION).then(c=>c.put(req,cp));}return r;}).catch(()=>hit);
      return hit||net;
    }));
  }
});
