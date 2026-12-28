'use strict';
/* Spielt in zwei Ständen der App dieselben 33 Testspiele (11 Modi) und vergleicht Spielstand, Anzeige und Speicher.
   node test/vergleich.js <Ordner alt> [Ordner neu]   z. B. mit „git worktree add /tmp/alt main“ */
const {chromium}=require('playwright');const srv=require('./server.js'),path=require('path'),NEU=path.join(__dirname,'..');
const MODES=['x01','cricket','atc','shanghai','elim','high','killer','split','revier','bobs','drill'];
(async()=>{const b=await chromium.launch();const out={};
for(const[n,d]of[['alt',path.resolve(process.argv[2])],['neu',path.resolve(process.argv[3]||NEU)]]){const s=await srv(d);const c=await b.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('requestfailed',r=>er.push(r.url()));p.on('response',r=>{if(r.status()>399&&!/api\/info/.test(r.url()))er.push(r.status()+r.url())});
 await p.addInitScript(()=>{let s=7;Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.__seed=x=>{s=x};window.__t=1.8e12;Date.now=()=>window.__t;
  if(!localStorage.getItem('oche.users'))localStorage.setItem('oche.users',JSON.stringify([{id:'aaaaaaaa',name:'Anna'},{id:'bbbbbbbb',name:'Ben'},{id:'cccccccc',name:'Cem'}]))});
 await p.goto(s.url);await p.waitForTimeout(600);
 const r=await p.evaluate(async MODES=>{const L=[];let sd=100;for(let round=0;round<3;round++)for(const m of MODES){window.__seed(++sd);const c=OCHE.cfg;Object.assign(c,{mode:m,start:301,out:['double','single','master'][round],din:0,legs:m==='x01'?2:1,sets:0,players:['aaaaaaaa','bbbbbbbb','cccccccc'].slice(0,2+(round>0)),team:false,rnd:false,bulloff:false,fields:3,dmin:1});
   OCHE.newGame();const st=[];let k=0;let sr=sd*99;const R=()=>{sr=(sr*1103515245+12345)&0x7fffffff;return sr/0x7fffffff};
   while(!OCHE.G.over&&k++<4000){window.__t+=1700;const G=OCHE.G;if(G.legOver!=null){document.querySelector('[data-act=next]').click();continue}
     if(k%37===0){document.querySelector('#undo').click();continue}
     let n=Math.floor(R()*21),mm=1+Math.floor(R()*3);const pl=G.P[G.cur];if(R()<.35){if(m==='x01'&&pl.rem<=40&&pl.rem%2===0){n=pl.rem/2;mm=2}else if(m==='atc'||m==='bobs'){n=pl.ti<20?pl.ti+1:25;mm=2}else if(m==='killer'){n=G.P[Math.floor(R()*G.P.length)].kn;mm=2}else if(m==='cricket'){n=15+Math.floor(R()*7);if(n===21)n=25;mm=Math.min(mm,2)}}
     OCHE.addDart({n,m:n?mm:1,wall:R()<.01});if(k%25===0)st.push(document.querySelector('#pcs').innerText+document.querySelector('#hint').innerText)}
   const g=JSON.parse(JSON.stringify(OCHE.G));delete g.abz;delete g.md;delete g.mdA;document.querySelector('.abzneu')?.remove();L.push([m,k,g.over,JSON.stringify(g),st.join('|'),document.querySelector('#modBox').innerText]);document.querySelector('[data-act=home]')?.click()}
  document.querySelector('#openStats').click();const ab=document.querySelector('.abz');if(ab){ab.previousElementSibling.remove();ab.remove()}const S={};for(const k of Object.keys(localStorage).sort())if(!/lauf/.test(k))S[k]=localStorage[k];
  return{L,S:JSON.stringify(S),st:document.querySelector('#stats').innerText}},MODES);
 await p.waitForTimeout(300);
 out[n]=r;console.log(n,'Fehler',er,r.L.map(x=>x[0]+':'+x[1]+(x[2]?'':'!')).join(' '));s.close();await c.close()}
let bad=0;out.alt.L.forEach((x,i)=>{for(let j=0;j<6;j++)if(x[j]!==out.neu.L[i][j]){bad++;console.log('ANDERS',x[0],i,j);if(bad<4&&typeof x[j]=='string'){let k=0;while(x[j][k]===out.neu.L[i][j][k])k++;console.log(x[j].slice(k-60,k+80),'\n<>\n',out.neu.L[i][j].slice(k-60,k+80))}}});
console.log('Unterschiede',bad,'Speicher gleich',out.alt.S===out.neu.S,'Statistik gleich',out.alt.st===out.neu.st);await b.close()})();
