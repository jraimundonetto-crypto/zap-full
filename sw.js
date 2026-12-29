const CACHE='zapfull-v36';
const ARQUIVOS=['.','index.html','config.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(ARQUIVOS)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));
// v33: pagina e manifest SEMPRE da rede primeiro (cache so se estiver sem
// internet). Era cache primeiro: o PWA instalado abria a versao velha e so
// atualizava na abertura seguinte, inclusive o manifest com a cor do tema.
// O resto continua cache primeiro para abrir rapido.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  const critico=e.request.mode==='navigate'||url.pathname.endsWith('/manifest.webmanifest')||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/');
  e.respondWith(
    caches.open(CACHE).then(async cache=>{
      if(critico){
        try{
          const r=await fetch(e.request);
          if(r&&r.ok)cache.put(e.request,r.clone());
          return r;
        }catch(err){
          const guardado=await cache.match(e.request,{ignoreSearch:true});
          if(guardado)return guardado;
          if(e.request.mode==='navigate')return cache.match('index.html');
          return Response.error();
        }
      }
      const guardado=await cache.match(e.request,{ignoreSearch:true});
      const rede=fetch(e.request).then(r=>{
        if(r&&r.ok)cache.put(e.request,r.clone());
        return r;
      }).catch(()=>null);
      if(guardado){e.waitUntil(rede);return guardado}
      const r=await rede;
      if(r)return r;
      return Response.error();
    })
  );
});
