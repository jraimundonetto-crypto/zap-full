const CACHE='zapfull-v49-tela-inicial';
const ARQUIVOS=['.','index.html','config.js','novo-formato.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(ARQUIVOS)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));
// v42 velocidade: pagina/manifest tentam a rede, mas se a rede demorar mais
// de 700ms e ja houver copia guardada, abre a copia na hora e atualiza o
// cache em segundo plano (a versao nova entra na abertura seguinte).
// Sem copia guardada, espera a rede como antes. O resto: cache primeiro.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  const critico=e.request.mode==='navigate'||url.pathname.endsWith('/manifest.webmanifest')||url.pathname.endsWith('/novo-formato.js')||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/');
  e.respondWith(
    caches.open(CACHE).then(async cache=>{
      if(critico){
        const guardado=await cache.match(e.request,{ignoreSearch:true})
          ||(e.request.mode==='navigate'?await cache.match('index.html'):null);
        const rede=fetch(e.request,{cache:'no-store'}).then(r=>{
          if(r&&r.ok)cache.put(e.request,r.clone());
          return r;
        });
        if(!guardado){
          try{return await rede}catch(err){return Response.error()}
        }
        const vencedor=await Promise.race([
          rede.catch(()=>null),
          new Promise(res=>setTimeout(()=>res(null),4000))
        ]);
        if(vencedor)return vencedor;
        e.waitUntil(rede.catch(()=>null));
        return guardado;
      }
      const guardado=await cache.match(e.request,{ignoreSearch:true});
      const rede=fetch(e.request,{cache:'no-store'}).then(r=>{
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
