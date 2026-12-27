const PAGE='polc-page-v3',IMG='polc-img-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(PAGE).then(c=>c.addAll(['./','icon.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('polc-')&&n!==PAGE&&n!==IMG).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 if(r.destination==='image'&&new URL(r.url).origin!==location.origin){
  e.respondWith(caches.open(IMG).then(async c=>{const hit=await c.match(r.url);if(hit)return hit;const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r.url,res.clone()).catch(()=>{});return res}));
 }else if(new URL(r.url).origin===location.origin){
  // friss oldal, ha van net; különben a mentett
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const copy=res.clone();caches.open(PAGE).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('./'))));
 }});
