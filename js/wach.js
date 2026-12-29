/* Fernseher wach halten: Die übliche Browser-Sperre gegen den Ruhemodus (wakeLock) gibt es nur über https.
   Über http://…/tv läuft darum hinter der Anzeige ein stummes Video, dann gilt sie für den Fernseher als laufender Film.
   Samsung startet sonst nach 2 Minuten ohne Tastendruck einen Bildschirmschoner (schwarzes Bild, nur der Zeiger bleibt).
   Das Video ist 30 Minuten lang, damit es im Spiel kaum neu beginnt. Es muss den ganzen Bildschirm füllen, denn zu kleine stumme Videos zählen für Chrome nicht. Verdeckt sein darf es.
   Passiert 30 Minuten lang nichts, stoppt es und die Einstellung des Fernsehers gilt wieder. */
const wach={v:null,alt:'',bis:Date.now()+18e5,tick:Date.now(),PAUSE:18e5,pos:-1,taste:0,mz:0,mk:'',
  soll(){return document.body.classList.contains('disp')&&!wake.lock&&Date.now()<this.bis&&document.visibilityState!=='hidden'},
  regt(){this.bis=Date.now()+this.PAUSE;this.takt()},
  // neue Nachricht vom Zählgerät: nur ein geänderter Stand zählt, nicht das erneute Schicken nach einem Verbindungsabbruch
  stand(G,t){const s=JSON.stringify([G||0,t||0]);if(s!==this.alt){this.alt=s;this.regt()}},
  takt(){const n=Date.now();if(n-this.tick>6e4)this.bis=n+this.PAUSE;this.tick=n; // der Fernseher hat geschlafen und ist wieder an
    if(!this.soll()){if(this.v&&!this.v.paused)this.v.pause();this.hinweis(false);return}
    if(!this.v)this.baue();
    if(!this.v.paused){const c=this.v.currentTime;if(c===this.pos&&n-this.pz>9000){this.pos=-1;this.melde('hängt');this.v.load()}else{if(c!==this.pos){this.pos=c;this.pz=n;this.hinweis(false)}return}}
    try{const p=this.v.play();if(p&&p.then)p.then(()=>this.hinweis(false),e=>this.hinweis(!!e&&e.name==='NotAllowedError'))}catch(e){}},
  /* Protokoll für die Fehlersuche, nur am Pi (http://<Pi>/api/tv): Gerät, Zustand des Videos und wann eine Taste nötig war */
  melde(was){if(!piNet.tv)return;const v=this.v,n=Date.now();piNet.post('tv',{was,ua:navigator.userAgent,ver:($('#appVer')||{}).textContent,spiel:!!(G&&!G.over),video:!v?'aus':v.error?'Fehler '+v.error.code:v.paused?'pausiert':'läuft',pos:v?Math.round(v.currentTime):0,bild:v?v.videoWidth:0,sicht:document.visibilityState,seitTaste:this.taste?Math.round((n-this.taste)/1000):null}).catch(()=>{})},
  bericht(){const v=this.v,k=(v&&!v.paused)+document.visibilityState,n=Date.now();if(k!==this.mk||n-this.mz>6e4){this.mk=k;this.mz=n;this.melde('Stand')}},
  baue(){const v=this.v=document.createElement('video');v.id='wachV';v.muted=v.loop=v.playsInline=true;for(const a of['muted','loop','playsinline','webkit-playsinline'])v.setAttribute(a,'');v.setAttribute('aria-hidden','true');v.tabIndex=-1;
    for(const[f,t]of[['mp4','video/mp4'],['webm','video/webm']]){const s=document.createElement('source');s.src='video/wach.'+f;s.type=t;v.append(s)}
    v.addEventListener('ended',()=>this.takt());document.body.prepend(v)},
  // manche Fernseher starten Videos erst nach einem Tastendruck
  hinweis(an){let e=document.getElementById('wachH');if(!an){if(e)e.remove();return}if(e)return;e=document.createElement('div');e.id='wachH';e.textContent='Einmal OK auf der Fernbedienung drücken, damit der Fernseher an bleibt';document.body.append(e)}};
setInterval(()=>{const l=Date.now()-wach.tick;if(l>15000)wach.melde('Seite stand '+Math.round(l/1000)+' s still');wach.takt();wach.bericht()},5000);setTimeout(()=>wach.takt(),1500);
for(const t of['keydown','click','touchend'])document.addEventListener(t,()=>{if(document.body.classList.contains('disp')){wach.melde('Taste');wach.taste=Date.now();wach.regt()}},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wach.regt()});
