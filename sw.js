const CACHE='zapfull-v32';
const ARQUIVOS=['.','index.html','config.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(ARQUIVOS)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));
// Abre na hora pelo cache e atualiza por trás: velocidade sem ficar preso em versão velha.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  e.respondWith(
    caches.open(CACHE).then(async cache=>{
      const guardado=await cache.match(e.request,{ignoreSearch:true});
      const rede=fetch(e.request).then(r=>{
        if(r&&r.ok)cache.put(e.request,r.clone());
        return r;
      }).catch(()=>null);
      if(guardado){e.waitUntil(rede);return guardado}
      const r=await rede;
      if(r)return r;
      if(e.request.mode==='navigate')return cache.match('index.html');
      return Response.error();
    })
  );
});
