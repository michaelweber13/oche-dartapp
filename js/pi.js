/* Verbindung zum Raspberry Pi, ohne Pi ohne Wirkung */
/* ---------- Raspberry Pi: gemeinsame Statistik, laufendes Spiel auf allen Geräten, Treffer der Pi-Kameras ----------
   Ohne Pi läuft die App genau wie vorher. Alles wird zuerst auf dem Gerät gespeichert und abgeglichen, sobald der Pi erreichbar ist. */
const pinFeld=(id,t)=>`<label>${t}<input id="${id}" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>`;
const piNet={st:store.get('pi',null),on:false,es:null,wait:2000,kam:null,live:null,mine:false,ack:0,busy:false,asked:{},offen:[],sperr:0,zur:{n:0,t:0},tv:/\/tv\/?$/.test(location.pathname),watch:false,
  can(){return /^https?:$/.test(location.protocol)&&!/claude\.ai|claudeusercontent|github\.io/.test(location.hostname)&&!!window.PiSync},
  name(){const u=navigator.userAgent;return /iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?(/Mobile/.test(u)?'Android-Handy':'Android-Tablet'):/Windows/.test(u)?'Windows-Laptop':/Mac/.test(u)?'Mac':'Browser'},
  /* Zwei Fenster im selben Browser teilen sich den Speicher: die Fernseher-Ansicht speichert darum nichts, und kein Fenster dreht die Nummer der Buchungen zurück.
     Der Pi hält Buchungen mit alter Nummer für schon erledigt und verwirft sie. */
  save(){if(this.tv)return;const a=store.get('pi',null);if(a&&this.st&&a.dev===this.st.dev&&a.seq>this.st.seq)this.st.seq=a.seq;store.set('pi',this.st)},q(){return store.get('piq',[])},
  async post(p,b){const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch('/api/'+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),cache:'no-store',signal:c.signal});if(r.status===401)this.sperre();else if(r.ok)this.zu=false;if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}},
  /* --- Statistik --- */
  op(y,d){if(!this.st||this.tv||this.applying)return;const q=this.q();
    // die Uhrzeit als Nummer holt auch Geräte zurück, deren Nummer schon zu tief war; gezählt wird weiter ab der höchsten im Speicher
    const a=store.get('pi',null);this.st.seq=Math.max(Date.now(),(this.st.seq||0)+1,a&&a.dev===this.st.dev&&a.seq+1||0);this.save();const w=y==='wipe'||y==='heat0'||y==='deluser'||y==='delgame'||y==='delbusse'?{tok:this.tok}:{};this.tok=undefined;q.push({q:this.st.seq,y,...JSON.parse(JSON.stringify(d||{})),...w});store.set('piq',q);clearTimeout(this.ot);this.ot=setTimeout(()=>this.sync(),600);this.ui()},
  base(){store.set('piq',[]);const d=statsData();if(d.users.length||d.games.length)this.op('base',{d})},
  async first(){this.st={dev:uid()+uid(),srv:null,rev:0,seq:0};this.save();
    try{localStorage.setItem('oche.vorPi',JSON.stringify(statsData()))}catch(e){} // Sicherheitskopie von vor dem ersten Abgleich
    this.base()},
  async sync(){if(this.tv||!this.can()||!this.st||lauf.vor)return;if(this.busy){this.again=true;return}this.busy=true;this.again=false;
    try{const r=await this.post('sync',{dev:this.st.dev,name:this.name(),srv:this.st.srv,rev:this.st.rev,ops:this.q()});
      if(r.neu){this.st.srv=null;this.st.rev=0;this.save();this.base();this.again=true} // Pi neu aufgesetzt: eigenen Stand komplett schicken
      else{store.set('piq',this.q().filter(o=>o.q>r.ack));this.st.srv=r.srv;
        if(!r.state)this.st.rev=r.rev;else if(G&&!G.over||lauf.vor)this.late=true;else{this.apply(r.state);this.st.rev=r.rev;this.late=false}
        if(r.abgelehnt)note('Auf dem Pi ist eine PIN festgelegt. Die Statistik bleibt erhalten und ist auch hier wieder da.','Nicht gelöscht');
        this.st.pin=!!r.pin;this.st.t=Date.now();this.save();if(this.q().length)this.again=true}
      if(!this.es)this.connect()}
    catch(e){}finally{this.busy=false;this.ui()}
    if(this.again)setTimeout(()=>this.sync(),300)},
  apply(s){const S={...PiSync.empty(),...s,del:{}};this.applying=true;try{const q=this.q();for(const o of q)PiSync.applyOp(S,o);
      users=S.users;store.set('users',users);store.set('games',S.games.slice(0,1500));for(const k of['hist','heat','dbl','kasse','stats','gdel','heat0'])store.set(k,S[k]);
      cfg=PiSync.remap(cfg,S.alias);cfg.players=[...new Set(cfg.players)].filter(id=>noTrack(id)||users.some(u=>u.id===id));saveCfg();
      const t=store.get('tour',null);if(t)store.set('tour',PiSync.remap(t,S.alias));if(G)G=PiSync.remap(G,S.alias);recC=null}finally{this.applying=false}
    const sc=document.body.dataset.scr;if(sc==='stats')renderStats();else if(sc==='karriere')karriere.view();else if(sc!=='game'&&sc!=='tour'&&!['newU'].includes((document.activeElement||{}).id))renderHome()},
  /* --- Verbindung --- */
  async start(){if(this.tv){document.body.classList.add('disp','pitv');link.role='display';link.disp=true;this.tvIdle()}
    if(!this.can())return;if(!this.st&&!this.tv){try{const r=await fetch('/api/info',{cache:'no-store'});const j=await r.json();if(j.app!=='oche-pi')return}catch(e){return}await this.first()}
    this.connect();this.sync()},
  connect(){if(this.es||!this.can()||(!this.st&&!this.tv))return;clearTimeout(this.ct);let es;try{es=new EventSource('/api/events?dev='+(this.tv||this.watch?'tv':this.st.dev))}catch(e){return}this.es=es;this.puls=Date.now();const on=(t,f)=>es.addEventListener(t,e=>{if(this.es!==es)return;this.puls=Date.now();let d;try{d=JSON.parse(e.data)}catch(x){return}f(d)});
    on('hallo',d=>{this.on=true;if(this.offenWach&&!this.tv&&document.visibilityState==='visible')this.wach(true);this.zu=false;this.pulst=!!d.puls;if(this.st){this.st.pin=!!d.pin;this.save()}this.wait=2000;this.kam=d.kamera;this.temp=d.temp||null;this.kamUI();this.setLive(d.live);if(!this.tv&&!this.watch){if(G&&d.live&&d.live.gid===G.gid){if(d.live.dev!==this.st.dev){this.weg();this.ui();return}if(!this.mine){this.mine=true;this.gid=G.gid;this.ack=d.ev&&d.ev.length?d.ev[0].cs-1:d.cs}}if(!this.mine&&!G)this.ack=d.cs;if(G&&(this.mine||!G.over))this.send();for(const e of d.ev||[])this.wurf(e);if(d.srv!==this.st.srv||d.rev!==this.st.rev||this.q().length)this.sync()}this.ui()});
    on('puls',()=>{});on('pin',d=>{if(this.st){this.st.pin=!!d.pin;this.save();this.ui()}});on('rev',d=>{if(this.tv&&tv.modus==='pause')tv.holen();if(this.st&&!this.tv&&!this.watch&&d.rev!==this.st.rev)this.sync()});on('live',d=>this.setLive(d));on('kamera',d=>{this.kam=d;this.kamUI();this.ui()});on('temp',d=>{this.temp=d;this.ui()});on('wurf',d=>this.wurf(d));
    on('taken',()=>{if(this.mine)this.weg();this.ui()});
    es.onerror=()=>{es.close();if(this.es!==es)return;this.es=null;this.on=false;this.ui();this.zuPruefen();clearTimeout(this.ct);this.ct=setTimeout(()=>{if(document.visibilityState==='visible'||this.tv)this.connect()},this.wait);this.wait=Math.min(this.tv||this.mine?5000:60000,this.wait*1.6)}},
  /* Das iPhone kappt die Leitung im Hintergrund, ohne einen Fehler zu melden: das Spiel geht dann zum Pi, aber kein Treffer kommt zurück.
     Darum nach jedem Zurückkommen neu verbinden, und immer, wenn der regelmässige Puls des Pi ausbleibt. Verpasste Treffer schickt der Pi nach. */
  neu(){if(this.es){this.es.close();this.es=null}this.connect()},
  wache(){if(this.es&&this.pulst&&Date.now()-this.puls>11000&&(document.visibilityState==='visible'||this.tv)){this.on=false;this.ui();this.neu()}},
  weg(){this.mine=false;clearTimeout(botT);botT=null;G=null;hist=[];lauf.jetzt();lauf.fertig();closeMod();renderHome();show('home')}, // ein anderes Gerät zählt jetzt
  /* Energiesparmodus des Pi: geöffnet oder angetippt heisst wach. Blosses Neuverbinden nicht, sonst weckt ihn eine vergessene App immer wieder */
  offenWach:true,wachT:0,
  wach(j){if(!this.on||this.tv&&!j||!j&&!(this.kam&&this.kam.schlaf)&&Date.now()-this.wachT<30000)return;this.offenWach=false;this.wachT=Date.now();this.post('wach',{}).catch(()=>{this.wachT=0})},
  schlaeft(){return this.on&&!!this.kam&&!!this.kam.schlaf&&!this.kam.aus},
  schlafUI(){const h=this.schlaeft()&&!!G&&!G.over&&(this.tv||this.watch||this.mine),e=$('#piSchlaf');e.classList.toggle('hide',!h);if(h)e.querySelector('span').textContent=this.tv?'App am Handy antippen':'Zum Wecken antippen'},
  wakeUp(){this.wait=2000;this.offenWach=true;if(!this.st&&!this.tv){this.start();return}if(this.tv){if(!this.es)this.connect()}else this.neu();if(this.q().length||this.late)this.sync()},
  /* --- Passwort des Pi: angemeldet wird auf der Seite /anmelden, die der Pi ausliefert --- */
  sperre(){if(this.tv){location.reload();return}this.zu=true;this.on=false;this.ui()},
  async zuPruefen(){try{const j=await(await fetch('/api/info',{cache:'no-store'})).json();if(j.app==='oche-pi'&&j.frei===false)this.sperre()}catch(e){}},
  pwFeld:(id,t,a)=>`<label>${t}<input id="${id}" type="password" maxlength="100" autocomplete="${a}"></label>`,
  pwWeg(){if(this.on)return false;note(this.zu?'Dieses Gerät ist nicht mehr am Pi angemeldet. <a href="/anmelden">Jetzt anmelden</a>':'Das geht nur mit Verbindung zum Pi.','Pi nicht erreichbar');return true},
  freiMenu(){if(this.pwWeg())return;
    modal(`<h3>Gerät freigeben</h3><p>Am Fernseher oder am Handy eines Gastes die Adresse des Pi öffnen. Dort steht ein Code mit vier Ziffern.</p><form id="pinF"><label>Code<input id="pinA" inputmode="numeric" maxlength="4" autocomplete="off"></label><p id="pinM" role="alert" style="color:#ff8080;min-height:24px;margin:4px 0"></p><div class="row"><button class="pri" type="submit" data-act="freiOk">Freigeben</button><button type="button" data-act="close">Abbrechen</button></div></form>`);$('#pinA').focus()},
  async freiOk(){const m=$('#pinM');try{const r=await this.post('freigeben',{code:$('#pinA').value.trim()});if(!r.ok){m.textContent=r.fehler;$('#pinA').select();return}note(`Angemeldet: ${esc(r.name||'Gerät')}. Die Anzeige dort wechselt gleich von selbst.`,'Freigegeben')}catch(e){m.textContent='Der Pi antwortet nicht.'}},
  pwMenu(){if(this.pwWeg())return;
    modal(`<h3>Pi-Passwort ändern</h3><p>Alle anderen Geräte müssen sich danach neu anmelden, auch der Fernseher und die Sicherung auf dem Laptop.</p><form id="pinF">${this.pwFeld('pinA','Bisheriges Passwort','current-password')}${this.pwFeld('pinN','Neues Passwort (mindestens 6 Zeichen)','new-password')}${this.pwFeld('pinW','Neues Passwort wiederholen','new-password')}<p id="pinM" role="alert" style="color:#ff8080;min-height:24px;margin:4px 0"></p><div class="row"><button class="pri" type="submit" data-act="pwOk">Speichern</button><button type="button" data-act="close">Abbrechen</button></div></form>`);$('#pinA').focus()},
  async pwOk(){const m=$('#pinM'),n=$('#pinN').value;if(n.length<6){m.textContent='Das Passwort braucht mindestens 6 Zeichen.';return}if(n!==$('#pinW').value){m.textContent='Die beiden neuen Passwörter sind verschieden.';return}
    try{const r=await this.post('passwort',{alt:$('#pinA').value,neu:n,name:this.name()});if(!r.ok){m.textContent=r.fehler;return}note('Das neue Passwort gilt ab sofort. Die anderen Geräte müssen sich neu anmelden.','Gespeichert')}catch(e){m.textContent='Der Pi antwortet nicht.'}},
  /* --- PIN fürs Löschen und Ersetzen --- */
  gesperrt(b){if(!this.st||!this.st.pin||this.tok)return false;this.pinFuer={...b.dataset};
    if(!this.on){note('Die Statistik ist mit einer PIN geschützt. Löschen und Ersetzen geht nur mit Verbindung zum Pi.','Pi nicht erreichbar');return true}
    modal(`<h3>PIN eingeben</h3><p>Nötig fürs Löschen und Ersetzen der Statistik.</p><form id="pinF">${pinFeld('pinA','PIN')}<p id="pinM" role="alert" style="color:#ff8080;min-height:24px;margin:4px 0"></p><div class="row"><button class="pri" type="submit" data-act="pinOk">Weiter</button><button type="button" data-act="close">Abbrechen</button></div></form>`);$('#pinA').focus();return true},
  async pinOk(){const m=$('#pinM');try{const r=await this.post('pin',{pin:$('#pinA').value.trim()});if(!r.ok){m.textContent=r.fehler;$('#pinA').select();return}
      this.tok=r.tok;const b=document.createElement('button');Object.assign(b.dataset,this.pinFuer);b.hidden=true;$('#modBox').append(b);b.click();this.tok=undefined}catch(e){m.textContent='Der Pi antwortet nicht.'}},
  pinMenu(){const an=this.st&&this.st.pin;
    modal(`<h3>PIN für die Statistik</h3><p>Mit PIN kann nur noch löschen oder ersetzen, wer sie kennt. Spielen, Ansehen und Abgleichen gehen weiter ohne.${an?'':' Merk sie dir gut.'}</p><form id="pinF">${an?pinFeld('pinA','Bisherige PIN'):''}${pinFeld('pinN','Neue PIN (4 bis 8 Ziffern)')}${pinFeld('pinW','Neue PIN wiederholen')}<p id="pinM" role="alert" style="color:#ff8080;min-height:24px;margin:4px 0"></p><div class="row"><button class="pri" type="submit" data-act="pinNeu">Speichern</button>${an?'<button type="button" data-act="pinAus">PIN ausschalten</button>':''}<button type="button" data-act="close">Abbrechen</button></div></form>`)},
  async pinNeu(aus){const m=$('#pinM'),n=aus?'':$('#pinN').value.trim();if(!aus&&!/^\d{4,8}$/.test(n)){m.textContent='Die PIN braucht 4 bis 8 Ziffern.';return}if(!aus&&n!==$('#pinW').value.trim()){m.textContent='Die beiden neuen PINs sind verschieden.';return}
    try{const r=await this.post('pin',{pin:$('#pinA')?$('#pinA').value.trim():'',neu:n});if(!r.ok){m.textContent=r.fehler;return}this.st.pin=r.pin;this.save();this.ui();note(`${r.pin?'Die PIN ist gespeichert und gilt für alle Geräte.':'Die PIN ist ausgeschaltet.'}`)}catch(e){m.textContent='Der Pi antwortet nicht.'}},
  /* --- laufendes Spiel --- */
  msgOf(){return JSON.parse(link.mkMsg())},
  async send(){if(this.tv||this.watch||!this.st||!this.can())return;
    if(!G&&!this.mine)return;if(G&&!G.gid)G.gid=uid();if(G&&this.asked[G.gid]==='nein')return;
    if(this.sending){this.dirty=true;return}this.sending=true;this.dirty=false;
    try{const m=this.msgOf(),run=!!(G&&!G.over);
      if(!G&&!m.tour){this.mine=false;await this.post('live',{dev:this.st.dev,end:true})}
      else{const gid=G?G.gid:'tour',r=await this.post('live',{dev:this.st.dev,name:this.name(),gid,run,ack:this.ack,m,h:hist.slice(-3),force:!!(G&&this.asked[gid]==='ja')});
        if(r.host){if(this.gid!==gid){this.gid=gid;this.ack=Math.max(this.ack,r.ack||0)}this.mine=true}
        else if(G&&G.gid===gid){if(this.mine&&this.gid===gid){this.mine=false;this.asked[gid]='nein'}else if($('#mod').classList.contains('hide')){modal(`<h3>Auf dem Pi läuft schon ein Spiel</h3><p>Gerät: ${esc(r.who||'anderes Gerät')}. Sollen Kameras und Fernseher zu diesem neuen Spiel wechseln?</p><div class="row"><button class="pri" data-act="piForce">Ja, wechseln</button><button data-act="piLocal">Nein, nur hier spielen</button></div>`)}}}
      this.on=true}
    catch(e){clearTimeout(this.nt);this.nt=setTimeout(()=>{if(G&&!G.over&&!this.zu)this.send()},2000)}finally{this.sending=false}
    if(this.dirty)setTimeout(()=>this.send(),40);this.ui()},
  setLive(d){this.live=d;if(d&&d.m)document.body.classList.remove('piidle');if(this.tv||this.watch){if(d&&d.m)link.msg(JSON.stringify(d.m));else{link.msg('{"t":"s","G":null}');this.tvIdle();if(this.watch)location.href='./'}}this.ui()},
  tvIdle(){show('game');document.body.classList.add('piidle');$('#gTitle').textContent='Bereit für ein Spiel';$('#gSub').textContent='Spiel am Handy oder Laptop starten, hier erscheint es von selbst.';if(this.tv){tv.leer();tv.holen()}},
  async take(){try{const r=await this.post('live/take',{dev:this.st.dev,name:this.name()});if(r.none||!r.m||!r.m.G){note('Das Spiel ist schon beendet.');return}
      if(r.m.tour)store.set('tour',r.m.tour);G=r.m.G;hist=r.h||[];this.mine=true;this.gid=r.gid;this.ack=r.ack;closeMod();show('game');render();if(G.legOver!=null)showLegEnd();for(const e of r.ev||[])this.wurf(e)}catch(e){this.ui()}},
  look(){this.watch=true;link.role='display';link.disp=true;document.body.classList.add('disp','piwatch');if(this.live&&this.live.m)link.msg(JSON.stringify(this.live.m))},
  /* --- Pi-Kameras --- */
  cam(){return this.on&&!!this.kam&&!this.kam.aus&&this.kam.ok>0&&!(G&&this.asked[G.gid]==='nein')&&!cam.live},
  wurf(e){if(this.tv||this.watch||!this.mine||!(e.cs>this.ack))return;this.ack=e.cs;if(!G||cam.live||this.kam&&this.kam.aus)return;
    if(e.t==='pulled'&&G.legOver!=null)G.zug=true;
    if(e.t==='dart'){legWeiter();if(G.over||G.legOver!=null)return;const p=G.P[G.cur];if(!G.bo&&p&&isBot(thrId(p)))return;
      const s=this.sperr-Date.now();if(s>0){this.cmd('undo',{k:1,id:e.id,n:Math.ceil(s/1000)});return} // kam noch während der Korrektur an
      const r=G.bo,i=G.cur;addDart({n:e.n,m:e.m,bp:e.bp,src:'cam',pid:e.id});if(e.robin&&!r&&G)this.hinweis(`Robin Hood! ${G.P[i].name}: Dart steckt im anderen, zählt als Miss`)}
    else if(e.t==='pulled'&&!this.korrigiert()&&!G.bo&&e.n>0&&G.legOver==null&&!G.over&&G.turn.length&&G.turn.length<3&&G.turn.some(d=>d.src==='cam')){const k0=G.turn.length,nm=G.P[G.cur].name;for(let k=3-k0;k>0;k--){const r=addDart({n:0,m:1,src:'auto'});if(r&&r.ended)break}
      // länger stehen lassen als sonst, damit man ihn noch antippen kann
      if(G&&G.hold){G.hold.t=Date.now()+7000;setTimeout(()=>{if(G&&G.hold&&Date.now()-G.hold.t>=HALT-100){G.hold=null;render()}},7050+HALT)}
      this.hinweis(`⚠ ${nm}: nur ${k0} von 3 Darts erkannt. Fehlt einer? Feld antippen`)}
    else if(e.t==='uebersehen'&&!this.korrigiert()&&!G.bo&&G.legOver==null&&!G.over&&!G.turn.length)this.hinweis(`⚠ Darts gesehen, aber keinen gezählt. Bitte für ${G.P[G.cur].name} von Hand eingeben`)
    this.send()},
  // Meldung über dem Spiel, auf allen Anzeigen, bis der nächste Dart kommt
  hinweis(t){if(!G||G.legOver!=null)return;G.msg=t;render()},
  /* Pi-Kameras von Hand aus- und einschalten. Gilt für alle Geräte, alles andere läuft weiter über den Pi. */
  kamAus(){return this.on&&!!this.kam&&!!this.kam.aus&&!cam.live},
  async kamSchalten(){if(this.online()){this.umschalten('wg');return}const an=!!(this.kam&&this.kam.aus),b=$('#kamBtn');b.disabled=true;try{const r=await this.post('kameras',{an});if(this.kam){this.kam.aus=r.aus;this.kamUI()}}catch(e){note('Der Pi antwortet nicht. Die Kameras sind unverändert.','Nicht geklappt')}finally{b.disabled=false;this.ui()}},
  /* Umschalter WG / Online: online gehören die Kameras Autodarts, gespielt wird dann auf play.autodarts.com. Gilt für alle Geräte. */
  online(){const m=this.on&&this.kam&&this.kam.modus;return !!m&&(m.m==='online'||m.soll==='online')},
  async umschalten(z,ok){const m=this.kam&&this.kam.modus,l=this.live;if(!m||m.wechsel)return;
    if(z===m.m&&!(z==='wg'&&(m.fehler||!this.kam.ok)))return; // nochmals WG hilft, wenn Autodarts die Kameras noch festhält
    if(z==='online'&&!ok&&l&&l.m&&l.m.G&&!l.m.G.over){modal(`<h3>Es läuft noch ein Spiel</h3><p>Auf „Online“ zählen die Kameras hier nicht mehr mit. Ihr könnt von Hand weiterspielen.</p><div class="row"><button class="pri" data-act="umOnline">Trotzdem umschalten</button><button data-act="close">Abbrechen</button></div>`);return}
    try{const r=await this.post('modus',{m:z});if(r.modus&&this.kam)this.kam.modus=r.modus;if(r.fehler)note(r.fehler,'Nicht umgeschaltet')}catch(e){note('Der Pi antwortet nicht. Die Kameras sind unverändert.','Nicht geklappt')}this.kamUI();this.ui()},
  umUI(){const x=$('#umBox'),m=this.on&&!this.tv&&!this.watch&&this.kam&&this.kam.modus;x.classList.toggle('hide',!m);if(!m)return;
    const F={fehlt:'Autodarts ist auf diesem Pi nicht installiert. Die Kameras bleiben bei der WG.',start:'Autodarts liess sich nicht starten. Die Kameras sind wieder bei der WG.',stumm:'Der Pi hat nicht umgeschaltet. Bitte nochmals versuchen.'};
    for(const b of $$('#umBox button')){const an=b.dataset.um===m.soll;b.classList.toggle('on',an);b.setAttribute('aria-pressed',an);b.disabled=m.wechsel}
    const t=m.wechsel?(m.soll==='online'?'Autodarts übernimmt die Kameras …':'Die Kameras kommen zurück zur WG …'):m.fehler?`<span class="red">${F[m.fehler]||'Das Umschalten hat nicht geklappt.'}</span>`
      :m.m==='online'?(m.ad==='aus'?'Autodarts startet noch oder antwortet nicht. ':m.ad==='offline'?'Autodarts läuft, ist aber nicht mit deinem Konto verbunden. ':m.ad?'Autodarts ist bereit. ':'Autodarts startet … ')+'<a href="https://play.autodarts.com" target="_blank" rel="noopener">play.autodarts.com öffnen</a>':'';
    const s=$('#umS');if(s.dataset.t!==t){s.dataset.t=t;s.innerHTML=t;s.classList.toggle('hide',!t);fitHome()}},
  // Tastenfeld zeigen, solange die Kameras aus sind, danach wieder wie vorher
  kamUI(){if(this.tv||this.watch)return;const a=!!(this.kam&&this.kam.aus),v=store.get('kamAus',null);if(a===!!v)return;
    if(a){store.set('kamAus',{inp:cfg.inp!==false});if(cfg.inp===false)setInp(true);if(G&&G.bo&&G.bo.auto&&!cam.live){G.bo.auto=false;boShow()}}
    else{store.set('kamAus',null);if(!v.inp&&cfg.inp!==false)setInp(false)}},
  cmd(c,x){if(c==='ended')this.sperr=0;if(!this.mine||!this.st||cam.live)return;this.post('cmd',{dev:this.st.dev,cmd:c,ack:this.ack,...x}).catch(()=>{})},
  /* Während einer Korrektur zählen die Kameras nicht mit: 5 s nach „Rückgängig“ und solange das Korrekturfenster offen ist.
     Danach nehmen sie die Scheibe so, wie sie dann aussieht. Ist die Aufnahme vorher komplett, geht es sofort weiter. */
  pause(s){this.sperr=Date.now()+s*1000;this.cmd('pause',{n:s})},
  zurueck(d){const s=5;this.sperr=Date.now()+s*1000;this.zur={n:this.zur.n+1,t:Date.now()};this.cmd('undo',{k:d&&d.src==='cam'?1:0,id:d&&d.pid||'',n:s})},
  // zurückgenommene Darts noch nicht neu eingegeben: gezogene Darts füllen die Aufnahme dann nicht mit Fehlwürfen auf
  korrigiert(){const z=this.zur;if(Date.now()-z.t>20000)z.n=0;return z.n>0||Date.now()<this.sperr},
  fenster(auf){if(auf){this.korrF=true;this.pause(60)}else if(this.korrF){this.korrF=false;this.pause(1)}},
  // Korrekturen melden, damit die Pi-Kameras daraus lernen
  korr(id,n,m){if(!n&&tgMode())n=-1;if(id||n>0)this.cmd('korr',{id:id||'',n,m:m||1})},
  lern(d){if(train.mute||!this.mine)return;if(this.zur.n){this.zur={n:this.zur.n-1,t:Date.now()};
      // Alles Zurückgenommene ist neu eingegeben: nicht die vollen 5 s abwarten, sonst geht der nächste Dart verloren
      if(!this.zur.n&&!this.korrF&&d.src!=='cam'&&this.sperr>Date.now()+1000)this.pause(1)}if(d.src==='cam'){this.offen=[];return}
    const i=this.offen.findIndex(o=>o.gid===G.gid&&o.cur===G.cur&&o.len===G.turn.length),o=i<0?null:this.offen.splice(i,1)[0];if(o){d.pid=o.id;this.korr(o.id,d.n,d.m)}else if(d.n&&!G.bo&&this.cam())this.korr('',d.n,d.m)},
  /* --- Anzeige --- */
  // Temperatur des Pi: s 0 = gut, 1 = wird warm (ab 75 °C), 2 = zu warm (ab 80 °C, der Pi bremst sich). Die Warnung bleibt bis zum Antippen oder bis er abgekühlt ist
  warmUI(){const t=this.on&&!this.tv&&!this.watch?this.temp:null,h=!!t&&t.s===2,e=$('#piWarm');if(!h)this.warmWeg=false;e.classList.toggle('hide',!h||!!this.warmWeg);if(h)$('#piWarmC').textContent=t.c+' °C'},
  // Zu dunkle Kameras: auf der Startseite als Text, im eigenen Spiel als Warnung. Ausgeblendet bleibt sie, bis eine weitere Kamera dunkel wird oder das Licht wieder gut war
  dunkle(){const k=this.kam;return this.on&&k&&!k.aus&&!k.schlaf&&!this.online()?(k.cams||[]).filter(c=>c.dunkel).map(c=>c.nr):[]},
  dunkelTxt(){const L=this.dunkle(),n=L.length;return!n?'':n>1&&n===this.kam.cams.length?'Alle Kameras zu dunkel':n>1?`Kameras ${L.slice(0,-1).join(', ')} und ${L[n-1]} zu dunkel`:`Kamera ${L[0]} zu dunkel`},
  dunkelUI(){const L=this.dunkle(),e=$('#piDunkel');if(!L.length)this.dunkelWeg=null;const h=!!L.length&&!!G&&!G.over&&this.mine&&!this.tv&&!this.watch&&!cam.live&&this.asked[G.gid]!=='nein'&&!(this.dunkelWeg&&L.every(n=>this.dunkelWeg.includes(n)))&&$('#piWarm').classList.contains('hide');
    e.classList.toggle('hide',!h);if(h)e.querySelector('b').textContent=this.dunkelTxt()+'.'},
  tempTxt(){const t=this.temp;return t?` · <span class="t${t.s}">${t.c} °C${['',', wird warm',', zu warm'][t.s]||''}</span>`:''},
  // Anteil der Darts, die die Pi-Kameras richtig gezählt haben, neben der Version
  quoteUI(){const q=this.on&&this.kam?this.kam.quote:null;$('#appQ').textContent=typeof q==='number'?` · ${q} % der Darts richtig erkannt`:''},
  ui(){this.quoteUI();const n=this.st&&!this.tv?this.q().length:0,k=this.kam,ks=!k?'':this.online()?'Kameras bei Autodarts':k.aus?'Kameras ausgeschaltet':k.schlaf?'Kameras im Energiesparmodus':!k.ok&&k.startet?'Kameras starten …':k.ok?`${k.ok} Kamera${k.ok===1?'':'s'} bereit`:k.cams&&k.cams.length?(k.cams.some(c=>c.scheibe&&!c.bestaetigt)?'Kameras: in den Einstellungen einrichten und die 20 antippen':'Kameras noch nicht bereit'):'keine Kamera';
    const e=$('#piSt');if(e){e.classList.toggle('hide',!this.st);e.innerHTML=this.on?`<b style="color:var(--green)">●</b> Pi verbunden${this.tempTxt()} · ${ks}${this.dunkle().length?` · <span class="dk">⚠ ${this.dunkelTxt()}</span>`:''}${n?' · gleicht ab …':' · Statistik aktuell'}`:this.zu?`<b class="red">●</b> Dieses Gerät ist nicht am Pi angemeldet. <a href="/anmelden">Anmelden</a>`:`<b class="mute">○</b> Pi nicht erreichbar. Alles läuft weiter${n?` und wird später abgeglichen (${n} offen)`:''}.`}
    const s=$('#piCam');if(s){const v=!!(G&&this.mine&&this.cam()),a=!!(G&&this.mine&&this.kamAus()),kb=$('#kamBtn'),z=v+'/'+a;s.classList.toggle('hide',!v&&!a);s.classList.toggle('aus',a);$('#piPull').classList.toggle('hide',!v);
      if(v||a){const on=this.online();s.textContent=on?'Kameras bei Autodarts, von Hand eingeben':a?'Kameras aus, von Hand eingeben':'📷 '+(k.msg||ks);kb.querySelector('span').textContent=on?'Auf WG umschalten':a?'Kameras einschalten':'Kameras ausschalten';kb.setAttribute('aria-label',on?'Kameras auf WG umschalten':a?'Kameras einschalten':'Kameras ausschalten')}kb.classList.toggle('hide',!v&&!a||typeof k.aus!=='boolean');kb.classList.toggle('aus',a);if(this.kz!==z){this.kz=z;fit(true)}}
    const b=$('#piLive');if(b){const l=this.live,g=l&&l.m&&l.m.G,ok=g&&!g.over&&!G&&!this.tv&&!this.watch;b.classList.toggle('hide',!ok);if(ok)b.innerHTML=`<div style="flex:1 1 160px"><b class="red">● LIVE</b> ${g.P.map(p=>esc(p.name)).join(' – ')}<br><small class="mute">${this.st&&l.dev===this.st.dev?'Dein laufendes Spiel':'gestartet auf: '+esc(l.name||'')}</small></div>${this.st&&l.dev===this.st.dev?'':'<button id="piLook">Zuschauen</button>'}<button class="pri" id="piTake">Hier weiterspielen</button>`}
    const sp=$('#statsPin');if(sp){sp.classList.toggle('hide',!this.st||!this.on);sp.textContent=this.st&&this.st.pin?'🔒 PIN ändern':'🔓 PIN festlegen'}
    $$('.piOnly').forEach(x=>x.classList.toggle('hide',!this.st));this.umUI();this.warmUI();this.dunkelUI();this.schlafUI()}};
for(const t of['pointerdown','keydown'])document.addEventListener(t,()=>piNet.wach(),true);$('#piSchlaf').onclick=()=>{piNet.wach(true)};

$('#piWarm').onclick=()=>{piNet.warmWeg=true;piNet.warmUI();piNet.dunkelUI()};$('#piDunkel').onclick=()=>{piNet.dunkelWeg=piNet.dunkle();piNet.dunkelUI()};$('#piFrei').onclick=()=>piNet.freiMenu();$('#piPw').onclick=()=>piNet.pwMenu();
$('#piLive').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.id==='piTake'?piNet.take():piNet.look()});$('#piExit').onclick=()=>{location.href='./'};$('#piPull').onclick=()=>piNet.cmd('pulled');$('#kamBtn').onclick=()=>{shClose();piNet.kamSchalten()};$('#umBox').addEventListener('click',e=>{const b=e.target.closest('[data-um]');if(b)piNet.umschalten(b.dataset.um)});
