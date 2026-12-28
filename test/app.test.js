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

test('Offline: alle Dateien liegen im Speicher',async()=>{const p=await auf({sw:true});await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);await p.context().setOffline(true);await p.reload();
  A.match(await p.innerText('#sumT'),/501/);await neu(p);await wurf(p,...M180);A.equal((await G(p)).P[0].rem,321);await p.context().setOffline(false);await p.ende()});
