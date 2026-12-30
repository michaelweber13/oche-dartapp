/* Schalter, Knöpfe in Fenstern, Kamera-Bedienung, Programmstart */
// Schalter mit data-cfg gibt es auf der Einstellungsseite und im Menü während des Spiels, beide zeigen denselben Wert
const swUI=()=>{$$('[data-cfg]').forEach(e=>{const k=e.dataset.cfg;e.checked=k==='missAlarm'?cfg[k]===true:cfg[k]!==false});$$('[data-cfg=siren],[data-cfg=missAlarm]').forEach(e=>e.disabled=cfg.busse===false);const c=cfg.caller||'en';$('#callerSel').value=c;
  $$('#playCaller button').forEach(b=>{const on=b.dataset.c===c;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('#playHue').classList.toggle('hide',!hue.c.user)};
// Eingabe ausblenden: die Kameras zählen, die Anzeige bekommt den ganzen Platz
const inpUI=()=>{document.body.classList.toggle('noinp',cfg.inp===false);fit(true);if(G)miniBoard();cam.draw()},setInp=v=>{cfg.inp=v;saveCfg();swUI();inpUI()};
$('#inpOff').onclick=()=>setInp(false);$('#inpOn').onclick=()=>setInp(true);$('#camOpen').onclick=()=>{$('#shPlay').classList.add('hide');$('.tabs [data-tab=cam]').click()};
$$('[data-cfg]').forEach(e=>e.onchange=()=>{const k=e.dataset.cfg;cfg[k]=e.checked;saveCfg();swUI();if(k==='inp')inpUI();if(k==='fx'){if(!e.checked){fxHide();$('#celeb').click()}link.send()}});
$('#playCaller').onclick=e=>{const b=e.target.closest('button');if(b)setCaller(b.dataset.c)};
$('#playSet').addEventListener('click',()=>{swUI();const r=$('#playSet').getBoundingClientRect(),b=$('#shPlay .box'),up=r.top>innerHeight/2;
  b.style.cssText=`right:${Math.max(8,Math.min(innerWidth-r.right,innerWidth-368))}px;${up?`bottom:${innerHeight-r.top+8}px;max-height:${r.top-16}px`:`top:${r.bottom+8}px;max-height:${innerHeight-r.bottom-16}px`}`});
window.addEventListener('resize',()=>$('#shPlay').classList.add('hide'));swUI();inpUI();
const setNoCam=v=>{document.body.classList.toggle('nocam',v);store.set('nocam',v);$('#camToggle').textContent=v?'Kamerabild an':'Kamerabild aus';
  if(!v)setTimeout(()=>cam.draw(),50)};
$('#camToggle').onclick=()=>setNoCam(!document.body.classList.contains('nocam'));setNoCam(store.get('nocam',false));
// correct any dart of the current (or just finished) turn: undo back to it, enter the right value, replay the rest
let editIdx=-1,editMul=1;
$('#turn').onclick=e=>{const sl=e.target.closest('[data-slot]');if(!sl||!G||link.disp)return;const i=+sl.dataset.slot,hd=!G.turn.length&&G.hold&&Date.now()-G.hold.t<HALT?G.hold:null,td=hd?hd.darts:G.turn,neu=!td[i];
  if(neu&&(cfg.inp!==false||hd||G.bo||G.legOver!=null||isBot(thrId(G.P[G.cur]))))return; // ohne Eingabefeld: leeres Feld antippen trägt einen nicht erkannten Dart nach
  if(hd)G.hold.t=Date.now()+60000; // keep showing while editing
  editIdx=neu?-1:i;editMul=1;
  modal(`<h3>${neu?`Dart ${G.turn.length+1} nachtragen`:`Dart ${i+1} korrigieren (jetzt: ${lbl(td[i])})`}</h3><div class="mul" id="emul"><button data-em="1" class="on">Single</button><button data-em="2" class="d">Double</button><button data-em="3" class="t">Triple</button></div>
    <div class="kp${G.cfg.mode==='cricket'?' crkp':''}" id="ekp">${G.cfg.mode==='cricket'?crKeys('data-en'):[...Array(20)].map((_,k)=>`<button data-en="${k+1}">${k+1}</button>`).join('')+'<button data-en="25">25</button><button data-en="50">Bull</button><button data-en="0" style="grid-column:span 3">Miss</button>'}</div>
    <div class="row"><button data-act="close">Abbrechen</button></div>`);piNet.fenster(true)};
function replaceDart(i,nd){const hd=!G.turn.length&&G.hold?G.hold:null,cnt=(hd?hd.darts.length:G.turn.length)-i;if(cnt<=0)return;
  const cs0={st:cam.state,bl:cam.blobs.slice(),ref:cam.ref,em:cam.empty};let endd=false,korr=null;
  train.mute=true;try{const removed=[];for(let k=0;k<cnt;k++){removed.unshift(lastDart(G));undo()}
  endd=addDart({...nd,src:'key',pid:removed[0]&&removed[0].pid}).ended||endd;korr=removed[0];for(const d of removed.slice(1))if(d)endd=addDart({n:d.n,m:d.m,pt:d.pt,src:d.src==='cam'?'cam':d.src,raw:d.raw,bp:d.bp,pid:d.pid}).ended||endd}finally{train.mute=false;
    // a correction must not change what the camera sees: keep its blobs/reference, and wait for the pull-out if the turn is over
    cam.blobs=cs0.bl;cam.ref=cs0.ref;cam.empty=cs0.em;cam.state=(cs0.st==='wait'||endd)&&cam.live?'wait':cs0.st;if(endd)piNet.cmd('ended');if(korr&&(korr.pid||korr.src==='auto'))piNet.korr(korr.pid,nd.n,nd.m)}}
$('#modBox').addEventListener('click',e=>{const b=e.target.closest('[data-em],[data-en]');if(!b)return;
  if(b.dataset.em){editMul=+b.dataset.em;$$('#emul button').forEach(x=>x.classList.toggle('on',x===b));return}
  let n=+b.dataset.en,m=editMul;if(n===50){n=25;m=2}else if(n===25)m=Math.min(m,2);else if(n===0)m=1;
  closeMod();if(editIdx<0){addDart({n,m});return}replaceDart(editIdx,{n,m});if(G.hold)G.hold.t=Date.now();render();setTimeout(()=>{if(G&&G.hold&&Date.now()-G.hold.t>=HALT-100){G.hold=null;render()}},HALT+100)});
$('#quit').onclick=()=>modal(`<h3>Spiel beenden?</h3><p class="mute">Nicht beendete Spiele werden nicht in die Statistik übernommen.</p>${G?statRows():''}<div class="row"><button class="pri" data-act="home">Beenden</button><button data-act="close">Weiterspielen</button></div>`);
function leaveGame(){saveHeat();closeMod();cam.wasLive=cam.wasLive||cam.live;cam.stopLive();G=null;link.send();lauf.jetzt();lauf.fertig()}
$('#mod').onclick=e=>{const b=e.target.closest('button');if(!b){if(e.target.id==='mod'&&!(G&&G.legOver!=null))closeMod();return}
  const a=b.dataset.act;
  if(a==='close')closeMod();
  if(a==='scan')link.scan();
  if(a==='pasted'){const v=$('#pasteCode').value;if(v)link.got(v)}
  if(a==='guestOk'){const id='guest:'+b.dataset.n,nm=$('#gName').value.trim();cfg.gnames=cfg.gnames||{};if(nm)cfg.gnames[id]=nm;else delete cfg.gnames[id];if(!cfg.players.includes(id)&&cfg.players.length<8)cfg.players.push(id);saveCfg();closeMod();renderHome()}
  if(a==='syncqra')sync.qrA();
  if(a==='syncqrb')sync.qrB();
  if(a==='syncqrscan')link.scan(t=>sync.qrGot(t));
  if(a==='syncgo')sync.join($('#syncIn').value);
  if(a==='syncstop'){sync.stop();closeMod()}
  if(a==='codego')link.codePhone($('#tvIn').value);
  if(a==='linkcancel'){link.sigClose();link.stopScan();if(!link.dc||link.dc.readyState!=='open')link.close();closeMod()}
  if(a==='laufWeg'){lauf.verwerfen();closeMod()}
  if(a==='laufNeu'){closeMod();newGame();show('game')}
  if(a==='karNeu'){closeMod();karriere.play(karriere.offen)}
  if(a==='karWeiter')karriere.weiter(+b.dataset.i);
  if(a==='kar'){leaveGame();karriere.view()}
  if(a==='next')nextLeg();
  if(a==='undo')userUndo();
  if(a==='gstats'){gameStats();return}
  if(a==='gsback'){showLegEnd();return}
  if(a==='rematch'){closeMod();cfg.players=[...cfg.players.slice(1),cfg.players[0]];newGame()}
  if(a==='hueFind'){hue.find().then(ip=>{if(ip){hue.c.ip=ip;hue.save();hue.ui()}else hue.ui('Keine Bridge gefunden. IP aus der Hue-App eintragen (Einstellungen → Bridges → i).')})}
  if(a==='huePair'){const v=$('#hueIp').value.trim();hue.c.ip=v;hue.save();if(!v){hue.ui('Bitte zuerst die IP eintragen oder „Suchen“.');return}
    hue.pair().then(r=>hue.ui(r==='ok'?'':r==='link'?'Der Knopf auf der Bridge wurde nicht gedrückt. Drücken und nochmal „Koppeln“.':'Fehler: '+r)).catch(()=>hue.ui('Bridge nicht erreichbar. IP prüfen und den Zugriff auf das lokale Netzwerk erlauben.'))}
  if(a==='hueTest'){closeMod();busse('Test')}
  if(a==='hueReset'){hue.c={ip:hue.c.ip,user:'',lights:[]};hue.save();hue.ui()}
  if(a==='payOk'){const v=+$('#payAmt').value||0;if(v>0){const K=kasseGet();const pay={t:Date.now(),id:b.dataset.id,a:v};K.p.push(pay);store.set('kasse',K);piNet.op('kasse',{k:{b:[],p:[pay]}})}closeMod();renderKasse()}
  if(a==='close'&&G&&G.bo)G.bo=null;
  if(a==='bull'&&G){G.bo=null;const i=+b.dataset.i;G.starter=i;G.cur=i;G.msg=`${G.P[i].name} gewinnt das Bull-Off und beginnt`;closeMod();render()}
  if(['wipe','heat0','deluser','delgame','impRepl'].includes(a)&&piNet.gesperrt(b))return;
  if(a==='freiOk'){e.preventDefault();piNet.freiOk();return}if(a==='pwOk'){e.preventDefault();piNet.pwOk();return}
  if(a==='pinOk'){e.preventDefault();piNet.pinOk();return}if(a==='pinNeu'){e.preventDefault();piNet.pinNeu();return}if(a==='pinAus'){piNet.pinNeu(true);return}
  if(a==='impMerge')applyImport(true);
  if(a==='impRepl')applyImport(false);
  if(a==='tourEnd'){store.set('tour',null);link.send();closeMod();renderHome();show('home')}
  if(a==='tour'){leaveGame();tour.view()}
  if(a==='home'){leaveGame();renderHome();show('home')}
  if(a==='delgame'){gameDel(b.dataset.k);closeMod();renderStats()}
  if(a==='deluser'){const id=b.dataset.id;users=users.filter(u=>u.id!==id);store.set('users',users);piNet.op('deluser',{id,t:Date.now()});const S=store.get('stats',{});delete S[id];store.set('stats',S);cfg.players=cfg.players.filter(x=>x!==id);saveCfg();closeMod();renderStats()}
  if(a==='heat0'){piNet.op('heat0',{t:heatLeer()});closeMod();renderStats()}
  if(a==='wipe'){store.set('heat0',0);store.set('gdel',{});store.set('kasse',{b:[],p:[]});store.set('dbl',{});store.set('stats',{});store.set('hist',[]);store.set('games',[]);store.set('heat',{});piNet.op('wipe');closeMod();renderStats()}
  if(a==='umOnline'){closeMod();piNet.umschalten('online',true)}
  if(a==='piForce'&&G){piNet.asked[G.gid]='ja';closeMod();piNet.send()}
  if(a==='piLocal'&&G){piNet.asked[G.gid]='nein';closeMod();piNet.ui()}};

$('#camScan').onclick=()=>cam.listCams(true);
if(navigator.mediaDevices){navigator.mediaDevices.addEventListener?.('devicechange',()=>cam.listCams());cam.listCams()}
$('#camSel').onchange=async e=>{store.set('camId',e.target.value);if(cam.live){cam.stopLive();await cam.startLive()}};
// phone = Handy hoch oder quer, quer = Handy im Querformat
const lay=()=>{document.documentElement.style.setProperty('--vh',innerHeight+'px');const c=document.body.classList,q=innerHeight<=500&&innerWidth>innerHeight&&matchMedia('(pointer:coarse)').matches;c.toggle('wide',innerWidth>=1000&&!q);c.toggle('phone',innerWidth<=640||q);c.toggle('quer',q);fit(true)};window.addEventListener('resize',lay);window.addEventListener('orientationchange',()=>setTimeout(lay,300));window.addEventListener('pageshow',lay);document.fonts&&document.fonts.ready.then(lay);lay();
$('#camLive').onclick=()=>{cam.wasLive=false;cam.live?cam.stopLive():cam.startLive()};
$('#photoBtn').onclick=()=>$('#photo').click();
$('#photoBtn').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#photo').click()}};
$('#photo').onchange=e=>{const f=e.target.files[0];if(f)cam.photo(f);e.target.value=''};
$('#calib').onclick=()=>{if(!cam.src){cam.status('Erst Kamera starten bzw. leere Scheibe fotografieren');return}
  cam.calibOn=!cam.calibOn;$('#calib').classList.toggle('on',cam.calibOn);$('#calib').textContent=cam.calibOn?'Gitter fertig':'Gitter anpassen';
  $('#calTools').classList.toggle('hide',!cam.calibOn);
  cam.status(cam.calibOn?'Rote Punkte auf den Außenrand des Doppelrings ziehen (20, 6, 3, 11). Mitte ziehen = ganzes Gitter verschieben.':'Kalibrierung gespeichert. Scheibe leer lassen, dann werfen.');
  if(!cam.calibOn){store.set('calib2',cam.cal);cam.resetRef()}cam.draw()};
$('#calTools').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.cal;
  if(k==='rl')cam.cal.r-=1;if(k==='rr')cam.cal.r+=1;if(k==='r90l')cam.cal.r-=90;if(k==='r90r')cam.cal.r+=90;if(k==='reset')cam.defaultHandles();
  cam.setH();store.set('calib2',cam.cal);cam.draw()};
$('#refBtn').onclick=()=>cam.resetRef();
$('#trainOn').checked=train.on;$('#trainOn').onchange=e=>{train.on=e.target.checked;store.set('trainOn',train.on);if(train.on&&cam.empty)train.snapEmpty();train.ui()};
$('#trainExp').onclick=()=>train.exportFile();
$('#trainDel').onclick=e=>{const b=e.target;if(b.dataset.sure){delete b.dataset.sure;b.textContent='Löschen';train.clear()}else{b.dataset.sure=1;b.textContent='Wirklich löschen?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Löschen'},4000)}};
train.ui();window.addEventListener('pagehide',()=>train.finalize());
learnUI();$('#learnReset').onclick=()=>{store.set('learn',{along:0,n:0});learnUI()};
$('#autoBtn').onclick=()=>{if(cam.calibOn)$('#calib').click();const r=cam.autoDetect();if(r&&r.ok&&!cam.live){const g=cam.frame();cam.empty=cam.ref=cam.last=g;cam.draw()}};
$('#fsBtn').onclick=()=>{const el=$('.cam');try{if(document.fullscreenElement)document.exitFullscreen();else (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}catch(e){}};
$('#side').value=cam.o.side;$('#side').onchange=e=>{cam.o.side=e.target.value;cam.saveO()};
$('#rotBtn').onclick=()=>{cam.o.rot=(cam.o.rot+90)%360;cam.viewChanged()};
for(const[id,k]of[['zoom','zoom'],['panX','px'],['panY','py']]){const e=$('#'+id);e.value=cam.o[k];e.oninput=()=>{cam.o[k]=+e.value;cam.viewChanged()}}
$('#hwZoom').oninput=e=>cam.applyHw(+e.target.value);
$('#dbg').onchange=e=>{cam.dbg=e.target.checked;$('#dbgInfo').textContent=cam.dbg?'Warte auf ruhiges Bild …':'';if(cam.dbg&&cam.mask)cam.paintMask(cam.mask,cam.vh());cam.draw()};
$('#rotLbl').textContent=cam.fmt();$('#zoomLbl').textContent=cam.o.zoom.toFixed(1)+'×';$('#panRow').classList.toggle('hide',cam.o.zoom<=1.01);
const sensUI=()=>{$('#sens').value=70-cam.thr;const v=70-cam.thr;$('#sensLbl').textContent=v>=52?'hoch':v>=40?'mittel':'niedrig'};sensUI();$('#minA').value=cam.minA;
$('#sens').oninput=e=>{cam.thr=70-(+e.target.value);store.set('thr2',cam.thr);sensUI()};
$('#minA').oninput=e=>{cam.minA=+e.target.value;store.set('minA2',cam.minA)};
const vc=$('#view');vc.addEventListener('pointerdown',e=>cam.down(e));vc.addEventListener('pointermove',e=>cam.move(e));vc.addEventListener('pointerup',()=>cam.up());vc.addEventListener('pointercancel',()=>cam.up());
document.addEventListener('keydown',e=>{if($('#game').classList.contains('hide'))return;if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();userUndo()}});

try{if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!/claude\.ai|claudeusercontent/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
lauf.start();piNet.start();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')piNet.wakeUp()});window.addEventListener('online',()=>piNet.wakeUp());setInterval(()=>piNet.wache(),2000);setInterval(()=>{if(document.visibilityState==='visible'&&piNet.st&&(piNet.late&&!(G&&!G.over)||(piNet.on&&piNet.q().length)))piNet.sync()},15000);
window.OCHE={get cfg(){return cfg},get G(){return G},newGame,addDart}; // für die automatischen Tests
