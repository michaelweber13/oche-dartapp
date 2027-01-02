/* Fernseher-Anzeige: eigene Darstellung auf einer Bühne von 1920 × 1080, die auf jede Bildschirmgrösse skaliert.
   Sie liest nur den Spielstand G und merkt sich den vorherigen, um daraus Animationen abzuleiten.
   Im Hochformat (z. B. Handy als Anzeige) bleibt die einfache Darstellung aus anzeige.js. */

/* ---------- Daten fürs Pausenbild und die Vorstellung, berechnet auf dem Zählgerät oder aus dem Stand des Pi ---------- */
function pausDaten(d){
  const L=d.games||[],U=(d.users||[]).filter(u=>!noTrack(u.id)),K=d.kasse||{b:[],p:[]},T=eloCalc(L,U),R=T.filter(r=>r.g),out={rang:(R.length?R:T).slice(0,6).map(r=>({n:r.n,e:Math.round(r.e),d:r.g?Math.round(r.d):0})),rek:[],kasse:null,top:null};
  const best={},wins={},lauf={},serie={},n180={},mx=(k,v,n,ab)=>{if(v&&(!best[k]||(ab?v<best[k].v:v>best[k].v)))best[k]={v,n}},nm=id=>(U.find(u=>u.id===id)||{}).name;
  for(const g of L.slice().reverse())for(const p of g.pl||[]){
    if(!p.members&&!noTrack(p.id)){mx('fin',p.hiCo,p.n);if(g.mode==='x01'&&p.darts>=9)mx('avg',p.avg,p.n);if(g.mode==='x01'&&+g.start===501)mx('leg',p.bl,p.n,1);if(p.s180)n180[p.n]=(n180[p.n]||0)+p.s180}
    if(g.pl.length>1&&!g.boss)for(const id of p.members||[p.id]){if(noTrack(id)||!nm(id))continue;if(g.win===p.id){wins[id]=(wins[id]||0)+1;lauf[id]=(lauf[id]||0)+1;serie[id]=Math.max(serie[id]||0,lauf[id])}else lauf[id]=0}}
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0],w=top(wins),s=top(serie),m=top(n180),rk=(l,v,n)=>out.rek.push({l,v:String(v),n});
  if(best.fin)rk('Höchstes Finish',best.fin.v,best.fin.n);if(best.avg)rk('Bester Schnitt',tvZ(best.avg.v),best.avg.n);if(m)rk('Meiste 180er',m[1],m[0]);
  if(w)rk('Meiste Siege',w[1],nm(w[0]));if(s&&s[1]>1)rk('Längste Siegesserie',s[1],nm(s[0]));if(best.leg)rk('Schnellstes 501',best.leg.v+' Darts',best.leg.n);
  if(R[0]){const id=R[0].id,ix=[];L.forEach((g,i)=>{if(ix.length<8&&g.pl&&g.pl.length>1&&g.win&&eloG(g)&&inG(g,id))ix.push(i)});
    const S=(d.stats||{})[id]||{},kurve=ix.reverse().map(i=>Math.round((eloCalc(L.slice(i),U).find(r=>r.id===id)||{}).e));
    out.top={n:R[0].n,w:wins[id]||0,avg:S.x01d?tvZ(S.pts/S.x01d*3):'–',fin:S.hiCo||'–',kurve}}
  if(K.b.length){const paid=K.p.reduce((q,x)=>q+x.a,0),of=U.map(u=>({n:u.name,v:K.b.filter(x=>x.id===u.id).reduce((q,x)=>q+x.a,0)-K.p.filter(x=>x.id===u.id).reduce((q,x)=>q+x.a,0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
    out.kasse={drin:money(paid),offen:money(of.reduce((q,x)=>q+x.v,0)),n:K.b.length,l:of.slice(0,4).map(x=>({n:x.n,v:money(x.v)}))}}
  return out}
let pausC=null;
const pausEigen=()=>{if(!pausC||Date.now()-pausC.t>20000)pausC={t:Date.now(),d:pausDaten(statsData())};return pausC.d};
// Schnitt je Spieler und bisherige Siege gegeneinander
function vsDaten(){const S=store.get('stats',{}),avg={},P=G.P;for(const p of P)if(!p.members){const s=S[p.id];if(s&&s.x01d)avg[p.id]=tvZ(s.pts/s.x01d*3)}
  let bil=null;if(P.length===2&&!isBoss()&&!P.some(p=>noTrack(p.id))){const D=gamesLog().filter(g=>g.win&&g.pl.length===2&&P.every(p=>g.pl.some(x=>x.id===p.id)));bil=P.map(p=>D.filter(g=>g.win===p.id).length)}
  return{avg,bil}}
const tvZ=x=>(+x).toFixed(1).replace('.',',');

/* ---------- Bühne ---------- */
const tv={el:null,alt:null,html:'',zeigt:{},warte:[],t:0,seite:0,zeile:0,zeilen:[],daten:null,modus:'',
  hoch:()=>window.innerWidth<window.innerHeight,
  start(){if(this.el)return;this.el=document.createElement('div');this.el.id='tv';this.el.innerHTML='<div class="tvb"><div class="tvm"></div><div class="tvs"></div></div>';document.body.append(this.el);
    this.passt();window.addEventListener('resize',()=>this.passt());
    setInterval(()=>this.takt(),500);setInterval(()=>this.naechsteZeile(),9000);setInterval(()=>{if(this.modus==='pause'){this.seite++;this.pause()}},12000)},
  passt(){const s=Math.min(window.innerWidth/1920,window.innerHeight/1080);if(this.el)this.el.firstChild.style.transform=`translate(-50%,-50%) scale(${s})`;document.body.classList.toggle('tvan',!!this.modus&&!this.hoch())},
  an(m){this.start();this.modus=m;this.passt()},
  aus(){this.modus='';this.alt=null;this.stopp();if(this.el)this.passt()},
  fx:()=>link.fxOn!==false&&!matchMedia('(prefers-reduced-motion:reduce)').matches,

  /* neuer Spielstand vom Zählgerät */
  stand(m){if(m.vs)this.vs=m.vs;this.fav=m.fav;this.zeilenAus(m);
    const n=G.P.reduce((a,p)=>a+(p.st&&p.st.darts||0),0),ids=G.cfg.mode+G.P.map(p=>p.id).sort().join() /* sortiert: das Bull-Off ordnet um, ist aber kein neues Spiel */,a=this.alt,ende=G.legOver!=null,jetzt={n,ids,cur:G.cur,leg:G.leg,ch:G.ch&&G.ch.nr,ende,over:G.over,h:G.hold&&G.hold.t};
    const neu=n===0&&G.leg===1&&!ende&&(!a||a.over||a.ids!==ids||a.n>3),wurf=!!a&&!neu&&a.ids===ids&&n>a.n;
    // Nur der Ablauf der Anzeige am Zählgerät hat sich geändert: laufende Szenen nicht stören
    const gleich=a&&a.ids===ids&&a.n===n&&a.ende===ende&&a.cur===G.cur&&a.leg===G.leg;
    this.alt=jetzt;this.an('spiel');if(gleich&&this.laeuft)return;
    this.stopp();if(!wurf){this.zeigt={}}
    if(!this.fx()){this.zeigt={};this.male();return}
    if(neu){this.male();this.reihe([[()=>this.szene(this.vorstellung(),'rein'),4000]]);return}
    if(!wurf){this.male();return}
    const S=[];
    if(ende){const w=G.P[G.legOver],D=w.last&&w.last.darts;if(D&&!isBoss())S.push([()=>this.male({i:G.legOver,D}),2500]);S.push([()=>this.male(),G.over&&G.abz&&G.abz.length?3500:0]);
      if(G.over)for(const x of(G.abz||[]).slice(0,6))S.push([()=>this.szene(this.abzeichen(x),'dreh'),2600]);this.reihe(S);return}
    const H=G.hold;
    if(H&&!G.turn.length&&H.t!==a.h&&G.P[H.p]){const bust=H.darts.some(d=>d.bust);
      if(bust)S.push([()=>this.szene(this.bust(H.p),'wackel',true),1700]);else S.push([()=>this.male({i:H.p,D:H.darts}),2500]);
      if(isChaos()&&a.ch!==jetzt.ch)S.push([()=>{this.male();this.szene(this.neueKarte(),'dreh')},2800]);
      if(G.P.length>1)S.push([()=>{this.male();this.szene(this.wechsel(),'gleit')},1100]);S.push([()=>this.male(),0]);this.reihe(S);return}
    this.male()},
  /* Szenen nacheinander zeigen. Ein neuer Wurf bricht ab, damit niemand auf die Anzeige warten muss. */
  reihe(S){this.warte=S;this.laeuft=true;const w=()=>{const s=this.warte.shift();this.szeneWeg();if(!s){this.laeuft=false;if(this.modus==='spiel'&&G)this.male();return}s[0]();this.t=setTimeout(w,s[1])};w()},
  stopp(){clearTimeout(this.t);this.warte=[];this.laeuft=false;this.szeneWeg()},
  szene(h,art,zaehl){const e=this.el.querySelector('.tvs');e.innerHTML=h;e.className='tvs an '+art;this.fit(e);if(zaehl)this.zaehle(e)},
  szeneWeg(){const e=this.el&&this.el.querySelector('.tvs');if(e&&e.classList.contains('an')){e.className='tvs';e.innerHTML=''}},
  setze(h){const e=this.el.querySelector('.tvm');if(h===this.html){if(this.modus==='spiel')this.zeileAus();return}this.html=h;e.innerHTML=h;this.fit(e);this.zaehle(e);this.zeileAus()},
  // zu breite Namen und Zahlen verkleinern
  fit(e){for(const x of e.querySelectorAll('.fit')){x.style.fontSize='';let s=parseFloat(getComputedStyle(x).fontSize);for(let i=0;i<30&&x.scrollWidth>x.clientWidth+1&&s>20;i++){s*=.93;x.style.fontSize=s+'px'}}},
  /* Zahlen sichtbar zum neuen Wert laufen lassen */
  zaehle(e){for(const x of e.querySelectorAll('[data-z]')){const id=x.dataset.i,zu=+x.dataset.z,von=this.zeigt[id];this.zeigt[id]=zu;if(von==null||von===zu||!this.fx())continue;
      const t0=performance.now(),dur=Math.min(900,350+Math.abs(zu-von)*7);x.textContent=von;
      const st=now=>{if(!x.isConnected)return;const t=Math.min(1,(now-t0)/dur);x.textContent=Math.round(von+(zu-von)*(1-(1-t)**3));if(t<1)requestAnimationFrame(st)};requestAnimationFrame(st)}},

  /* ---------- Spielbild ---------- */
  kopf:(t,r='',c='')=>`<div class="tk"><b>WG <span>169</span></b><b class="${c}">${t}</b><b class="r">${r}</b></div>`,
  titel(){const m=G.cfg.mode;return G.cfg.kar?karTitel():m==='x01'?String(G.cfg.start):MODES[m]},
  rechtsOben(){const mr=maxRounds();if(G.cfg.mode==='drill')return'<span data-uhr>'+this.uhr()+'</span>';if(isBoss())return'Runde '+G.round;return(+G.cfg.sets>0?`Set ${G.set||1} · `:'')+'Leg '+G.leg+(mr?` · Runde ${Math.min(G.round,mr)}/${mr}`:'')},
  uhr:()=>dClock().split(' · ')[0],
  name:p=>p.members?p.members.map((m,k)=>esc(nmOf(m))).join(' & '):esc(p.name),
  // grosse Zahl eines Spielers: [Anzeige, zählbarer Wert]
  wert(p,i){const m=G.cfg.mode;
    if(m==='x01'||m==='chaos')return[p.rem,p.rem];if(m==='cricket')return[p.cp,p.cp];if(m==='atc')return[p.ti>=atcN()?'✓':bu(ATC[p.ti])];
    if(m==='killer')return[p.lives>0?`<span class="hz">${'♥'.repeat(p.lives)}</span>`:'raus'];if(m==='revier')return[`<span style="color:${RVC[i%RVC.length]}">${rvOwn(i)}</span><small>/${G.cfg.fields}</small>`];
    return[p.sc,p.sc]},
  werte(p,i,dran,D){const m=G.cfg.mode,o=[];
    const nd=p.st.darts-(dran&&!D?G.turn.length:0); // die laufende Aufnahme zählt erst am Ende
    if(m==='x01')o.push(['Schnitt',nd?tvZ(p.st.pts/nd*3):'–']);else if(m==='cricket')o.push(['Marks pro Runde',tvZ(mprOf(p))]);else if(m==='killer')o.push(['Zahl',p.kn],['Status',p.killer?'Killer':'kein Killer']);
    else if(m==='drill')o.push(['Quote',(p.legD?Math.round(p.sc/p.legD*100):0)+' %']);else if(m==='atc')o.push(['Darts',p.legD]);else if(m==='elim')o.push(['Noch',G.cfg.etarget-p.sc]);else o.push(['Darts',p.legD]);
    if(dran&&!['atc','killer','drill'].includes(m)){if(D||!G.turn.length){if(p.last)o.push(['Letzte',chPlus(p.last.score)])}else o.push(['Aufnahme',chPlus(turnScore())])}
    if(+G.cfg.sets>0)o.push(['Sets',p.sets||0]);if(+G.cfg.legs>1)o.push(['Legs',+G.cfg.sets>0?p.sl||0:p.legs]);return o},
  // Ziele der nächsten Darts: {n,m}, m=0 heisst ganzes Feld, n='*' heisst alle Zahlen
  ziele(p){const m=G.cfg.mode,l=3-G.turn.length,w=(n,k)=>Array(l).fill({n,m:k});
    if(m==='x01'){if(!p.inn)return w('*',2);return p.rem<=170&&checkout(p.rem,l,G.cfg.out,this.fav||favOf(thrId(p)))||[]}
    if(m==='chaos')return chaosWeg(p.rem,this.fav||favOf(thrId(p)))||[];
    if(m==='atc')return p.ti<atcN()?w(ATC[p.ti],0):[];if(m==='bobs')return p.ti<ATC.length?w(ATC[p.ti],2):[];if(m==='drill')return w(+G.cfg.dtarget,2);if(m==='shanghai')return w(G.round,0);
    if(m==='split'){const t=SPLIT[G.round-1];return t==='D'?w('*',2):t==='T'?w('*',3):w(t,0)}
    if(m==='killer'&&!p.killer)return w(p.kn,2);return[]},
  zName:z=>z.n==='*'?(z.m===2?'Double':'Triple'):z.n===25?(z.m===1?'25':'Bull'):z.m?kLbl(z.n,z.m):String(z.n),
  scheibe(Z,D,neu,bs=[]){const st=(n,m)=>Z.some(z=>(z.n===n||z.n==='*'&&n!==25)&&(z.m===m||z.m===0)),c=(n,m,f)=>st(n,m)?'#f5c542':bs.includes(n)?'#c8202f':f;let s='<svg viewBox="-222 -222 444 444">';
    ORDER.forEach((n,i)=>{const a=i*18-9,b=a+18,d=i%2===0,f=d?'#1f2632':'#343d4c',t=d?'#7d2530':'#1f6b45',[x,y]=polar(197,i*18),h=Z.some(z=>z.n===n);
      s+=sector(R.bo,97,a,b,c(n,1,f))+sector(97,109,a,b,c(n,3,t))+sector(109,160,a,b,c(n,1,f))+sector(160,172,a,b,c(n,2,t))+`<text x="${x}" y="${y}" class="${h?'h':''}" text-anchor="middle" dominant-baseline="central">${n}</text>`});
    s+=`<circle r="${R.bo}" fill="${c(25,1,'#1f6b45')}"/><circle r="7" fill="${c(25,2,'#7d2530')}"/>`;
    D.forEach((d,i)=>{const[x,y]=dartPos(d,i);s+=`<g transform="translate(${x.toFixed(1)} ${(-y).toFixed(1)})"><circle class="pt${neu===i?' neu':''}" r="8" fill="#fff" stroke="#0a0d12" stroke-width="2.5"/></g>`});return s+'</svg>'},
  cricket(){const P=G.P,c=G.cur;return `<table class="tcr n${Math.min(P.length,5)}"><tr><th></th>${P.map((p,i)=>`<th class="${i===c?'c':''}">${esc(P.length>4?p.name.slice(0,3):p.name)}</th>`).join('')}</tr>${[20,19,18,17,16,15,25].map(n=>`<tr class="${P.every(p=>p.marks[n]>=3)?'zu':''}"><td>${bu(n)}</td>${P.map((p,i)=>`<td class="${i===c?'c':''}${p.marks[n]>=3?' x':''}">${tvMark[Math.min(3,p.marks[n])]}</td>`).join('')}</tr>`).join('')}${P.length>4?`<tr class="mpr"><td>MPR</td>${P.map((p,i)=>`<td class="${i===c?'c':''}">${tvZ(mprOf(p))}</td>`).join('')}</tr>`:''}</table>`},
  revier(){return `<div class="trv">${ATC.map(n=>{const f=(G.rv||{})[n],o=f&&f.o>=0,c=o?RVC[f.o%RVC.length]:'',v=o&&f.n>=3,at=v?Math.max(0,...Object.values(f.a||{})):0;return `<div style="${o?(v?`background:${c};border-color:${c}`:`border-color:${c};color:${c}`):''}"><b>${bu(n)}</b><i>${o?(v?(at?'⚔ '+at:''):'●'.repeat(f.n)+'○'.repeat(3-f.n)):''}</i></div>`}).join('')}</div>`},
  boss(){const B=G.boss,D=BOSSE[B.lv],ok=B.k>=B.need;return `<div class="tbo${B.rage?' rage':''}"><div class="tbn"><b class="fit">${D.n}</b><span data-i="boss" data-z="${B.hp}">${B.hp}</span></div><div class="tbb"><i style="width:${B.hp/B.max*100}%"></i></div>
    <div class="tbp">${bossSVG(D.c)}<div class="tbw${ok?' ok':''}"><small>${ok?'Abgewehrt':'Schwachstelle'}</small><b>${B.w}</b><small>${B.k} von ${B.need}</small></div></div><div class="tbh">${[...Array(B.hm)].map((_,i)=>`<i class="${i<B.h?'':'x'}">♥</i>`).join('')}</div></div>`},
  karte(){const c=chK();return `<div class="tch${c.v?'':' tu'}">${chFeld().length||chBoese().length?`<div class="tchb">${this.scheibe(chFeld().map(n=>({n,m:0})),[],-1,chBoese())}</div>`:`<i>${c.i}</i>`}<b class="fit">${esc(c.n)}</b><p>${esc(chText())}</p><small>${chRest()}</small></div>`},
  neueKarte(){const c=chK();return this.kopf('Neue Karte',this.rechtsOben())+`<div class="tcn${c.v?'':' tu'}"><i>${c.i}</i><b class="fit">${esc(c.n)}</b><p>${esc(G.ch.info||chText())}</p></div>`},
  /* v = Rückblick auf die gerade beendete Aufnahme {i: Spieler, D: Darts}, sonst der aktuelle Stand */
  male(v){if(G.legOver!=null&&!v){this.setze(this.sieg());return}
    const cur=v?v.i:G.cur,p=G.P[cur],D=v?v.D:G.turn,Z=v?[]:this.ziele(p),m=G.cfg.mode,W=G.P.map((_,k)=>(cur+k)%G.P.length).slice(1),n=W.length;
    const f=[0,1,2].map(i=>{const d=D[i],z=Z[i-D.length];if(d)return`<div class="card g da"><b>${lbl(d)}</b><span>${d.bust?'Bust':d.hop?'zählt '+d.hop:d.v!=null?(d.v===val(d)?(d.v?'getroffen':'daneben'):isChaos()&&d.v<0?-d.v+' dazu':'zählt '+d.v):d.n?'getroffen':tgMode()?'zählt nicht':'daneben'}</span></div>`;
      return z?`<div class="card g ${i===D.length?'au':''}"><b class="fit">${this.zName(z)}</b><span>${i===D.length?'nächster Dart':'danach'}</span></div>`:'<div class="card g leer"></div>'}).join('');
    const w=this.wert(p,cur),ww=k=>{const q=G.P[k],x=this.wert(q,k),s=this.werte(q,k,false);return `<div class="card tw${m==='killer'&&q.lives<=0?' raus':''}"><b class="fit">${this.name(q)}</b><span>${s.filter(x=>x[0]!=='Status').slice(0,1).concat(s.filter(x=>x[0]==='Legs'||x[0]==='Sets')).map(x=>x[0]+' '+x[1]).join(' · ')}</span><b class="z"${x[1]!=null?` data-i="${k}" data-z="${x[1]}"`:''}>${x[0]}</b></div>`};
    const zl=Z.length?[Z[0]]:m==='killer'&&!v?G.P.filter(o=>o!==p&&o.lives>0).map(o=>({n:o.kn,m:2})):[];
    this.setze(this.kopf(this.titel(),this.rechtsOben())+`<div class="tl w${n>3?(n>6?7:n>4?5:4):n}"><div class="card on ta"><div><b class="nm fit">${p.members?`${esc(nmOf(p.members[v?0:p.mi||0]))}`:this.name(p)}</b>${p.members?`<small class="tm fit">${this.name(p)}</small>`:''}<div class="st">${this.werte(p,cur,true,v).slice(0,4).map(x=>`<span>${x[0]}<b>${x[1]}</b></span>`).join('')}</div></div><b class="z fit"${w[1]!=null?` data-i="${cur}" data-z="${w[1]}"`:''}>${w[0]}</b></div>
      ${n?`<div class="tws">${W.map(ww).join('')}</div>`:''}<div class="tf">${f}</div></div><div class="card tr">${v&&p.last&&!["cricket","revier","boss","atc","killer","drill"].includes(m)?`<div class="tsu"><span>Aufnahme</span><b class="fit">${chPlus(p.last.score)}</b></div>`:m==='cricket'?this.cricket():m==='revier'?this.revier():isBoss()?this.boss():isChaos()?this.karte():this.scheibe(zl,D,D.length-1)}</div><div class="tz"></div>`);
    if(isBoss()&&this.fx()){const B=G.boss,o=this.bossAlt;this.bossAlt={r:B.r,hp:B.hp};if(o&&(B.r>o.r||B.hp<o.hp)){const e=this.el.querySelector('.tbp svg');if(e)e.classList.add(B.r>o.r&&B.ev==='hit'?'atk':'hurt')}}},
  sieg(){const b=isBoss(),w=G.P[G.legOver],win=!b||G.boss.win,m=G.cfg.mode,x=m==='x01',L=G.P.map((p,i)=>({p,i})).sort((a,c)=>(c.i===G.legOver)-(a.i===G.legOver)||(c.p.sets||0)-(a.p.sets||0)||c.p.legs-a.p.legs);
    const t=b?(win?'Boss besiegt':'Boss gewinnt'):G.over?'Spiel gewonnen':G.setWon?'Set gewonnen':'Leg gewonnen',nm=b?(win?'Geschafft':BOSSE[G.boss.lv].n):this.name(w);
    const st=b?[win?['Herzen übrig',G.boss.h]:['Leben übrig',G.boss.hp],['Runde',G.round]]:x?[['Schnitt',tvZ(avg(w.st))],['Darts im Leg',w.legD]].concat(w.st.hiCo?[['Finish',w.st.hiCo]]:[]):[['Darts im Leg',w.legD]];
    return this.kopf(t,this.titel(),win?'gold':'')+`<div class="card ${win?'au':'on'} tg g"><b class="fit">${nm}</b><div class="st">${st.map(y=>`<span>${y[0]}<b>${y[1]}</b></span>`).join('')}</div></div>
      <div class="tgl k${Math.min(8,L.length)}">${L.map(({p,i})=>{const v=b||SCORE_MODES.includes(m)?p.sc:x?'Ø '+tvZ(avg(p.st)):m==='cricket'?p.cp:'';return `<div class="card tw"><b class="fit">${this.name(p)}</b><span>${v!==''?v+(b?' Schaden':x?'':' Punkte'):''}</span><b class="z">${b?'':+G.cfg.sets>0?p.sets||0:p.legs}</b></div>`}).join('')}</div><div class="tz"></div>`},

  /* ---------- Szenen ---------- */
  vorstellung(){const P=G.P,V=this.vs||{avg:{}},e=p=>G.elo&&(p.members?null:G.elo[p.id]),k=P.length===2;
    const c=p=>{const s=V.avg[p.id];return `<div class="card g"><b class="fit">${this.name(p)}</b>${e(p)!=null?`<b class="e">${e(p)}</b>`:''}<span>${[e(p)!=null?'ELO':'',s?'Schnitt '+s:'',isKar(p.id)?MACKEN[GEGNER[karOf(p.id).i].m][0]:''].filter(Boolean).join(' · ')||'&nbsp;'}</span></div>`};
    const mi=isBoss()?`<div class="card g on"><b class="fit">${BOSSE[G.boss.lv].n}</b><b class="e">${G.boss.max}</b><span>Lebenspunkte</span></div>`:'';
    return this.kopf('Gleich geht’s los',this.titel())+(k&&!mi?`<div class="tv2">${c(P[0])}<div class="g">${V.bil&&(V.bil[0]||V.bil[1])?`<b>${V.bil[0]} : ${V.bil[1]}</b><span>bisherige Siege</span>`:'<b>–</b>'}</div>${c(P[1])}</div>`:`<div class="tvn n${P.length+(mi?1:0)}">${P.map(c).join('')}${mi}</div>`)},
  wechsel(){const p=G.P[G.cur],w=this.wert(p,G.cur);return this.kopf(this.titel(),this.rechtsOben())+`<div class="card on tsz"><div><span>Jetzt wirft</span><b class="fit">${esc(p.members?thrName(p):p.name)}</b></div><b class="z fit">${w[0]}</b></div>`},
  bust(i){const p=G.P[i],w=this.wert(p,i);return this.kopf(this.titel(),this.rechtsOben())+`<div class="card on tsz"><div><span>${this.name(p)}</span><b class="rot">Bust</b></div><b class="z fit" data-i="${i}" data-z="${w[1]}">${w[1]}</b></div>`},
  abzeichen:x=>tv.kopf('Neues Abzeichen')+`<div class="tab s${+x.c}"><i>${esc(x.i)}</i><b class="fit">${esc(x.a)}</b><span>${esc(x.n)} · ${esc(x.t)} · ${esc(x.s)}</span></div>`,

  /* ---------- Zeile unten: Meldung des Spiels, sonst abwechselnd Rekorde oder Turnierstand ---------- */
  zeilenAus(m){let L=(m.recs||[]).map(x=>x.replace(/^\P{L}+/u,''));const t=G&&G.tourM&&m.tour;
    if(t)try{const N=id=>id?uname(id):'offen',M=G.tourM;if(t.fmt==='ko'){const q=(ri)=>t.rounds[ri].filter(x=>!x.bye).map(x=>`${tour.rname(t,{ri})}: ${N(x.a)} ${x.w!=null?x.la+' : '+x.lb:'–'} ${N(x.b)}`);L=[...q(M.ri),...(M.ri+1<t.rounds.length?q(M.ri+1):[])]}
      else L=[tour.table(t).slice(0,4).map((r,i)=>`${i+1}. ${N(r.id)} ${r.w*2} P.`).join('   ')]}catch(e){}
    this.zeilen=L},
  naechsteZeile(){this.zeile++;if(this.modus==='spiel')this.zeileAus()},
  zeileAus(){const e=this.el.querySelector('.tz');if(!e||!G)return;const p=G.P[G.cur],msg=G.legOver==null?G.bo?'Bull-Off: '+(G.P.length>2?'Der Abstand zum Bull bestimmt die Reihenfolge':'Wer näher am Bull ist, beginnt'):(isChaos()&&G.msg.startsWith(chK().i)?'':G.msg)||(G.cfg.mode==='x01'&&!p.inn?'Double zum Einstieg':''):G.over?'':[G.msg,G.nx].filter(Boolean).join(' · '),t=msg||this.zeilen[this.zeile%(this.zeilen.length||1)]||'';
    if(e.textContent!==t){e.textContent=t;e.className='tz'+(msg?' m':'')+(t.startsWith('⚠')?' w':'');void e.offsetWidth;e.classList.add('neu')}},
  takt(){if(!this.modus)return;const u=this.el.querySelector('[data-uhr]');if(u&&G)u.textContent=this.uhr();const z=this.el.querySelector('[data-zeit]');if(z)z.textContent=this.zeit()},

  /* ---------- Pausenbild ---------- */
  zeit:()=>new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),
  leer(d){this.alt=null;this.zeigt={};if(d)this.daten=d;this.stopp();this.an('pause');this.pause()},
  async holen(){try{const r=await fetch('/api/sicherung',{cache:'no-store'});if(!r.ok)return;this.daten=pausDaten(await r.json());if(this.modus==='pause')this.pause()}catch(e){}},
  pause(){const d=this.daten,S=[];if(d){if(d.rang.length)S.push(['Rangliste',()=>this.rang(d)]);if(d.rek.length)S.push(['Rekorde',()=>`<div class="tre">${d.rek.map(r=>`<div class="card g"><span>${r.l}</span><b class="fit">${esc(r.v)}</b><span class="n">${esc(r.n)}</span></div>`).join('')}</div>`]);if(d.kasse)S.push(['Kasse',()=>this.geld(d.kasse)])}
    const i=S.length?this.seite%S.length:0,zeit=`<span data-zeit>${this.zeit()}</span>`,fuss='<div class="tz">Spiel am Handy oder Laptop starten, dann erscheint es hier von selbst</div>';
    this.setze(S.length?this.kopf(S[i][0],zeit)+S[i][1]()+(S.length>1?`<div class="tpn">${S.map((s,k)=>`<div class="${k===i?'on':''}">${s[0]}<i><u></u></i></div>`).join('')}</div>`:'')+fuss:this.kopf('Bereit für ein Spiel',zeit)+fuss.replace('tz','tz gross'))},
  rang(d){const t=d.top,K=t&&t.kurve||[],lo=Math.min(...K),hi=Math.max(...K),pt=K.map((v,i)=>[8+i*(564/Math.max(1,K.length-1)),130-(hi>lo?(v-lo)/(hi-lo):.5)*108]);
    return `<div class="tra${t?'':' br'} k${d.rang.length}">${d.rang.map((r,i)=>`<div class="card ${i?'':'au'}"><i>${i+1}</i><b class="fit">${esc(r.n)}</b><b class="e">${r.e}</b><em class="${r.d>0?'up':r.d<0?'dn':''}">${r.d?(r.d>0?'▲ ':'▼ ')+Math.abs(r.d):''}</em></div>`).join('')}</div>`+
      (t?`<div class="card tto"><small>👑 An der Spitze</small><b class="n fit">${esc(t.n)}</b><div class="st"><span>Siege<b>${t.w}</b></span><span>Schnitt<b>${t.avg}</b></span><span>Finish<b>${t.fin}</b></span></div>${K.length>1?`<span>ELO, letzte ${K.length} Spiele</span><svg viewBox="0 0 580 152"><polyline points="${pt.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')}"/><circle cx="${pt[pt.length-1][0]}" cy="${pt[pt.length-1][1]}" r="13"/></svg>`:''}</div>`:'')},
  geld:k=>`<div class="tka"><div class="card g"><span>In der Kasse</span><b class="fit">${esc(k.drin)}</b></div><div class="card g"><span>Noch offen</span><b class="fit">${esc(k.offen)}</b></div></div><div class="tkl">${k.l.length?k.l.map(x=>`<div class="card tw"><b class="fit">${esc(x.n)}</b><span></span><b class="z">${esc(x.v)}</b></div>`).join(''):'<div class="card g"><span>Alle Bussen sind bezahlt</span></div>'}</div>`
};
// Striche im Cricket: ein Strich, Kreuz, Kreuz im Kreis
const tvMark=['',...['<path d="M10 38L38 10"/>','<path d="M10 38L38 10M10 10L38 38"/>','<path d="M14 34L34 14M14 14L34 34"/><circle cx="24" cy="24" r="20"/>'].map(p=>`<svg viewBox="0 0 48 48">${p}</svg>`)];
