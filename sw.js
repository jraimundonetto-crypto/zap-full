const CACHE='zapfull-v51-prototipo';
const ARQUIVOS=['.','index.html','config.js','app.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARQUIVOS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==self.location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{
  if(r&&r.ok){const copia=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copia));}
  return r;
 }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
