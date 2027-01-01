/* Chaos-Modus: herunterspielen wie X01, aber Ereigniskarten ändern die Regeln. Ohne Bust: wer 0 erreicht oder unterschreitet, gewinnt das Leg.
   Alles steht in G.ch, auch der Kartenstapel. So kommt nach Rückgängig oder einer Korrektur wieder dieselbe Karte. */
const isChaos=()=>!!G&&G.cfg.mode==='chaos';
// v = Wert eines Darts (k = der wievielte der Aufnahme, z = Zahl der Karte), tu = einmalige Wirkung auf den Punktestand, ok = lohnt sich die Karte gerade?
const chMin=()=>G.P.reduce((a,b)=>b.rem<a.rem?b:a),chMax=()=>G.P.reduce((a,b)=>b.rem>a.rem?b:a),chAbstand=()=>chMax().rem-chMin().rem;
const chNeben=(z,k)=>ORDER[(ORDER.indexOf(z)+k+20)%20],chListe=L=>L.slice(0,-1).join(', ')+' und '+L[L.length-1];
// 0 = Zahlen mit schwarzem Feld, 1 = mit weissem
const chFarbe=w=>ORDER.filter((n,i)=>i%2===w);
const KARTEN={
  gerade:{i:'⚖️',n:'Gerade Sache',t:()=>'Nur gerade Zahlen und Bull zählen',v:d=>d.n%2===0||d.n===25?val(d):0},
  krumm:{i:'🌀',n:'Krumme Tour',t:()=>'Nur ungerade Zahlen und Bull zählen',v:d=>d.n%2===1?val(d):0},
  triple:{i:'🚀',n:'Triple-Rausch',t:()=>'Triple zählt fünffach statt dreifach',v:d=>d.m===3?d.n*5:val(d)},
  double:{i:'✌️',n:'Doppelt gemoppelt',t:()=>'Double zählt vierfach, auch das Bull',v:d=>d.m===2?d.n*4:val(d)},
  bull:{i:'🎯',n:'Bull-Fieber',t:()=>'Bull zählt 100, der grüne Ring 50',v:d=>d.n===25?val(d)*2:val(d)},
  letzter:{i:'🥉',n:'Letzte Chance',t:()=>'Der dritte Dart zählt dreifach',v:(d,k)=>k===3?val(d)*3:val(d)},
  klein:{i:'🐜',n:'Ganz gross',t:()=>'1 bis 5 zählen zehnfach',v:d=>d.n>=1&&d.n<=5?val(d)*10:val(d)},
  kopf:{i:'🙃',n:'Kopfstand',t:()=>'Die 1 zählt 20, die 2 zählt 19 und so weiter bis 20 zählt 1',v:d=>d.n>=1&&d.n<=20?(21-d.n)*d.m:val(d)},
  // Karten für bestimmte Felder, f = die Zahlen, die mehr zählen, x = wie viel mal
  heiss:{i:'🔥',n:'Heisses Feld',t:z=>`Die ${z} zählt dreifach`,f:z=>[z],x:3},
  nachbarn:{i:'🏘️',n:'Gute Nachbarn',t:z=>`${chListe(KARTEN.nachbarn.f(z))} zählen doppelt`,f:z=>[chNeben(z,-1),z,chNeben(z,1)],x:2},
  gegen:{i:'↔️',n:'Gegenüber',t:z=>`Die ${z} und die ${chNeben(z,10)} zählen dreifach`,f:z=>[z,chNeben(z,10)],x:3},
  rechts:{i:'👉',n:'Rechtsdrall',t:()=>'Die rechte Hälfte der Scheibe zählt doppelt',f:()=>ORDER.slice(1,10),x:2},
  links:{i:'👈',n:'Linkskurve',t:()=>'Die linke Hälfte der Scheibe zählt doppelt',f:()=>ORDER.slice(11),x:2},
  schwarz:{i:'⚫',n:'Schwarzmalerei',t:()=>'Zahlen mit schwarzem Feld zählen doppelt',f:()=>chFarbe(0),x:2},
  gold:{i:'💰',n:'Goldfeld',t:z=>`Jeder Treffer auf die ${z} zählt 50 extra`,f:z=>[z],v:(d,k,z)=>val(d)+(d.n===z?50:0)},
  // Karten mit falschen Feldern, b = die Zahlen, die Punkte dazugeben statt abziehen
  weiss:{i:'⚪',n:'Weisse Weste',t:()=>'Weisse Felder ziehen ab, schwarze geben Punkte dazu',f:()=>chFarbe(1),b:()=>chFarbe(0),x:1},
  dunkel:{i:'🌑',n:'Dunkle Seite',t:()=>'Schwarze Felder ziehen ab, weisse geben Punkte dazu',f:()=>chFarbe(0),b:()=>chFarbe(1),x:1},
  seite:{i:'🚧',n:'Falsche Seite',t:()=>'Die rechte Hälfte zieht ab, die linke gibt Punkte dazu',f:()=>ORDER.slice(1,10),b:()=>ORDER.slice(11),x:1},
  minen:{i:'💣',n:'Minenfeld',t:z=>`${chListe(KARTEN.minen.b(z))} geben Punkte dazu`,b:z=>[chNeben(z,-1),z,chNeben(z,1)],x:1},
  luft:{i:'💨',n:'Teure Luft',t:()=>'Jeder Dart neben die Scheibe kostet 25 Punkte',v:d=>d.n?val(d):-25},
  tausch:{i:'🔄',n:'Platztausch',t:()=>'Der Erste und der Letzte tauschen ihre Punkte',ok:()=>chAbstand()>=20,tu(){const a=chMin(),b=chMax();[a.rem,b.rem]=[b.rem,a.rem];return `${a.name} und ${b.name} tauschen die Punkte`}},
  robin:{i:'🏹',n:'Robin Hood',t:()=>'Der Erste gibt dem Letzten 50 Punkte ab',ok:()=>chAbstand()>=20&&chMax().rem>50,tu(){const a=chMin(),b=chMax();a.rem+=50;b.rem-=50;return `${a.name} gibt ${b.name} 50 Punkte ab`}},
  bremse:{i:'🛑',n:'Vollbremsung',t:()=>'Wer unter 100 ist, muss zurück auf 100',ok:()=>chMin().rem<100&&chMax().rem>=100,tu(){const L=G.P.filter(p=>p.rem<100);L.forEach(p=>p.rem=100);return `Zurück auf 100: ${L.map(p=>p.name).join(', ')}`}},
  wind:{i:'🌬️',n:'Rückenwind',t:()=>'Der Letzte halbiert seinen Rest',ok:()=>chAbstand()>=60,tu(){const p=chMax();p.rem=Math.ceil(p.rem/2);return `${p.name} halbiert auf ${p.rem}`}}};
for(const c of Object.values(KARTEN))if(c.x)c.v=(d,k,z)=>val(d)*(c.b&&c.b(z).includes(d.n)?-1:c.f&&c.f(z).includes(d.n)?c.x:1);
// Zahlen, die gerade mehr zählen (chFeld, golden) oder Punkte dazugeben (chBoese, rot): auf den Tasten, der kleinen Scheibe und am Fernseher
const chFeld=()=>isChaos()&&chK().f?chK().f(G.ch.z):[],chBoese=()=>isChaos()&&chK().b?chK().b(G.ch.z):[];
// Punkte, die zum Rest dazukommen, stehen mit Plus da
const chPlus=v=>isChaos()&&v<0?'+'+-v:v;
const chK=()=>KARTEN[G.ch.k],chText=()=>chK().t(G.ch.z),chVal=(d,k)=>{const c=chK();return c.v?c.v(d,k,G.ch.z):val(d)};
// Ein Stapel: Feld-Karten doppelt, andere Regeln einfach und nur zwei Karten, die Punkte verschieben
function chaosStapel(){const K=Object.keys(KARTEN),F=K.filter(k=>KARTEN[k].f||KARTEN[k].b);return shuffle([...F,...F,...K.filter(k=>KARTEN[k].v&&!F.includes(k)),...shuffle(K.filter(k=>KARTEN[k].tu)).slice(0,2)]).map(k=>[k,1+Math.floor(Math.random()*20)])}
function chaosInit(){const D=[...chaosStapel(),...chaosStapel(),...chaosStapel()];
  const e=D.findIndex(([k])=>KARTEN[k].v);D.unshift(...D.splice(e,1)); // die erste Karte ist immer eine Regel
  G.ch={D,p:0,nr:0};chaosKarte()}
// nächste passende Karte: Regeln gelten einige Runden, Sofort-Karten wirken einmal, danach zählt eine Runde lang alles normal
function chaosKarte(){const C=G.ch;let k,z,n=0;do{[k,z]=C.D[C.p++%C.D.length]}while(++n<C.D.length&&(k===C.k||KARTEN[k].ok&&(G.P.length<2||!KARTEN[k].ok())));
  const c=KARTEN[k];Object.assign(C,{k,z,nr:C.nr+1,left:c.v?+G.cfg.chd||2:1});C.info=c.tu?c.tu():'';if(c.tu)G.P.forEach(p=>p.tsr=p.rem);G.msg=`${c.i} ${c.n}: ${C.info||c.t(z)}`}
function chaosRunde(){if(--G.ch.left<=0)chaosKarte()}
// bestes Ziel unter der aktuellen Karte, zum Fertigmachen das leichteste Feld
function chaosZiel(){const k=G.turn.length+1,r=G.P[G.cur].rem,L=DARTS.map(d=>({n:d.n,m:d.m,c:d.c,v:chVal(d,k)})),F=L.filter(d=>d.v>=r).sort((a,b)=>a.c-b.c)[0];
  return F||L.sort((a,b)=>b.v-a.v||a.c-b.c)[0]}
// Checkout-Weg mit den Werten der Karte: möglichst wenige Darts, dann leichte Felder, dann möglichst viele Punkte (mehr als der Rest gewinnt auch)
function chaosWeg(rem){const t=G.turn.length,K=[];
  // je Dart reicht pro Schwierigkeit das Feld mit den meisten Punkten
  for(let k=t+1;k<=3;k++){const B={};for(const d of DARTS){const v=chVal(d,k);if(v>0&&!(B[d.c]&&B[d.c].v>=v))B[d.c]={n:d.n,m:d.m,c:d.c,v}}K.push(Object.values(B))}
  for(let n=1;n<=K.length;n++){let best=null,bc=0,bv=0;
    const geh=(i,W,c,v)=>{if(i===n){if(v>=rem&&(!best||c<bc||c===bc&&v>bv)){best=W;bc=c;bv=v}return}for(const d of K[i])geh(i+1,[...W,d],c+d.c,v+d.v)};
    geh(0,[],0,0);if(best)return best}
  return null}
const chRest=()=>chK().v?`noch ${G.ch.left} Runde${G.ch.left===1?'':'n'}`:'einmalig';
let chAlt=0;
function chaosRender(){const c=chK(),neu=G.ch.nr!==chAlt&&(link.disp?link.fxOn:cfg.fx)!==false;chAlt=G.ch.nr;
  $('#crk').innerHTML=`<div id="chaos" class="${neu?'neu':''}${c.v?'':' tu'}"><i>${c.i}</i><div><b>${esc(c.n)}</b><span>${esc(G.ch.info||chText())}</span></div><small>${chRest()}</small></div>`}
