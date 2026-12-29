/* Laufendes Spiel sichern: nach Neuladen im gleichen Tab geht es direkt weiter, nach einem Neustart der App über die Karte auf der Startseite. */
const lauf={t:null,mein:false,offen:null,
  // Anzeigen zeigen nur ein fremdes Spiel und dürfen hier nichts speichern
  aus(){return link.disp||piNet.tv||piNet.watch},
  // nach jeder Änderung aufrufen, geschrieben wird am Ende des laufenden Schritts
  merken(){if(!this.t)this.t=setTimeout(()=>this.jetzt(),0)},
  jetzt(){clearTimeout(this.t);this.t=null;if(this.aus())return;
    if(G&&!G.over){this.mein=true;this.offen=null;store.set('lauf',{t:Date.now(),G,h:hist.slice(-12),cam:cam.live||undefined});try{sessionStorage.setItem('oche.lauf','1')}catch(e){}}
    else if(this.mein)this.weg()},
  weg(){this.mein=false;this.offen=null;try{localStorage.removeItem('oche.lauf');sessionStorage.removeItem('oche.lauf')}catch(e){}},
  /* Spielende: Stand von vorher aufheben, damit „Letzten Dart zurück“ das Ergebnis wieder ganz aus der Statistik nimmt.
     Der Pi bekommt das Ergebnis erst, wenn das Ende-Fenster verlassen ist. Bis dahin wartet es im Speicher des Geräts. */
  vor:null,VK:['games','heat','dbl','stats','hist','kasse','tour','piq'],
  ende(){this.vor={s:this.VK.map(k=>[k,localStorage.getItem('oche.'+k)]),seq:piNet.st&&piNet.st.seq}},
  zurueck(){const v=this.vor;if(!v)return;this.vor=null;for(const[k,x]of v.s)if(x==null)localStorage.removeItem('oche.'+k);else localStorage.setItem('oche.'+k,x);
    if(piNet.st&&v.seq!=null){piNet.st.seq=v.seq;piNet.save()}recC=null},
  fertig(){if(!this.vor)return;this.vor=null;piNet.sync()},
  start(){if(this.aus())return;const L=store.get('lauf',null);if(!L||!L.G||!Array.isArray(L.G.P)||!L.G.cfg||!MODES[L.G.cfg.mode]||L.G.over)return;this.offen=L;
    let tab=false;try{tab=!!sessionStorage.getItem('oche.lauf')}catch(e){}if(tab)this.weiter();else this.ui()},
  weiter(){const L=this.offen;if(!L)return;this.offen=null;G=L.G;hist=L.h||[];G.hold=null;if(G.dend)G.dend+=Math.max(0,Date.now()-L.t); // die Uhr der Doppel-Challenge stand still
    const bo=G.bo;G.bo=null;show('game');render();if(G.legOver!=null)showLegEnd();else if(bo)bullOff(bo.dec);
    if(L.cam&&!cam.live&&!document.body.matches('.phone:not(.quer)'))cam.startLive()},
  // nicht fertig gespielt: wie „Beenden“, Würfe und Bussen zählen, das Spiel nicht
  verwerfen(){const L=this.offen;if(!L)return;const g=G;G=L.G;saveHeat();G=g;this.weg();this.ui()},
  ui(){const e=$('#laufBox'),L=this.offen;if(!e)return;e.classList.toggle('hide',!L);if(!L)return;const g=L.G,x=g.cfg.mode==='x01';
    e.innerHTML=`<div><b>Unterbrochenes Spiel</b><span>${esc(g.cfg.kar?'Karriere':x?String(g.cfg.start):MODES[g.cfg.mode])} · ${g.P.map(p=>esc(p.name)+(x||g.cfg.mode==='chaos'?' '+p.rem:SCORE_MODES.includes(g.cfg.mode)?' '+p.sc:'')).join(' – ')}</span><small class="mute">${when(L.t)}</small></div><div class="row"><button class="pri" data-lauf="weiter">Fortsetzen</button><button data-lauf="weg">Verwerfen</button></div>`}};
$('#laufBox').addEventListener('click',e=>{const b=e.target.closest('[data-lauf]');if(!b)return;if(b.dataset.lauf==='weiter')lauf.weiter();else ask('<h3>Unterbrochenes Spiel verwerfen?</h3><p>Der Spielstand lässt sich danach nicht mehr zurückholen.</p>','Verwerfen','laufWeg')});
window.addEventListener('pagehide',()=>{if(lauf.mein)lauf.jetzt()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&lauf.mein)lauf.jetzt()});
