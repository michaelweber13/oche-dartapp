/* Spiel-Engine: Regeln aller Modi, Undo, Bull-Off, Ergebnis speichern */
/* ---------- Game engine ---------- */
const MODES={x01:'X01',cricket:'Cricket',atc:'Around the Clock',shanghai:'Shanghai',elim:'Elimination',high:'Highscore',killer:'Killer',split:'Split Score',revier:'Revier',bobs:"Bob's 27",drill:'Doppel-Challenge',boss:'Bossfight',chaos:'Chaos',karriere:'Karriere'};
const RULES={
  chaos:'Herunterspielen auf 0, aber eine Karte ändert ständig die Regeln: Mal zählt ein bestimmtes Feld dreifach, mal die rechte Hälfte der Scheibe doppelt, mal ziehen nur weisse Felder ab und schwarze geben Punkte dazu. Gute Felder leuchten golden, falsche rot. Selten verschiebt eine Karte Punkte zwischen den Spielern. Am Schluss musst du wie in X01 genau auf 0 kommen, sonst ist es ein Bust. Ob der letzte Dart ein Double sein muss, stellst du beim Check-out ein. Reicht eine Aufnahme, steht der Weg nach den Regeln der Karte da. Weil viel Glück dabei ist, zählt Chaos nicht für die ELO.',
  karriere:'Allein gegen 18 Bots, von der Quartierbeiz bis zur Weltmeisterschaft. „Spiel starten“ bringt dich zum nächsten Gegner. Wer gewinnt, kommt weiter, und für das Bonusziel gibt es einen zweiten Stern. Unter „Alle Gegner“ siehst du deinen Stand und kannst Spiele wiederholen. Die Karriere zählt nicht für die ELO.',
  boss:'Alle spielen zusammen gegen den Boss. Jeder geworfene Punkt ist Schaden, Treffer auf die Schwachstelle zählen doppelt. Nach jeder Runde schlägt der Boss zurück und kostet euch ein gemeinsames Herz. Ihr wehrt den Schlag ab, wenn ihr die Schwachstelle zusammen so oft trefft, wie ihr Spieler seid (Double zählt 2, Triple 3). Im letzten Drittel wird er wütend, dann kostet jeder Schlag 2 Herzen.',
  drill:'Training: Ein Ziel-Doppel, eine feste Zeit (Standard 5 Minuten). Die Uhr startet mit dem ersten Dart. Jeder Treffer im Ziel-Doppel zählt einen Punkt. Läuft die Zeit ab, wird die Runde noch fertig geworfen. Mehr Treffer gewinnt.',
  bobs:'Doppel-Training: Start mit 27 Punkten. Pro Aufnahme der Reihe nach D1 bis D20, zum Schluss Bull. Jeder Treffer addiert den Doppelwert. Triffst du mit allen 3 Darts nicht, wird der Doppelwert abgezogen. Unter 0 = Game Over.',
  x01:'Von der Startzahl auf genau 0 herunterspielen.',
  cricket:'15–20 und Bull je dreimal treffen, um sie zu schließen. Treffer auf eigene geschlossene Zahlen geben Punkte, solange ein Gegner sie noch offen hat.',
  atc:'Der Reihe nach 1 bis 20 treffen, zum Schluss Bull. Auf Wunsch zählt ein Double 2 Felder und ein Triple 3: Triple 5 bringt dich direkt auf die 8. Bull lässt sich abschalten, dann ist die 20 das letzte Feld. Das letzte Feld muss immer getroffen werden.',
  shanghai:'Runde 1 zählt nur die 1, Runde 2 nur die 2 usw. Single, Double und Triple der Zielzahl in einer Aufnahme ist „Shanghai“ und gewinnt sofort. Sonst gewinnt die höchste Punktzahl.',
  elim:'Von 0 hochzählen bis genau zum Ziel (drüber = Bust). Wer am Ende seiner Aufnahme genau den Punktestand eines Gegners trifft, schickt diesen zurück auf 0.',
  high:'So viele Punkte wie möglich in einer festen Zahl von Runden.',
  killer:'Jeder bekommt eine Zahl. Erst das eigene Double treffen, dann ist man Killer. Killer nehmen mit dem Double der Gegnerzahl ein Leben. Das eigene Double als Killer kostet ein eigenes Leben. Wer übrig bleibt, gewinnt.',
  revier:'Jedes Feld (1–20 und Bull) braucht 3 Treffer, um es zu erobern (Double zählt 2, Triple 3). Auf einem Feld im Aufbau nimmst du dem Gegner pro Treffer einen weg. Ein erobertes Feld bleibt beim Besitzer, bis ein Gegner selbst 3 Treffer darauf hat, dann gehört es ihm. Der Besitzer kann verteidigen: Jeder eigene Treffer nimmt den Angreifern einen Treffer weg. Wer zuerst die eingestellte Zahl an Feldern ganz besitzt (3 Treffer), gewinnt.',
  split:'Start mit 40 Punkten. Ziele der Reihe nach: 15, 16, beliebiges Double, 17, 18, beliebiges Triple, 19, 20, Bull. Treffer zählen ihren Wert, wer in einer Runde nichts trifft, wird halbiert.'};
const CR=[20,19,18,17,16,15,25];
const ATC=[...Array(20)].map((_,i)=>i+1).concat(25);
// Around the Clock: Anzahl Felder (ohne Bull 20) und um wie viele Felder ein Treffer weiterbringt. Das letzte Feld wird nie übersprungen
const atcN=()=>G.cfg.atcb===0?20:ATC.length;
const atcHop=(p,m)=>+G.cfg.atcm?Math.max(1,Math.min(m,atcN()-1-p.ti)):1;
const SPLIT=[15,16,'D',17,18,'T',19,20,25];
const splitLbl=t=>t==='D'?'beliebiges Double':t==='T'?'beliebiges Triple':bu(t);
const splitHit=(t,d)=>t==='D'?d.m===2:t==='T'?d.m===3:d.n===t;
const RVC=['#c8102e','#1e6bd6','#0a8a4a','#d69a1e','#7a3cc8','#e0601e','#11898a','#8a5a2b'];
const rvOwn=i=>Object.values(G.rv||{}).filter(f=>f.o===i&&f.n>=3).length;
const SCORE_MODES=['shanghai','elim','high','split','bobs','drill','boss'];
function dClock(){if(!G||G.cfg.mode!=='drill')return'';if(!G.dend)return `${G.cfg.dmin||5}:00 · startet mit dem ersten Dart`;const l=Math.max(0,G.dend-Date.now()),m=Math.floor(l/60000),s2=Math.floor(l%60000/1000);return l>0?`${m}:${String(s2).padStart(2,'0')}`:'0:00 · Runde fertig werfen'}
setInterval(()=>{if(G&&G.cfg.mode==='drill'&&G.legOver==null){const e=document.getElementById('dclock');if(e)e.textContent=dClock()}},500);
function dblRec(p,k,h){const id=thrId(p);if(noTrack(id)||train.mute)return;G.dbl=G.dbl||{};const o=G.dbl[id]=G.dbl[id]||{},a=o[k]=o[k]||[0,0];a[0]++;if(h)a[1]++}
function dblFlush(){if(!G||!G.dbl)return;const D=store.get('dbl',{});for(const[id,o]of Object.entries(G.dbl)){const u=D[id]=D[id]||{},gd=((G.gdb=G.gdb||{})[id]=G.gdb[id]||{});for(const[k,[a,h]]of Object.entries(o))for(const y of[u,gd]){const x=y[k]=y[k]||[0,0];x[0]+=a;x[1]+=h}}if(Object.keys(G.dbl).length)piNet.op('dbl',{d:G.dbl});G.dbl={};store.set('dbl',D)}
const bobDone=p=>p.lives<=0||p.ti>=ATC.length;
const maxRounds=()=>({shanghai:+G.cfg.rounds.shanghai,high:+G.cfg.rounds.high,split:9}[G.cfg.mode]||0);
let G=null, hist=[];

function newStats(){return{darts:0,pts:0,scores:[],first9:[],s180:0,s140:0,s100:0,hi:0,coA:0,coH:0,hiCo:0,legDarts:[],marks:0}}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function newGame(){lauf.fertig();lauf.verwerfen();if(cam.wasLive&&!cam.live&&!document.body.matches('.phone:not(.quer)')&&!link.disp){cam.wasLive=false;cam.startLive()}
  G={cfg:JSON.parse(JSON.stringify(cfg)),cur:0,starter:0,leg:1,turn:[],over:false,legOver:null,msg:'',
    P:(()=>{let ids=cfg.rnd?shuffle(cfg.players):cfg.players.slice();if(cfg.team&&cfg.mode!=='boss'&&ids.length>=4&&ids.length%2===0&&!ids.some(isTeam))ids=mkTeams(ids);
      return ids.map(id=>({id,name:uname(id),members:isTeam(id)?teamIds(id):null,mi:0,legs:0,sl:0,sets:0,st:newStats(),last:null,best:0}))})(),set:1,fines:[],hdm:{}};
  if(isBoss())Object.assign(G.cfg,{legs:1,sets:0,bulloff:false,team:false});
  G.nm={};G.elo={};try{const E=Object.fromEntries(eloCalc().map(r=>[r.id,Math.round(r.e)]));for(const p of G.P)for(const x of p.members||[p.id]){G.nm[x]=uname0(x);const e=G.cfg.kar?null:isBot(x)?(BOT_ELO[x.split(':')[1]]||900):E[x];if(e!=null)G.elo[x]=e}}catch(e){}
  resetLeg(); hist=[];if(cfg.rnd&&G.P.length>1)G.msg=`Zufällige Reihenfolge: ${G.P.map(p=>p.name).join(', ')}`+(G.msg?' · '+G.msg:'');if(gGuest())G.msg=(G.msg?G.msg+' · ':'')+'Spiel mit Gast: zählt nicht für Statistik und ELO'; render();if(isBoss())caller.call('boss');if(G.cfg.bulloff&&G.P.length>1){const canCam=!document.body.matches('.phone:not(.quer)')&&!link.disp;if(canCam&&!piNet.cam()&&!piNet.kamAus()&&!(cam.live&&cam.Hi&&document.body.classList.contains('nocam'))){G.boWait=true;G.msg=(G.msg?G.msg+' · ':'')+'Bull-Off startet, sobald du die Kamera gestartet und „Kamerabild aus“ gedrückt hast (ohne Kamera einfach losspielen)';render()}else setTimeout(()=>{if(G&&G.legOver==null&&G.P.every(o=>!o.legD))bullOff(false)},300)}
}
function resetLeg(){
  const nums=ATC.slice(0,20).sort(()=>Math.random()-.5);
  G.P.forEach((p,i)=>{p.rem=G.cfg.start;p.tsr=G.cfg.start;p.inn=!+G.cfg.din;p.marks={};CR.forEach(n=>p.marks[n]=0);p.cp=0;p.ti=0;p.legD=0;p.legTurns=0;p.last=null;
    p.sc=G.cfg.mode==='split'?40:G.cfg.mode==='bobs'?27:0;p.tsc=p.sc;p.kn=nums[i];p.lives=G.cfg.mode==='bobs'?1:+G.cfg.lives;p.killer=false});
  G.cur=G.starter;G.turn=[];G.legOver=null;G.round=1;G.msg='';G.rv={};G.dend=null;if(isBoss())bossInit();if(isChaos())chaosInit();
}
function snap(){hist.push(JSON.stringify(G));if(hist.length>200)hist.shift()}
function lastDart(g){if(g.turn.length)return g.turn[g.turn.length-1];let best=null;for(const p of g.P)if(p.last&&p.last.darts.length&&(!best||p.last.t>best.t))best={d:p.last.darts[p.last.darts.length-1],t:p.last.t||0};return best&&best.d}
function undo(){if(!hist.length)return;const removed=lastDart(G);if(G.over)lauf.zurueck();G=JSON.parse(hist.pop());
  if(removed&&removed.src==='cam'&&removed.raw)learn.pending={raw:removed.raw,cur:G.cur,len:G.turn.length,t:Date.now()};else learn.pending=null;
  G.hold=null;closeMod();render();cam.afterUndo();if(!train.mute&&!(removed&&removed.src==='bot')){piNet.zurueck(removed);if(removed&&removed.pid)piNet.offen.push({id:removed.pid,gid:G.gid,cur:G.cur,len:G.turn.length})}}
// learning from corrections: how far the real tip lies along the dart axis from the detected one
const learn={pending:null,
  get(){return store.get('learn',{along:0,n:0})},
  observe(raw,d){if(!cam.Hi||!(raw.ax||raw.ay))return;let obs;
    if(d.pt){const x=d.pt[0]*W,y=d.pt[1]*raw.h;obs=(x-raw.x)*raw.ax+(y-raw.y)*raw.ay;if(Math.hypot(x-raw.x,y-raw.y)>45)obs=null}
    else{const cur=this.get().along;let bs=null;for(let s=-40;s<=40;s+=.5){const[bx,by]=app(cam.Hi,raw.x+raw.ax*s,raw.y+raw.ay*s),q=scoreAt(bx,by);if(q.n===d.n&&q.m===d.m&&(bs===null||Math.abs(s-cur)<Math.abs(bs-cur)))bs=s}obs=bs}
    if(obs===null)return;obs=Math.max(-30,Math.min(30,obs));const L=this.get(),k=Math.min(L.n,15);
    L.along=(L.along*k+obs)/(k+1);L.n++;store.set('learn',L);learnUI()}};
function learnUI(){const L=learn.get();const e=$('#learnInfo');if(e)e.textContent=L.n?`Gelernt aus ${L.n} Korrektur${L.n>1?'en':''}: Spitze ${L.along>=0?'+':''}${L.along.toFixed(1)} px entlang des Darts`:'Noch keine Korrekturen gelernt. Korrigiere erkannte Darts mit „Rückgängig“ und tippe dann die richtige Stelle oder Zahl ein, dann lernt die App mit.'}

// ist gerade eine Kamera angeschlossen, die mitzählt?
const camOn=()=>cam.live||piNet.cam();
// Cricket und Ziel-Modi: 0 heißt „zählt nicht“ (anderes Feld oder daneben), also kein echter Fehlwurf
const crZero=d=>tgMode()&&d.n===0&&(d.src||'key')==='key';
function addDart(d){
  if(d.src==='cam')legWeiter();
  if(G&&G.bo&&!G.over&&G.legOver==null)return boDart(d);
  if(!G||G.over||G.legOver!=null)return{ended:false};
  const pi=G.cur,fid=thrId(G.P[pi]);if(!train.mute&&!G.turn.length)train.finalize();
  const cb=d.src==='cam'&&d.bp?Math.hypot(...d.bp):0,wall=d.wall||cb>ringR(),miss=!wall&&!d.floor&&d.n===0&&(cb>170||(!d.src&&d.miss&&camOn()));
  // vor addDart0, damit der Alarm schon mit diesem Wurf an die Anzeigen geht
  if(!train.mute&&!link.disp&&cfg.busse!==false){const k=d.floor?'floor':wall?'wall':miss&&cfg.missAlarm===true?'miss':'';if(k)alarmLos(G.P[pi].name,k)}
  const r=addDart0(d);
  if(r.ended&&cam.live&&d.src!=='cam'){cam.state='wait';cam.status('Bitte Darts ziehen')}
  if(train.mute)return r;
  if(wall)fineAdd(fid,'wall');if(d.floor)fineAdd(fid,'floor');
  if(r.ended){train.capture(pi);if(!link.disp){if(cfg.fx!==false)celebCheck(pi);caller.turn(pi)}if(d.src!=='bot')piNet.cmd('ended')}
  if(!link.disp&&cfg.fx!==false)setTimeout(fxShow,0);return r}
function addDart0(d){
  snap();G.msg='';
  const p=G.P[G.cur],st=p.st,mode=G.cfg.mode;
  const pend=learn.pending;learn.pending=null;
  d={n:d.n,m:d.n===0?1:d.m,pt:d.pt||null,src:d.src||'key',raw:d.raw||null,bp:d.bp||null,floor:d.floor||undefined,pid:d.pid||undefined};
  if(d.src!=='bot'&&d.src!=='auto')piNet.lern(d);
  if(pend&&pend.cur===G.cur&&pend.len===G.turn.length&&Date.now()-pend.t<180000&&d.src!=='cam'&&!crZero(d))learn.observe(pend.raw,d);
  G.turn.push(d);st.darts++;p.legD++;{const gd=G.gd=G.gd||{};(gd[G.cur]=gd[G.cur]||[]).push([d.n,d.m])}{const hid=thrId(p);if(!noTrack(hid)&&!crZero(d)){G.hdm=G.hdm||{};(G.hdm[hid]=G.hdm[hid]||[]).push(d.bp?[d.n,d.m,d.bp[0],d.bp[1]]:[d.n,d.m])}}
  if(mode==='x01'){
    let v=val(d);
    if(!p.inn){if(d.m===2)p.inn=true;else v=0}
    const before=p.rem,out=G.cfg.out;
    if(out!=='single'&&((before<=40&&before%2===0)||before===50))st.coA++;
    if(out!=='single'&&p.inn&&((before<=40&&before%2===0&&before>1)||(before===50&&d.n===25)))dblRec(p,before===50?25:before/2,d.m===2&&val(d)===before);
    const nr=before-v;
    if(istBust(nr,d)){d.bust=true;p.rem=p.tsr;return endTurn()}
    p.rem=nr;
    if(nr===0){st.coH++;st.hiCo=Math.max(st.hiCo,p.tsr);return endLeg(G.cur)}
  }else if(mode==='chaos'){
    d.v=chVal(d,G.turn.length);const nr=p.rem-d.v;if(istBust(nr,d)){d.bust=true;p.rem=p.tsr;return endTurn()}p.rem=nr;if(!nr)return endLeg(G.cur);
  }else if(mode==='cricket'){
    if(CR.includes(d.n)){
      const had=p.marks[d.n],tot=had+d.m;p.marks[d.n]=Math.min(3,tot);st.marks+=d.m;
      const extra=tot-Math.max(3,had);
      if(extra>0&&G.P.some(o=>o!==p&&o.marks[d.n]<3))p.cp+=extra*d.n;
    }
    if(CR.every(n=>p.marks[n]>=3)&&G.P.every(o=>o===p||p.cp>=o.cp))return endLeg(G.cur);
  }else if(mode==='bobs'){
    const tg=ATC[p.ti];dblRec(p,tg,d.n===tg&&d.m===2);if(d.n===tg&&d.m===2)p.sc+=val(d);
  }else if(mode==='drill'){
    const tg=+G.cfg.dtarget,h=d.n===tg&&d.m===2;dblRec(p,tg,h);if(h)p.sc++;if(!G.dend)G.dend=Date.now()+(+G.cfg.dmin||5)*60000;
  }else if(mode==='atc'){
    if(d.n===ATC[p.ti]){const k=atcHop(p,d.m);p.ti+=k;if(k>1){d.hop=k;G.msg=`${p.name}: ${d.m===3?'Triple':'Double'} zählt ${k}`}
      if(p.ti>=atcN())return endLeg(G.cur)}
  }else if(mode==='shanghai'){
    if(d.n===G.round){p.sc+=val(d);
      const ms=new Set(G.turn.filter(x=>x.n===G.round).map(x=>x.m));
      if(ms.has(1)&&ms.has(2)&&ms.has(3)){G.msg='Shanghai!';return endLeg(G.cur)}}
  }else if(mode==='high'){p.sc+=val(d)}
  else if(mode==='boss'){const r=bossDart(p,d);if(r)return r}
  else if(mode==='split'){if(splitHit(SPLIT[G.round-1],d))p.sc+=val(d)}
  else if(mode==='elim'){
    const ns=p.sc+val(d),T=+G.cfg.etarget;
    if(ns>T){d.bust=true;p.sc=p.tsc;return endTurn()}
    p.sc=ns;if(ns===T)return endLeg(G.cur);
  }else if(mode==='revier'){
    if(d.n>0){const me=G.cur,f=G.rv[d.n]||{o:-1,n:0},nm=bu(d.n),was=f.o>=0&&f.o!==me?G.P[f.o]:null;st.marks+=d.m;
      f.a=f.a||{};
      if(f.o>=0&&f.n>=3){ // conquered field: attackers need 3 hits of their own to take it over, the owner defends
        if(f.o===me){let k=0;for(const x in f.a){if(f.a[x]>0){f.a[x]=Math.max(0,f.a[x]-d.m);k++}}if(k)G.msg=`${p.name} verteidigt ${nm}`}
        else{f.a[me]=(f.a[me]||0)+d.m;
          if(f.a[me]>=3){f.o=me;f.n=3;f.a={};G.msg=`${p.name} erobert ${nm} von ${was.name}!`}
          else G.msg=`${p.name} greift ${was.name}s Feld ${nm} an (${f.a[me]}/3)`}}
      else if(f.o<0||f.o===me){f.o=me;f.n=Math.min(3,f.n+d.m);if(f.n>=3){f.a={};G.msg=`${p.name} erobert ${nm}`}}
      else{const left=f.n-d.m;if(left>0)f.n=left;else if(left===0){f.o=-1;f.n=0;G.msg=`${p.name} macht ${nm} wieder frei`}else{f.o=me;f.n=Math.min(3,-left);if(f.n>=3)G.msg=`${p.name} erobert ${nm}`}}
      G.rv[d.n]=f;
      if(rvOwn(me)>=+G.cfg.fields)return endLeg(me)}
  }else if(mode==='killer'){
    if(d.m===2&&d.n>=1&&d.n<=20){
      if(d.n===p.kn){if(!p.killer){p.killer=true;G.msg=`${p.name} ist jetzt Killer!`}else{p.lives--;G.msg=`${p.name} trifft sich selbst!`}}
      else if(p.killer){const o=G.P.find(o=>o.kn===d.n&&o.lives>0);if(o){o.lives--;G.msg=o.lives>0?`${o.name} verliert ein Leben`:`${o.name} ist raus!`}}
      const alive=G.P.filter(o=>o.lives>0);
      if(alive.length===1)return endLeg(G.P.indexOf(alive[0]));
      if(p.lives<=0)return endTurn();
    }
  }
  if(G.turn.length>=3)return endTurn();
  render();return{ended:false};
}
// X01 und Chaos: Rest nr nach Dart d überworfen oder nicht nach dem gewählten Check-out beendet
const istBust=(nr,d,out=G.cfg.out)=>nr<0||(out!=='single'&&nr===1)||(nr===0&&out==='double'&&d.m!==2)||(nr===0&&out==='master'&&d.m===1);
function turnScore(){const p=G.P[G.cur],m=G.cfg.mode;
  if(m==='revier')return G.turn.reduce((k,d)=>k+(d.n>0?d.m:0),0)+' Tr.';
  if(m==='x01'||m==='chaos')return G.turn.some(d=>d.bust)?0:p.tsr-p.rem;
  if(SCORE_MODES.includes(m))return G.turn.some(d=>d.bust)?0:p.sc-p.tsc;
  if(m==='killer')return G.turn.filter(d=>d.m===2).length+'× D';
  return G.turn.reduce((a,d)=>a+val(d),0)}
function recordTurn(){
  const p=G.P[G.cur],st=p.st;
  if(G.cfg.mode==='x01'){const sc=turnScore();st.pts+=sc;st.scores.push(sc);p.legTurns++;
    if(p.legTurns<=3)st.first9.push(sc);
    if(sc===180)st.s180++;else if(sc>=140)st.s140++;else if(sc>=100)st.s100++;st.hi=Math.max(st.hi,sc)}
  p.last={darts:G.turn,score:turnScore(),t:Date.now()};
}
const topSc=()=>G.P.reduce((w,o,i)=>o.sc>G.P[w].sc?i:w,0);
function endTurn(){
  const p=G.P[G.cur];if(p.members)p.mi=((p.mi||0)+1)%p.members.length;
  if(G.cfg.mode==='split'&&!G.turn.some(d=>splitHit(SPLIT[G.round-1],d))){p.sc=Math.ceil(p.sc/2);G.msg=`${p.name} wird halbiert`}
  if(G.cfg.mode==='bobs'){const tg=ATC[p.ti],dv=tg===25?50:tg*2;if(!G.turn.some(d=>d.n===tg&&d.m===2)){p.sc-=dv;G.msg=`${p.name}: kein D${bu(tg)}, minus ${dv}`}
    if(p.sc<0){p.lives=0;G.msg=`${p.name} ist unter 0: Game Over!`}p.ti++}
  recordTurn();
  if(G.cfg.mode==='split'&&p.last)p.last.score=p.sc-p.tsc;
  if(G.cfg.mode==='elim'&&!G.turn.some(d=>d.bust)&&p.sc>0)G.P.forEach(o=>{if(o!==p&&o.sc===p.sc){o.sc=0;o.tsc=0;G.msg=`${p.name} schickt ${o.name} zurück auf 0!`}});
  G.hold={p:G.cur,darts:G.turn,score:p.last?p.last.score:'',t:Date.now()};setTimeout(()=>{if(G&&G.hold&&Date.now()-G.hold.t>=HALT-100){G.hold=null;render()}},HALT+50);
  p.tsr=p.rem;p.tsc=p.sc;G.turn=[];
  const N=G.P.length;let nx=G.cur;
  do{nx=(nx+1)%N;if(nx===G.starter)G.round++}while((G.cfg.mode==='killer'&&G.P[nx].lives<=0)||(G.cfg.mode==='bobs'&&bobDone(G.P[nx])&&!G.P.every(bobDone)));
  if(G.cfg.mode==='bobs'&&G.P.every(bobDone)){let w=0;G.P.forEach((o,i)=>{const a=G.P[w];if((o.lives>0)-(a.lives>0)>0||((o.lives>0)===(a.lives>0)&&(o.lives>0?o.sc>a.sc:o.ti>a.ti)))w=i});G.cur=w;return endLeg(w,true)}
  if(G.cfg.mode==='drill'&&G.dend&&Date.now()>=G.dend&&nx===G.starter){const w=topSc();G.msg='Zeit abgelaufen!';G.cur=w;return endLeg(w,true)}
  if(isBoss()&&nx===G.starter&&bossStrike()){G.round--;return bossEnd(false,true)}
  if(isChaos()&&nx===G.starter)chaosRunde();
  G.cur=nx;
  const mr=maxRounds();
  if(mr&&G.round>mr){const w=topSc();if(G.P.filter(o=>o.sc===G.P[w].sc).length>1)G.msg='Gleichstand, der Erste in der Wurfreihenfolge gewinnt';G.cur=w;return endLeg(w,true)}
  render();return{ended:true};
}
function endLeg(w,recorded){
  G.cur=w;if(!recorded)recordTurn();
  const p=G.P[w];p.legs++;p.sl=(p.sl||0)+1;p.st.legDarts.push(p.legD);
  G.P.forEach(o=>o.best=Math.max(o.best||0,o.sc||0));
  G.legOver=w;G.legT=Date.now();G.zug=false;G.turn=[];G.setWon=false;
  if(+G.cfg.sets>0){if(p.sl>=+G.cfg.legs){p.sets=(p.sets||0)+1;G.setWon=true;G.P.forEach(o=>o.sl=0);G.set=(G.set||1)+1;if(p.sets>=+G.cfg.sets){G.over=true;saveResult()}}}
  else if(p.legs>=+G.cfg.legs){G.over=true;saveResult()}
  G.nx=G.over||!camOn()?'':legHinweis();render();showLegEnd();return{ended:true};
}
function isDecider(){if(G.P.length!==2)return false;const L=+G.cfg.legs,S=+G.cfg.sets;
  if(S>0)return G.P.every(o=>(o.sets||0)===S-1&&(o.sl||0)===L-1);return L>1&&G.P.every(o=>o.legs===L-1)}
setInterval(()=>{if(!G||!G.boWait)return;if(G.legOver!=null||G.P.some(o=>o.legD)){G.boWait=false;return}if(cam.live&&cam.Hi&&document.body.classList.contains('nocam')&&$('#mod').classList.contains('hide')){G.boWait=false;bullOff(false)}},500);
function bullOff(dec){if(!G)return;const auto=(cam.live&&!!cam.Hi)||(piNet.mine&&piNet.cam());if(auto)piNet.cmd('max',{n:G.P.length});G.bo={dec,k:0,r:[],ord:[],auto};boShow();if(auto)boBots();lauf.merken()}
/* Ergebnis des Bull-Offs: ord = Plätze vom nächsten zum weitesten. Die ganze Wurfreihenfolge richtet sich danach, auch in den nächsten Legs.
   Im Entscheidungs-Leg (immer zu zweit) wechselt nur der Anwurf, damit die beiden auf der Anzeige nicht mitten im Match die Seite tauschen. */
function boOrdnen(ord,mm){const dec=G.bo&&G.bo.dec;G.bo=null;if(!dec){G.P=ord.map(i=>G.P[i]);ord=ord.map((_,i)=>i)}G.starter=G.cur=ord[0];
  G.msg=`${G.P[ord[0]].name} gewinnt das Bull-Off${mm!=null?` (${mm.toFixed(1)} mm)`:''} und beginnt`+(G.P.length>2?`. Reihenfolge: ${ord.map(i=>G.P[i].name).join(', ')}`:'');render();return ord[0]}
// von Hand: der Reihe nach antippen, nochmal antippen nimmt zurück. Der Letzte ergibt sich von selbst
function boTipp(i){const b=G&&G.bo;if(!b)return;const o=b.ord=b.ord||[];if(o.includes(i))o.splice(o.indexOf(i),1);else o.push(i);
  if(o.length<G.P.length-1)return boShow();const rest=G.P.map((_,k)=>k).filter(k=>!o.includes(k));boOrdnen([...o,...rest]);closeMod()}
function boShow(res){const b=G&&G.bo;if(!b&&!res)return;const dec=b?b.dec:res.dec,P=G.P,r=res?res.r:b.r,k=res?P.length:b.k,mm=x=>x>=900?'daneben':x.toFixed(1)+' mm';
  const rows=P.map((o,i)=>{const x=r.find(q=>q.i===i);return `<div class="bor ${res&&res.w===i?'win':''} ${!res&&i===k?'now':''}"><span>${i+1}. ${esc(o.name)}</span><b>${x?mm(x.dist):i===k&&!res?'wirft …':'–'}</b></div>`}).join('');
  modal(`<h2>${dec?'🔥 Entscheidungs-Leg!':'🎯 Bull-Off'}</h2><p>${dec?'Sudden Death: Das nächste Leg entscheidet das Match. ':''}${res?`<b>${esc(P[res.w].name)}</b> ist am nächsten am Bull und beginnt.${P.length>2?' Danach geht es in dieser Reihenfolge weiter.':''}`:b.auto?`Werft nacheinander je einen Dart aufs Bull, <b>${esc(P[k].name)}</b> zuerst. Die Kamera misst den Abstand zur Mitte. Pfeile erst ziehen, wenn alle geworfen haben.`:P.length>2?'Jeder wirft einen Dart aufs Bull. Die Kamera ist aus, darum hier der Reihe nach antippen: zuerst wer am nächsten dran ist, dann der Zweitnächste und so weiter. Nochmal antippen nimmt zurück.':'Jeder wirft einen Dart aufs Bull. Wer näher dran ist, beginnt. Die Kamera ist aus, darum hier von Hand wählen.'}</p>
  ${b&&b.auto||res?`<div class="bol">${rows}</div>`:''}
  ${res?'':`<div class="row">${G.P.map((o,i)=>`<button class="${b.auto?'':'pri'}" data-act="bull" data-i="${i}">${P.length>2?((b.ord||[]).includes(i)?`${b.ord.indexOf(i)+1}. `:'')+esc(o.name):esc(o.name)+' war näher'}</button>`).join('')}<button data-act="close">Überspringen</button></div>`}`)}
function boBots(){const b=G&&G.bo;while(b&&G.bo===b&&b.k<G.P.length&&isBot(thrId(G.P[b.k]))){const sd=botLvl(thrId(G.P[b.k])).sd*.55;boDart({bp:[gauss()*sd,gauss()*sd],src:'bot'})}}
function boDart(d){const b=G.bo;if(!b||b.k>=G.P.length)return{ended:false};const dist=d.bp&&!d.wall&&!d.floor?Math.hypot(d.bp[0],d.bp[1]):999;b.r.push({i:b.k,dist});b.k++;
  if(b.k<G.P.length){boShow();if(d.src!=='bot')boBots();return{ended:false}}
  const best=Math.min(...b.r.map(x=>x.dist)),win=b.r.filter(x=>Math.abs(x.dist-best)<.5);
  if(win.length>1||best>=900){b.k=0;b.r=[];piBull();boShow();$('#modBox p').insertAdjacentHTML('afterbegin','<b style="color:var(--gold)">Gleichstand, nochmal werfen! Erst Pfeile ziehen. </b>');boBots();return{ended:true}}
  // bei gleichem Abstand weiter hinten bleibt die bisherige Reihenfolge
  const L=[...b.r].sort((x,y)=>x.dist-y.dist||x.i-y.i);piBull();const w=boOrdnen(L.map(x=>x.i),best);boShow({dec:b.dec,r:b.dec?b.r:L.map((x,i)=>({i,dist:x.dist})),w});
  setTimeout(()=>{if(G&&!G.bo&&$('#modBox .bol .win'))closeMod()},3500);return{ended:true}}
function nextLeg(){G.starter=(G.starter+1)%G.P.length;G.leg++;resetLeg();closeMod();render();
  if(isDecider()){G.msg=G.cfg.bulloff?'Entscheidungs-Leg: Sudden Death!':'Entscheidungs-Leg!';render();if(G.cfg.bulloff)bullOff(true)}}

/* Weiterwerfen statt „Nächstes Leg“ antippen: der erste Dart, den die Kamera nach dem gewonnenen Leg sieht, startet das nächste und zählt dort.
   Ein Dart gleich mit oder nach dem Siegdart gehört noch zum alten Leg: er zählt erst, wenn die Darts gezogen sind (zug) oder 3 s vorbei sind. */
function legWeiter(){if(!G||G.over||G.legOver==null||train.mute||link.disp||!G.zug&&Date.now()-G.legT<3000)return;nextLeg()}
// Hier wartet das nächste Leg nicht auf einen Dart: ein Bot beginnt, das Bull-Off steht an, oder es gelten neue Zahlen und Karten, die man vor dem Wurf sehen muss
const LEG_AUTO=8000,legBull=()=>!!G.cfg.bulloff&&isDecider(),legStart=()=>G.P[(G.starter+1)%G.P.length],legAuto=()=>legBull()||isChaos()||G.cfg.mode==='killer'||isBot(thrId(legStart()));
const legHinweis=()=>legBull()?'Gleich geht es mit dem Bull-Off weiter':legAuto()?`Gleich geht es weiter, ${legStart().name} beginnt`:`Einfach weiterwerfen, ${legStart().name} beginnt`;
setInterval(()=>{if(G&&G.legOver!=null&&!G.over&&G.legT&&Date.now()-G.legT>=LEG_AUTO&&!link.disp&&camOn()&&!$('#game').classList.contains('hide')&&legAuto())nextLeg()},500);

const avg=st=>st.darts?(st.pts/st.darts*3):0;
const a9=st=>st.first9.length?st.first9.reduce((a,b)=>a+b,0)/st.first9.length:0;

/* ---------- Persistent stats (per user) ---------- */
const gkey=PiSync.gkey,delGame=PiSync.delGame;
const DELK=['games','heat','dbl','stats','hist'],delState=()=>({games:gamesLog(),heat:store.get('heat',{}),dbl:store.get('dbl',{}),stats:store.get('stats',{}),hist:store.get('hist',[]),gdel:store.get('gdel',{}),heat0:store.get('heat0',0)});
const delSave=S=>{for(const k of[...DELK,'gdel','heat0'])store.set(k,S[k]);recC=null};
function gameDel(k){const S=delState(),t=Date.now();delGame(S,k,t);delSave(S);piNet.op('delgame',{k,t})}
// nur die Heatmap aller Spieler leeren, alles andere bleibt
function heatLeer(t=Date.now()){const S=delState();PiSync.applyOp(S,{y:'heat0',t});delSave(S);return t}
const gGuest=()=>G&&G.P.some(p=>(p.members||[p.id]).some(isGuest));
function saveHeat(){if(!G)return;fineFlush();if(gGuest()){G.hdm={};G.dbl={};return}dblFlush();const H=store.get('heat',{}),ops={};let ch=false;
  for(const[id,hd]of Object.entries(G.hdm||{})){if(noTrack(id)||!hd.length)continue;const h=H[id]||{s:{},pts:[],n:0};const gs=((G.ghs=G.ghs||{})[id]=G.ghs[id]||{});G.hk=G.hk||uid();const dl=(ops[id]={s:{},pts:[]});
    for(const d of hd){const k=d[0]===0?'0':d[0]+'_'+d[1];h.s[k]=(h.s[k]||0)+1;gs[k]=(gs[k]||0)+1;dl.s[k]=(dl.s[k]||0)+1;h.n++;if(d.length>2){const q=[+d[2].toFixed(1),+d[3].toFixed(1),G.hk];h.pts.push(q);dl.pts.push(q)}}
    h.pts=h.pts.slice(-1500);H[id]=h;G.hdm[id]=[];ch=true}
  if(ch){store.set('heat',H);piNet.op('heat',{h:ops,t:Date.now()})}}
function heatSVG(h){const ST=` stroke="#3a3f4a" stroke-width=".8"`,sec=(...a)=>sector(...a,ST);
  const S=h?h.s:{},mx=Math.max(1,...Object.entries(S).filter(([k])=>k!=='0').map(([k,v])=>k.endsWith('_1')?v/2:v));
  const col=c=>{if(!c)return '#1c1f26';const t=Math.min(1,c/mx);return `hsl(${Math.round(55-55*t)} 95% ${Math.round(30+28*t)}%)`};
  let s=`<svg viewBox="-215 -215 430 430" class="heat" role="img" aria-label="Heatmap"><circle r="215" fill="#121419"/>`;
  ORDER.forEach((n,i)=>{const a1=i*18-9,a2=a1+18,c1=(S[n+'_1']||0)/2;
    s+=sec(R.bo,R.ti,a1,a2,col(c1))+sec(R.ti,R.to,a1,a2,col(S[n+'_3']))+sec(R.to,R.di,a1,a2,col(c1))+sec(R.di,R.do,a1,a2,col(S[n+'_2']));
    const[x,y]=polar(192,i*18);s+=`<text x="${x}" y="${y}" fill="#9aa3b2" font-family="Barlow Condensed" font-weight="700" font-size="22" text-anchor="middle" dominant-baseline="central">${n}</text>`});
  s+=`<circle r="${R.bo}" fill="${col(S['25_1'])}"${ST}/><circle r="${R.bi}" fill="${col(S['25_2'])}"${ST}/>`;
  if(h)for(const[x,y]of h.pts.slice(-400))s+=`<circle cx="${x}" cy="${-y}" r="2.6" fill="#fff" fill-opacity=".55"/>`;
  return s+'</svg>'}
function heatTop(h){if(!h||!h.n)return '<p class="mute">Noch keine Würfe gespeichert. Die Heatmap füllt sich mit jedem Spiel.</p>';
  const nm=k=>k==='0'?'Miss':kLbl(...k.split('_').map(Number));
  const top=Object.entries(h.s).sort((a,b)=>b[1]-a[1]).slice(0,6);
  return `<div class="htop"><div class="hn"><b>${h.n}</b><span>Darts</span></div><div class="hn"><b>${Math.round((h.s['0']||0)/h.n*100)} %</b><span>Miss</span></div>`+
    `<div class="hn"><b>${Math.round(Object.entries(h.s).filter(([k])=>k.endsWith('_3')).reduce((a,[,v])=>a+v,0)/h.n*100)} %</b><span>Triple</span></div><div class="hn"><b>${Math.round(Object.entries(h.s).filter(([k])=>k.endsWith('_2')).reduce((a,[,v])=>a+v,0)/h.n*100)} %</b><span>Double</span></div></div>`+
    `<ol class="hl">${top.map(([k,v])=>`<li><span>${nm(k)}</span><b>${v}×</b><i style="width:${Math.round(v/top[0][1]*100)}%"></i></li>`).join('')}</ol>`}
function renderHeat(){const sel=$('#heatUser');if(!sel)return;const hu=users.filter(u=>!isBot(u.id));const H=store.get('heat',{});
  const cur=hu.some(u=>u.id===sel.value)?sel.value:(hu[0]&&hu[0].id);
  sel.innerHTML=hu.map(u=>`<option value="${u.id}" ${u.id===cur?'selected':''}>${esc(u.name)}</option>`).join('')||'<option>–</option>';
  const h=cur&&H[cur];$('#heatBox').innerHTML=heatSVG(h);$('#heatTop').innerHTML=heatTop(h);$('#heatReset').disabled=!Object.values(H).some(x=>x&&x.n)}
function logGame(){if(G.P.every(p=>(p.members||[p.id]).every(noTrack)))return;recC=null;const L=store.get('games',null)||migrateLog(),mode=G.cfg.mode;
  L.unshift({t:Date.now(),mode,start:mode==='x01'?+G.cfg.start:null,kar:G.cfg.kar?karErgebnis():undefined,dt:mode==='drill'?+G.cfg.dtarget:undefined,win:isBoss()?null:G.P[G.legOver].id,boss:isBoss()?{w:G.boss.win?1:0,lv:G.boss.lv,hp:G.boss.hp}:undefined,k:G.hk,h:G.ghs,d:G.gdb,pl:G.P.map(p=>{const st=p.st,bl=Math.min(...st.legDarts.filter(x=>x>0),1e9);
    return{id:p.id,n:p.name,members:p.members||undefined,sets:+G.cfg.sets>0?p.sets||0:undefined,legs:p.legs,avg:mode==='x01'&&st.darts?+avg(st).toFixed(2):null,darts:st.darts,s180:st.s180,s140:st.s140,s100:st.s100,hiCo:st.hiCo,coA:st.coA,coH:st.coH,bl:bl<1e9?bl:null,best:p.best||0,mpr:mode==='cricket'&&st.darts?+(st.marks/st.darts*3).toFixed(2):null}})});
  store.set('games',L.slice(0,1500));piNet.op('game',{g:L[0]});try{G.abz=abzNeu(G.P.flatMap(p=>p.members||[p.id]))}catch(e){}}
function migrateLog(){const H=store.get('hist',[]),rev=Object.fromEntries(Object.entries(MODES).map(([k,v])=>[v,k])),byN=n=>(users.find(u=>u.name===n)||{}).id||null;
  return H.map(h=>{const mode=/^\d+$/.test(h.mode)?'x01':rev[h.mode]||h.mode,pl=h.pl.map(p=>({id:byN(p.n),n:p.n,legs:p.l,avg:p.a!=null?p.a:null,best:p.s||0,old:true}));
    const w=pl.find(p=>p.n===h.win);return{t:h.t,mode,start:mode==='x01'?+h.mode:null,win:w&&w.id,pl,old:true}}).filter(g=>g.pl.every(p=>p.id))}
function saveResult(){lauf.ende();saveHeat();const gst=gGuest();if(!gst)try{logGame()}catch(e){}if(G.tourM)tour.result(G.tourM,G.P[G.legOver].id,G.P.map(p=>[p.id,p.legs]));if(gst)return;
  const S=store.get('stats',{}),H=store.get('hist',[]),mode=G.cfg.mode;
  G.P.forEach((p,i)=>{for(const id of p.members||[p.id]){if(noTrack(id))continue;
    const s=S[id]=S[id]||{games:0,wins:0,darts:0,pts:0,x01d:0,s180:0,hiCo:0,coA:0,coH:0,bestAvg:0,bestLeg:0};s.modes=s.modes||{};
    const md=s.modes[mode]=s.modes[mode]||{g:0,w:0,best:0};s.games++;md.g++;if(isBoss()?G.boss.win:i===G.legOver){s.wins++;md.w++}
    if(p.members)continue; // im Doppel zählen nur Spiele und Siege
    s.name=p.name;s.darts+=p.st.darts;if(SCORE_MODES.includes(mode)&&mode!=='elim')md.best=Math.max(md.best,p.best||0);
    if(mode==='x01'){s.x01d+=p.st.darts;s.pts+=p.st.pts;s.s180+=p.st.s180;s.hiCo=Math.max(s.hiCo,p.st.hiCo);s.coA+=p.st.coA;s.coH+=p.st.coH;
      s.bestAvg=Math.max(s.bestAvg,avg(p.st));const bl=Math.min(...p.st.legDarts.filter(x=>x>0),1e9);if(bl<1e9&&(!s.bestLeg||bl<s.bestLeg))s.bestLeg=bl;md.best=Math.max(md.best,+avg(p.st).toFixed(1))}}});
  H.unshift({t:Date.now(),mode:mode==='x01'?G.cfg.start+'':MODES[mode],win:isBoss()?undefined:G.P[G.legOver].name,
    pl:G.P.map(p=>({n:p.name,l:p.legs,a:mode==='x01'?+avg(p.st).toFixed(1):null,s:SCORE_MODES.includes(mode)?p.best:null}))});
  store.set('stats',S);store.set('hist',H.slice(0,40));
  const own={};for(const p of G.P)for(const m of p.members||[p.id])if(S[m])own[m]=S[m];piNet.op('stat',{s:own})
}
