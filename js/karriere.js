/* Karriere: ein Spieler gegen 18 Bots in sechs Ligen. Der Fortschritt wird wie die Abzeichen aus den gespeicherten Spielen berechnet (g.kar).
   So stimmt er auf allen Geräten überein und verschwindet wieder, wenn ein Spiel gelöscht wird. */
// Je Liga: Startpunkte und Legs der drei Spiele, sets = nur im letzten Spiel
const LIGEN=[{n:'Quartierbeiz',i:'🍺',s:301,l:[1,1,2]},{n:'Dorfturnier',i:'🎪',s:301,l:[1,2,2]},{n:'Kantonsliga',i:'🚌',s:501,l:[1,2,2]},{n:'Schweizer Meisterschaft',i:'🏔️',s:501,l:[2,2,3]},{n:'Europatour',i:'✈️',s:501,l:[2,3,3]},{n:'Weltmeisterschaft',i:'👑',s:501,l:[3,3,2],sets:2}];
// Macken: [Beschreibung, Faktor auf die Streuung (kleiner = besser)]. p = Bot, o = Gegner
const MACKEN={
  bier:['Wird mit jeder Runde schlechter',(p)=>Math.min(1.45,.85+p.legTurns*.04)],
  bull:['Zielt am liebsten aufs Bull',()=>.92],
  start:['Fängt stark an und lässt dann nach',(p)=>p.legTurns<4?.75:1.12],
  wild:['Wirft entweder genial oder gar nicht',(p)=>(G.leg*7+p.legTurns*13)%5<2?.62:1.3],
  nerven:['Zittert beim Auschecken',(p)=>p.rem<=60?1.35:.92],
  jagd:['Wird erst wach, wenn der Gegner vorne liegt',(p,o)=>o.rem<p.rem-20?.8:1.12],
  neunzehn:['Spielt lieber auf die 19',()=>1],
  ruhig:['Hat nie einen schlechten Tag',()=>.97],
  doppel:['Trifft die Doppel fast immer',(p)=>p.rem<=40?.6:1.06],
  eng:['Wird besser, je enger es wird',(p,o)=>o.rem<=120?.78:1.06]};
const GEGNER=[['Beizen-Beni','bier'],['Stammtisch-Rosa','bull'],['Wirt Walti','start'],
  ['Turbo-Toni','wild'],['Nervöse Nadja','nerven'],['Feuerwehr-Fredi','jagd'],
  ['Linke Lina','neunzehn'],['Kurt Konstant','ruhig'],['Doppel-Doris','doppel'],
  ['Der Buchhalter','bier'],['Eis-Erika','eng'],['Matterhorn-Max','start'],
  ['Finnen-Express','wild'],['La Flecha','jagd'],['Der Bulle von Basel','bull'],
  ['Madame 180','doppel'],['Die Wand','ruhig'],['King Oche','eng']].map(([n,m])=>({n,m}));
// Stufen: Streuung in mm vom ersten bis zum letzten Gegner, hi/co = Bonusziele je Liga
const KLV={h:{l:'Hobby',sd:[95,30],hi:[60,60,80,85,95,100],co:[10,16,20,24,32,40]},v:{l:'Verein',sd:[60,17],hi:[80,95,100,120,125,140],co:[24,32,40,50,60,70]},p:{l:'Profi',sd:[36,10],hi:[100,120,140,140,140,160],co:[40,50,60,70,80,100]}};
const isKar=id=>typeof id==='string'&&id.startsWith('bot:k:'),karOf=id=>{const[,,lv,i]=id.split(':');return{lv:KLV[lv]?lv:'h',i:Math.max(0,Math.min(GEGNER.length-1,+i||0))}};
const karBasis=(lv,i)=>{const[a,b]=KLV[lv].sd;return a*(b/a)**(i/(GEGNER.length-1))};
const karBot=id=>{const{lv,i}=karOf(id);return{n:GEGNER[i].n,sd:karBasis(lv,i)}};
const karSd=p=>{const{lv,i}=karOf(p.id);return karBasis(lv,i)*MACKEN[GEGNER[i].m][1](p,G.P.find(o=>o!==p)||p)};
// Macken, die das Ziel ändern, solange der Bot noch Punkte sammelt
const karZiel=(p,t)=>{if(p.rem<=170||t.n!==20||t.m!==3)return t;const m=GEGNER[karOf(p.id).i].m;return m==='bull'?{n:25,m:2}:m==='neunzehn'?{n:19,m:3}:t};
/* Spielform und Bonusziel eines Gegners */
function karSpiel(lv,i){const L=LIGEN[Math.floor(i/3)],k=i%3,sets=k===2&&L.sets||0;return{start:L.s,legs:L.l[k],sets,out:karBasis(lv,i)>42?'single':'double'}}
function karBonus(lv,i){const l=Math.floor(i/3),V=KLV[lv];return i%3===0?{t:`Eine Aufnahme mit ${V.hi[l]} oder mehr`,ok:p=>p.st.hi>=V.hi[l]}:i%3===1?{t:`Mit ${V.co[l]} oder mehr auschecken`,ok:p=>p.st.hiCo>=V.co[l]}:LIGEN[l].sets?{t:'Keinen Satz abgeben',ok:(p,o)=>!o.sets}:{t:'Kein Leg abgeben',ok:(p,o)=>!o.legs}}
const karOut=s=>s.out==='single'?'Single Out':'Double Out';
const karForm=s=>`${s.start} · ${karOut(s)} · ${s.sets?`${s.sets} Sets zu ${s.legs} Legs`:s.legs===1?'1 Leg':s.legs+' Legs zum Sieg'}`;
// s: 0 verloren, 1 gewonnen, 2 gewonnen samt Bonusziel
function karErgebnis(){const{lv,i}=G.cfg.kar,p=G.P.find(x=>!isKar(x.id)),o=G.P.find(x=>isKar(x.id));return{lv,i,s:G.P[G.legOver]===p?(karBonus(lv,i).ok(p,o)?2:1):0}}
const karStand=(id,lv,L=gamesLog())=>{const S=Array(GEGNER.length).fill(0);for(const g of L)if(g.kar&&g.kar.lv===lv&&g.pl.some(p=>p.id===id))S[g.kar.i]=Math.max(S[g.kar.i]||0,g.kar.s);let n=0;S.forEach((s,i)=>{if(s)n=i+1});return{S,n,st:S.reduce((a,b)=>a+b,0)}};
const karSterne=(s,x)=>`<span class="kst" role="img" aria-label="${s} von 2 Sternen">${[1,2].map(k=>`<i class="${s>=k?'an':''}">★</i>`).join('')}</span>${x||''}`;
// Single oder Double Out steht vorne, damit es auf schmalen Handys nie abgeschnitten wird
const karTitel=()=>karOut(G.cfg)+' · '+LIGEN[Math.floor(G.cfg.kar.i/3)].n;
const karriere={offen:null,
  wer(){const f=x=>users.some(u=>u.id===x)&&x;return f(cfg.karU)||cfg.players.find(f)||(users[0]||{}).id},
  // ohne eigene Wahl gilt die Stufe des letzten Karriere-Spiels, beim ersten Mal entscheidet der bisherige Schnitt
  stufe(id){const g=gamesLog().find(g=>g.kar&&g.pl.some(p=>p.id===id)),w=(cfg.karL||{})[id]||g&&g.kar.lv;if(KLV[w])return w;const s=store.get('stats',{})[id],a=s&&s.x01d?s.pts/s.x01d*3:0;return a>=50?'p':a>=33?'v':'h'},
  view(){const id=this.wer(),e=$('#karBox');show('karriere');if(!id){e.innerHTML='<p class="mute">Lege zuerst auf der Startseite einen Spieler an.</p>';return}
    const lv=this.stufe(id),T=karStand(id,lv),N=GEGNER.length;
    e.innerHTML=`<div class="karK"><b class="karN">${esc(uname(id))}</b><div><span class="lab">Schwierigkeit</span><div class="seg">${Object.entries(KLV).map(([k,v])=>`<button data-klv="${k}" class="${k===lv?'on':''}" aria-pressed="${k===lv}">${v.l}</button>`).join('')}</div></div></div>
      <p class="mute karS">${T.n>=N?'👑 Weltmeister!':`${T.n} von ${N} Gegnern besiegt`} · ${T.st} von ${2*N} Sternen</p>
      ${LIGEN.map((L,l)=>{const zu=l*3>T.n;return `<div class="panel karL${zu?' zu':''}"><h3>${L.i} ${L.n}${zu?' <small class="mute">🔒</small>':''}</h3>${zu?'':[0,1,2].map(k=>{const i=l*3+k,g=GEGNER[i],s=T.S[i],jetzt=i===T.n,sperr=i>T.n;return `<div class="karG${jetzt?' jetzt':''}${sperr?' zu':''}"><div><b>${esc(g.n)}</b><small>${MACKEN[g.m][0]}</small>${sperr?'':`<small>${karForm(karSpiel(lv,i))}</small><small class="bo">★ Bonus: ${karBonus(lv,i).t}</small>`}</div><div>${sperr?'🔒':(s?karSterne(s):'')+`<button data-kar="${i}" class="${jetzt?'pri':''}">${jetzt?'Spielen':'Nochmal'}</button>`}</div></div>`}).join('')}</div>`}).join('')}`;
    const j=e.querySelector('.jetzt');if(j&&T.n>2)j.scrollIntoView({block:'center'})},
  frage(i){if(lauf.offen){this.offen=i;ask('<h3>Karriere-Spiel starten?</h3><p>Das unterbrochene Spiel wird dabei verworfen.</p>','Starten','karNeu');return}this.play(i)},
  play(i,id=this.wer(),lv=this.stufe(id)){const keep=cfg;cfg={...JSON.parse(JSON.stringify(cfg)),mode:'x01',din:0,...karSpiel(lv,i),players:[id,`bot:k:${lv}:${i}`],rnd:false,team:false,bulloff:false,kar:{lv,i}};
    try{newGame()}finally{cfg=keep}show('game')},
  // Fenster nach dem Spiel
  ende(){const r=karErgebnis(),n=r.i+1,auf=r.s&&n%3===0;return{r,h:r.s?`<p>${karSterne(r.s)} ${r.s===2?'Bonusziel geschafft!':'Bonusziel verpasst: '+karBonus(r.lv,r.i).t}</p>${n===GEGNER.length?'<p><b>👑 Du bist Weltmeister!</b></p>':auf?`<p><b>${LIGEN[n/3].i} Aufstieg: ${LIGEN[n/3].n}</b></p>`:''}`:'<p>Nicht schlimm, du kannst es gleich nochmal versuchen.</p>',
    b:(r.s&&n<GEGNER.length?`<button class="pri" data-act="karWeiter" data-i="${n}">Nächster: ${esc(GEGNER[n].n)}</button>`:'')+`<button class="${r.s?'':'pri'}" data-act="karWeiter" data-i="${r.i}">Nochmal</button><button data-act="kar">Karriere</button><button data-act="gstats">📊 Spielstatistik</button>`}},
  weiter(i){const p=G.P.find(x=>!isKar(x.id)).id,lv=G.cfg.kar.lv;closeMod();this.play(i,p,lv)},
  setStufe(lv){cfg.karL={...cfg.karL,[this.wer()]:lv};saveCfg()},
  // Startseite: nächster Gegner, nach dem Titel die Übersicht
  stand(){const id=this.wer();if(!id)return null;const lv=this.stufe(id);return{lv,n:karStand(id,lv).n}},
  kurz(){const t=this.stand();return!t?'Allein von der Beiz bis zur WM':KLV[t.lv].l+', '+(t.n>=GEGNER.length?'Weltmeister 👑':`${LIGEN[Math.floor(t.n/3)].n}, Gegner ${t.n+1} von ${GEGNER.length}: ${GEGNER[t.n].n}`)},
  start(){const t=this.stand();if(!t)return;if(t.n>=GEGNER.length)this.view();else this.frage(t.n)}};
$('#karBtn').onclick=()=>karriere.view();$('#karBack').onclick=()=>{renderHome();show('home')};
$('#karBox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.klv){karriere.setStufe(b.dataset.klv);karriere.view()}else if(b.dataset.kar)karriere.frage(+b.dataset.kar)});
