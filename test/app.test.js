'use strict';
/* Prüft Spielregeln, laufendes Spiel, Abzeichen und Offline-Betrieb im echten Browser.
   Start: node --test test/app.test.js   (braucht Node 20+ und Playwright mit Chromium) */
const {test,before,after}=require('node:test'),A=require('node:assert/strict'),path=require('path'),{execFileSync}=require('child_process');
const {chromium}=require('playwright'),server=require('./server.js');
let b,s;before(async()=>{s=await server(path.join(__dirname,'..'));b=await chromium.launch()});after(async()=>{await b.close();s.close()});
const U=[{id:'aaaaaaaa',name:'Anna'},{id:'bbbbbbbb',name:'Ben'}];
async function auf(o={}){const c=await b.newContext({viewport:{width:1280,height:800},serviceWorkers:o.sw?'allow':'block',timezoneId:'Europe/Zurich'}),p=await c.newPage();p.setDefaultTimeout(5000);p.fehler=[];p.on('pageerror',e=>p.fehler.push(e.message));
  await c.addInitScript(d=>{for(const[k,v]of Object.entries(d))if(localStorage.getItem('oche.'+k)==null)localStorage.setItem('oche.'+k,JSON.stringify(v))},{users:U,cfg:{mode:'x01',start:501,out:'double',din:0,legs:1,sets:0,players:['aaaaaaaa','bbbbbbbb'],caller:'off',fx:false},...o.daten});
  await p.goto(s.url);p.ende=async()=>{A.deepEqual(p.fehler,[]);await c.close()};return p}
const neu=(p,x={})=>p.evaluate(x=>{Object.assign(OCHE.cfg,x);document.querySelector('#go').click()},x);
const wurf=(p,...D)=>p.evaluate(D=>{for(const d of D){const m={S:1,D:2,T:3}[d[0]];OCHE.addDart(d==='0'?{n:0,m:1}:{n:+d.slice(1),m})}},D);
const G=p=>p.evaluate(()=>JSON.parse(JSON.stringify(OCHE.G)));
const M180=['T20','T20','T20'],NIX=['0','0','0'];

test('Versionsnummern passen zusammen',()=>{execFileSync(process.execPath,[path.join(__dirname,'version.js')])});

test('X01: Bust, Double Out und Undo',async()=>{const p=await auf();await neu(p,{start:170});
  await wurf(p,'T20','T20','D20');let g=await G(p);A.equal(g.P[0].rem,10);A.equal(g.cur,1);
  await wurf(p,...NIX,'S9');g=await G(p);A.equal(g.P[0].rem,10,'Rest 1 ist Bust');A.equal(g.cur,1);
  await p.click('#kpUndo');A.equal((await G(p)).P[0].rem,10);A.equal((await G(p)).cur,0);
  await wurf(p,'S10');A.equal((await G(p)).P[0].rem,10,'0 ohne Double ist Bust');
  await wurf(p,...NIX,'D5');g=await G(p);A.ok(g.over);A.equal(g.legOver,0);await p.ende()});

test('Cricket: Punkte nur, solange der Gegner offen ist',async()=>{const p=await auf();await neu(p,{mode:'cricket'});
  await wurf(p,'T20','T20','0','T20','T20','0','T20','0','0');const g=await G(p);A.equal(g.P[0].cp,60);A.equal(g.P[1].cp,0);await p.ende()});

test('Elimination: gleicher Stand schickt den Gegner auf 0',async()=>{const p=await auf();await neu(p,{mode:'elim',etarget:301});
  await wurf(p,'T20','0','0','S20','D20','0');const g=await G(p);A.equal(g.P[0].sc,0);A.equal(g.P[1].sc,60);await p.ende()});

test('Laufendes Spiel: Neuladen macht direkt weiter, auch Undo',async()=>{const p=await auf();await neu(p);
  await wurf(p,...M180,'T19','T19');await p.waitForTimeout(50);const v=await G(p);await p.reload();const n=await G(p);
  A.equal(await p.evaluate(()=>document.body.dataset.scr),'game');A.deepEqual(n.P,v.P);A.deepEqual(n.turn,v.turn);A.equal(n.cur,1);
  await p.click('#kpUndo');A.equal((await G(p)).turn.length,1);await wurf(p,'S1','S1');A.equal((await G(p)).P[1].rem,501-57-2);await p.ende()});

test('Laufendes Spiel: nach einem Neustart Karte zum Fortsetzen oder Verwerfen',async()=>{const p=await auf(),c=p.context();await neu(p);await wurf(p,...M180);await p.waitForTimeout(50);await p.close();
  const q=await c.newPage();await q.goto(s.url);A.equal(await q.evaluate(()=>OCHE.G),null);A.match(await q.innerText('#laufBox'),/Anna 321 – Ben 501/);
  // ein zweites Fenster darf den Stand des ersten nicht löschen
  await q.click('#openStats');await q.click('#statsBack');await q.waitForTimeout(50);A.ok(await q.evaluate(()=>localStorage['oche.lauf']));
  await q.click('[data-lauf=weiter]');A.equal((await G(q)).P[0].rem,321);A.ok(await q.isHidden('#laufBox'));await q.close();
  const r=await c.newPage();await r.goto(s.url);await r.click('[data-lauf=weg]');await r.click('[data-act=laufWeg]');await r.waitForTimeout(50);
  A.equal(await r.evaluate(()=>localStorage['oche.lauf']),undefined);A.ok(await r.isHidden('#laufBox'));
  A.equal(await r.evaluate(()=>JSON.parse(localStorage['oche.heat']).aaaaaaaa.s['20_3']),3,'Würfe zählen wie bei „Beenden“');A.equal(await r.evaluate(()=>JSON.parse(localStorage['oche.games']||'[]').length),0);await c.close()});

test('Laufendes Spiel: beendet, fertig oder zwischen zwei Legs',async()=>{const p=await auf();await neu(p,{start:170,legs:2});
  await wurf(p,'T20','T20','D25');await p.waitForTimeout(50);await p.reload();A.ok(await p.isVisible('[data-act=next]'));await p.click('[data-act=next]');
  await wurf(p,...NIX,'T20','T20','D25');A.ok((await G(p)).over);await p.waitForTimeout(50);A.equal(await p.evaluate(()=>localStorage['oche.lauf']),undefined);
  await p.reload();A.equal(await p.evaluate(()=>OCHE.G),null);A.equal(await p.evaluate(()=>JSON.parse(localStorage['oche.games']).length),1);await p.ende()});

test('Abzeichen: 180 und 170er-Finish nach dem Spiel und in der Statistik',async()=>{const p=await auf();await neu(p,{start:501});
  await wurf(p,...M180,...NIX,'T20','T20','S20',...NIX);let g=await G(p);A.equal(g.P[0].rem,181);
  await wurf(p,'S11','0','0',...NIX,'T20','T20','D25');g=await G(p);A.ok(g.over);
  const t=await p.innerText('.abzneu');for(const x of['180er','Hohes Finish','170er-Finish','140er','Schnelles Leg'])A.ok(t.includes(x),x);
  await p.evaluate(()=>document.querySelector('[data-act=home]').click());await p.click('#openStats');
  const st=await p.innerText('.abz');A.match(st,/Gold: Finish mit 140/);A.match(st,/Bronze: 1× 180 geworfen/);A.match(st,/Silber: 5× 180 geworfen \(bisher 1\)/);
  // Spiel löschen nimmt die Abzeichen wieder weg
  await p.evaluate(()=>document.querySelector('#stats [data-st=hi]').click());await p.click('[data-gdel]');await p.click('[data-act=delgame]');
  A.match(await p.evaluate(()=>document.querySelector('.abz').textContent),/180erNoch offen/);await p.ende()});

test('Letzten Dart nach Spielende zurücknehmen: das Spiel zählt nur einmal',async()=>{const p=await auf();await neu(p,{start:170});
  const alle=()=>p.evaluate(()=>['games','heat','dbl','stats','kasse','hist'].map(k=>JSON.parse(localStorage['oche.'+k]||'null')));
  await wurf(p,'T20','T20');await p.evaluate(()=>OCHE.addDart({n:0,m:1,floor:true}));await wurf(p,...NIX,'0','D25');const vor=await alle();A.ok((await G(p)).over);
  await p.click('#mod [data-act=undo]');const z=await alle();A.equal((z[0]||[]).length,0);A.equal(z[1],null);A.equal((await G(p)).P[0].rem,50);
  await wurf(p,'D25');const nach=await alle();const ohneZeit=x=>JSON.stringify(x,(k,v)=>k==='t'||k==='k'||k==='pts'?undefined:v);A.equal(ohneZeit(nach),ohneZeit(vor));A.equal(nach[0].length,1);A.equal(nach[1].aaaaaaaa.s['20_3'],2);A.equal(nach[4].b.length,1);await p.ende()});

const boss=(p,x)=>p.evaluate(x=>Object.assign(OCHE.G.boss,x),x);
test('Bossfight: Schwachstelle, Abwehr, Schlag, Wut und Undo',async()=>{const p=await auf();await neu(p,{mode:'boss',boss:'mid',legs:3,sets:2,bulloff:true});let g=await G(p);
  A.equal(g.boss.hp,600);A.equal(g.boss.need,2);A.equal(+g.cfg.legs,1);A.equal(+g.cfg.sets,0);await boss(p,{w:17});
  await wurf(p,'S17','S20','0');g=await G(p);A.equal(g.P[0].sc,54);A.equal(g.boss.hp,546);A.equal(g.boss.k,1);A.equal(g.boss.h,5,'erst nach der Runde');
  await wurf(p,'0','0','S17');g=await G(p);A.equal(g.boss.h,5,'abgewehrt');A.equal(g.boss.ev,'block');A.equal(g.round,2);A.equal(g.boss.k,0);A.notEqual(g.boss.w,17);
  await wurf(p,...NIX,...NIX);A.equal((await G(p)).boss.h,4);
  await p.click('#kpUndo');A.equal((await G(p)).boss.h,5);await wurf(p,'0');A.equal((await G(p)).boss.h,4);
  await boss(p,{w:1,hp:210});await wurf(p,'S20');g=await G(p);A.ok(g.boss.rage);await wurf(p,'0','0',...NIX);A.equal((await G(p)).boss.h,2,'wütend kostet 2');
  await p.waitForTimeout(50);const v=await G(p);await p.reload();A.deepEqual((await G(p)).boss,v.boss);await p.ende()});

test('Bossfight: Sieg zählt für alle, nicht für ELO und Duelle, Löschen nimmt ihn zurück',async()=>{const p=await auf();await neu(p,{mode:'boss',boss:'easy'});await boss(p,{hp:50,w:1});
  await wurf(p,'S20','0','0','T20');const g=await G(p);A.ok(g.over);A.equal(g.boss.win,true);A.equal(g.legOver,1);A.match(await p.innerText('#modBox'),/Kellergoblin besiegt/);
  const d=await p.evaluate(()=>({g:JSON.parse(localStorage['oche.games'])[0],s:JSON.parse(localStorage['oche.stats']),e:eloCalc().map(x=>x.e)}));A.equal(d.g.win,null);A.equal(d.g.boss.w,1);A.equal(d.s.aaaaaaaa.wins,1);A.equal(d.s.bbbbbbbb.wins,1);A.deepEqual(d.e,[1000,1000]);
  await p.evaluate(()=>document.querySelector('[data-act=home]').click());await p.click('#openStats');A.match(await p.evaluate(()=>document.querySelector('#vsBox').textContent),/noch nicht gegeneinander/);A.match(await p.evaluate(()=>document.querySelector('#hist').textContent),/Alle zusammen/);
  await p.evaluate(()=>document.querySelector('#stats [data-st=hi]').click());await p.click('[data-gdel]');await p.click('[data-act=delgame]');A.equal(await p.evaluate(()=>JSON.parse(localStorage['oche.stats']).aaaaaaaa.wins),0);await p.ende()});

test('Bossfight: ohne Herzen gewinnt der Boss, auch allein',async()=>{const p=await auf();await neu(p,{mode:'boss',boss:'hard',players:['aaaaaaaa']});for(let i=0;i<4;i++)await wurf(p,...NIX);
  const g=await G(p);A.ok(g.over);A.equal(g.boss.win,false);A.equal(g.round,4);A.match(await p.innerText('#modBox'),/Lord Triple gewinnt/);A.equal(await p.evaluate(()=>JSON.parse(localStorage['oche.stats']).aaaaaaaa.wins),0);
  await p.evaluate(()=>document.querySelector('[data-act=undo]').click());A.equal((await G(p)).boss.h,1);A.equal(await p.evaluate(()=>JSON.parse(localStorage['oche.games']||'[]').length),0);await p.ende()});

test('Matchdart: nur wenn der nächste Dart das ganze Spiel beendet',async()=>{const p=await auf(),md=()=>p.evaluate(()=>[!!OCHE.G.md,document.body.classList.contains('md')].join());
  await neu(p,{start:170,legs:2});await wurf(p,'T20','T20');A.equal(await md(),'false,false','erstes Leg von zwei');await wurf(p,'D25');await p.click('[data-act=next]');
  await wurf(p,...NIX,'T20','T20');A.equal(await md(),'true,true');await p.click('#kpUndo');A.equal(await md(),'false,false');await wurf(p,'T20','S10');A.equal(await md(),'false,false','Gegner ist dran');
  await wurf(p,...NIX);A.equal(await md(),'true,true');await wurf(p,'D20');A.ok((await G(p)).over);A.equal(await md(),'false,false');
  await p.evaluate(()=>document.querySelector('[data-act=home]').click());await neu(p,{start:170,legs:1,md:false});await wurf(p,'T20','T20');A.equal(await md(),'false,false','ausgeschaltet');await p.ende()});

test('Matchdart in Cricket, Around the Clock, Elimination und Killer',async()=>{const p=await auf(),md=()=>p.evaluate(()=>!!OCHE.G.md);
  await neu(p,{mode:'cricket',legs:1});await wurf(p,'T20','T19','T18',...NIX,'T17','T16','T15',...NIX,'D25');A.equal(await md(),true);await wurf(p,'S25');A.ok((await G(p)).over);
  await p.evaluate(()=>document.querySelector('[data-act=home]').click());await neu(p,{mode:'elim',etarget:301});await wurf(p,...M180,...NIX,'T20','S1');A.equal(await md(),true);await wurf(p,'T20');A.ok((await G(p)).over);
  await p.evaluate(()=>document.querySelector('[data-act=home]').click());await neu(p,{mode:'atc'});for(let i=0;i<18;i+=3)await wurf(p,...[1,2,3].map(k=>'S'+(i+k)),...NIX);await wurf(p,'S19');A.equal(await md(),false);await wurf(p,'S20');A.equal(await md(),true);
  await p.evaluate(()=>document.querySelector('#quit').click());await p.evaluate(()=>{const b=document.querySelector('#modBox [data-act=home]');b&&b.click()});await neu(p,{mode:'killer',lives:3});const k=(await G(p)).P[1].kn,e=(await G(p)).P[0].kn;await wurf(p,'D'+e,'D'+k,'D'+k);A.equal(await md(),false);await wurf(p,...NIX);A.equal(await md(),true);await p.ende()});

/* Fernseher: ein zweites Fenster bekommt dieselben Nachrichten wie über WLAN oder Pi */
async function fernseher(p,v={width:1920,height:1080}){const c=await b.newContext({viewport:v,serviceWorkers:'block'}),t=await c.newPage();t.fehler=[];t.on('pageerror',e=>t.fehler.push(e.message));await t.goto(s.url);await t.evaluate(()=>{link.role='display';link.disp=true;document.body.classList.add('disp')});
  t.neu=async()=>{const m=await p.evaluate(()=>link.mkMsg());await t.evaluate(m=>link.msg(m),m)};t.text=q=>t.evaluate(q=>document.querySelector(q).innerText.replace(/\s+/g,' '),q);t.ende=async()=>{A.deepEqual(t.fehler,[]);await c.close()};return t}

test('Fernseher: Vorstellung, Checkout, Spielerwechsel, Bust, Sieg und Abzeichen',async()=>{const p=await auf(),t=await fernseher(p);await t.neu();A.match(await t.text('#tv .tvm'),/Rangliste|Bereit/);
  await neu(p,{start:170,fx:true});await t.neu();A.match(await t.text('#tv .tvs'),/Gleich geht’s los.*Anna.*Ben/i);
  await t.neu();A.match(await t.text('#tv .tvs'),/Gleich geht’s los/i,'dieselbe Nachricht noch einmal stört die Szene nicht');
  await wurf(p,'T20');await t.neu();A.equal(await t.evaluate(()=>document.querySelector('#tv .tvs').className),'tvs','ein Wurf bricht die Szene ab');A.match(await t.text('#tv .tf'),/T20 getroffen T20 nächster Dart Bull danach/);
  await t.waitForTimeout(1000);A.equal(await t.text('#tv .ta .z'),'110');
  await wurf(p,'T20','T20');await t.neu();A.match(await t.text('#tv .tvs'),/Anna Bust/);await t.waitForTimeout(2000);A.match(await t.text('#tv .tvs'),/Jetzt wirft Ben 170/);await t.waitForTimeout(1200);A.match(await t.text('#tv .ta'),/Ben.*170/);
  await wurf(p,...NIX,'T20','T20');await t.neu();await wurf(p,'D25');await t.neu();await t.waitForTimeout(1700);A.match(await t.text('#tv .tvm'),/Spiel gewonnen 170 Anna/);A.ok(await t.isHidden('#mod'));await t.waitForTimeout(3500);A.match(await t.text('#tv .tvs'),/Neues Abzeichen/);
  await p.evaluate(()=>document.querySelector('[data-act=undo]').click());await t.neu();await t.waitForTimeout(100);A.equal(await t.text('#tv .ta .z'),'50');
  A.equal(await t.evaluate(()=>localStorage['oche.games']||null),null,'die Anzeige speichert keine Spiele');await t.ende();await p.ende()});

test('Fernseher: alle Modi mit 1 bis 8 Spielern ohne Fehler und ohne abgeschnittene Zahlen',async()=>{const U8=['Anna','Ben','Cem','Dora','Maximilian','Finn','Gina','Hugo'].map((name,i)=>({id:'abcdefgh'[i].repeat(8),name})),p=await auf({daten:{users:U8}}),t=await fernseher(p,{width:1366,height:768});
  for(const m of await p.evaluate(()=>Object.keys(MODES)))for(const n of [1,2,3,4,6,8]){if(n<2&&['killer','elim'].includes(m))continue;
    await p.evaluate(x=>{closeMod();if(G)leaveGame();Object.assign(cfg,x);newGame()},{mode:m,start:1001,players:U8.slice(0,n).map(u=>u.id)});await t.neu();await wurf(p,'T20','S1');await t.neu();
    const o=await t.evaluate(()=>[...document.querySelectorAll('#tv .z,#tv .nm,#tv .tl>*')].filter(e=>e.scrollWidth>e.clientWidth+2||e.closest('.tl')&&e.getBoundingClientRect().bottom>document.querySelector('#tv .tl').getBoundingClientRect().bottom+1).map(e=>e.className+' '+e.textContent));A.deepEqual(o,[],m+' '+n);
    if(n>1){await wurf(p,'0');await t.neu()}}await t.ende();await p.ende()});

test('Fernseher: Hochformat behält die einfache Anzeige, ohne Animationen kommt keine Szene',async()=>{const p=await auf(),t=await fernseher(p,{width:400,height:800});await neu(p,{start:301,fx:false});await t.neu();A.ok(await t.isHidden('#tv'));A.match(await t.text('#pcs'),/Anna.*301/);
  await t.setViewportSize({width:1280,height:720});await wurf(p,...M180);await t.neu();A.ok(await t.isVisible('#tv'));A.equal(await t.evaluate(()=>document.querySelector('#tv .tvs').className),'tvs');A.match(await t.text('#tv .ta'),/Ben.*301/);await t.ende();await p.ende()});

test('Caller: neue Ansage schneidet kein Wort ab, Verpasstes kommt nicht nach',async()=>{const p=await auf();await p.click('body');
  const r=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),L=[],S=AudioBufferSourceNode.prototype,st=S.start,sp=S.stop;
    S.start=function(t,o,d){this.i={t,d};return st.call(this,t,o,d)};S.stop=function(){const n=this.context.currentTime,i=this.i;L.push(n<=i.t?'neu':n<i.t+i.d?'mitten':'fertig');return sp.call(this)};
    cfg.caller='en';await caller.load();await caller.ac.resume();const a={};
    caller.play(['s60','r40']);await w(400);caller.play(['s26']);a.unterbrochen=L.splice(0);a.folge=caller.srcs.map(s=>[s.t,s.e]);
    caller.stop();L.length=0;caller.play(['s140','r121']);await w(300);await caller.ac.suspend();await w(50);a.rest=caller.srcs.length;
    const rs=caller.ac.resume;let frei;caller.ac.resume=()=>new Promise(r=>frei=r);caller.play(['s60']);await w(1600);caller.ac.resume=rs;await caller.ac.resume();frei();await w(50);a.spaet=caller.srcs.length;caller.stop();return a});
  A.deepEqual(r.unterbrochen,['neu'],'nur der noch nicht begonnene Teil entfällt');A.equal(r.folge.length,2);A.ok(r.folge[1][0]>=r.folge[0][1],'keine Überlappung');
  A.equal(r.rest,0,'nach einem Aussetzer keine Reste');A.equal(r.spaet,0,'veraltete Ansage kommt nicht nach');await p.ende()});

test('Caller mit Gerätestimme: angefangener Satz wird fertig, veralteter Rest entfällt',async()=>{const p=await auf();
  const r=await p.evaluate(()=>{const L=[];let u;speechSynthesis.speak=x=>{u=x;L.push(x.text)};speechSynthesis.cancel=()=>L.push('ABBRUCH');cfg.caller='de';
    caller.say('60','Du brauchst 40.');caller.say('26');const vorher=L.slice();u.onend();u.onend();return[vorher,L]});
  A.deepEqual(r,[['60'],['60','26']]);await p.ende()});

test('Einblendung ab 120: Lob und was noch fehlt',async()=>{const p=await auf();const T=()=>p.waitForFunction(()=>{const o=document.querySelector('#celeb');return !o.classList.contains('hide')&&['.cbig','.csub','.cinf'].map(k=>o.querySelector(k).textContent)}).then(h=>h.jsonValue());
  const faelle=[[{},['T20','T20','S20'],['140','Sehr stark, Anna!','Noch 361 Punkte']],[{start:301},M180,['180','Maximum, Anna!','Noch 121: Finish möglich!']],[{mode:'high'},['T20','S20','D20'],['120','Stark, Anna!','Jetzt 120 Punkte']],[{mode:'elim',etarget:301},M180,['180','Maximum, Anna!','Noch 121 bis 301']]];
  for(const[c,d,soll]of faelle){await p.reload();await neu(p,{start:501,...c,fx:true});await wurf(p,...d);A.deepEqual(await T(),soll);await p.evaluate(()=>{document.querySelector('#celeb').click();OCHE.G.over=true;localStorage.removeItem('oche.lauf')});}await p.ende()});

test('Offline: alle Dateien liegen im Speicher',async()=>{const p=await auf({sw:true});await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);await p.context().setOffline(true);await p.reload();
  A.match(await p.innerText('#sumT'),/501/);await neu(p);await wurf(p,...M180);A.equal((await G(p)).P[0].rem,321);await p.context().setOffline(false);await p.ende()});

/* Über http ohne wakeLock, wie am Fernseher im WLAN */
async function ohneLock(p,x=''){const c=await b.newContext({viewport:{width:1920,height:1080},serviceWorkers:'block'}),t=await c.newPage();await c.addInitScript(`Object.defineProperty(navigator,'wakeLock',{value:undefined});${x}`);await t.goto(s.url);await t.evaluate(()=>{link.role='display';link.disp=true;document.body.classList.add('disp')});
  t.neu=async()=>{const m=await p.evaluate(()=>link.mkMsg());await t.evaluate(m=>link.msg(m),m)};t.lauft=()=>t.waitForFunction(()=>wach.v&&!wach.v.paused&&wach.v.currentTime>0);t.zu=()=>c.close();return t}
test('Fernseher wach halten: Video läuft im Spiel und stoppt nach 30 Minuten ohne Änderung',async()=>{const p=await auf(),t=await ohneLock(p);await neu(p);await t.neu();await t.lauft();
  A.deepEqual(await t.evaluate(()=>{const r=wach.v.getBoundingClientRect();return[r.width,r.height,wach.v.muted,wach.v.loop]}),[1920,1080,true,true]);A.equal(await t.locator('#wachH').count(),0);
  await t.evaluate(()=>{wach.bis=Date.now()-1});await t.neu();A.ok(await t.evaluate(()=>{wach.takt();return wach.v.paused}),'derselbe Stand noch einmal weckt nicht');
  await wurf(p,'T20');await t.neu();await t.lauft();
  await t.evaluate(()=>{wach.bis=Date.now()-1;wach.takt();wach.tick-=36e5;wach.takt()});await t.lauft();await t.zu();await p.ende()});
test('Fernseher wach halten: ein hängendes Video wird neu gestartet',async()=>{const p=await auf(),t=await ohneLock(p);await neu(p);await t.neu();await t.lauft();
  A.ok(await t.evaluate(()=>{let n=0;const v=wach.v,o=v.load;v.load=function(){n++;return o.call(this)};wach.takt();const h=n;Object.defineProperty(v,'currentTime',{configurable:true,get:()=>7});wach.pos=7;wach.pz=Date.now()-1e4;wach.takt();delete v.currentTime;return h===0&&n===1}));await t.lauft();await t.zu();await p.ende()});
test('Fernseher wach halten: Hinweis, wenn der Fernseher das Video erst nach einem Tastendruck erlaubt',async()=>{const p=await auf(),t=await ohneLock(p,"const o=HTMLMediaElement.prototype.play;let ok=0;addEventListener('keydown',()=>ok=1,true);HTMLMediaElement.prototype.play=function(){return ok?o.call(this):Promise.reject(new DOMException('x','NotAllowedError'))};");
  await neu(p);await t.neu();await t.waitForSelector('#wachH');await t.keyboard.press('Enter');await t.lauft();await t.waitForSelector('#wachH',{state:'detached'});await t.zu();await p.ende()});
test('Wach halten: das Zählgerät selbst bekommt kein Video',async()=>{const p=await auf();await neu(p);await p.evaluate(()=>wach.takt());A.equal(await p.locator('#wachV').count(),0);await p.ende()});

test('Handy: jede Spielart passt ohne Scrollen auf den Bildschirm, mit und ohne Eingabe',async()=>{const U8=['Anna','Maximilian','Cem','Christopher','Eva','Sebastian','Gina','Alexander'].map((name,i)=>({id:'u'+i,name}));
  await Promise.all([[360,560],[390,664],[667,331],[844,390]].map(async([width,height])=>{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),F=[];p.on('pageerror',e=>F.push(e.message));
    await c.addInitScript(u=>{localStorage.setItem('oche.users',JSON.stringify(u));localStorage.setItem('oche.cfg',JSON.stringify({fx:false,caller:'off',busse:false}))},U8);await p.goto(s.url);
    F.push(...await p.evaluate(()=>{const f=[];for(const inp of[true,false]){setInp(inp);for(const mode in MODES)for(const n of[2,4,8]){Object.assign(cfg,{mode,legs:3,sets:mode==='x01'?3:0,players:users.slice(0,n).map(u=>u.id)});newGame();show('game');
      for(let i=0;i<n*3+2;i++)addDart({n:[20,19,5,18][i%4],m:i%3?1:3});const w=[mode,n,inp?'mit':'ohne','Eingabe'].join(' '),d=document.scrollingElement,g=$('#gl');
      if(d.scrollHeight>innerHeight+1||d.scrollWidth>innerWidth+1)f.push(w+': Seite scrollt');if(g.scrollHeight>g.clientHeight+1||g.scrollWidth>g.clientWidth+1)f.push(w+': Spielfeld zu gross');
      const top=$('#game>.top').getBoundingClientRect().top;for(const e of g.children)if(e.checkVisibility()&&e.getBoundingClientRect().bottom>top+1)f.push(w+': '+e.id+' ragt in die Leiste')}}return f}));
    A.deepEqual(F,[],width+'x'+height);await c.close()}))});

test('Eingabe ausblenden: bleibt nach dem Neuladen, fehlender Dart lässt sich nachtragen, ein Tipp holt sie zurück',async()=>{const p=await auf();await neu(p);await wurf(p,'T20');await p.click('#inpOff');A.ok(await p.isHidden('#kp'));
  await p.click('#turn [data-slot="1"]');await p.click('#emul [data-em="3"]');await p.click('#ekp [data-en="19"]');A.equal((await G(p)).P[0].rem,501-60-57);
  await p.click('#padUndo');A.equal((await G(p)).turn.length,1);await p.waitForTimeout(50);await p.reload();A.ok(await p.isHidden('#kp'));await p.click('#inpOn');A.ok(await p.isVisible('#kp'));await p.ende()});
