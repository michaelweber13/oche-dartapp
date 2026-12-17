const C='oche-v43';
const FILES=["./", "lib/qrcode.js", "lib/jsQR.js", "index.html", "fonts.css", "manifest.webmanifest", "icon-192.png", "icon-512.png", "voice/caller-en.mp3", "fonts/Barlow-400.woff2", "fonts/Barlow-500.woff2", "fonts/Barlow-600.woff2", "fonts/BarlowCondensed-600.woff2", "fonts/BarlowCondensed-700.woff2", "fonts/BarlowCondensed-800.woff2"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // network first (so updates arrive right away), cache as offline fallback
  e.respondWith(Promise.race([fetch(e.request).then(res=>{if(res.ok){const c=res.clone();caches.open(C).then(x=>x.put(e.request,c))}return res}),
    new Promise((_,rej)=>setTimeout(rej,4000))]).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))))});
