/* Speicher, Scheibe, Checkout-Wege, Bots, Spieler und Einstellungen */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('oche.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('oche.'+k,JSON.stringify(v))}catch(e){}}};

/* ---------- Board geometry (mm, y up) ---------- */
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const R={bi:6.35,bo:15.9,ti:99,to:107,di:162,do:170};
function scoreAt(x,y){
  const r=Math.hypot(x,y);
  if(r<=R.bi)return{n:25,m:2};
  if(r<=R.bo)return{n:25,m:1};
  if(r>R.do)return{n:0,m:1};
  let a=Math.atan2(x,y)*180/Math.PI; a=((a+9)%360+360)%360;
  const n=ORDER[Math.floor(a/18)];
  const m=(r>=R.ti&&r<=R.to)?3:(r>=R.di)?2:1;
  return{n,m};
}
const TGM=['cricket','atc','bobs','drill','shanghai','split','killer'],tgMode=()=>!!G&&TGM.includes(G.cfg.mode); // Modi, in denen nur bestimmte Felder zählen
const bu=n=>n===25?'Bull':n,kLbl=(n,m)=>n===25?(m===2?'Bull':'25'):(m===3?'T':m===2?'D':'')+n;
const lbl=d=>d.n===0?(tgMode()?'0':'Miss'):kLbl(d.n,d.m);
const val=d=>d.n*d.m;

const polar=(r,a)=>{const t=a*Math.PI/180;return[(r*Math.sin(t)).toFixed(2),(-r*Math.cos(t)).toFixed(2)]};
const sector=(r1,r2,a1,a2,f,x='')=>{const[a,b]=polar(r2,a1),[c,d]=polar(r2,a2),[e,g]=polar(r1,a2),[h,i]=polar(r1,a1);
  return `<path d="M${a} ${b}A${r2} ${r2} 0 0 1 ${c} ${d}L${e} ${g}A${r1} ${r1} 0 0 0 ${h} ${i}Z" fill="${f}"${x}/>`};
function boardSVG(id){
  let s=`<svg ${id?`id="${id}"`:''} viewBox="-225 -225 450 450" role="img" aria-label="Dartscheibe"><circle r="225" fill="#161616"/>`;
  ORDER.forEach((n,i)=>{const a1=i*18-9,a2=a1+18,ev=i%2===0;
    const sc=ev?'#1b1b1b':'#efe6cf',rc=ev?'#c8102e':'#0a8a43';
    s+=sector(R.bo,R.ti,a1,a2,sc)+sector(R.ti,R.to,a1,a2,rc)+sector(R.to,R.di,a1,a2,sc)+sector(R.di,R.do,a1,a2,rc);
    const[x,y]=polar(195,i*18);s+=`<text x="${x}" y="${y}" fill="#f2ecdd" font-family="Barlow Condensed" font-weight="700" font-size="26" text-anchor="middle" dominant-baseline="central">${n}</text>`});
  s+=`<circle r="${R.bo}" fill="#0a8a43"/><circle r="${R.bi}" fill="#c8102e"/><g id="${id||'x'}M"></g></svg>`;
  return s;
}

/* ---------- Checkout suggestions ---------- */
const DARTS=[];
for(let n=20;n>=1;n--)DARTS.push({n,m:3,c:2});
for(let n=20;n>=1;n--)DARTS.push({n,m:1,c:.5});
DARTS.push({n:25,m:1,c:1.5},{n:25,m:2,c:2.5});
for(let n=20;n>=1;n--)DARTS.push({n,m:2,c:2});
const DPREF=[20,16,18,12,10,8,14,6,4,2,19,17,15,13,11,9,7,5,3,1];
const coMemo={};
function checkout(rem,left,out,fav){fav=fav&&rem<130?+fav:0;
  const key=rem+'|'+left+'|'+out+'|'+fav; if(key in coMemo)return coMemo[key];
  let fin;
  if(out==='single')fin=DARTS.map(d=>({...d,c:d.m===1?0:d.c*.3}));
  else{fin=DPREF.map((n,i)=>({n,m:2,c:n===fav?-1.6:i*.15}));fin.push({n:25,m:2,c:fav===25?-1.6:3});
    if(out==='master')for(let n=20;n>=1;n--)fin.push({n,m:3,c:1.5});}
  let best=null;
  for(let k=1;k<=left&&!best;k++){
    let bc=1e9;
    for(const f of fin){const need=rem-val(f);if(need<0)continue;
      if(k===1){if(need===0&&f.c<bc){bc=f.c;best=[f]}continue}
      if(k===2){for(const s of DARTS)if(val(s)===need&&s.c+f.c<bc){bc=s.c+f.c;best=[s,f]}continue}
      for(const s of DARTS){const r2=need-val(s);if(r2<=0)continue;
        for(const t of DARTS)if(val(t)===r2&&s.c+t.c+f.c<bc&&val(s)>=val(t)){bc=s.c+t.c+f.c;best=[s,t,f]}}
    }
  }
  return coMemo[key]=best;
}

/* ---------- Bots: pick a target like a player would, then throw with a level-dependent scatter ---------- */
const BOTS={easy:{n:'Einfach',sd:62},mid:{n:'Mittel',sd:32},hard:{n:'Schwer',sd:18},pro:{n:'Pro',sd:9}};
const ringR=()=>(+cfg.ringR||32)*10;
const isBot=id=>typeof id==='string'&&id.startsWith('bot:');
const isGuest=id=>typeof id==='string'&&id.startsWith('guest:'),noTrack=id=>isBot(id)||isGuest(id);
const favOf=id=>(users.find(u=>u.id===id)||{}).fav||0;
const botLvl=id=>isKar(id)?karBot(id):BOTS[id.split(':')[1]]||BOTS.mid;
function aimPt(t){if(t.n===25)return[0,t.m===2?0:11];if(t.n===0)return[0,0];const i=ORDER.indexOf(t.n),a=i*18*Math.PI/180,r=t.m===3?103:t.m===2?166:(t.inner?60:135);return[r*Math.sin(a),r*Math.cos(a)]}
function botTarget(){
  const p=G.P[G.cur],mode=G.cfg.mode,left=3-G.turn.length,T=(n,m)=>({n,m});
  if(mode==='chaos')return chaosZiel();
  if(mode==='x01'){if(!p.inn)return T(20,2);const r=p.rem;
    if(r<=170){const co=checkout(r,left,G.cfg.out);if(co)return co[0]}
    if(r>60)return T(20,3);
    for(const d of [40,32,36,24,16,20,8,12])if(r-d>=1&&r-d<=20)return T(r-d,1);
    return r>40?T(r-40>20?20:r-40,1):T(1,1)}
  if(mode==='cricket'){const op=G.P.filter(o=>o!==p);
    const open=CR.filter(n=>p.marks[n]<3);
    const score=CR.filter(n=>p.marks[n]>=3&&op.some(o=>o.marks[n]<3));
    const behind=op.some(o=>o.cp>p.cp);
    const n=(behind&&score.length)?score[0]:open.length?open[0]:score.length?score[0]:20;return n===25?T(25,2):T(n,3)}
  if(mode==='atc'){const n=ATC[p.ti];return n===25?T(25,1):T(n,atcHop(p,3))}
  if(mode==='bobs'){const n=ATC[p.ti];return T(n,2)}
  if(mode==='drill')return T(+G.cfg.dtarget,2);
  if(mode==='boss'){const B=G.boss;return T(B.k<B.need||B.w>10?B.w:20,3)}
  if(mode==='shanghai')return T(G.round,3);
  if(mode==='split'){const t=SPLIT[G.round-1];return t==='D'?T(20,2):t==='T'?T(20,3):t===25?T(25,2):T(t,3)}
  if(mode==='elim'){const need=+G.cfg.etarget-p.sc;if(need>=60)return T(20,3);
    for(const m of [3,2,1])for(let n=20;n>=1;n--)if(n*m===need)return T(n,m);if(need===50)return T(25,2);if(need===25)return T(25,1);
    return need>20?T(Math.min(20,need-20),1):T(Math.max(1,Math.floor(need/2)),1)}
  if(mode==='killer'){if(!p.killer)return T(p.kn,2);const vic=G.P.filter(o=>o!==p&&o.lives>0).sort((a,b)=>a.lives-b.lives)[0];return T(vic?vic.kn:p.kn,2)}
  if(mode==='revier'){const me=G.cur,rv=G.rv||{};let best=null,bs=-1;
    for(const n of ATC){const f=rv[n]||{o:-1,n:0},full=f.n>=3;let sc;
      if(f.o===me&&!full)sc=10+f.n*3;                       // finish own field
      else if(f.o===me&&full)sc=Object.values(f.a||{}).some(v=>v>=2)?12:-1; // defend when in danger
      else if(f.o<0)sc=6;                                   // free field
      else if(!full)sc=7;                                   // push back a rival's partial field
      else sc=5+((f.a||{})[me]||0)*3;                       // attack a conquered field
      if(n===25)sc-=3;if(n===20||n===19)sc+=.5;
      if(sc>bs){bs=sc;best=n}}
    return best===25?T(25,2):T(best,3)}
  return T(20,3);
}
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
function botThrow(t,sd){const[x,y]=aimPt(t);return scoreAt(x+gauss()*sd,y+gauss()*sd)}
// So lange bleibt die beendete Aufnahme stehen (ms). Der nächste Dart löst sie sofort ab, der Bot wartet BOT_START
const HALT=5000,BOT_START=2400;
let botT=null;
function botTick(){
  if(botT||!G||G.over||G.legOver!=null||link.disp)return;const p=G.P[G.cur];if(!p||!isBot(thrId(p)))return;
  botT=setTimeout(()=>{botT=null;if(!G||G.over||G.legOver!=null)return;const q=G.P[G.cur];if(!q||!isBot(thrId(q))||$('#game').classList.contains('hide')||!$('#mod').classList.contains('hide'))return;
    const kb=isKar(q.id);addDart({...botThrow(kb?karZiel(q,botTarget()):botTarget(),kb?karSd(q):botLvl(thrId(q)).sd),src:'bot'})},G.turn.length?850:G.hold?BOT_START:1300)}

/* ---------- Users ---------- */
const uid=()=>Math.random().toString(36).slice(2,10);
let users=store.get('users',null);
const saveCfg=()=>store.set('cfg',cfg),kasseGet=()=>store.get('kasse',{b:[],p:[]}),when=t=>new Date(t).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'});
let cfg=store.get('cfg',{mode:'x01',start:501,out:'double',din:0,legs:1,players:[]});
if(!users){ // migrate from name-based version
  users=[];const S=store.get('stats',{}),S2={};
  const names=[...new Set([...(cfg.players||[]),...Object.values(S).map(s=>s.name)].filter(n=>typeof n==='string'&&n.trim()))];
  names.forEach(n=>{const u={id:uid(),name:n.trim()};users.push(u);const old=S[n.trim().toLowerCase()];if(old)S2[u.id]={...old,modes:{}}});
  cfg.players=(cfg.players||[]).map(n=>users.find(u=>u.name===String(n).trim())?.id).filter(Boolean);
  store.set('users',users);store.set('stats',S2);saveCfg();
}
cfg.players=(cfg.players||[]).filter(id=>noTrack(id)||users.some(u=>u.id===id));
cfg={rounds:{shanghai:7,high:10},etarget:301,lives:3,fields:5,dtarget:16,dmin:5,atcm:0,atcb:1,...cfg};
const uname0=id=>isKar(id)?karBot(id).n:isBot(id)?'Bot '+botLvl(id).n:isGuest(id)?((cfg.gnames||{})[id]||'Gast '+id.slice(6)):users.find(u=>u.id===id)?.name||(window.link&&link.names&&link.names[id])||'Gast';
const isTeam=id=>typeof id==='string'&&id.startsWith('team:'),teamIds=id=>id.slice(5).split('+');
const uname=id=>isTeam(id)?teamIds(id).map(uname0).join(' & '):uname0(id);
const thrId=p=>p.members?p.members[p.mi||0]:p.id,thrName=p=>p.members?uname0(p.members[p.mi||0]):p.name;
function mkTeams(ids){const T=[];for(let i=0;i+1<ids.length;i+=2)T.push('team:'+ids[i]+'+'+ids[i+1]);return T}
