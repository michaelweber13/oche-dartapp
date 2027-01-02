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

test('Cricket: Marks pro Runde stehen in der Tafel, Punkte sind ab 100 für alle gleich gross',async()=>{const p=await auf();await neu(p,{mode:'cricket'});const z=()=>p.evaluate(()=>[...document.querySelectorAll('#pcs .big')].map(e=>e.style.getPropertyValue('--z')));const vor=await z();
  await wurf(p,'T20','T20','S19',...NIX,'T20');A.equal((await G(p)).P[0].cp,120);A.deepEqual(await z(),vor);A.equal(new Set(vor).size,1);
  A.deepEqual(await p.locator('#crk .mpr td').allInnerTexts(),['MPR','7.50','0.00']);await p.ende()});

test('Around the Clock: ohne Option zählt jeder Treffer ein Feld',async()=>{const p=await auf();await neu(p,{mode:'atc'});
  await wurf(p,'T1','D2','S3');const g=await G(p);A.equal(g.P[0].ti,3);A.equal(await p.locator('#kp [data-hm]').count(),1);A.doesNotMatch(await p.innerText('#hint'),/zählt/);await p.ende()});

test('Around the Clock: Double zählt 2 und Triple 3 Felder, Bull wird nie übersprungen',async()=>{const p=await auf(),t=await fernseher(p);await p.click('[data-sh=shGame]');A.ok(await p.isHidden('#atcm'));await p.selectOption('#modeSel','atc');await p.selectOption('#atcm','1');
  if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+'/atc-option.png'});await p.click('#shGame [data-shx]');A.match(await p.innerText('#sumS'),/Double zählt 2, Triple 3/);await p.click('#go');
  await p.click('#kp [data-hm="3"]');let g=await G(p);A.equal(g.P[0].ti,3,'T1 führt auf die 4');A.match(await p.innerText('#hint'),/Anna: Triple zählt 3.*wirft auf 4/);if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+'/atc-spiel.png'});
  await t.neu();A.match(await t.text('#tv .tf'),/T1 zählt 3 4 nächster Dart/);if(process.env.BILDER)await t.screenshot({path:process.env.BILDER+'/atc-tv.png'});
  await p.click('#kpUndo');A.equal((await G(p)).P[0].ti,0);await wurf(p,'D1','D1','S3');g=await G(p);A.equal(g.P[0].ti,3,'D1 führt auf die 3, ein zweites D1 zählt nicht');
  await wurf(p,...NIX,'T4','T7','T10',...NIX,'T13','T16','T19');g=await G(p);A.equal(g.P[0].ti,20,'T19 führt auf Bull, nicht ins Ziel');A.equal(g.legOver,null);
  await wurf(p,...NIX);A.equal(await p.locator('#kp [data-hm]').count(),1);await wurf(p,'S25');g=await G(p);A.ok(g.over);A.equal(g.legOver,0);
  await p.evaluate(()=>document.querySelector('[data-act=rematch]').click());await p.evaluate(()=>{OCHE.G.P[OCHE.G.cur].ti=19});await wurf(p,'T20');g=await G(p);A.equal(g.P[g.cur].ti,20,'T20 führt nur bis Bull');await t.ende();await p.ende()});

test('Around the Clock: ohne Bull ist nach der 20 Schluss',async()=>{const p=await auf(),t=await fernseher(p);A.ok(await p.isHidden('#atcb'));await p.click('[data-sh=shGame]');await p.selectOption('#modeSel','atc');await p.selectOption('#atcm','1');await p.selectOption('#atcb','0');
  if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+'/atc-option.png'});await p.click('#shGame [data-shx]');A.match(await p.innerText('#sumS'),/Triple 3, ohne Bull/);await p.click('#go');
  await p.evaluate(()=>{OCHE.G.P[0].ti=17});await wurf(p,'T18');let g=await G(p);A.equal(g.P[0].ti,19,'T18 führt auf die 20, nicht ins Ziel');A.equal(g.legOver,null);await wurf(p,'S25');A.equal((await G(p)).legOver,null);
  await p.click('#kp [data-hm="1"]');g=await G(p);A.ok(g.over);A.equal(g.legOver,0);A.match(await p.evaluate(()=>document.querySelector('#pcs').textContent),/✓/);await t.ende();await p.ende();
  const q=await auf();await neu(q,{mode:'atc',atcm:0,atcb:0});await q.evaluate(()=>{OCHE.G.P[0].ti=18});await wurf(q,'T19','D20');A.ok((await G(q)).over);await q.ende()});

test('Around the Clock: Bots spielen mit der Option bis zum Schluss',async()=>{const p=await auf();await neu(p,{mode:'atc',atcm:1,players:['bot:pro']});
  const r=await p.evaluate(()=>{clearTimeout(botT);botT=1;let n=0;while(!G.over&&n++<2000){const z=botTarget();addDart({...botThrow(z,botLvl(thrId(G.P[G.cur])).sd),src:'bot'})}return{over:G.over,n}});A.ok(r.over,'nach '+r.n+' Darts');await p.ende()});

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

test('Bossfight: Albtraum wählbar, 600 Leben pro Spieler, 3 Herzen, steht im Verlauf',async()=>{const p=await auf();await neu(p,{mode:'boss'});
  A.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#bossLv option')].map(o=>o.value)),await p.evaluate(()=>Object.keys(BOSSE)),'jede Stufe ist wählbar');
  await neu(p,{mode:'boss',boss:'night'});let g=await G(p);A.equal(g.boss.hp,1200);A.equal(g.boss.h,3);A.match(await p.innerText('#gSub'),/Stufe Albtraum/);if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+'/albtraum.png'});
  for(let i=0;i<6;i++)await wurf(p,...NIX);g=await G(p);A.ok(g.over);A.equal(g.boss.win,false);A.match(await p.innerText('#modBox'),/Fürst Madhouse gewinnt/);
  A.equal(await p.evaluate(()=>gamesLog()[0].boss.lv),'night');await p.ende()});

test('Bossfight: ohne Herzen gewinnt der Boss, auch allein',async()=>{const p=await auf();await neu(p,{mode:'boss',boss:'hard',players:['aaaaaaaa']});for(let i=0;i<4;i++)await wurf(p,...NIX);
  const g=await G(p);A.ok(g.over);A.equal(g.boss.win,false);A.equal(g.round,4);A.match(await p.innerText('#modBox'),/Lord Triple gewinnt/);A.equal(await p.evaluate(()=>JSON.parse(localStorage['oche.stats']).aaaaaaaa.wins),0);
  await p.evaluate(()=>document.querySelector('[data-act=undo]').click());A.equal((await G(p)).boss.h,1);A.equal(await p.evaluate(()=>JSON.parse(localStorage['oche.games']||'[]').length),0);await p.ende()});

test('Kein Matchdart-Moment mehr, auch nicht mit altem Spielstand',async()=>{const p=await auf();await neu(p,{start:170,legs:1,md:true});await p.evaluate(()=>{OCHE.G.md=true});await wurf(p,'T20','T20');
  A.equal(await p.evaluate(()=>document.body.classList.contains('md')),false);A.doesNotMatch(await p.innerText('#gTitle'),/matchdart/i);A.equal(await p.locator('[data-cfg=md]').count(),0);await wurf(p,'D25');A.ok((await G(p)).over);await p.ende()});

test('Blaulicht bei verfehlt: ohne eigene Wahl aus, eingeschaltet bleibt es an',async()=>{const p=await auf(),t=await fernseher(p),an=async()=>+await t.isVisible('#busse.bmiss');
  const fehl=async()=>{await p.evaluate(()=>OCHE.addDart({n:0,m:1,src:'cam',bp:[200,0]}));await t.neu();await t.waitForTimeout(300)};
  A.deepEqual(await p.$$eval('[data-cfg=missAlarm]',L=>L.map(e=>e.checked)),[false,false]);A.deepEqual(await p.$$eval('[data-cfg=busse]',L=>L.map(e=>e.checked)),[true,true]);
  await neu(p);await t.neu();await fehl();A.equal(await an(),0);
  await p.evaluate(()=>{const e=document.querySelector('.sheet [data-cfg=missAlarm]');e.checked=true;e.onchange()});await p.reload();
  A.deepEqual(await p.$$eval('[data-cfg=missAlarm]',L=>L.map(e=>e.checked)),[true,true]);await fehl();A.equal(await an(),1);await t.ende();await p.ende()});

test('Blaulicht erscheint nur auf Fernseher und zuschauenden Geräten, Sirene und Lampen bleiben am Spielgerät',async()=>{const p=await auf(),t=await fernseher(p),h=await fernseher(p,{width:390,height:800}),an=async x=>+await x.isVisible('#busse');
  for(const x of[p,t,h])await x.evaluate(()=>{window.ton=[];siren=s=>ton.push('sirene');hue.police=s=>ton.push('hue')});
  const alle=async()=>{await t.neu();await h.neu();await t.waitForTimeout(300)},wand={n:0,m:1,wall:true};
  await neu(p);await alle();await p.evaluate(d=>OCHE.addDart(d),wand);await alle();
  A.equal(await an(p),0,'nicht am Spielgerät');A.equal(await an(t),1,'Fernseher');A.equal(await an(h),1,'zuschauendes Handy');
  A.match(await t.text('#busse .bsub'),/Anna hat die Wand getroffen · \+CHF 5\.00 in die Kasse/);
  A.deepEqual(await p.evaluate(()=>ton),['sirene','hue']);A.deepEqual(await t.evaluate(()=>ton),[]);
  // dieselbe Nachricht noch einmal löst nichts aus, auch nicht auf einem Gerät, das erst jetzt dazukommt
  await t.click('#busse');await t.neu();await t.waitForTimeout(300);A.equal(await an(t),0,'nur einmal');
  const s=await fernseher(p);await s.neu();await s.waitForTimeout(300);A.equal(await an(s),0,'später dazugekommen');await s.ende();
  await p.evaluate(()=>OCHE.addDart({n:0,m:1,floor:true}));await alle();A.equal(await an(t),1);A.match(await t.text('#busse .bsub'),/Pfeil am Boden/);A.equal(await an(p),0);
  // ausgeschaltet am Spielgerät heisst überall aus
  await t.click('#busse');await p.evaluate(()=>{cfg.busse=false});await p.evaluate(d=>OCHE.addDart(d),wand);await alle();A.equal(await an(t),0);
  await h.ende();await t.ende();await p.ende()});

test('Blaulicht geht mit dem Wurf selbst hinaus, ein verpasstes kommt später nicht nach',async()=>{const p=await auf(),t=await fernseher(p);await neu(p);await t.neu();
  const N=await p.evaluate(()=>{const N=[],o=link.send;link.send=()=>{N.push(JSON.parse(link.mkMsg()))};OCHE.addDart({n:0,m:1,wall:true});link.send=o;return N});A.ok(N.length&&N[0].al,'schon die erste Nachricht nach dem Wurf trägt den Alarm');
  await wurf(p,...NIX,...NIX);await t.neu();await t.waitForTimeout(300);A.ok(await t.isHidden('#busse'));await t.ende();await p.ende()});

/* Chaos: Karte festlegen, die Reihenfolge des Stapels steht in G.ch.D */
const karte=(p,k,z=13,rest=[])=>p.evaluate(([k,z,rest])=>{const C=OCHE.G.ch;Object.assign(C,{k,z,left:KARTEN[k].v?2:1,info:'',p:0});C.D=[...rest.map(x=>[x,7]),...C.D];render()},[k,z,rest]);
test('Chaos: jede Regel rechnet richtig, Sieg bei genau 0',async()=>{const p=await auf();
  const soll={gerade:['T20 S19 D25',91],krumm:['T20 S19 D25',9],triple:['T20 S5 D5',115],double:['D20 S5 D25',185],bull:['D25 S25 T1',153],letzter:['S20 S20 T20',220],klein:['S1 D5 T20',115],kopf:['T1 S20 D25',111],gold:['S13 D13 S4',85],heiss:['S13 T13 S6',150],nachbarn:['T13 S4 S1',85],gegen:['S13 S8 S16',47],rechts:['S6 S11 S20',21],links:['S11 S6 S3',19],schwarz:['S20 S1 D25',89],weiss:['T1 D20 S25',-12],dunkel:['T20 S1 D25',109],seite:['T6 S11 S20',27],minen:['T13 S20 D4',-11],luft:['0 S20 0',-30],insel:['T13 S20 D4',27],kreuz:['T13 S20 D5',29]};
  for(const[k,[d,v]]of Object.entries(soll)){await neu(p,{mode:'chaos',start:501});await karte(p,k);A.deepEqual(await p.$$eval('#kp .boese',L=>L.map(b=>+b.dataset.n).sort((a,b)=>a-b)),await p.evaluate(()=>[...chBoese()].sort((a,b)=>a-b)),k+' rot');A.deepEqual(await p.$$eval('#kp .heiss',L=>L.map(b=>+b.dataset.n).sort((a,b)=>a-b)),await p.evaluate(()=>[...chFeld()].sort((a,b)=>a-b)),k);await wurf(p,...d.split(' '));const g=await G(p);A.equal(g.P[0].rem,501-v,k);A.equal(g.P[0].last.score,v,k);await p.evaluate(()=>{leaveGame();renderHome();show('home')})}
  A.deepEqual(await p.evaluate(()=>Object.keys(KARTEN).filter(k=>KARTEN[k].v).sort()),Object.keys(soll).sort(),'alle Regeln geprüft');
  await neu(p,{start:170});await karte(p,'triple');await wurf(p,'T20','S20','D25');const g=await G(p);A.ok(g.over);A.equal(g.P[0].rem,0);
  const d=await p.evaluate(()=>({g:gamesLog()[0],e:eloCalc().map(x=>x.e)}));A.equal(d.g.mode,'chaos');A.equal(d.g.win,'aaaaaaaa');A.deepEqual(d.e,[1000,1000],'zählt nicht für ELO');await p.ende()});

test('Chaos: schwere Karten kommen am häufigsten, Karten mit Punkteverschieben selten, danach keine goldenen Tasten mehr',async()=>{const p=await auf();await neu(p,{mode:'chaos',start:501});
  const schwer=['weiss','dunkel','seite','minen','gerade','krumm','luft','insel','kreuz'],[S,alle]=await p.evaluate(()=>[chaosStapel().map(x=>x[0]),Object.keys(KARTEN).filter(k=>KARTEN[k].v)]),wieOft=k=>S.filter(x=>x===k).length;
  for(const k of alle)A.equal(wieOft(k),schwer.includes(k)?3:1,k);A.equal(S.length-alle.reduce((a,k)=>a+wieOft(k),0),2,'zwei einmalige Karten');const rot=await p.evaluate(S=>S.filter(k=>KARTEN[k].b).length,S);A.ok(rot/S.length>.7,`${rot} von ${S.length} mit roten Feldern`);
  await karte(p,'heiss');A.equal(await p.locator('#kp .heiss').count(),1);await p.setViewportSize({width:1366,height:768});await p.evaluate(()=>{document.body.classList.add('nocam');setInp(false);render()});await p.waitForTimeout(50);A.equal(await p.locator('#miniB path[fill-opacity]').count(),3,'goldenes Feld und zwei rote auf der Scheibe');A.ok(await p.isVisible('#miniB svg'));await p.evaluate(()=>setInp(true));
  await p.evaluate(()=>{leaveGame();renderHome();show('home')});await neu(p,{mode:'x01'});A.equal(await p.locator('#kp .heiss').count(),0);await p.ende()});

test('Chaos: falsche Felder geben Punkte dazu, Anzeige mit Plus, Rückgängig nimmt sie zurück',async()=>{const p=await auf(),t=await fernseher(p);await neu(p,{mode:'chaos',start:501});await karte(p,'weiss');await wurf(p,'T20');
  let g=await G(p);A.equal(g.P[0].rem,561);A.match(await p.innerText('#turn .slot .chv.minus'),/^\+60$/);await t.neu();A.match(await t.text('#tv .tvm'),/60 dazu/);A.equal(await p.innerText('#turn .slot.t'),'+60');
  await p.click('#kpUndo');A.equal((await G(p)).P[0].rem,501);await wurf(p,'S1','T20','T4');g=await G(p);A.equal(g.P[0].rem,501-1+60-12);A.equal(g.P[0].last.score,-47);
  A.deepEqual(await p.evaluate(()=>Object.keys(KARTEN).filter(k=>KARTEN[k].b).map(k=>[...KARTEN[k].b(13)].filter(n=>KARTEN[k].f&&KARTEN[k].f(13).includes(n)).length)),Array(15).fill(0),'kein Feld ist gut und falsch zugleich');await t.ende();await p.ende()});

const rest=(p,k,r,o={})=>karte(p,k,o.z).then(()=>p.evaluate(([r,o])=>{const q=G.P[G.cur];G.cfg.out=o.out||'double';q.rem=q.tsr=r;G.turn=[];G.msg='';render()},[r,o]));
test('Chaos: genau auf 0, sonst Bust, und Double Out ist einstellbar',async()=>{const p=await auf();await p.click('[data-sh=shGame]');await p.selectOption('#modeSel','chaos');A.ok(await p.isVisible('#out'));A.ok(await p.isHidden('#din'));await p.selectOption('#out','double');if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+'/chaos-option.png'});await p.click('#shGame [data-shx]');A.match(await p.innerText('#sumS'),/Double Out/);await p.click('#go');A.match(await p.innerText('#gTitle'),/Double Out/);
  const bust=async(k,r,out,...D)=>{await rest(p,k,r,{out});await p.evaluate(()=>{G.cur=0;G.P[0].rem=G.P[0].tsr=G.P[0].rem});await wurf(p,...D);const g=await G(p);A.equal(g.cur,1,D+' beendet die Aufnahme');A.equal(g.legOver,null);A.equal(g.P[0].rem,r);A.equal(g.P[0].last.score,0);A.match(await p.evaluate(()=>document.querySelector('#pcs').textContent),/Bust/);await p.click('#kpUndo');A.equal((await G(p)).cur,0)};
  await bust('gerade',30,'single','S20','S12');await bust('gerade',20,'double','S20');await bust('krumm',20,'double','S19');await bust('triple',100,'double','T20');
  await rest(p,'double',80);await wurf(p,'D20');A.ok((await G(p)).over,'Double zählt vierfach und ist Double Out');
  for(const[out,d]of[['single','S4'],['master','T4']]){await p.evaluate(()=>{leaveGame();renderHome();show('home')});await neu(p,{out});await rest(p,'klein',out==='single'?20:60,{out});await wurf(p,d);A.ok((await G(p)).over,out)}
  await p.ende()});

test('Chaos: Checkout nach den Regeln der Karte, am Gerät und am Fernseher, mit jedem Dart neu',async()=>{const p=await auf(),t=await fernseher(p);await neu(p,{mode:'chaos',start:501});const h=()=>p.innerText('#hint');
  await rest(p,'gerade',501);A.doesNotMatch(await h(),/Checkout/,'501 ist zu viel für eine Aufnahme');
  for(const[k,r,w,o]of[['gerade',40,'D20'],['double',80,'D20'],['bull',100,'Bull'],['klein',10,'D1'],['kopf',40,'D1'],['heiss',78,'D13'],['gerade',20,'20',{out:'single'}],['heiss',39,'13',{out:'single'}]]){await rest(p,k,r,o);A.match(await h(),new RegExp('Checkout: '+w+'$'),k+' '+r)}
  await rest(p,'gerade',15);A.doesNotMatch(await h(),/Checkout/,'mit geraden Zahlen geht 15 nicht auf');
  await rest(p,'gerade',80);A.match(await h(),/Checkout: D20 D20$/);if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+'/chaos-checkout.png'});await t.neu();A.match(await t.text('#tv .tf'),/D20 nächster Dart D20 danach/);if(process.env.BILDER)await t.screenshot({path:process.env.BILDER+'/chaos-tv.png'});
  await wurf(p,'S20');A.match(await h(),/Checkout: 20 D20$/);await wurf(p,'S19');A.doesNotMatch(await h(),/Checkout/);await wurf(p,'0');
  // Gegenprobe: ein Weg genau dann, wenn es einen gibt, mit so wenig Darts wie möglich und gültigem letzten Dart. Ohne Regel derselbe wie in X01
  A.deepEqual(await p.evaluate(()=>{const f=[],ok={single:()=>1,master:d=>d.m>1,double:d=>d.m===2};for(const out in ok)for(const k in KARTEN)for(const t of[0,1,2]){G.cfg.out=out;Object.assign(G.ch,{k,z:13});G.turn=Array(t).fill({n:0,m:1});
    let S=new Set([0]);const kurz={};for(let i=t+1;i<=3;i++){const N=new Set;for(const a of S)for(const d of DARTS){const v=chVal(d,i);if(v<=0)continue;N.add(a+v);if(ok[out](d)&&!(a+v in kurz))kurz[a+v]=i-t}S=N}
    for(let r=2;r<=460;r++){const w=chaosWeg(r),n=w?w.length:undefined,sum=w?w.reduce((a,d,i)=>a+chVal(d,t+i+1),0):r;if(n!==kurz[r]||sum!==r||w&&!ok[out](w[n-1]))f.push([out,k,t,r]);
      if(!KARTEN[k].v&&r<=170&&(w||[]).map(lbl).join()!==(checkout(r,3-t,out)||[]).map(lbl).join())f.push(['x01',out,t,r])}}G.turn=[];return f.slice(0,20)}),[]);await t.ende();await p.ende()});

test('Chaos: Sofort-Karten, Dauer, Rückgängig und Korrektur ziehen dieselbe Karte',async()=>{const p=await auf();await neu(p,{mode:'chaos',start:501,chd:2});
  await karte(p,'gerade',1,['tausch','triple']);await wurf(p,'T20','T20','S20',...NIX);let g=await G(p);A.equal(g.ch.k,'gerade');A.equal(g.ch.left,1);
  await wurf(p,...NIX,'S20','0','0');g=await G(p);A.equal(g.ch.k,'tausch');A.deepEqual(g.P.map(x=>x.rem),[481,361]);A.match(g.msg,/Ben und Anna|Anna und Ben/);
  await p.click('#kpUndo');A.equal((await G(p)).ch.k,'gerade');A.deepEqual((await G(p)).P.map(x=>x.rem),[361,481]);await wurf(p,'S4');g=await G(p);A.equal(g.ch.k,'tausch');A.deepEqual(g.P.map(x=>x.rem),[477,361]);
  await wurf(p,...NIX,...NIX);g=await G(p);A.equal(g.ch.k,'triple');A.equal(g.ch.left,2);
  const tu=async(k,a)=>{await karte(p,'gerade',1,[k]);return p.evaluate(a=>{G.P.forEach((o,i)=>o.rem=o.tsr=a[i]);chaosKarte();return[G.ch.k,...G.P.map(o=>o.rem)]},a)};
  A.deepEqual(await tu('robin',[100,300]),['robin',150,250]);A.deepEqual(await tu('bremse',[40,300]),['bremse',100,300]);A.deepEqual(await tu('wind',[100,301]),['wind',100,151]);A.notEqual((await tu('tausch',[200,200]))[0],'tausch','bei Gleichstand lohnt sich der Tausch nicht');
  await p.waitForTimeout(50);const v=await G(p);await p.reload();A.deepEqual((await G(p)).ch,v.ch);await p.ende()});

test('Chaos: Bots spielen bis zum Ende, auch allein, mit 8 Spielern und im Doppel',async()=>{const p=await auf();
  const r=await p.evaluate(()=>{const o=[];for(const[pl,team]of[[['bot:easy'],false],[['bot:easy','bot:mid'],false],[['bot:easy','bot:mid','bot:hard','bot:pro'],true],[['bot:easy','bot:mid','bot:hard','bot:pro','aaaaaaaa','bbbbbbbb','guest:1','guest:2'],false]])for(let i=0;i<15;i++){Object.assign(cfg,{mode:'chaos',start:501,out:['double','master','single'][i%3],players:pl,team});newGame();clearTimeout(botT);botT=1;let n=0;while(!G.over&&n++<3000)addDart({...botThrow(botTarget(),40),src:'bot'});o.push([G.over,G.round]);leaveGame()}botT=null;return o});
  A.ok(r.every(x=>x[0]));console.log('  Chaos 501, Runden bis zum Ende:',[0,15,30,45].map(i=>r.slice(i,i+15).map(x=>x[1]).sort((a,b)=>a-b)[7]).join(', '));await p.ende()});

const karWahl=p=>p.evaluate(()=>{cfg.mode='karriere';saveCfg();renderHome()});
const karSieg=async(p,D)=>{await p.evaluate(()=>{clearTimeout(botT);botT=1});await wurf(p,...D)};
test('Karriere: Single oder Double Out steht immer im Spiel, auch am schmalen Handy und am Fernseher',async()=>{const p=await auf(),t=await fernseher(p);
  for(const[i,o]of[[0,'Single Out'],[17,'Double Out']]){await p.setViewportSize({width:1280,height:800});await p.evaluate(i=>karriere.play(i,'aaaaaaaa','h'),i);await t.neu();A.match(await t.text('#tv .tk'),new RegExp(o));
    for(const[width,height]of[[1280,800],[360,640],[320,480],[568,320]]){await p.setViewportSize({width,height});await p.evaluate(()=>{$('#piPull').classList.remove('hide');lay();fit(1)});await p.waitForTimeout(80);
      const da=await p.isVisible('#gTitle')?await p.innerText('#gTitle'):await p.innerText('#hint');A.match(da,new RegExp(o),width+'x'+height)}}
  await t.ende();await p.ende()});
test('Karriere: Sieg schaltet frei, Bonus, Niederlage, Rückgängig und Löschen',async()=>{const p=await auf();A.ok(await p.isHidden('#karBtn'));await p.click('[data-sh=shGame]');await p.selectOption('#modeSel','karriere');A.ok(await p.isHidden('#legs'));await p.selectOption('#karLv','p');A.match(await p.innerText('#sumS'),/Profi/);await p.selectOption('#karLv','h');await p.click('#shGame [data-shx]');
  A.match(await p.innerText('#sumS'),/Hobby, Quartierbeiz, Gegner 1 von 18: Beizen-Beni/);A.ok(await p.isHidden('#tourBtn'));await p.click('#ulist [data-u=bbbbbbbb]');A.equal(await p.locator('#ulist .on').innerText(),'Ben');await p.click('#ulist [data-u=aaaaaaaa]');
  await p.click('#go');A.equal((await G(p)).P[1].name,'Beizen-Beni','Startknopf bringt den nächsten Gegner');await p.evaluate(()=>{leaveGame();renderHome();show('home')});await p.click('#karBtn');
  A.match(await p.innerText('.karS'),/0 von 18/);A.equal(await p.locator('[data-kar]').count(),1);await p.click('[data-kar="0"]');let g=await G(p);A.equal(g.P[1].name,'Beizen-Beni');A.equal(+g.cfg.start,301);A.equal(g.cfg.out,'single');A.equal(await p.innerText('#gTitle'),'Single Out · Quartierbeiz');
  await karSieg(p,[...M180,...NIX,'T20','T20','S1']);g=await G(p);A.ok(g.over);A.match(await p.innerText('#modBox'),/Bonusziel geschafft/);A.match(await p.innerText('#modBox'),/Nächster: Stammtisch-Rosa/);
  A.deepEqual(await p.evaluate(()=>gamesLog()[0].kar),{lv:'h',i:0,s:2});A.deepEqual(await p.evaluate(()=>eloCalc().map(x=>x.e)),[1000,1000]);
  await p.click('#mod [data-act=undo]');A.equal(await p.evaluate(()=>karStand('aaaaaaaa','h').n),0);await wurf(p,'S1');A.equal(await p.evaluate(()=>karStand('aaaaaaaa','h').n),1);
  await p.click('[data-act=karWeiter].pri');g=await G(p);A.equal(g.P[1].name,'Stammtisch-Rosa');A.equal(OCHE_cfg(await p.evaluate(()=>JSON.stringify(cfg))),'aaaaaaaa,bbbbbbbb','die eigene Aufstellung bleibt');
  await karSieg(p,[...NIX,...M180,...NIX,'T20','T20','S1']);A.match(await p.innerText('#modBox'),/gleich nochmal versuchen/);await p.click('[data-act=kar]');
  A.match(await p.innerText('.karS'),/1 von 18 Gegnern besiegt · 2 von 36/);await p.click('[data-klv=p]');A.match(await p.innerText('.karS'),/0 von 18/);await p.click('[data-klv=h]');A.match(await p.innerText('.karS'),/1 von 18/);
  await p.evaluate(()=>gameDel(gkey(gamesLog().find(g=>g.kar.s))));await p.click('#karBack');A.match(await p.innerText('#sumS'),/Gegner 1 von 18/);await p.ende()});
function OCHE_cfg(s){const c=JSON.parse(s);A.equal(c.kar,undefined);return c.players.join()}

test('Karriere: alle 54 Gegner spielen durch, Finale mit Sätzen, Weltmeister und Abzeichen',async()=>{const p=await auf();
  const r=await p.evaluate(()=>{const o={};for(const lv of['h','v','p'])for(let i=0;i<18;i++){let D=0,P=0;const N=2;for(let k=0;k<N;k++){karriere.play(i,'aaaaaaaa',lv);clearTimeout(botT);botT=1;let n=0;while(!G.over&&n++<20000){if(G.legOver!=null){nextLeg();continue}const q=G.P[G.cur],b=isKar(q.id);addDart({...botThrow(b?karZiel(q,botTarget()):botTarget(),b?karSd(q):28),src:b?'bot':'key'})}if(!G.over)throw new Error(lv+i);const b=G.P[1];D+=b.st.darts;P+=b.st.pts;leaveGame()}(o[lv]=o[lv]||[]).push(Math.round(P/D*3))}botT=null;return{o,n:gamesLog().length,w:abzCalc('aaaaaaaa',gamesLog()).find(x=>x.k==='kar').wert}});
  console.log('  Schnitt der Gegner:',JSON.stringify(r.o));A.equal(r.n,108);A.ok(r.o.p[17]>r.o.p[0]);
  await p.evaluate(()=>{store.set('games',[{t:1,mode:'x01',start:501,win:'aaaaaaaa',kar:{lv:'h',i:16,s:1},pl:[{id:'aaaaaaaa',n:'Anna',legs:1},{id:'bot:k:h:16',n:'x',legs:0}]}]);karriere.play(17,'aaaaaaaa','h');clearTimeout(botT);botT=1});
  for(let k=0;k<4;k++){if((await G(p)).cur===1)await wurf(p,...NIX);await wurf(p,...M180,...NIX,...M180,...NIX,'T20','T19','D12');if(k<3)await p.click('[data-act=next]')}
  const g=await G(p);A.ok(g.over);A.equal(g.P[0].sets,2);A.match(await p.innerText('#modBox'),/Weltmeister/);await p.click('[data-act=kar]');A.match(await p.innerText('.karS'),/Weltmeister/);await p.ende()});

test('Karriere: unterbrochenes Spiel geht weiter und wird nicht ungefragt verworfen',async()=>{const p=await auf(),c=p.context();await karWahl(p);await p.click('#karBtn');await p.click('[data-kar="0"]');await wurf(p,'T20');await p.waitForTimeout(50);await p.close();
  const q=await c.newPage();await q.goto(s.url);A.match(await q.innerText('#laufBox'),/Karriere/);await q.click('#go');A.match(await q.innerText('#modBox'),/verworfen/);await q.click('[data-act=close]');await q.click('#karBtn');await q.click('[data-kar="0"]');A.match(await q.innerText('#modBox'),/verworfen/);await q.click('[data-act=close]');await q.click('#karBack');
  await q.click('[data-lauf=weiter]');const g=await G(q);A.equal(g.P[0].rem,241);A.deepEqual(g.cfg.kar,{lv:'h',i:0});await c.close()});

/* Fernseher: ein zweites Fenster bekommt dieselben Nachrichten wie über WLAN oder Pi */
async function fernseher(p,v={width:1920,height:1080}){const c=await b.newContext({viewport:v,serviceWorkers:'block'}),t=await c.newPage();t.fehler=[];t.on('pageerror',e=>t.fehler.push(e.message));await t.goto(s.url);await t.evaluate(()=>{link.role='display';link.disp=true;document.body.classList.add('disp')});
  t.neu=async()=>{const m=await p.evaluate(()=>link.mkMsg());await t.evaluate(m=>link.msg(m),m)};t.text=q=>t.evaluate(q=>document.querySelector(q).innerText.replace(/\s+/g,' '),q);t.ende=async()=>{A.deepEqual(t.fehler,[]);await c.close()};return t}

test('Fernseher: Vorstellung, Checkout, Spielerwechsel, Bust, Sieg und Abzeichen',async()=>{const p=await auf(),t=await fernseher(p);await t.neu();A.match(await t.text('#tv .tvm'),/Rangliste|Bereit/);
  await neu(p,{start:170,fx:true});await t.neu();A.match(await t.text('#tv .tvs'),/Gleich geht’s los.*Anna.*Ben/i);
  await t.neu();A.match(await t.text('#tv .tvs'),/Gleich geht’s los/i,'dieselbe Nachricht noch einmal stört die Szene nicht');
  await wurf(p,'T20');await t.neu();A.equal(await t.evaluate(()=>document.querySelector('#tv .tvs').className),'tvs','ein Wurf bricht die Szene ab');A.match(await t.text('#tv .tf'),/T20 getroffen T20 nächster Dart Bull danach/);
  await t.waitForTimeout(1000);A.equal(await t.text('#tv .ta .z'),'110');
  await wurf(p,'T20','T20');await t.neu();A.match(await t.text('#tv .tvs'),/Anna Bust/);await t.waitForTimeout(2000);A.match(await t.text('#tv .tvs'),/Jetzt wirft Ben 170/);await t.waitForTimeout(1200);A.match(await t.text('#tv .ta'),/Ben.*170/);
  await wurf(p,...NIX,'T20','T20');await t.neu();await wurf(p,'D25');await t.neu();await t.waitForTimeout(2800);A.match(await t.text('#tv .tvm'),/Spiel gewonnen 170 Anna/);A.ok(await t.isHidden('#mod'));await t.waitForTimeout(3500);A.match(await t.text('#tv .tvs'),/Neues Abzeichen/);
  await p.evaluate(()=>document.querySelector('[data-act=undo]').click());await t.neu();await t.waitForTimeout(100);A.equal(await t.text('#tv .ta .z'),'50');
  A.equal(await t.evaluate(()=>localStorage['oche.games']||null),null,'die Anzeige speichert keine Spiele');await t.ende();await p.ende()});

test('Fernseher: alle Modi mit 1 bis 8 Spielern ohne Fehler und ohne abgeschnittene Zahlen',async()=>{const U8=['Anna','Ben','Cem','Dora','Maximilian','Finn','Gina','Hugo'].map((name,i)=>({id:'abcdefgh'[i].repeat(8),name})),p=await auf({daten:{users:U8}}),t=await fernseher(p,{width:1366,height:768});
  for(const m of await p.evaluate(()=>Object.keys(MODES).filter(m=>m!=='karriere')))for(const n of [1,2,3,4,6,8]){if(n<2&&['killer','elim'].includes(m))continue;
    await p.evaluate(x=>{closeMod();if(G)leaveGame();Object.assign(cfg,x);newGame()},{mode:m,start:1001,players:U8.slice(0,n).map(u=>u.id)});await t.neu();await wurf(p,'T20','S1');await t.neu();
    const o=await t.evaluate(()=>[...document.querySelectorAll('#tv .z,#tv .nm,#tv .tl>*')].filter(e=>e.scrollWidth>e.clientWidth+2||e.closest('.tl')&&e.getBoundingClientRect().bottom>document.querySelector('#tv .tl').getBoundingClientRect().bottom+1).map(e=>e.className+' '+e.textContent));A.deepEqual(o,[],m+' '+n);
    if(n>1){await wurf(p,'0');await t.neu()}}await t.ende();await p.ende()});

test('Getroffene Punkte bleiben stehen, der nächste Dart löst sie sofort ab',async()=>{const p=await auf(),t=await fernseher(p);await neu(p,{fx:true});await t.neu();
  await wurf(p,'T20','T19','S5');await t.neu();await t.waitForTimeout(2000);A.match(await t.text('#tv .ta'),/Anna.*122.*379/);A.match(await t.text('#tv .tf'),/T20 getroffen T19 getroffen (S)?5 getroffen/);A.match(await t.text('#tv .tsu'),/Aufnahme \+?122/);if(process.env.BILD)await t.screenshot({path:process.env.BILD});
  await t.waitForTimeout(800);A.match(await t.text('#tv .tvs'),/Jetzt wirft Ben/);await p.waitForTimeout(1300);A.match(await p.innerText('#hint'),/Anna: \+?122/);
  await p.waitForTimeout(1300);A.doesNotMatch(await p.innerText('#hint'),/Anna/);
  await wurf(p,...M180);await t.neu();await wurf(p,'S7');await t.neu();A.match(await t.text('#tv .tf'),/7 getroffen/);A.equal(await t.locator('#tv .tsu').count(),0);A.match(await t.text('#tv .ta'),/Anna.*Aufnahme 7/);A.doesNotMatch(await p.innerText('#hint'),/180/);await t.ende();await p.ende()});

test('Bot wartet, bis die Punkte des Spielers zu sehen waren',async()=>{const p=await auf();await neu(p,{players:['aaaaaaaa','bot:easy']});await wurf(p,...M180);await p.waitForTimeout(1900);A.equal((await G(p)).turn.length,0);await p.waitForTimeout(900);A.equal((await G(p)).turn.length,1);await p.ende()});

test('Fernseher: neue Chaos-Karte und Vorstellung in der Karriere',async()=>{const p=await auf(),t=await fernseher(p);await neu(p,{mode:'chaos',start:501,fx:true});await karte(p,'gerade',1,['triple']);await p.evaluate(()=>{G.ch.left=1});await t.neu();
  await wurf(p,'T20','S19');await t.neu();A.match(await t.text('#tv .tch'),/Gerade Sache/);A.match(await t.text('#tv .tf'),/T20 getroffen 19 19 dazu/);await wurf(p,'0');await t.neu();await wurf(p,...NIX);await t.neu();await t.waitForTimeout(2800);A.match(await t.text('#tv .tvs'),/Neue Karte .*Triple-Rausch/i);
  await p.evaluate(()=>{leaveGame();karriere.play(0,'aaaaaaaa','h');clearTimeout(botT);botT=1});await t.neu();A.match(await t.text('#tv .tvs'),/Beizen-Beni.*Runde schlechter/);await t.ende();await p.ende()});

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

test('Deutscher Caller: eigene Aufnahme, gleiche Ansagen wie Englisch, Wechsel lädt die andere Datei',async()=>{const p=await auf(),D=[];p.on('request',q=>{const m=q.url().match(/caller-(..)\.mp3/);if(m)D.push(m[1])});await p.click('body');
  const r=await p.evaluate(async()=>{const L=[];speechSynthesis.speak=x=>L.push(x.text);const S=AudioBufferSourceNode.prototype,st=S.start,T=[];S.start=function(t,o,d){T.push([o,d,this.buffer.duration]);return st.call(this,t,o,d)};
    const gleich=Object.keys(caller.tab.en).sort().join()===Object.keys(caller.tab.de).sort().join(),ende={};
    for(const l of['de','en']){cfg.caller=l;await caller.load();await caller.ac.resume();ende[l]=Math.max(...Object.values(caller.tab[l]).map(([o,d])=>o+d))<=caller.buf.duration;caller.play(['s180','r40']);ende[l+'start']=T.splice(0).map(x=>x[0]).join()===[caller.tab[l].s180[0],caller.tab[l].r40[0]].join();caller.stop()}
    caller.tab.de={};cfg.caller='de';await caller.load();caller.play(['s60'])||caller.fallback(['s60','r40']);return{gleich,ende,L}});
  A.deepEqual(r,{gleich:true,ende:{de:true,destart:true,en:true,enstart:true},L:['60']});A.deepEqual([...new Set(D)],['de','en']);await p.ende()});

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
test('Fernseher wach halten: alle Fassungen laufen, bei einem Fehler oder Hänger kommt die nächste',async()=>{const p=await auf(),t=await ohneLock(p);let zu=/wach\.mp4/;await t.route('**/video/*',r=>zu&&zu.test(r.request().url())?r.fulfill({status:401,contentType:'text/html',body:'nein'}):r.continue());
  await neu(p);await t.neu();await t.waitForFunction(()=>{wach.takt();return wach.art===1});await t.lauft();
  await t.waitForTimeout(300);await t.evaluate(()=>wach.takt());await t.waitForTimeout(300);await t.evaluate(()=>wach.takt());await t.waitForTimeout(300);await t.evaluate(()=>wach.takt());A.equal(await t.evaluate(()=>store.get('wachArt')),'film','die laufende Fassung wird gemerkt');
  await t.evaluate(()=>{const v=wach.v;Object.defineProperty(v,'currentTime',{configurable:true,get:()=>7});wach.pos=7;wach.pz=Date.now()-15e3;wach.takt();delete v.currentTime});A.equal(await t.evaluate(()=>wach.ARTEN[wach.art]),'mse');await t.lauft();A.equal(await t.evaluate(()=>wach.v.videoWidth),640);
  zu=null;await t.evaluate(()=>{wach.art=0;wach.lade();wach.spiele()});await t.lauft();await t.zu();await p.ende()});
test('Fernseher wach halten: Hinweis, wenn der Fernseher das Video erst nach einem Tastendruck erlaubt',async()=>{const p=await auf(),t=await ohneLock(p,"const o=HTMLMediaElement.prototype.play;let ok=0;addEventListener('keydown',()=>ok=1,true);HTMLMediaElement.prototype.play=function(){return ok?o.call(this):Promise.reject(new DOMException('x','NotAllowedError'))};");
  await neu(p);await t.neu();await t.waitForSelector('#wachH');await t.keyboard.press('Enter');await t.lauft();await t.waitForSelector('#wachH',{state:'detached'});await t.zu();await p.ende()});
test('Wach halten: das Zählgerät selbst bekommt kein Video',async()=>{const p=await auf();await neu(p);await p.evaluate(()=>wach.takt());A.equal(await p.locator('#wachV').count(),0);await p.ende()});

test('iPhone vom Home-Bildschirm: Ränder bleiben frei, mit Pi-Zeile scrollt nichts, auch die Startseite nicht',async()=>{const U=['Anna','Maximilian','Cem','Christopher','Eva','Sebastian','Gina','Alexander'].map((name,i)=>({id:'u'+i,name}));
  await Promise.all([[402,874,{top:62,bottom:34}],[375,667,{top:20,bottom:0}],[375,547,{}],[320,454,{}],[874,402,{left:62,right:62,bottom:21}]].map(async([width,height,insets])=>{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),F=[];
    p.on('pageerror',e=>F.push(e.message));await(await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets});await c.addInitScript(u=>{localStorage.setItem('oche.users',JSON.stringify(u));localStorage.setItem('oche.cfg',JSON.stringify({start:501,out:'double',legs:3,sets:0,fx:false,caller:'off',busse:false}))},U);
    await p.goto(s.url);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);if(width<height&&height>500)A.ok(await p.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+1),'Startseite scrollt '+width+'x'+height);
    F.push(...await p.evaluate(({top=0,bottom=0,left=0,right=0})=>{const f=[];for(const inp of[true,false]){setInp(inp);for(const mode in MODES)if(mode!=='karriere')for(const n of[2,4,8]){Object.assign(cfg,{mode,team:false,players:users.slice(0,n).map(u=>u.id)});newGame();show('game');
      $('#piCam').textContent='📷 Bitte Darts ziehen';for(const k of['piCam','piPull'])$('#'+k).classList.remove('hide');fit(true);const w=[mode,n,inp?'mit':'ohne','Eingabe'].join(' '),d=document.scrollingElement,g=$('#gl');
      if(d.scrollHeight>innerHeight+1||g.scrollHeight>g.clientHeight+1||g.scrollWidth>g.clientWidth+1)f.push(w+': zu gross');
      for(const e of[$('#pcs'),$('#game>.top'),$('#piPull')]){const r=e.getBoundingClientRect();if(r.top<top||r.bottom>innerHeight-bottom+8||r.left<left||r.right>innerWidth-right)f.push(w+': '+(e.id||'Leiste')+' liegt im Rand')}}}return f},insets));
    A.deepEqual(F,[],width+'x'+height);await c.close()}))});

test('Handy: jede Spielart passt ohne Scrollen auf den Bildschirm, mit und ohne Eingabe',async()=>{const U8=['Anna','Maximilian','Cem','Christopher','Eva','Sebastian','Gina','Alexander'].map((name,i)=>({id:'u'+i,name}));
  await Promise.all([[360,560],[375,547],[390,664],[667,331],[844,390]].map(async([width,height])=>{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),F=[];p.on('pageerror',e=>F.push(e.message));
    await c.addInitScript(u=>{localStorage.setItem('oche.users',JSON.stringify(u));localStorage.setItem('oche.cfg',JSON.stringify({start:501,out:'double',legs:3,sets:0,fx:false,caller:'off',busse:false}))},U8);await p.goto(s.url);
    F.push(...await p.evaluate(()=>{const f=[];for(const inp of[true,false]){setInp(inp);for(const mode in MODES)if(mode!=='karriere')for(const[n,team]of[[2],[3],[4],[5],[6],[8],[4,true],[8,true]]){Object.assign(cfg,{mode,team:!!team,rounds:{shanghai:7,high:10},legs:3,sets:mode==='x01'?3:0,players:users.slice(0,n).map(u=>u.id)});newGame();show('game');
      for(let i=0;i<n*3+2;i++)addDart({n:[20,19,5,18][i%4],m:i%3?1:3});const w=[mode,n,team?'im Doppel':'',inp?'mit':'ohne','Eingabe'].join(' '),d=document.scrollingElement,g=$('#gl');
      if(d.scrollHeight>innerHeight+1||d.scrollWidth>innerWidth+1)f.push(w+': Seite scrollt');if(g.scrollHeight>g.clientHeight+1||g.scrollWidth>g.clientWidth+1)f.push(w+': Spielfeld zu gross');
      const top=$('#game>.top').getBoundingClientRect().top;for(const e of g.children)if(e.checkVisibility()&&e.getBoundingClientRect().bottom>top+1)f.push(w+': '+e.id+' ragt in die Leiste')}}return f}));
    A.deepEqual(F,[],width+'x'+height);await c.close()}))});

test('Handy: jede Chaos-Karte ist ganz lesbar und die Karriere passt ohne Scrollen',async()=>{await Promise.all([[360,560],[390,664],[667,331],[844,390]].map(async([width,height])=>{
  const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),F=[];p.on('pageerror',e=>F.push(e.message));
  await c.addInitScript(()=>{localStorage.setItem('oche.users',JSON.stringify(['Anna','Maximilian','Cem','Christopher'].map((name,i)=>({id:'u'+i,name}))));localStorage.setItem('oche.cfg',JSON.stringify({start:501,out:'double',legs:3,sets:0,fx:false,caller:'off',busse:false}))});await p.goto(s.url);
  const go=await p.evaluate(()=>{cfg.mode='karriere';renderHome();const a=$('#go').getBoundingClientRect(),k=$('#karBtn').getBoundingClientRect();return a.bottom<=innerHeight+1&&k.height>0});A.ok(go,'Startknopf sichtbar');
  F.push(...await p.evaluate(()=>{const f=[],pr=w=>{const g=$('#gl'),d=document.scrollingElement;if(d.scrollHeight>innerHeight+1||d.scrollWidth>innerWidth+1||g.scrollHeight>g.clientHeight+1||g.scrollWidth>g.clientWidth+1)f.push(w+': passt nicht');
      const top=$('#game>.top').getBoundingClientRect().top;for(const e of g.children)if(e.checkVisibility()&&e.getBoundingClientRect().bottom>top+1)f.push(w+': '+e.id+' ragt in die Leiste')};
    for(const inp of[true,false]){setInp(inp);for(const n of[2,4]){Object.assign(cfg,{mode:'chaos',legs:3,sets:0,players:users.slice(0,n).map(u=>u.id)});newGame();show('game');
      for(const k in KARTEN){Object.assign(G.ch,{k,z:20,left:2,nr:G.ch.nr+1,info:''});if(KARTEN[k].tu){G.P.forEach((q,i)=>q.rem=90-i);G.P[n-1].rem=300;G.ch.info=KARTEN[k].tu()}render();
        const w=[k,n,inp?'mit':'ohne','Eingabe'].join(' ');pr(w);const q=$('#chaos'),r=q.getBoundingClientRect();for(const e of q.querySelectorAll('b,span')){const x=e.getBoundingClientRect();if(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+1||x.top<r.top||x.bottom>r.bottom)f.push(w+': Text abgeschnitten')}}}
      for(const i of[0,4,17]){leaveGame();karriere.play(i,'u1','h');clearTimeout(botT);pr('Karriere '+i+(inp?' mit':' ohne'))}leaveGame()}return f}));
  A.deepEqual(F,[],width+'x'+height);await c.close()}))});

test('Eingabe ausblenden: bleibt nach dem Neuladen, fehlender Dart lässt sich nachtragen, ein Tipp holt sie zurück',async()=>{const p=await auf();await neu(p);await wurf(p,'T20');await p.click('#playSet');await p.click('#shPlay label:has([data-cfg=inp])');await p.click('#shPlay [data-shx]');A.ok(await p.isHidden('#kp'));
  await p.click('#turn [data-slot="1"]');await p.click('#emul [data-em="3"]');await p.click('#ekp [data-en="19"]');A.equal((await G(p)).P[0].rem,501-60-57);
  await p.click('#padUndo');A.equal((await G(p)).turn.length,1);await p.waitForTimeout(50);await p.reload();A.ok(await p.isHidden('#kp'));await p.click('#inpOn');A.ok(await p.isVisible('#kp'));await p.ende()});

/* Pi-Kameras ohne Pi: Befehle mitschreiben, Treffer von Hand einspeisen */
const piSpiel=async()=>{const p=await auf();await neu(p);await p.evaluate(()=>{piNet.st={dev:'x',seq:0};piNet.mine=true;piNet.on=true;piNet.kam={ok:3};piNet.send=()=>{};window.CMD=[];piNet.post=async(a,b)=>{if(a==='cmd')CMD.push(b);return{}};
    let cs=piNet.ack=1;window.kam=(t,x)=>piNet.wurf({t,cs:++cs,...x})});return p};
const kam=(p,t,x)=>p.evaluate(([t,x])=>kam(t,x),[t,x]),cmds=p=>p.evaluate(()=>CMD.splice(0).map(c=>[c.cmd,c.k,c.n,c.id].join()));

test('Pi-Kameras: nach Rückgängig 5 Sekunden Pause, gezogene Darts füllen nicht mit Fehlwürfen auf',async()=>{const p=await piSpiel();
  await kam(p,'dart',{n:20,m:1,id:'a'});await kam(p,'dart',{n:3,m:1,id:'b'});await p.click('#kpUndo');A.deepEqual(await cmds(p),['undo,1,5,b']);
  await kam(p,'dart',{n:7,m:1,id:'c'});A.equal((await G(p)).turn.length,1,'Treffer während der Pause zählt nicht');A.match((await cmds(p))[0],/^undo,1,[1-5],c$/);
  await p.evaluate(()=>{piNet.sperr=0});await kam(p,'pulled',{n:1});let g=await G(p);A.equal(g.cur,0);A.equal(g.turn.length,1);
  await wurf(p,'T3');A.deepEqual(await cmds(p),['korr,,3,b'],'Korrektur kommt beim Lernen an');
  await kam(p,'dart',{n:5,m:1,id:'d'});g=await G(p);A.equal(g.cur,1);A.equal(g.P[0].rem,501-20-9-5);
  // Aufnahme von Hand fertig: Kameras zählen sofort wieder
  await p.click('#kpUndo');await wurf(p,'S1');await kam(p,'dart',{n:19,m:3,id:'e'});g=await G(p);A.equal(g.cur,1);A.equal(g.turn.length,1);
  // ohne Korrektur füllt das Ziehen wie bisher auf
  await kam(p,'pulled',{n:1});A.equal((await G(p)).cur,0);await p.ende()});

test('Pi-Kameras: Pause, solange das Korrekturfenster offen ist',async()=>{const p=await piSpiel();await kam(p,'dart',{n:20,m:1,id:'a'});await kam(p,'dart',{n:3,m:1,id:'b'});
  await p.click('#turn [data-slot="0"]');A.deepEqual(await cmds(p),['pause,,60,']);await kam(p,'dart',{n:7,m:1,id:'c'});await kam(p,'pulled',{n:2});A.equal((await G(p)).turn.length,2);await cmds(p);
  await p.click('#ekp [data-en="5"]');A.deepEqual(await cmds(p),['pause,,1,','korr,,5,a']);A.deepEqual((await G(p)).turn.map(d=>d.n),[5,3]);
  await p.click('#turn [data-slot="0"]');await p.click('#modBox [data-act=close]');A.deepEqual(await cmds(p),['pause,,60,','pause,,1,']);await p.ende()});

test('Schnelles Tippen zoomt am iPhone nicht: alle Tasten mit touch-action manipulation',async()=>{const p=await auf();await neu(p);
  A.deepEqual(await p.evaluate(()=>[...new Set([...document.querySelectorAll('body,#game *')].filter(e=>e.tagName!=='CANVAS').map(e=>getComputedStyle(e).touchAction))]),['manipulation']);await p.ende()});

test('Heatmap zurücksetzen: nur die Heatmap wird leer, alte Würfe kommen beim Zusammenführen nicht zurück',async()=>{const p=await auf();await neu(p,{start:170});await wurf(p,'T20','T20','0',...NIX,'S10','D20');await p.evaluate(()=>{leaveGame();renderHome();show('home')});
  const alt=await p.evaluate(()=>statsData());A.equal(alt.games.length,1);A.ok(alt.heat.aaaaaaaa.n>=5);
  await p.click('#openStats');await p.click('#stats [data-st=hm]');await p.click('#heatReset');A.match(await p.innerText('#modBox'),/Nur die Heatmap/);await p.click('[data-act=close]');A.deepEqual((await p.evaluate(()=>statsData())).heat,alt.heat,'Abbrechen ändert nichts');
  await p.click('#heatReset');await p.click('[data-act=heat0]');const neuS=await p.evaluate(()=>statsData());A.deepEqual(neuS.heat,{});A.match(await p.innerText('#heatTop'),/Noch keine/);A.ok(await p.isDisabled('#heatReset'));
  for(const k of['users','games','stats','hist','kasse','dbl','gdel'])A.deepEqual(neuS[k],alt[k],k);
  await p.evaluate(d=>{impData=d;applyImport(true)},alt);A.deepEqual(await p.evaluate(()=>statsData().heat),{},'Zusammenführen holt sie nicht zurück');
  await p.evaluate(()=>{Object.assign(cfg,{start:170});newGame();show('game')});await wurf(p,'T20','T20','0',...NIX,'S10','D20');await p.evaluate(()=>{leaveGame();renderHome();show('home')});const n=await p.evaluate(()=>statsData());A.equal(n.heat.aaaaaaaa.s['20_3'],2);
  await p.evaluate(()=>{const g=gamesLog();gameDel(gkey(g[1]))});A.deepEqual((await p.evaluate(()=>statsData())).heat,n.heat,'altes Spiel löschen zieht nichts mehr ab');
  await p.evaluate(d=>{impData=d;applyImport(false)},alt);A.deepEqual((await p.evaluate(()=>statsData())).heat,alt.heat,'Ersetzen holt den alten Stand');await p.ende()});

test('Heatmap zurücksetzen: Abgleich über den Pi',()=>{const PS=require('../lib/pisync.js'),t=Date.now()-10000,h=(n,k)=>({a:{s:{'20_1':n},pts:[[1,2,k]],n}}),spiel=(dt,n,k)=>({t:t+dt,mode:'x01',k,h:{a:{'20_1':n}},pl:[{id:'a',legs:1}],win:'a'});
  const S=PS.empty(),op=o=>PS.applyOp(S,o);op({y:'user',u:{id:'a',name:'A'}});op({y:'heat',h:h(3,'k1'),t:t+1});op({y:'game',g:spiel(1,3,'k1')});op({y:'dbl',d:{a:{20:[2,1]}}});const alt=JSON.parse(JSON.stringify(S));
  op({y:'heat',h:h(4,'k3'),t:t+200});op({y:'game',g:spiel(200,4,'k3')});op({y:'heat0',t:t+100});A.deepEqual(S.heat,h(4,'k3'),'Würfe nach dem Zeitpunkt bleiben');A.equal(S.games.length,2);A.deepEqual(S.dbl,alt.dbl);
  op({y:'heat',h:h(9,'k0'),t:t+50});A.equal(S.heat.a.n,4,'verspätete alte Würfe zählen nicht');op({y:'heat0',t:t+20});A.equal(S.heat.a.n,4,'älteres Zurücksetzen zählt nicht');
  const B=JSON.parse(JSON.stringify(alt));B.games.push(spiel(300,5,'k4'));B.heat=h(8,'k1');B.heat.a.pts.push([3,4,'k4']);op({y:'base',d:B});A.equal(S.heat.a.n,9);A.equal(S.heat.a.pts.length,2);op({y:'base',d:B});A.equal(S.heat.a.n,9,'nichts zählt doppelt');
  op({y:'delgame',k:PS.gkey(spiel(1)),t:1});A.equal(S.heat.a.n,9);op({y:'delgame',k:PS.gkey(spiel(200)),t:1});A.equal(S.heat.a.n,5);
  const N=PS.empty();PS.applyOp(N,{y:'base',d:S});A.equal(N.heat0,S.heat0,'neuer Pi übernimmt den Zeitpunkt');A.equal(N.heat.a.n,5);
  const V=JSON.parse(JSON.stringify(alt));PS.applyOp(V,{y:'base',d:S});A.ok(V.heat.a.n>0&&!V.heat0,'ein fremder Stand leert keine vorhandene Heatmap')});

test('Busse löschen: bleibt beim Abgleich mit dem Pi weg, bewusster Import holt sie zurück',()=>{const PS=require('../lib/pisync.js'),x={t:1000,id:'aaaaaaaa',k:'wall',a:5},y={t:2000,id:'aaaaaaaa',k:'floor',a:2},z={t:3000,id:'aaaaaaaa',a:5},K={b:[x,y],p:[z]},cp=o=>JSON.parse(JSON.stringify(o));
  const S=PS.empty(),op=o=>PS.applyOp(S,cp(o));op({y:'kasse',k:K});const alt=cp(S);op({y:'delbusse',k:PS.kkey(x),t:9});
  A.deepEqual(S.kasse.b,[y]);A.deepEqual(S.kasse.p,[z],'Bezahltes bleibt');
  op({y:'kasse',k:K});A.deepEqual(S.kasse.b,[y],'verspätete Buchung');op({y:'base',d:alt});A.deepEqual(S.kasse.b,[y],'alter Stand eines Geräts');
  op({y:'base',d:alt,imp:true,still:true});A.deepEqual(S.kasse.b,[y],'Abgleich zwischen zwei Geräten');
  const V=cp(alt);PS.applyOp(V,{y:'base',d:cp(S)});A.deepEqual(V.kasse.b,[x,y],'ein fremder Stand löscht nichts Vorhandenes (dafür braucht es die PIN)');
  const N=PS.empty();PS.applyOp(N,{y:'base',d:cp(S)});PS.applyOp(N,{y:'base',d:cp(alt)});A.deepEqual(N.kasse.b,[y],'neu aufgesetzter Pi merkt sich die Löschung');
  op({y:'base',d:alt,imp:true});A.deepEqual(S.kasse.b.map(b=>b.t).sort(),[1000,2000],'Import');op({y:'base',d:alt});A.equal(S.kasse.b.length,2);
  op({y:'delbusse',k:PS.kkey(x),t:9});op({y:'wipe'});op({y:'kasse',k:K});A.equal(S.kasse.b.length,2,'nach „Alles löschen“ ist nichts mehr vorgemerkt')});

test('Busse löschen: in der Kasse, ohne Pi, und beim Abgleich zweier Geräte',async()=>{const t=Date.now()-1e6,b=(i,k='wall',a=5)=>({t:t+i,id:'aaaaaaaa',k,a}),kasse={b:[b(1),b(2,'floor',2),...Array.from({length:30},(_,i)=>b(10+i,'floor',2))],p:[{t:t+5,id:'aaaaaaaa',a:5}]};
  const p=await auf({daten:{kasse}});await p.click('#openStats');await p.click('#stats [data-st=ka]');const alt=await p.evaluate(()=>statsData()),K=()=>p.evaluate(()=>kasseGet());
  A.equal(await p.locator('[data-bdel]').count(),25);await p.click('#kaMore');A.equal(await p.locator('[data-bdel]').count(),32,'auch ältere Bussen, Zahlungen ohne Knopf');
  await p.locator('[data-bdel]').last().click();A.match(await p.innerText('#modBox'),/Anna[\s\S]*Dart in der Wand[\s\S]*CHF 5\.00/);await p.click('[data-act=close]');A.deepEqual(await K(),kasse,'Abbrechen ändert nichts');
  await p.locator('[data-bdel]').last().click();await p.click('[data-act=delbusse]');let n=await K();A.equal(n.b.length,31);A.ok(!n.b.some(x=>x.k==='wall'));A.deepEqual(n.p,kasse.p);A.match(await p.innerText('#kaBox'),/31 Bussen · 0× Wand/);
  await p.evaluate(d=>syncMerge(d),alt);A.equal((await K()).b.length,31,'das andere Gerät hat sie noch');
  await p.evaluate(d=>{impData=d;applyImport(true)},alt);A.equal((await K()).b.length,32,'bewusster Import');
  await p.evaluate(({d,k})=>{d.kasse={b:[],p:[],del:{[k]:1}};syncMerge(d)},{d:alt,k:`${t+1}|aaaaaaaa|wall|5`});A.equal((await K()).b.length,31,'auf dem anderen Gerät gelöscht');
  await p.evaluate(()=>{const e=statsData();e.kasse={b:[],p:[]};impData=e;applyImport(false)});A.deepEqual(await K(),{b:[],p:[]});await p.ende()});

const C3=[...U,{id:'cccccccc',name:'Cleo'}],drei=o=>auf({daten:{users:C3},...o}),IDS=C3.map(u=>u.id);
const bo=(p,...mm)=>p.evaluate(mm=>{for(const x of mm)OCHE.addDart(x==null?{n:0,m:1,wall:true}:{n:25,m:1,bp:[x,0],src:'cam'})},mm);
const namen=g=>g.P.map(o=>o.name).join(' ');

test('Bull-Off: der Abstand bestimmt die ganze Wurfreihenfolge, auch in den nächsten Legs',async()=>{const p=await drei();await neu(p,{players:IDS,bulloff:true,start:170,legs:2});
  await p.waitForFunction(()=>OCHE.G.boWait||OCHE.G.bo);await p.evaluate(()=>{OCHE.G.boWait=false;OCHE.G.bo={dec:false,k:0,r:[],auto:true}});
  await bo(p,60,30,5);let g=await G(p);A.equal(namen(g),'Cleo Ben Anna');A.equal(g.cur,0);A.equal(g.starter,0);A.equal(g.round,1);
  A.match(await p.innerText('.bol'),/1\. Cleo\s+5\.0 mm\s+2\. Ben\s+30\.0 mm\s+3\. Anna\s+60\.0 mm/);
  await wurf(p,...NIX);g=await G(p);A.equal(g.P[g.cur].name,'Ben');await wurf(p,...NIX);g=await G(p);A.equal(g.P[g.cur].name,'Anna');await wurf(p,...NIX);g=await G(p);A.equal(g.P[g.cur].name,'Cleo');A.equal(g.round,2);
  await wurf(p,'T20','T20','D25');await p.click('[data-act=next]');g=await G(p);A.equal(g.P[g.cur].name,'Ben');await p.ende()});

test('Bull-Off: Gleichstand vorne wird wiederholt, dahinter bleibt die bisherige Reihenfolge',async()=>{const p=await drei();await neu(p,{players:IDS,bulloff:true});
  await p.evaluate(()=>{OCHE.G.boWait=false;OCHE.G.bo={dec:false,k:0,r:[],auto:true}});
  await bo(p,5,5.2,40);let g=await G(p);A.equal(g.bo.k,0);A.equal(namen(g),'Anna Ben Cleo');
  await bo(p,null,null,8);g=await G(p);A.equal(namen(g),'Cleo Anna Ben');await p.ende()});

test('Bull-Off von Hand: der Reihe nach antippen, Antippen nimmt auch zurück',async()=>{const p=await drei();await neu(p,{players:IDS,bulloff:true});
  await p.evaluate(()=>{OCHE.G.boWait=false;bullOff(false)});const tipp=n=>p.click(`#mod [data-act=bull]:has-text("${n}")`);
  await tipp('Ben');A.equal(namen(await G(p)),'Anna Ben Cleo');await tipp('Ben');await tipp('Cleo');await tipp('Anna');
  const g=await G(p);A.equal(namen(g),'Cleo Anna Ben');A.equal(g.bo,null);A.equal(g.cur,0);A.ok(await p.isHidden('#mod'));await p.ende()});

test('Bull-Off im Entscheidungs-Leg: Gewinner beginnt, die Plätze auf der Anzeige bleiben',async()=>{const p=await auf();await neu(p,{bulloff:true,start:170,legs:2});
  await p.evaluate(()=>{OCHE.G.boWait=false});await wurf(p,'T20','T20','D25');await p.click('[data-act=next]');await wurf(p,'T20','T20','D25');await p.click('[data-act=next]');
  await p.click('#mod [data-act=bull]:has-text("Ben")');const g=await G(p);A.equal(namen(g),'Anna Ben');A.equal(g.cur,1);A.equal(g.starter,1);await p.ende()});

const W=ms=>new Promise(r=>setTimeout(r,ms)),alt4=p=>p.evaluate(()=>{OCHE.G.legT-=4000}),alt9=p=>p.evaluate(()=>{OCHE.G.legT-=9000});
test('Nächstes Leg: der erste Dart nach dem Ziehen startet es und zählt schon',async()=>{const p=await piSpiel();await neu(p,{start:40,legs:2});
  await kam(p,'dart',{n:20,m:2,id:'a'});let g=await G(p);A.equal(g.legOver,0);A.match(await p.innerText('#modBox'),/Einfach weiterwerfen, Ben beginnt/);
  await kam(p,'dart',{n:1,m:1,id:'b'});g=await G(p);A.equal(g.legOver,0,'gleich mit dem Siegdart: gehört noch zum alten Leg');A.equal(g.leg,1);
  await kam(p,'pulled',{n:1});A.equal((await G(p)).legOver,0,'Ziehen allein startet nichts');
  await kam(p,'dart',{n:5,m:1,id:'c'});g=await G(p);A.equal(g.leg,2);A.equal(g.cur,1);A.equal(g.P[1].rem,35);A.equal(g.P[0].rem,40);A.equal(g.P[0].legs,1);A.ok(await p.isHidden('#mod'));
  // Rückgängig: erst der Dart, dann das ganze Leg
  await p.click('#kpUndo');g=await G(p);A.equal(g.leg,2);A.equal(g.P[1].rem,40);await p.click('#kpUndo');g=await G(p);A.equal(g.leg,1);A.equal(g.P[0].legs,0);
  // drittes Leg genauso, nach dem Spielende startet nichts mehr
  await p.evaluate(()=>{piNet.sperr=0;piNet.zur.n=0});await kam(p,'dart',{n:20,m:2,id:'d'});await alt4(p);await kam(p,'dart',{n:20,m:2,id:'e'});await alt4(p);g=await G(p);A.deepEqual(g.P.map(o=>o.legs),[1,1]);
  await kam(p,'dart',{n:20,m:2,id:'f'});g=await G(p);A.ok(g.over);A.equal(g.leg,3);await alt4(p);await kam(p,'pulled',{n:1});await kam(p,'dart',{n:20,m:1,id:'g'});g=await G(p);A.ok(g.over);A.equal(g.leg,3);await p.ende()});

test('Nächstes Leg: beginnt der Bot, geht es von selbst los; ohne Kamera wartet es auf den Knopf',async()=>{const p=await piSpiel(),P={start:40,legs:3,players:['aaaaaaaa','bot:easy']};await neu(p,P);
  await kam(p,'dart',{n:20,m:2,id:'a'});await alt4(p);await W(700);A.equal((await G(p)).leg,1);await alt9(p);await p.waitForFunction(()=>OCHE.G.leg===2);A.equal((await G(p)).cur,1);await p.waitForFunction(()=>OCHE.G.P[1].st.darts>0);
  await p.evaluate(()=>{piNet.kam={ok:0}});await neu(p,P);await wurf(p,'D20');A.ok(await p.isHidden('#legNx'));await alt9(p);await W(700);A.equal((await G(p)).leg,1);await p.click('[data-act=next]');A.equal((await G(p)).leg,2);await p.ende()});

test('Nächstes Leg: vor dem Entscheidungs-Leg kommt das Bull-Off von selbst, ein früher Dart zählt dort',async()=>{const p=await piSpiel();await neu(p,{start:40,legs:2,bulloff:true});await W(400);await p.evaluate(()=>{OCHE.G.bo=null;closeMod()});
  await kam(p,'dart',{n:20,m:2,id:'a'});await alt4(p);await kam(p,'dart',{n:20,m:2,id:'b'});let g=await G(p);A.deepEqual(g.P.map(o=>o.legs),[1,1]);A.match(await p.innerText('#legNx'),/Bull-Off/);
  await alt4(p);await kam(p,'dart',{n:25,m:1,bp:[9,0],id:'c'});g=await G(p);A.equal(g.leg,3);A.equal(g.bo.k,1);A.equal(g.P[0].st.darts,1,'Dart aufs Bull zählt keine Punkte');await p.ende()});

test('Nächstes Leg: Killer startet von selbst, damit man die neuen Zahlen vor dem Wurf sieht, der Fernseher zeigt den Hinweis',async()=>{const p=await piSpiel(),t=await fernseher(p);await neu(p,{mode:'killer',legs:2,lives:1});
  await p.evaluate(()=>{const[a,b]=OCHE.G.P;for(const n of[a.kn,b.kn])kam('dart',{n,m:2,id:'k'+n})});A.equal((await G(p)).legOver,0);
  await t.evaluate(m=>link.msg(m),await p.evaluate(()=>link.mkMsg()));await t.waitForFunction(()=>/Gleich geht es weiter, Ben beginnt/.test(document.querySelector('.tz')?.textContent||''));
  await alt9(p);await p.waitForFunction(()=>OCHE.G.leg===2&&OCHE.G.legOver==null);A.deepEqual(t.fehler,[]);await p.ende()});

test('Startseite: wer am meisten gespielt hat, steht zuerst, bei Gleichstand und ohne Spiele wie angelegt',async()=>{const st=n=>({games:n,wins:0,darts:0,pts:0,x01d:0,s180:0,hiCo:0,coA:0,coH:0,bestAvg:0,bestLeg:0,modes:{}}),namen=p=>p.locator('#ulist button').allInnerTexts();
  const p=await auf({daten:{users:[{id:'dddddddd',name:'Dora'},...U,{id:'cccccccc',name:'Cem'},{id:'eeeeeeee',name:'Eva'}],stats:{aaaaaaaa:st(2),bbbbbbbb:st(2),cccccccc:st(10)},cfg:{mode:'x01',start:501,out:'double',din:0,legs:1,sets:0,players:['aaaaaaaa'],caller:'off',fx:false}}});
  A.deepEqual(await namen(p),['Cem','1. Anna','Ben','Dora','Eva']);
  // Antippen ändert nur die Wurfreihenfolge, nicht die Plätze
  await p.click('#ulist [data-u=bbbbbbbb]');A.deepEqual(await namen(p),['Cem','1. Anna','2. Ben','Dora','Eva']);await p.click('#ulist [data-u=aaaaaaaa]');
  await neu(p,{start:40});await wurf(p,'D20');A.ok((await G(p)).over);await p.reload();A.deepEqual(await namen(p),['Cem','1. Ben','Anna','Dora','Eva'],'nach dem Spiel liegt Ben vor Anna');await p.ende()});
