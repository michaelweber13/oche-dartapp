/* Seiten wechseln, Geräte abgleichen, Import und Export */
$('#go').onclick=()=>{if(cfg.mode==='karriere'){karriere.start();return}if(!cfg.players.length)return;if(lauf.offen){ask('<h3>Neues Spiel starten?</h3><p>Das unterbrochene Spiel wird dabei verworfen.</p>','Neues Spiel','laufNeu');return}newGame();show('game')};
$('#pairPhone').onclick=()=>{link.startPhone()};
$('#syncBtn').onclick=()=>{sync.open()};
$('#beDisplay').onclick=()=>{link.startDisplay()};
$('#heatUser').onchange=renderHeat;
$('#stSel').onchange=()=>{const b=$(`#stats [data-st="${$('#stSel').value}"]`);if(b)b.click()};
$$('#stats [data-st]').forEach(b=>b.onclick=()=>{$('#stSel').value=b.dataset.st;$$('#stats [data-st]').forEach(x=>x.classList.toggle('on',x===b));$$('#stats .spane').forEach(x=>x.classList.toggle('hide',x.id!=='st-'+b.dataset.st))});
$('#openStats').onclick=()=>{renderStats();show('stats')};
$('#modeSel').onchange=e=>{cfg.mode=e.target.value;saveCfg();renderHome()};
const shClose=()=>$$('.sheet').forEach(x=>x.classList.add('hide'));let shFrom=null;
$$('[data-sh]').forEach(b=>b.addEventListener('click',()=>{shFrom=b;const x=$('#'+b.dataset.sh);x.classList.remove('hide');x.querySelector('[data-shx]').focus()}));
const shDone=()=>{shClose();if(shFrom)shFrom.focus();shFrom=null};
$$('.sheet').forEach(x=>x.addEventListener('click',e=>{if(e.target===x||e.target.closest('[data-shx]'))shDone()}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#mod').classList.contains('hide')&&$$('.sheet:not(.hide)').length)shDone()});
$('#openSet').onclick=()=>show('settings');$('#setBack').onclick=()=>{renderHome();show('home')};
$('#statsBack').onclick=()=>{renderHome();show('home')};
function statsData(){return{app:'wg169-stats',v:1,created:new Date().toISOString(),users,stats:store.get('stats',{}),games:gamesLog(),hist:store.get('hist',[]),heat:store.get('heat',{}),kasse:kasseGet(),dbl:store.get('dbl',{}),gdel:store.get('gdel',{}),heat0:store.get('heat0',0)}}
/* ---------- Device sync: short code, then the data goes directly device to device ---------- */
const sync={ws:null,pc:null,dc:null,buf:'',sent:false,got:false,relay:null,parts:null,
  ui(h){const e=$('#syncSt');if(e)e.innerHTML=h},
  open(){if(!link.ok())return link.nope();
    this.stop();modal(`<h3>Daten synchronisieren</h3><p>Gleicht Spiele, Spieler, Bussen-Kasse und Heatmap zwischen zwei Geräten ab. Danach haben beide denselben Stand, die ELO wird aus allen Spielen neu berechnet. Beide Geräte im selben WLAN.</p>
      <div class="lab" style="margin-top:6px">Gerät A: diese Zahl auf dem anderen Gerät eingeben</div><div id="syncCode" class="tvcode"><span class="mute">Code wird erstellt …</span></div>
      <div class="lab">Gerät B: Zahl vom anderen Gerät eingeben</div><div class="row" style="flex-wrap:nowrap"><input id="syncIn" inputmode="numeric" maxlength="4" placeholder="z. B. 4821" style="font:700 28px 'Barlow Condensed',sans-serif;letter-spacing:.2em;text-align:center;max-width:180px"><button class="pri" data-act="syncgo">Verbinden</button></div>
      <div id="syncSt" class="mute"></div><small id="syncDbg" class="mute" style="font-size:11px;opacity:.7"></small>
      <p class="mute" style="font-size:13px">Nur auf einem der beiden Geräte die Zahl eingeben. Beide Fenster offen lassen, bis „Fertig“ erscheint.</p>
      <details id="syncQrD"><summary>Ohne Internet: per QR-Code (beide Geräte mit Kamera)</summary><div style="display:grid;gap:8px;padding-top:8px"><div class="row"><button data-act="syncqra">Gerät A: QR-Code zeigen</button><button data-act="syncqrb">Gerät B: QR-Code scannen</button></div><div id="syncQr" style="justify-self:center"></div><div id="scanBox"></div></div></details>
      <div class="row"><button data-act="syncstop">Schliessen</button></div>`);this.host()},
  // two separate signalling sockets: hosting (own code) stays alive while joining another device
  sig(id,on,k){const old=this[k];if(old){old.onclose=null;try{old.close()}catch(e){}}let ws;try{ws=new WebSocket(link.sigUrl(id))}catch(e){on({type:'ERROR'});return}this[k]=ws;
    ws.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.type!=='HEARTBEAT')this.dbg(k+':'+m.type);on(m)}catch(x){}};ws.onerror=()=>{this.dbg(k+':ws-error');on({type:'ERROR'})};
    ws.onclose=()=>{if(this[k]===ws){this.dbg(k+':closed');if(k==='hws'&&this.code&&$('#syncCode'))setTimeout(()=>{if(this[k]===ws&&$('#syncCode'))this.host(0,this.code)},1500)}};
    const hb=setInterval(()=>{if(ws.readyState>1)return clearInterval(hb);try{ws.readyState===1&&ws.send('{"type":"HEARTBEAT"}')}catch(e){}},15000)},
  ssend(o,ws){ws=ws||this.rws||this.hws||this.jws;if(o.payload)o.payload=link.pj(o.type,o.payload);try{ws&&ws.readyState===1&&ws.send(JSON.stringify(o))}catch(e){}},
  dbg(t){this.lg=(this.lg||[]).concat(new Date().toLocaleTimeString('de-DE')+' '+t).slice(-6);const e=$('#syncDbg');if(e)e.textContent=this.lg.join(' · ')},
  newPc(lan){try{this.pc&&this.pc.close()}catch(e){}const pc=new RTCPeerConnection({iceServers:lan?[]:STUN});this.pc=pc;
    pc.onconnectionstatechange=()=>{if(this.pc===pc)this.dbg('ice:'+pc.connectionState);if(this.pc===pc&&pc.connectionState==='failed'&&!this.relay&&!this.got)this.ui('<span class="red">Direkte Verbindung im WLAN nicht möglich.</span> Versuche Ersatzweg …')};return pc},
  bind(dc){this.dc=dc;this.buf='';this.sent=false;this.got=false;dc.onopen=()=>{if(this.relay)return;clearTimeout(this.rt);this.ui('Verbunden. Daten werden ausgetauscht …');this.push()};
    dc.onmessage=e=>{const m=e.data;if(m==='§END'){this.recv(this.buf);this.buf=''}else if(m==='§OK'){this.sent=true;this.done()}else this.buf+=m}},
  relayPush(){const t=JSON.stringify(statsData()),N=8000,n=Math.ceil(t.length/N)||1;const to=this.relay;for(let i=0;i<n;i++)setTimeout(()=>this.ssend({type:'CANDIDATE',dst:to,payload:{sy:'d',i,n,c:t.slice(i*N,(i+1)*N)}}),i*120)},
  relayMsg(m){const y=m.payload;
    if(y.sy==='start'){if(this.relay)return;this.relay=m.src;this.ui('Direkte WLAN-Verbindung klappt nicht, nutze den Ersatzweg über den Kopplungs-Server …');this.relayPush();return}
    if(y.sy==='ok'){this.sent=true;this.done();return}
    if(y.sy==='d'){if(!this.relay)this.relay=m.src;if(!this.parts||this.parts.length!==y.n)this.parts=Array(y.n).fill(null);this.parts[y.i]=y.c;
      const k=this.parts.filter(x=>x!=null).length;this.ui(`Daten empfangen … ${Math.round(k/y.n*100)} %`);if(k===y.n){const t=this.parts.join('');this.parts=null;this.recv(t)}}},
  push(){const t=JSON.stringify(statsData()),N=60000;for(let i=0;i<t.length;i+=N)this.dc.send(t.slice(i,i+N));this.dc.send('§END')},
  host(tries=0,keep){const code=keep||String(1000+Math.floor(Math.random()*9000));
    this.sig('wg169sync-'+code,async m=>{
      if(m.type==='OPEN'){this.code=code;const e=$('#syncCode');if(e)e.innerHTML=`<span class="tvc">${code}</span>`;return}
      if(m.type==='ID-TAKEN'){if(keep&&tries<4)setTimeout(()=>this.host(tries+1,keep),3000);else if(tries<5)this.host(tries+1);return}
      if(m.type==='ERROR'){const e=$('#syncCode');if(e)e.innerHTML='<span class="mute">Kein Code möglich (kein Internet?).</span>';return}
      if(m.type==='CANDIDATE'&&m.payload&&m.payload.sy){this.relayMsg(m);return}
      if(m.type==='OFFER'&&m.payload&&m.payload.sdp){if(this.got||(this.dc&&this.dc.readyState==='open'))return;this.peer=m.src;this.rws=this.hws;clearTimeout(this.tm);clearTimeout(this.rt);const pc=this.newPc();pc.ondatachannel=e=>this.bind(e.channel);await pc.setRemoteDescription(m.payload.sdp);await pc.setLocalDescription(await pc.createAnswer());await link.gathered(pc);
        this.ssend({type:'ANSWER',dst:m.src,payload:{sdp:{type:'answer',sdp:pc.localDescription.sdp}}},this.hws);this.ui('Verbinde …')}},'hws')},
  join(code){code=String(code||'').replace(/\D/g,'');if(code.length!==4){this.ui('<span class="red">Bitte die 4-stellige Zahl eingeben.</span>');return}
    this.ui('Suche das andere Gerät …');if(code===this.code){this.ui('<span class="red">Das ist die Zahl von diesem Gerät.</span> Bitte die Zahl vom anderen Gerät eingeben.');return}
    this.sig('wg169syncp-'+Math.random().toString(36).slice(2,10),async m=>{
      if(m.type==='CANDIDATE'&&m.payload&&m.payload.sy){this.relayMsg(m);return}
      if(m.type==='EXPIRE'){if(!this.answered)this.ui(`<span class="red">Gerät mit der Zahl ${code} ist gerade nicht erreichbar.</span> Dort das Fenster „Daten synchronisieren“ offen lassen und die App im Vordergrund halten, dann nochmal „Verbinden“.`);return}
      if(m.type==='OPEN'){const pc=this.newPc(),host='wg169sync-'+code;this.peer=host;this.rws=this.jws;this.answered=false;this.bind(pc.createDataChannel('sync'));await pc.setLocalDescription(await pc.createOffer());await link.gathered(pc);
        this.ssend({type:'OFFER',dst:host,payload:{sdp:{type:'offer',sdp:pc.localDescription.sdp}}},this.jws);
        this.tm=setTimeout(()=>{if(!this.answered)this.ui('<span class="red">Kein Gerät mit diesem Code gefunden.</span> Ist auf dem anderen Gerät „Daten synchronisieren“ noch offen und die Zahl richtig?')},15000);return}
      if(m.type==='ANSWER'&&m.payload&&this.pc){this.answered=true;clearTimeout(this.tm);await this.pc.setRemoteDescription(m.payload.sdp);this.ui('Verbinde …');
        this.rt=setTimeout(()=>{if((!this.dc||this.dc.readyState!=='open')&&!this.got){this.ui('Direkte WLAN-Verbindung klappt nicht, nutze den Ersatzweg über den Kopplungs-Server …');this.relay=this.peer;this.ssend({type:'CANDIDATE',dst:this.peer,payload:{sy:'start'}});this.relayPush()}},8000)}
      if(m.type==='ERROR')this.ui('<span class="red">Server nicht erreichbar (kein Internet?).</span>')},'jws')},
  recv(txt){let d;try{d=JSON.parse(txt)}catch(e){this.ui('<span class="red">Daten unvollständig, bitte nochmal.</span>');return}
    const r=syncMerge(d);this.got=r;if(this.relay)this.ssend({type:'CANDIDATE',dst:this.relay,payload:{sy:'ok'}});else try{this.dc.send('§OK')}catch(e){}this.done()},
  done(){if(!this.sent||!this.got)return;const r=this.got;
    this.ui(!r.games&&!r.users&&!r.fines?'<b style="color:var(--green)">✓ Fertig.</b> Alles war schon auf dem gleichen Stand.':`<b style="color:var(--green)">✓ Fertig.</b> ${r.games} neue Spiele, ${r.users} neue Spieler${r.same?`, ${r.same} Spieler per Name zusammengeführt`:''}, ${r.fines} Kassen-Buchungen übernommen. Beide Geräte haben jetzt denselben Stand.`);
    renderHome();if(!$('#stats').classList.contains('hide'))renderStats();this.st2=setTimeout(()=>this.stop(),800)},
  qrA(){link.stopScan();const pc=this.newPc(true);this.bind(pc.createDataChannel('sync'));(async()=>{await pc.setLocalDescription(await pc.createOffer());await link.gathered(pc);const c=link.encode(pc.localDescription);
    $('#syncQr').innerHTML='<div id="sqr" style="background:#fff;padding:10px;border-radius:12px"></div><p style="margin:6px 0 0">Mit Gerät B scannen. Danach zeigt B einen Code: <button data-act="syncqrscan">Antwort von B scannen</button></p>';link.qr($('#sqr'),c)})()},
  qrB(){$('#syncQr').innerHTML='';link.scan(t=>this.qrGot(t))},
  async qrGot(code){link.stopScan();try{const d=link.decode(code);
    if(d.type==='offer'){const pc=this.newPc(true);pc.ondatachannel=e=>this.bind(e.channel);await pc.setRemoteDescription(d);await pc.setLocalDescription(await pc.createAnswer());await link.gathered(pc);
      $('#scanBox').innerHTML='';$('#syncQr').innerHTML='<div id="sqr" style="background:#fff;padding:10px;border-radius:12px"></div><p style="margin:6px 0 0">Jetzt diesen Code mit Gerät A scannen („Antwort von B scannen“).</p>';link.qr($('#sqr'),link.encode(pc.localDescription));return}
    if(d.type==='answer'&&this.pc){await this.pc.setRemoteDescription(d);$('#scanBox').innerHTML='';this.ui('Verbinde …')}}catch(e){this.ui('<span class="red">'+esc(e.message)+'</span>')}},
  stop(){link.stopScan();clearTimeout(this.st2);clearTimeout(this.tm);clearTimeout(this.rt);this.relay=null;this.parts=null;this.code=null;this.got=false;this.sent=false;this.lg=[];
    for(const k of ['hws','jws']){const w=this[k];this[k]=null;if(w){w.onclose=null;try{w.close()}catch(e){}}}this.rws=null;try{this.dc&&this.dc.close()}catch(e){}try{this.pc&&this.pc.close()}catch(e){}this.dc=this.pc=null}};
// merge another device's data: users with the same name are the same person, their ids are mapped onto ours
function syncMerge(d){let txt=JSON.stringify(d);const mine=new Map(users.filter(u=>!noTrack(u.id)).map(u=>[u.name.trim().toLowerCase(),u.id]));let same=0;
  for(const u of d.users||[]){const k=(u.name||'').trim().toLowerCase(),id=mine.get(k);if(id&&id!==u.id&&u.id.length>=4){txt=txt.split(u.id).join(id);same++}}
  d=JSON.parse(txt);
  // auf einem der beiden Geräte gelöschte Spiele bleiben gelöscht
  const gd=store.get('gdel',{}),rd=Object.entries(d.gdel||{});for(const[k,t]of Object.entries(gd))delGame(d,k,t);if(!piNet.st){const S=delState();for(const[k,t]of rd)delGame(S,k,t);if(rd.length)delSave(S);if(d.heat0>store.get('heat0',0))heatLeer(d.heat0)}
  // genauso gelöschte Bussen
  const bd=Object.entries((d.kasse||{}).del||{});for(const[k,t]of Object.entries(kasseGet().del||{}))PiSync.delBusse(d,k,t);if(!piNet.st&&bd.length){const S={kasse:kasseGet()};for(const[k,t]of bd)PiSync.delBusse(S,k,t);store.set('kasse',S.kasse)}
  const nU=(d.users||[]).filter(u=>!users.some(x=>x.id===u.id)).length,nG=gamesLog().length,nK=kasseGet();const k0=nK.b.length+nK.p.length;
  for(const u of d.users||[]){const me=users.find(x=>x.id===u.id);if(me&&!me.fav&&u.fav)me.fav=u.fav}
  impData=d;applyImport(true,true);const K=kasseGet();recC=null;
  return{games:gamesLog().length-nG,users:nU,same,fines:K.b.length+K.p.length-k0}}
function statsExport(){const d=new Date();saveFile(`wg169-statistik-${d.getFullYear()}${pad2(d.getMonth()+1)}${pad2(d.getDate())}.json`,statsData())}
let impData=null;
function statsImport(file){const fr=new FileReader();fr.onload=()=>{try{const d=JSON.parse(fr.result);if(d.app!=='wg169-stats'||!Array.isArray(d.users))throw 0;impData=d;
    modal(`<h3>Statistik importieren?</h3><p>Datei vom ${when(d.created)}: ${d.users.length} Spieler, ${(d.games||[]).length} Spiele.</p><p class="mute" style="font-size:14px">„Zusammenführen“ behält alles auf diesem Gerät und ergänzt die Datei. „Ersetzen“ überschreibt die Statistik auf diesem Gerät${piNet.st?' und auf dem Pi':''}.</p><div class="row"><button class="pri" data-act="impMerge">Zusammenführen</button><button data-act="impRepl">Ersetzen</button><button data-act="close">Abbrechen</button></div>`)}
    catch(e){note('Das ist keine Statistik-Datei vom WG 169 Dartzähler.')}};fr.readAsText(file)}
function applyImport(merge,still){const d=impData;if(!d)return;impData=null;const d0=JSON.parse(JSON.stringify(d));
  if(!merge)store.set('gdel',{});else if(!still){const D=store.get('gdel',{});for(const g of d.games||[])delete D[gkey(g)];store.set('gdel',D)} // bewusster Import holt gelöschte Spiele zurück
  if(!merge){users=d.users;store.set('users',users);store.set('stats',d.stats||{});store.set('games',d.games||[]);store.set('hist',d.hist||[]);store.set('heat',d.heat||{});store.set('heat0',d.heat0||0);store.set('kasse',{b:(d.kasse||{}).b||[],p:(d.kasse||{}).p||[]});store.set('dbl',d.dbl||{})}
  else{const ids=new Set(users.map(u=>u.id));for(const u of d.users)if(!ids.has(u.id)){users.push(u);ids.add(u.id)}store.set('users',users);
    const L=gamesLog(),key=g=>g.t+'|'+g.mode,have=new Set(L.map(key));const add=(d.games||[]).filter(g=>!have.has(key(g)));store.set('games',[...L,...add].sort((a,b)=>b.t-a.t).slice(0,1500));
    const S=store.get('stats',{});for(const[k,v]of Object.entries(d.stats||{}))if(!S[k])S[k]=v;store.set('stats',S);
    const H=store.get('heat',{});let h0=store.get('heat0',0);if(d.heat0>h0&&!Object.keys(H).length)store.set('heat0',h0=d.heat0);
    // hier zurückgesetzt, dort nicht: nur Würfe aus neueren Spielen übernehmen
    if(h0>(d.heat0||0))PiSync.heatDazu(H,PiSync.heatNach({games:add,heat:d.heat},h0));else for(const[k,v]of Object.entries(d.heat||{})){if(!H[k])H[k]=v;else if(add.length){const h=H[k];for(const[s2,c]of Object.entries(v.s||{}))h.s[s2]=Math.max(h.s[s2]||0,c);h.n=Math.max(h.n,v.n||0)}}store.set('heat',H)}
  if(merge&&d.dbl){const D=store.get('dbl',{});for(const[k,v]of Object.entries(d.dbl))if(!D[k])D[k]=v;store.set('dbl',D)}
  if(merge&&d.kasse){const K=kasseGet();if(!still&&K.del)for(const x of d.kasse.b||[])delete K.del[PiSync.kkey(x)];const kb=new Set(K.b.map(x=>x.t+x.id)),kp=new Set(K.p.map(x=>x.t+x.id));K.b.push(...(d.kasse.b||[]).filter(x=>!kb.has(x.t+x.id)));K.p.push(...(d.kasse.p||[]).filter(x=>!kp.has(x.t+x.id)));store.set('kasse',K)}
  if(!merge)piNet.op('wipe');piNet.op('base',{d:d0,imp:true,still:!!still});
  if(!still){closeMod();renderStats();renderHome()}}
$('#kaBox').addEventListener('click',e=>{if(e.target.closest('#kaMore')){kaN+=60;renderKasse();return}
  const w=e.target.closest('[data-bdel]');if(w){const k=w.dataset.bdel,x=kasseGet().b.find(x=>PiSync.kkey(x)===k);if(x)ask(`<h3>Diese Busse löschen?</h3><p><b>${esc(uname(x.id))}</b>: ${esc(FL[x.k]||x.k)}, ${money(x.a)}<br>${when(x.t)}</p><p>Schon Bezahltes bleibt in der Kasse und zählt für die nächste Busse.</p>${piNet.st?'<p>Das gilt auch für den Pi und alle anderen Geräte.</p>':''}`,'Busse löschen','delbusse',`data-k="${esc(k)}"`);return}
  const b=e.target.closest('[data-pay]');if(!b)return;const id=b.dataset.pay;
  ask(`<h3>${esc(uname(id))} bezahlt</h3><label>Betrag (${esc(fcfg().cur)})<input type="number" id="payAmt" min="0" step="0.5" value="${b.dataset.open}"></label>`,'In die Kasse','payOk',`data-id="${id}"`)});
$('#kaBox').addEventListener('change',e=>{const t=e.target;if(!t.dataset.fine)return;cfg.fine={...fcfg(),v2:1,[t.dataset.fine]:t.dataset.fine==='cur'?(t.value.trim()||'CHF'):Math.max(0,+t.value||0)};saveCfg();renderKasse();$('#kaBox details').open=true});
$('#statsExp').onclick=statsExport;$('#statsImp').onchange=e=>{const f=e.target.files[0];if(f)statsImport(f);e.target.value=''};
$('#statsImpBtn').onclick=()=>$('#statsImp').click();$('#statsSync').onclick=()=>sync.open();
$('#statsMenu .menuBox').addEventListener('click',e=>{if(e.target.closest('button'))$('#statsMenu').open=false});
document.addEventListener('click',e=>{if(!e.target.closest('#statsMenu'))$('#statsMenu').open=false});
document.addEventListener('keydown',e=>{const m=$('#statsMenu');if(e.key==='Escape'&&m.open){m.open=false;m.querySelector('summary').focus()}});
$('#spU').onchange=$('#spM').onchange=renderPlayer;
$('#spFav').onchange=()=>{const u=users.find(x=>x.id===$('#spU').value);if(!u)return;u.fav=+$('#spFav').value||0;store.set('users',users);piNet.op('fav',{id:u.id,fav:u.fav})};
$('#spBox').addEventListener('click',e=>{const b=e.target.closest('[data-drill]');if(!b)return;cfg.mode='drill';cfg.dtarget=+b.dataset.drill;cfg.dmin=5;cfg.players=[b.dataset.u];cfg.team=false;cfg.sets=0;cfg.legs=1;cfg.bulloff=false;saveCfg();newGame();show('game')});$('#vsA').onchange=$('#vsB').onchange=$('#vsM').onchange=renderVs;
$('#spDel').onclick=()=>{const id=$('#spU').value;if(!id)return;ask(`<h3>Spieler „${esc(uname(id))}“ samt Statistik löschen?</h3>${piNet.st?'<p>Das gilt auch für den Pi und alle anderen Geräte.</p>':''}`,'Löschen','deluser',`data-id="${id}"`)};
$('#statsPin').onclick=()=>piNet.pinMenu();
$('#heatReset').onclick=()=>ask(`<h3>Heatmap aller Spieler zurücksetzen?</h3><p>Nur die Heatmap beginnt bei allen von vorne. Spiele, Siege, Schnitt, Rekorde, ELO, Doppelquoten und Bussen bleiben.</p>${piNet.st?'<p>Das gilt auch für den Pi und alle anderen Geräte. Der Pi legt vorher eine Sicherung an.</p>':''}`,'Zurücksetzen','heat0');
$('#statsReset').onclick=()=>ask(`<h3>Alle Statistiken löschen?</h3>${piNet.st?'<p>Das gilt auch für den Pi und alle anderen Geräte. Der Pi legt vorher eine Sicherung an.</p>':''}`,'Löschen','wipe');
