// Legt die App auf dem Handy ab, damit sie ohne Netz startet.
const C='reise-v2',F=['./','index.html','app.js','booking.js','config.js','supabase.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','figtree.woff2','kapstadt.jpg','swellendam.jpg','plett.jpg','addo.jpg','oudtshoorn.jpg','weinland.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('reise-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
 e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
  if(!old)return net;
  e.waitUntil(net.catch(()=>{}));
  return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(r=>setTimeout(()=>r(old),2500))])})())});
