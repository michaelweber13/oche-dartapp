/* Fernseher wach halten: Die übliche Browser-Sperre gegen den Ruhemodus (wakeLock) gibt es nur über https.
   Über http://…/tv läuft darum hinter der Anzeige ein stummes Video, dann gilt sie für den Fernseher als laufender Film.
   Samsung startet sonst nach 2 Minuten ohne Tastendruck einen Bildschirmschoner (schwarzes Bild, nur der Zeiger bleibt).
   Das Video muss den ganzen Bildschirm füllen, denn zu kleine stumme Videos zählen für Chrome nicht. Verdeckt sein darf es.
   Passiert 30 Minuten lang nichts, stoppt es und die Einstellung des Fernsehers gilt wieder. */
const wach={v:null,alt:'',bis:Date.now()+18e5,tick:Date.now(),PAUSE:18e5,pos:-1,taste:0,mz:0,mk:'',
  soll(){return document.body.classList.contains('disp')&&!wake.lock&&Date.now()<this.bis&&document.visibilityState!=='hidden'},
  regt(){this.bis=Date.now()+this.PAUSE;this.takt()},
  // neue Nachricht vom Zählgerät: nur ein geänderter Stand zählt, nicht das erneute Schicken nach einem Verbindungsabbruch
  stand(G,t){const s=JSON.stringify([G||0,t||0]);if(s!==this.alt){this.alt=s;this.regt()}},
  /* Der Samsung-Browser spielt Videos mit dem Abspieler des Fernsehers. Der holt die Datei selbst, ohne Anmeldung, und mag nicht jede Fassung.
     Darum der Reihe nach probieren, bis eine läuft: schwarz mit 1 Bild/s (30 Min.), normaler Film (1 Min.), derselbe Film über die Seite selbst geladen (MSE). */
  ARTEN:['schwarz','film','mse'],art:Math.max(0,['schwarz','film','mse'].indexOf(store.get('wachArt',''))),lief:0,
  takt(){const n=Date.now();if(n-this.tick>6e4)this.bis=n+this.PAUSE;this.tick=n; // der Fernseher hat geschlafen und ist wieder an
    if(!this.soll()){if(this.v&&!this.v.paused)this.v.pause();this.pos=-1;this.hinweis(false);return}
    if(!this.v)this.baue();const v=this.v;
    if(!v.paused||v.error){const c=v.currentTime;
      if(!v.error&&c!==this.pos){if(this.pos>=0&&c>0&&++this.lief===2){store.set('wachArt',this.ARTEN[this.art]);this.melde('Video läuft')}this.pos=c;this.pz=n;this.hinweis(false);return}
      if(!v.error&&n-this.pz<14000)return;
      this.melde(v.error?'Fehler':'hängt');this.art=(this.art+1)%this.ARTEN.length;this.lade()}
    this.spiele()},
  spiele(){try{const p=this.v.play();if(p&&p.then)p.then(()=>this.hinweis(false),e=>this.hinweis(!!e&&e.name==='NotAllowedError'))}catch(e){}},
  /* Protokoll für die Fehlersuche, nur am Pi (http://<Pi>/api/tv): Gerät, Zustand des Videos und wann eine Taste nötig war */
  melde(was){if(!piNet.tv)return;const v=this.v,n=Date.now();piNet.post('tv',{was,ua:navigator.userAgent,ver:($('#appVer')||{}).textContent,spiel:!!(G&&!G.over),video:!v?'aus':`${this.ARTEN[this.art]} ${v.error?'Fehler '+v.error.code+' '+(v.error.message||''):v.paused?'pausiert':v.readyState>2?'läuft':'wartet'} (bereit ${v.readyState}, Netz ${v.networkState})`,pos:v?Math.round(v.currentTime):0,bild:v?v.videoWidth:0,sicht:document.visibilityState,seitTaste:this.taste?Math.round((n-this.taste)/1000):null}).catch(()=>{})},
  bericht(){const v=this.v,k=(v&&!v.paused)+document.visibilityState,n=Date.now();if(k!==this.mk||n-this.mz>6e4){this.mk=k;this.mz=n;this.melde('Stand')}},
  baue(){const v=this.v=document.createElement('video');v.id='wachV';v.muted=v.loop=v.playsInline=true;for(const a of['muted','loop','playsinline','webkit-playsinline'])v.setAttribute(a,'');v.setAttribute('aria-hidden','true');v.tabIndex=-1;
    v.addEventListener('ended',()=>this.takt());document.body.prepend(v);this.lade()},
  lade(){const v=this.v,a=this.ARTEN[this.art];this.pos=-1;this.lief=0;this.pz=Date.now();if(this.url){URL.revokeObjectURL(this.url);this.url=''}
    if(a==='mse'&&window.MediaSource){const m=new MediaSource();this.url=URL.createObjectURL(m);
      m.addEventListener('sourceopen',async()=>{try{const b=m.addSourceBuffer('video/mp4; codecs="avc1.4d401f"'),d=await(await fetch('video/wach3.mp4')).arrayBuffer();b.addEventListener('updateend',()=>{if(m.readyState==='open')m.endOfStream()},{once:true});b.appendBuffer(d)}catch(e){this.melde('MSE '+e.name)}},{once:true});v.src=this.url}
    else v.src=a==='schwarz'?'video/wach.mp4':'video/wach2.mp4';
    v.load()},
  // manche Fernseher starten Videos erst nach einem Tastendruck
  hinweis(an){let e=document.getElementById('wachH');if(!an){if(e)e.remove();return}if(e)return;e=document.createElement('div');e.id='wachH';e.textContent='Einmal OK auf der Fernbedienung drücken, damit der Fernseher an bleibt';document.body.append(e)}};
setInterval(()=>{const l=Date.now()-wach.tick;if(l>15000)wach.melde('Seite stand '+Math.round(l/1000)+' s still');wach.takt();wach.bericht()},5000);setTimeout(()=>wach.takt(),1500);
for(const t of['keydown','click','touchend'])document.addEventListener(t,()=>{if(document.body.classList.contains('disp')){wach.melde('Taste');wach.taste=Date.now();wach.regt()}},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wach.regt()});
