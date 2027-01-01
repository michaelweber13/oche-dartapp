/* Tastenfeld, Rückgängig, kleine Scheibe */
let mul=1;
const KP_UNDO=`<button id="kpUndo" aria-label="Letzten Dart rückgängig" title="Rückgängig" style="font-size:28px">↶</button>`;
const crKeys=a=>[20,19,18,17,16,15].map(n=>`<button ${a}="${n}">${n}</button>`).join('')+`<button ${a}="25">25</button><button ${a}="50">Bull</button><button ${a}="0" title="Kein Treffer auf 15–20 oder Bull">0</button>`;
// Tastenfeld: zeigt je Spielmodus nur die Felder, die gerade zählen
const KP_BU=`<button data-n="0" data-wall="1" class="wallk" title="Dart in der Wand: zählt als Miss, Busse">Wand</button><button data-n="0" data-floor="1" class="wallk" title="Dart am Boden: zählt als Miss, Busse">Boden</button>`;
let kpMode='',mulLock=0;
function kpKeys(){const mode=G.cfg.mode,p=G.P[G.cur],h=(n,m,sub)=>({n,m,sub}),smt=n=>n===25?[h(25,1,'Single'),h(25,2,'Double')]:[h(n,1,'Single'),h(n,2,'Double'),h(n,3,'Triple')];
  if(mode==='cricket')return{t:'cr'};
  if(mode==='atc'){const n=ATC[Math.min(p.ti,atcN()-1)];return{t:'tg',h:+G.cfg.atcm&&n<20?smt(n).map(x=>{const k=atcHop(p,x.m);return{...x,sub:`${x.sub}, zählt ${k}`}}):[{...h(n,1,'Treffer'),txt:bu(n)}]}}
  if(mode==='bobs')return{t:'tg',h:[h(ATC[Math.min(p.ti,20)],2,'Treffer')]};
  if(mode==='drill')return{t:'tg',h:[h(+G.cfg.dtarget,2,'Treffer')]};
  if(mode==='shanghai')return{t:'tg',h:smt(Math.min(G.round,20))};
  if(mode==='split'){const t=SPLIT[Math.min(G.round,SPLIT.length)-1];return t==='D'?{t:'all',lock:2}:t==='T'?{t:'all',lock:3}:{t:'tg',h:smt(t)}}
  if(mode==='killer')return{t:'tg',h:p.killer?[...G.P.filter(o=>o!==p&&o.lives>0).map(o=>h(o.kn,2,o.name)),h(p.kn,2,'eigene Zahl')]:[h(p.kn,2,'Killer werden')]};
  return{t:'all'}}
function kpBuild(q){const k=JSON.stringify(q);if(kpMode===k)return;kpMode=k;const e=$('#kp'),num=(n,m)=>`<button data-n="${n}">${kLbl(n,m||1)}</button>`;mulLock=q.lock||0;
  e.className='kp'+(q.t==='cr'?' crkp':q.t==='tg'?' tgt':'');$('#mul').classList.toggle('hide',q.t==='tg'||!!q.lock);
  if(q.t==='tg'){const c=q.h.length;e.style.setProperty('--r',c<=3?c:Math.ceil(c/2));e.classList.toggle('two',c>3);
    e.innerHTML=`<div class="hits">${q.h.map(x=>`<button data-n="${x.n}" data-hm="${x.m}"><b>${x.txt||kLbl(x.n,x.m)}</b><small>${esc(x.sub)}</small></button>`).join('')}</div><button data-n="0" class="off" title="Kein Treffer auf das Ziel">Daneben</button>${KP_BU}${KP_UNDO}`}
  else if(q.t==='cr')e.innerHTML=crKeys('data-n')+KP_UNDO;
  else{const L=q.lock,sp=L===3?3:L===2?2:1;
    e.innerHTML=[...Array(20)].map((_,i)=>num(i+1,L)).join('')+'<div class="kl">'+(L===3?'':L===2?'<button data-n="50">Bull</button>':num(25)+'<button data-n="50">Bull</button>')+`<button data-n="0" style="grid-column:span ${sp}">${L?'Daneben':'Miss'}</button><div class="wf">${KP_BU}</div>`+KP_UNDO+'</div>'}
  setMul(1)}
// Double und Triple gelten für den nächsten Dart, nochmal antippen schaltet zurück auf Single
function setMul(m){mul=m;$$('#mul button').forEach(x=>{const on=+x.dataset.m===m;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
  const e=$('#kp');if(e.classList.contains('tgt')||mulLock)return;
  e.querySelectorAll('button[data-n]').forEach(b=>{const n=+b.dataset.n;if(n>=1&&n<=20)b.textContent=kLbl(n,m);else if(n===25)b.disabled=m>1;else if(n===50)b.disabled=m===3})}
$('#mul').onclick=e=>{const b=e.target.closest('button');if(b)setMul(mul===+b.dataset.m?1:+b.dataset.m)};
$('#kp').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='kpUndo'){userUndo();return}let n=+b.dataset.n,m=+b.dataset.hm||mulLock||mul;
  if(n===50){n=25;m=2}else if(n===25)m=Math.min(m,2);else if(n===0)m=1;
  addDart({n,m,wall:!!b.dataset.wall,floor:!!b.dataset.floor,miss:n===0&&!b.dataset.wall&&!b.dataset.floor&&!tgMode()});setMul(1)};
kpBuild({t:'all'});
$$('.tabs button').forEach(b=>b.onclick=()=>{$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  ['keys','cam'].forEach(t=>$('#tab-'+t).classList.toggle('hide',t!==b.dataset.tab));
  $('#tab-cam').style.display=b.dataset.tab==='cam'?'grid':'';document.body.classList.toggle('camtab',b.dataset.tab==='cam');fit(true);cam.draw()});
// user undo: also takes back the bot darts thrown since, so the bot does not just throw again
function userUndo(){clearTimeout(botT);botT=null;let k=0;do{const d=lastDart(G);if(!hist.length)break;undo();if(!d||d.src!=='bot')break}while(++k<30)}
$('#undo').onclick=$('#padUndo').onclick=userUndo;
// animated hits on a virtual board: current turn, or the turn that just ended
function hitDarts(){if(!G)return null;if(G.turn.length)return{p:G.P[G.cur],darts:G.turn};if(G.hold&&G.hold.darts&&G.hold.darts.length)return{p:G.P[G.hold.p],darts:G.hold.darts};
  let best=null;for(const p of G.P)if(p.last&&(!best||(p.last.t||0)>(best.last.t||0)))best=p;return best?{p:best,darts:best.last.darts}:null}
const wake={lock:null,want:false,
  async set(on){this.want=on;try{if(on&&!this.lock&&navigator.wakeLock){this.lock=await navigator.wakeLock.request('screen');this.lock.addEventListener('release',()=>{this.lock=null})}
    else if(!on&&this.lock){const l=this.lock;this.lock=null;await l.release()}}catch(e){}}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&wake.want)wake.set(true)});
let mbBase='';
function miniBoard(){const e=$('#miniB');if(!e||!G||!e.offsetParent)return;const H=hitDarts();if(!mbBase)mbBase=boardSVG('mb');
  const cols=['#4dabf7','#f5c542','#ffffff'];const chS=(L,f)=>L.map(n=>{const a=ORDER.indexOf(n)*18,q=(w,r)=>[r*Math.sin(w*Math.PI/180),-r*Math.cos(w*Math.PI/180)].map(v=>v.toFixed(1)).join(' ');return `<path d="M${q(a-9,16)}L${q(a-9,170)}A170 170 0 0 1 ${q(a+9,170)}L${q(a+9,16)}Z" fill="${f}" fill-opacity=".55"/>`}).join('');let g=chS(chFeld(),'#f5c542')+chS(chBoese(),'#e8283c');
  if(H)H.darts.forEach((d,i)=>{const[x,y]=dartPos(d,i);g+=`<g transform="translate(${x.toFixed(1)} ${(-y).toFixed(1)})"><circle r="11" fill="${cols[i%3]}" stroke="#0a0d12" stroke-width="3"/><text y="1" text-anchor="middle" dominant-baseline="central" font-family="Barlow Condensed" font-weight="800" font-size="15" fill="#0a0d12">${i+1}</text></g>`});
  e.innerHTML=mbBase.replace('<g id="mbM"></g>',`<g id="mbM">${g}</g>`)}
function dartPos(d,k){if(d.bp)return d.bp;const h=(((d.n*7+d.m*13+k*31)*9301+49297)%233280)/233280;
  if(d.n===0){const a=(h*300+30)*Math.PI/180;return[185*Math.sin(a),185*Math.cos(a)]}
  if(d.n===25)return d.m===2?[(h-.5)*6,(h-.3)*5]:[11*Math.sin(h*6.28),11*Math.cos(h*6.28)];
  const i=ORDER.indexOf(d.n),a=(i*18+(h-.5)*10)*Math.PI/180,r=d.m===3?103:d.m===2?166:(k%2?70:135);return[r*Math.sin(a),r*Math.cos(a)]}
const dartSVG=k=>`<g transform="rotate(-38)"><line x1="0" y1="0" x2="16" y2="0" stroke="#c9ccd3" stroke-width="2"/><rect x="16" y="-3.2" width="30" height="6.4" rx="2" fill="#3a3d44"/><line x1="46" y1="0" x2="64" y2="0" stroke="#111" stroke-width="3"/><path d="M60 0 L88 -15 L92 -15 L80 0 L92 15 L88 15 Z" fill="${['#1e6bd6','#f2b705','#e0e0e0'][k%3]}" stroke="#111" stroke-width="1"/></g>`;
function showHits(){const H=hitDarts();if(!H||!H.darts.length){note('Noch keine Darts in dieser Aufnahme.');return}
  let g='';
  H.darts.forEach((d,k)=>{const[x,y]=dartPos(d,k),X=x.toFixed(1),Y=(-y).toFixed(1),del=(k*.55).toFixed(2);
    g+=`<g transform="translate(${X} ${Y})"><circle class="dhit" r="10" fill="none" stroke="#fff" stroke-width="3" style="animation-delay:${(+del+.45).toFixed(2)}s"/>
      <g class="dfly" style="animation-delay:${del}s">${dartSVG(k)}</g>
      <g class="dlbl" style="animation-delay:${(+del+.45).toFixed(2)}s"><rect x="-24" y="14" width="48" height="24" rx="6" fill="#111" opacity=".85"/><text x="0" y="31" fill="#fff" font-family="Barlow Condensed" font-weight="700" font-size="18" text-anchor="middle">${lbl(d)}</text></g></g>`});
  const svg=boardSVG('hb').replace('<g id="hbM"></g>',`<g id="hbM">${g}</g>`);
  modal(`<h3 style="margin:0">${esc(H.p.name)}: ${H.darts.map(lbl).join(' · ')}</h3><div class="hitbox">${svg}</div><div class="row"><button class="pri" id="hitAgain">Nochmal</button><button data-act="close">Schließen</button></div>`);
  $('#hitAgain').onclick=()=>showHits()}
$('#showHits').onclick=showHits;
