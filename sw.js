// Legt die App auf dem Handy ab, damit sie ohne Netz startet.
const C='reise-v14',F=['./','index.html','app.js?v=14','booking.js?v=14','listen.js?v=14','vorschlaege.js?v=14','config.js','supabase.js','manifest.webmanifest','loewe-180.png','loewe-192.jpg','loewe-512.jpg','figtree.woff2','kapstadt.jpg','swellendam.jpg','plett.jpg','addo.jpg','oudtshoorn.jpg','weinland.jpg','v-robben.jpg','v-bloukrans.jpg','v-bokaap.jpg','v-bontebok.jpg','v-kirstenbosch.jpg','v-robberg.jpg','v-campsbay.jpg','v-kap.jpg','v-lionshead.jpg','v-tafelberg.jpg','v-waterfront.jpg','v-chapmans.jpg','v-delfine.jpg','v-marloth.jpg','v-dehoop.jpg','v-keurbooms.jpg','v-knysna.jpg','v-monkeyland.jpg','v-drostdy.jpg','v-boulders.jpg','v-tsitsikamma.jpg','v-hugenotten.jpg','v-stellenbosch.jpg','v-safari.jpg','v-agulhas.jpg','v-zuurberg.jpg','v-federpalast.jpg','v-cango.jpg','v-babylonstoren.jpg','v-montrochelle.jpg','v-winetram.jpg','v-ranger.jpg','v-hermanus.jpg','v-jbay.jpg','v-nacht.jpg','v-erdmaennchen.jpg','v-strausse.jpg','v-bettysbay.jpg','v-swartberg.jpg','v-route62.jpg','v-wilderness.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('reise-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
 // Lesemodul: groß und unveränderlich, bleibt über Updates hinweg gespeichert
 if(u.pathname.includes('/lesen/')){e.respondWith((async()=>{const c=await caches.open('lesen-1'),o=await c.match(e.request);if(o)return o;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r})());return}
 e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
  if(!old)return net;
  e.waitUntil(net.catch(()=>{}));
  return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(r=>setTimeout(()=>r(old),2500))])})())});
