/* Offline-Speicher. Bei jeder neuen Version die Nummer mit „node test/version.js 52“ überall gemeinsam erhöhen. */
const V='86',C='oche-v'+V,v=f=>f+'?v='+V;
const FILES=["./","index.html","fonts.css","manifest.webmanifest","icon-192.png","icon-512.png",
  ...["Barlow-400","Barlow-500","Barlow-600","BarlowCondensed-600","BarlowCondensed-700","BarlowCondensed-800"].map(f=>`fonts/${f}.woff2`),
  ...["app.css","voice/caller-en.mp3","voice/caller-de.mp3","lib/qrcode.js","lib/jsQR.js","lib/pisync.js",...["basis","spiel","boss","chaos","karriere","fernseher","anzeige","statistik","bilderkennung","kamera","verbindung","lauf","abzeichen","start","turnier","pi","daten","eingabe","wach","effekte","bedienung"].map(f=>`js/${f}.js`)].map(v)];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/^\/(api\/|anmelden|tv|kamera|start|ca\.crt|dart-zertifikat)/.test(u.pathname))return; // läuft nur mit Verbindung zum Pi
  if(u.pathname.includes('/video/'))return; // nur für Fernseher, wird in Stücken geladen
  const net=()=>fetch(e.request).then(res=>{if(res.ok){const c=res.clone();caches.open(C).then(x=>x.put(e.request,c))}return res});
  // Dateien mit Versionsnummer ändern sich nie: zuerst der Speicher, sonst könnten alte und neue Teile gemischt werden
  if(u.searchParams.has('v')){e.respondWith(caches.match(e.request).then(r=>r||net()));return}
  // alles andere zuerst aus dem Netz, damit Updates gleich ankommen
  e.respondWith(Promise.race([net(),new Promise((_,rej)=>setTimeout(rej,4000))]).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))))});
