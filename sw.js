const CACHE_NAME="ffj-shell-v5.2-migration-hotfix-20260822";
const APP_SHELL=["/","/index.html","/manifest.webmanifest","/apple-touch-icon.png","/icon-192.png","/icon-512.png"];

self.addEventListener("install",event=>{
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache=>cache.addAll(APP_SHELL))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(
        keys
          .filter(key=>key.startsWith("ffj-shell-") && key!==CACHE_NAME)
          .map(key=>caches.delete(key))
      ))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET") return;

  const url=new URL(req.url);
  if(url.origin!==self.location.origin) return;

  if(req.mode==="navigate"){
    event.respondWith(
      fetch(req)
        .then(res=>{
          if(res.ok){
            const copy=res.clone();
            caches.open(CACHE_NAME).then(cache=>cache.put("/index.html",copy));
          }
          return res;
        })
        .catch(()=>caches.match("/index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(cached=>{
      const network=fetch(req)
        .then(res=>{
          if(res.ok){
            const copy=res.clone();
            caches.open(CACHE_NAME).then(cache=>cache.put(req,copy));
          }
          return res;
        })
        .catch(()=>cached);
      return cached || network;
    })
  );
});
