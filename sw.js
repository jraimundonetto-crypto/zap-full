const CACHE='zapfull-v16';
const ARQUIVOS=['.','index.html','config.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(ARQUIVOS)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));
// Rede primeiro: a versão nova sempre chega. Cache só quando estiver sem internet.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(
    fetch(e.request).then(r=>{
      const copia=r.clone();
      caches.open(CACHE).then(c=>c.put(e.request,copia));
      return r;
    }).catch(async()=>{
      const guardado=await caches.match(e.request);
      if(guardado)return guardado;
      if(e.request.mode==='navigate')return caches.match('index.html');
      return Response.error();
    })
  );
});
