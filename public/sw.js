/* 지하철이나 지하 매장처럼 연결이 끊겨도 일정·패스·경비가 열리도록, 받은 파일을 보관해 둔다. 연결되면 항상 새 파일이 먼저다. */
const C="bpass-v3";
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(["./","css/site.css","fonts/wanted.css","vendor/leaflet.js","vendor/lenis.min.js","js/kakao-map.js","js/config.js","js/text-trip.js"])))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||/^\/(api|auth|payment)\//.test(u.pathname))return;
 const home=new URL("./",location).pathname,key=e.request.mode==="navigate"&&(u.pathname===home||u.pathname===home+"index.html")?"./":u.pathname;
 e.respondWith(fetch(e.request,e.request.mode==="navigate"?{cache:"no-cache"}:undefined).then(r=>{if(r.ok&&r.status===200){const k=r.clone();caches.open(C).then(c=>c.put(key,k))}return r}).catch(()=>caches.match(key).then(r=>r||Response.error())))});
