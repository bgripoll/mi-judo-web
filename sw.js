const CACHE_PREFIX = "mi-judo-tecnicas-";
const CACHE_NAME = CACHE_PREFIX + "v2.2.1";
const APP_SHELL = ["./index.html","./styles.css","./app.js","./acceso-estudio.js","./catalogo.js","./acceso/index.html","./acceso/contrasena.html","./acceso/contrasena.js","./acceso/registro.html","./acceso/registro.js","./acceso/acceso.css","./acceso/cuentas.js","./acceso/login-supabase.js","./acceso/supabase-club.js","./acceso/entrada-supabase.js","./acceso/sincronizacion.js","./vendor/supabase-2.120.0.js","./admin/contenidos.js","./admin/panel.js","./admin/gestion.js","./admin/gestion-supabase.js","./manifest.webmanifest","./icon.svg","./logo-ju-goka.webp","./profesor/index.html","./profesor/profesor.css","./profesor/datos.js","./profesor/profesor.js"];
const recursos = new Set(APP_SHELL.map(path=>new URL(path,self.registration.scope).href));

self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));
});

self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key))
  )).then(()=>self.clients.claim()));
});

self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(!url.href.startsWith(self.registration.scope))return;
  if(request.mode==="navigate"){
    event.respondWith(fetch(request).catch(async()=>{
      const cache=await caches.open(CACHE_NAME);
      return await cache.match(request,{ignoreSearch:true}) || (url.origin+url.pathname===self.registration.scope ? await cache.match("./index.html") : undefined) || Response.error();
    }));
    return;
  }
  if(!recursos.has(url.href))return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>
    await cache.match(request) || fetch(request)
  ));
});
