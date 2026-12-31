/* Bossfight: alle spielen gemeinsam gegen einen Boss. Der ganze Zustand steht in G.boss, damit Rückgängig, Fortsetzen und Fernseher ohne Zutun stimmen. */
// hp = Lebenspunkte pro Spieler, h = gemeinsame Herzen. Simuliert: Stufe Mittel gewinnt eine Runde mit Ø um 35 etwa jedes zweite Mal.
// Mit Ø um 40: Schwer etwa 7 von 10, Albtraum etwa 3 von 10 Runden gewonnen.
const BOSSE={easy:{l:'Leicht',n:'Kellergoblin',hp:200,h:5,c:['#4f9d3a','#2c6420']},mid:{l:'Mittel',n:'Bulldämon',hp:300,h:5,c:['#c8323c','#6f1420']},hard:{l:'Schwer',n:'Lord Triple',hp:400,h:4,c:['#7a48c8','#38206e']},
  night:{l:'Albtraum',n:'Fürst Madhouse',hp:600,h:3,c:['#e07a1c','#6b2406']}};
const isBoss=()=>!!G&&G.cfg.mode==='boss';
const bossWeak=old=>{let n;do n=1+Math.floor(Math.random()*20);while(n===old);return n};
// r = Zähler der Schläge, ev = was am Ende der letzten Runde passiert ist: hit, block
function bossInit(){const lv=BOSSE[G.cfg.boss]?G.cfg.boss:'mid',B=BOSSE[lv],hp=B.hp*G.P.length;G.boss={lv,hp,max:hp,h:B.h,hm:B.h,w:bossWeak(),k:0,need:G.P.length,rage:false,r:0,ev:null,lost:0,win:null}}
function bossDart(p,d){const B=G.boss;if(G.turn.length===1)delete B.rn;const wk=d.n===B.w,v=val(d)*(wk?2:1);p.sc+=v;B.hp=Math.max(0,B.hp-v);
  if(wk){const before=B.k;B.k+=d.m;G.msg=B.k>=B.need&&before<B.need?'Schlag abgewehrt!':`Schwachstelle getroffen: ${v} Schaden`}
  if(!B.hp)return bossEnd(true);
  if(!B.rage&&B.hp<=B.max/3){B.rage=B.rn=true;G.msg=`${BOSSE[B.lv].n} ist wütend: Schläge kosten 2 Herzen!`}}
// nach jeder Runde schlägt der Boss zurück, true = keine Herzen mehr
function bossStrike(){const B=G.boss,nm=BOSSE[B.lv].n;B.r++;
  if(B.k>=B.need){B.ev='block';B.lost=0;G.msg=`${nm} schlägt zu, aber ihr wehrt ab!`}
  else{B.lost=Math.min(B.h,B.rage?2:1);B.h-=B.lost;B.ev='hit';G.msg=`${nm} schlägt zurück: ${B.lost} Herz${B.lost===1?'':'en'} verloren`}
  B.k=0;B.w=bossWeak(B.w);return B.h<=0}
// G.legOver zeigt auf den Spieler mit dem meisten Schaden, gewonnen haben alle oder niemand
function bossEnd(win,recorded){if(!recorded)recordTurn();const B=G.boss;B.win=win;G.msg='';
  G.P.forEach(o=>{o.legs=win?1:0;o.best=o.sc;o.st.legDarts.push(o.legD)});
  G.cur=G.legOver=topSc();G.turn=[];G.over=true;saveResult();render();showLegEnd();return{ended:true}}
const bossTitle=()=>{const n=esc(BOSSE[G.boss.lv].n);return G.boss.win?`🏆 ${n} besiegt!`:`${n} gewinnt`};
const bossSum=()=>{const B=G.boss,w=G.P[G.legOver];return `<p>${B.win?`Mit ${B.h} von ${B.hm} Herzen in Runde ${G.round} geschafft.`:`Ihm blieben noch ${B.hp} von ${B.max} Lebenspunkten.`}${G.P.length>1?` Am meisten Schaden: <b>${esc(w.name)}</b> mit ${w.sc}.`:''}</p>`};
// Gewonnen in einem gespeicherten Spiel, egal ob gegeneinander oder gemeinsam
const wonG=(g,p)=>!!p&&(g.boss?!!g.boss.w:g.win===p.id);
const bossSVG=c=>`<svg viewBox="0 0 120 112" aria-hidden="true"><g stroke="#0b0e14" stroke-width="3" stroke-linejoin="round">
  <path d="M30 40C12 34 6 18 10 4c8 12 20 14 32 20zM90 40c18-6 24-22 20-36-8 12-20 14-32 20z" fill="#e9dfc6"/>
  <path d="M60 16c28 0 42 18 42 42 0 28-18 48-42 48S18 86 18 58c0-24 14-42 42-42z" fill="${c[0]}"/><path d="M60 106c-24 0-42-20-42-48 6 22 22 34 42 34s36-12 42-34c0 28-18 48-42 48z" fill="${c[1]}" stroke="none"/>
  <path class="eye" d="M30 50l22 10c-2 10-20 10-22-10zM90 50L68 60c2 10 20 10 22-10z" fill="#ffd84a"/>
  <path d="M34 78q26 12 52 0q-6 20-26 20T34 78z" fill="#1a0a0e"/><path d="M42 81l5 9 5-7zM78 81l-5 9-5-7z" fill="#fff" stroke-width="1.5"/></g>
  <circle cx="41" cy="58" r="2.6" fill="#0b0e14"/><circle cx="79" cy="58" r="2.6" fill="#0b0e14"/></svg>`;
let bossOld=null;
function bossRender(){const B=G.boss,D=BOSSE[B.lv],e=$('#crk'),pc=B.hp/B.max*100;let x=$('#boss');
  if(!x||x.dataset.lv!==B.lv){e.innerHTML=`<div id="boss" data-lv="${B.lv}"><div class="bpic">${bossSVG(D.c)}<b class="bdmg"></b></div><div class="binf"><b class="bnm">${D.n}</b><div class="bht" role="img"></div></div><div class="bwk"><small>Schwachstelle</small><b></b><span></span></div><div class="bbar"><i></i><b class="bhp"></b></div></div>`;x=$('#boss');bossOld=null}
  const q=s=>x.querySelector(s);q('.bhp').innerHTML=`${B.hp}<span> / ${B.max}</span>`;q('.bbar i').style.width=pc+'%';
  const ht=q('.bht');ht.innerHTML=[...Array(B.hm)].map((_,i)=>`<i class="${i<B.h?'':'x'}">♥</i>`).join('');ht.setAttribute('aria-label',`${B.h} von ${B.hm} Herzen`);
  q('.bwk b').textContent=B.w;q('.bwk span').innerHTML=B.k>=B.need?'🛡️ abgewehrt':`Abwehr ${B.k}/${B.need}`;
  x.classList.toggle('rage',B.rage);x.classList.toggle('ok',B.k>=B.need);x.classList.toggle('dead',B.win===true);
  const o=bossOld,kick=(c,ms)=>{x.classList.remove(c);void x.offsetWidth;x.classList.add(c);setTimeout(()=>x.classList.remove(c),ms)};bossOld={hp:B.hp,r:B.r};
  if(o&&(link.disp?link.fxOn:cfg.fx)!==false){if(B.hp<o.hp){q('.bdmg').textContent='−'+(o.hp-B.hp);kick('hurt',900)}if(B.r>o.r&&B.ev)setTimeout(()=>{if(G&&G.boss&&x.isConnected)kick(B.ev==='hit'?'atk':'blk',900)},B.hp<o.hp?500:0)}}
// die Schwachstelle auch auf den Zahlentasten zeigen
const bossKeys=()=>$$('#kp button[data-n]').forEach(b=>b.classList.toggle('weakk',isBoss()&&G.legOver==null&&+b.dataset.n===G.boss.w));
