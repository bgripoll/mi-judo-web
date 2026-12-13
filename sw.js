const CACHE_PREFIX = "mi-judo-tecnicas-";
const CACHE_NAME = CACHE_PREFIX + "v2.31.6";
const publicos = ["./styles.css?v=2.31.6","./icon.svg","./logo-ju-goka.webp","./manifest.webmanifest"];
const recursos = new Set(publicos.map(ruta=>new URL(ruta,self.registration.scope).href));

self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(publicos)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key))
  )).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
  const solicitud=event.request;
  if(solicitud.method!=="GET"||!solicitud.url.startsWith(self.registration.scope))return;
  if(solicitud.mode==="navigate"){
    event.respondWith(fetch(solicitud,{cache:"no-store"}));
    return;
  }
  if(recursos.has(solicitud.url)){
    event.respondWith(caches.open(CACHE_NAME).then(async cache=>await cache.match(solicitud)||fetch(solicitud)));
  }
});
