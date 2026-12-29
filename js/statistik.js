/* Statistik-Seite, Vergleich, ELO */
/* ---------- Stats page ---------- */
function gamesLog(){let L=store.get('games',null);if(!L){L=migrateLog();store.set('games',L)}return L}
const inG=(g,id)=>g.pl.find(p=>p.id===id||(p.members&&p.members.includes(id)));
function agg(id,mode,L){const G2=L.filter(g=>(mode==='all'||g.mode===mode)&&inG(g,id));const a={g:G2.length,w:0,avgs:[],s180:0,s140:0,hiCo:0,coA:0,coH:0,bl:null,best:0,mpr:[],darts:0};
  for(const g of G2){const p=inG(g,id);if(wonG(g,p))a.w++;if(p.members)continue;if(p.avg!=null&&g.mode==='x01')a.avgs.push(p.avg);a.s180+=p.s180||0;a.s140+=p.s140||0;a.hiCo=Math.max(a.hiCo,p.hiCo||0);a.coA+=p.coA||0;a.coH+=p.coH||0;
    if(p.bl&&(!a.bl||p.bl<a.bl))a.bl=p.bl;a.best=Math.max(a.best,p.best||0);if(p.mpr!=null)a.mpr.push(p.mpr);a.darts+=p.darts||0}
  const m=x=>x.length?x.reduce((q,v)=>q+v,0)/x.length:null;a.avg=m(a.avgs);a.bestAvg=a.avgs.length?Math.max(...a.avgs):null;a.mprA=m(a.mpr);a.rate=a.g?a.w/a.g:null;a.dq=a.coA?a.coH/a.coA:null;return a}
const fmt1=v=>v==null?'–':v.toFixed(1),pct=v=>v==null?'–':Math.round(v*100)+' %';
function kpiList(a,mode){const K=[['Spiele',a.g],['Siege',a.w],['Siegquote',pct(a.rate)]];
  if(mode==='all'||mode==='x01')K.push(['Ø 3 Darts (X01)',fmt1(a.avg)],['Bester Ø',fmt1(a.bestAvg)],['180er',a.s180],['140+',a.s140],['High-Finish',a.hiCo||'–'],['Doppelquote',pct(a.dq)],['Bestes Leg',a.bl?a.bl+' Darts':'–']);
  if(mode==='cricket')K.push(['Marks pro Runde',a.mprA==null?'–':a.mprA.toFixed(2)]);
  if(SCORE_MODES.includes(mode))K.push(['Bestes Ergebnis',a.best||'–']);
  if(mode==='all')K.push(['Geworfene Darts',a.darts]);return K}
function modeOpts(sel,L,ids,cur){const ms=[...new Set(L.filter(g=>!ids||g.pl.some(p=>ids.includes(p.id))).map(g=>g.mode))];
  sel.innerHTML=`<option value="all">Alle Spielmodi</option>`+ms.map(k=>`<option value="${esc(k)}" ${k===cur?'selected':''}>${esc(MODES[k]||k)}</option>`).join('');if(!ms.includes(cur))sel.value='all'}
function gameRow(g,id){const me=inG(g,id),opp=g.pl.filter(p=>p!==me).map(p=>esc(p.n||uname(p.id))).join(', ');
  const won=wonG(g,me);return `<div class="gi"><span class="res ${won?'w':'l'}">${won?'Sieg':'Niederlage'}</span><div><b>${g.kar?'Karriere':esc(MODES[g.mode]||g.mode)}${g.start?' '+g.start:''}</b> ${g.boss?(opp?'mit '+opp:''):'gegen '+(opp||'–')}<br><small>${when(g.t)}${me&&me.avg!=null?' · Ø '+me.avg.toFixed(1):''}</small></div><b>${g.boss?(me&&me.best||0)+' Schaden':g.pl.map(p=>p.sets!=null?p.sets:p.legs).join(':')}</b></div>`}
function userOpts(sel,cur,ex){const hu=users.filter(u=>!isBot(u.id));sel.innerHTML=hu.map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')||'<option value="">–</option>';
  const v=hu.some(u=>u.id===cur)?cur:(hu.find(u=>u.id!==ex)||hu[0]||{}).id;if(v)sel.value=v;return v}
function formCurve(v){if(v.length<2)return `<div class="form"><div class="fh"><b>Formkurve X01</b><small>Ab 2 X01-Spielen siehst du hier deinen Trend.</small></div></div>`;
  const W0=600,H0=120,P=10,mn=Math.min(...v),mx=Math.max(...v),rg=Math.max(5,mx-mn),lo=mn-rg*.15,hi=mx+rg*.15,X=i=>P+(W0-2*P)*i/(v.length-1),Y=a=>H0-P-(H0-2*P)*(a-lo)/(hi-lo);
  const n=v.length,mxi=(n-1)/2,my=v.reduce((a,b)=>a+b,0)/n;let sxy=0,sxx=0;v.forEach((a,i)=>{sxy+=(i-mxi)*(a-my);sxx+=(i-mxi)**2});const sl=sxx?sxy/sxx:0,ch=sl*(n-1);
  const pts=v.map((a,i)=>`${X(i).toFixed(1)},${Y(a).toFixed(1)}`).join(' '),col=ch>1?'#2ecc71':ch<-1?'#e63946':'#f5c542';
  const tl=`${X(0).toFixed(1)},${Y(my-sl*mxi).toFixed(1)} ${X(n-1).toFixed(1)},${Y(my+sl*mxi).toFixed(1)}`;
  return `<div class="form"><div class="fh"><b>Formkurve X01</b><small>letzte ${n} Spiele · zuletzt Ø ${v[n-1].toFixed(1)}</small><span class="trend" style="color:${col}">${ch>1?'▲':ch<-1?'▼':'►'} ${ch>=0?'+':''}${ch.toFixed(1)}</span></div>
    <svg viewBox="0 0 ${W0} ${H0}" preserveAspectRatio="none" class="spark"><defs><linearGradient id="fg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
    <polygon points="${X(0).toFixed(1)},${H0} ${pts} ${X(n-1).toFixed(1)},${H0}" fill="url(#fg)"/><polyline points="${tl}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>
    <polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
    <div class="fx2"><small>min ${mn.toFixed(1)}</small><small>max ${mx.toFixed(1)}</small></div></div>`}
function weakHTML(id){const D=store.get('dbl',{})[id]||{},dl=k=>+k===25?'Bull':'D'+k;
  const E=Object.entries(D).map(([k,[a,h]])=>({k:+k,a,h,r:h/a})).filter(x=>x.a>=3);
  const last=gamesLog().find(g=>g.mode==='drill'&&inG(g,id)),lp=last&&last.pl.find(q=>q.id===id);
  const lt=lp?`<small class="mute">Letzte Challenge ${dl(last.dt)}: ${lp.best} Treffer aus ${lp.darts} Darts (${Math.round(lp.best/Math.max(1,lp.darts)*100)} %)</small>`:'';
  if(E.length<2)return `<div class="weak"><div><div class="wk">🔎 Schwächen-Finder</div><p>Noch zu wenig Daten. Es braucht mindestens 3 Checkout-Versuche auf zwei verschiedene Doppel. Gezählt wird ab jetzt in X01, Bob's 27 und der Doppel-Challenge.</p>${lt}</div></div>`;
  E.sort((a,b)=>a.r-b.r||b.a-a.a);const w=E[0],b=E[E.length-1],P=r=>Math.round(r*100);
  const ch=E.slice().sort((a,b)=>(a.k===25?99:a.k)-(b.k===25?99:b.k)).map(x=>`<span class="${x.r<.2?'lo':x.r<.4?'md':'hi'}" title="${x.h} von ${x.a}">${dl(x.k)}<b>${P(x.r)} %</b></span>`).join('');
  return `<div class="weak"><div><div class="wk">🔎 Schwächen-Finder</div><p>Dein schwächstes Doppel bei Checkouts ist <b>${dl(w.k)}</b> (nur ${P(w.r)} % Trefferquote, ${w.h} von ${w.a}). Am sichersten triffst du ${dl(b.k)} (${P(b.r)} %).</p><div class="dch">${ch}</div>${lt}</div><button class="pri" data-drill="${w.k}" data-u="${id}">▶ 5-Minuten-${dl(w.k)}-Challenge</button></div>`}
function renderPlayer(){const L=gamesLog(),id=userOpts($('#spU'),$('#spU').value);modeOpts($('#spM'),L,id?[id]:null,$('#spM').value);const mode=$('#spM').value||'all';
  if(!id){$('#spBox').innerHTML='<p class="mute">Noch keine Spieler angelegt.</p>';return}
  $('#spFav').value=String(favOf(id));
  const a=agg(id,mode,L),gl=L.filter(g=>(mode==='all'||g.mode===mode)&&inG(g,id)).slice(0,10);
  const fc=L.filter(g=>g.mode==='x01'&&g.pl.some(p=>p.id===id&&p.avg!=null)).slice(0,20).reverse().map(g=>g.pl.find(p=>p.id===id).avg);
  $('#spBox').innerHTML=(['all','x01','bobs','drill'].includes(mode)&&!isBot(id)?weakHTML(id):'')+(mode==='all'||mode==='x01'?formCurve(fc):'')+`<div class="kpis">${kpiList(a,mode).map(([k,v])=>`<div class="kpi"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    ${mode==='all'?abzHTML(id):''}<h3 style="margin-top:16px">Letzte Spiele</h3><div class="glist">${gl.map(g=>gameRow(g,id)).join('')||'<p class="mute">Noch keine Spiele in diesem Modus.</p>'}</div>`}
function renderVs(){const L=gamesLog().filter(g=>!g.boss),A=userOpts($('#vsA'),$('#vsA').value),B=userOpts($('#vsB'),$('#vsB').value,A);
  if(!A||!B||A===B){modeOpts($('#vsM'),L,null,'all');$('#vsBox').innerHTML='<p class="mute">Zwei verschiedene Spieler wählen.</p>';return}
  modeOpts($('#vsM'),L.filter(g=>g.pl.some(p=>p.id===A)&&g.pl.some(p=>p.id===B)),null,$('#vsM').value);const mode=$('#vsM').value||'all';
  const duel=L.filter(g=>(mode==='all'||g.mode===mode)&&g.pl.some(p=>p.id===A)&&g.pl.some(p=>p.id===B));
  const wa=duel.filter(g=>g.win===A).length,wb=duel.filter(g=>g.win===B).length;
  // stats inside the direct duels
  const a=agg(A,mode,duel),b=agg(B,mode,duel),nA=esc(uname(A)),nB=esc(uname(B));
  const rows=[['Siege',a.w,b.w,1,v=>v]];
  if(mode==='all'||mode==='x01')rows.push(['Ø 3 Darts',a.avg,b.avg,1,fmt1],['Bester Ø',a.bestAvg,b.bestAvg,1,fmt1],['180er',a.s180,b.s180,1,v=>v],['140+',a.s140,b.s140,1,v=>v],['High-Finish',a.hiCo,b.hiCo,1,v=>v||'–'],['Doppelquote',a.dq,b.dq,1,pct],['Bestes Leg',a.bl,b.bl,-1,v=>v?v+' D.':'–']);
  if(mode==='cricket')rows.push(['Marks/Runde',a.mprA,b.mprA,1,v=>v==null?'–':v.toFixed(2)]);
  if(SCORE_MODES.includes(mode))rows.push(['Bestes Ergebnis',a.best,b.best,1,v=>v||'–']);
  const row=([k,x,y,dir,f])=>{const mx=Math.max(Math.abs(x||0),Math.abs(y||0))||1,bx=dir<0&&x&&y?Math.min(x,y)/x:(x||0)/mx,by=dir<0&&x&&y?Math.min(x,y)/y:(y||0)/mx,
      wx=x!=null&&y!=null&&x!==y&&(dir>0?x>y:(x&&(!y||x<y))),wy=x!=null&&y!=null&&x!==y&&!wx&&(y||dir>0);
    return `<div class="cmpr"><b class="${wx?'win':''}">${f(x)}</b><div class="bar l"><i style="width:${Math.round(bx*100)}%"></i></div><div class="lbl">${k}</div><div class="bar r"><i style="width:${Math.round(by*100)}%"></i></div><b class="r ${wy?'win':''}">${f(y)}</b></div>`};
  $('#vsBox').innerHTML=`<div class="h2h"><div><div class="nm" style="color:#ff6b6b">${nA}</div><small>${duel.length?pct(wa/duel.length)+' Siege':''}</small></div><div><div class="sc">${wa} : ${wb}</div><small>${duel.length} direkte${duel.length===1?'s Duell':' Duelle'}${mode==='all'?'':' · '+esc(MODES[mode]||mode)}</small></div><div><div class="nm" style="color:#4dabf7">${nB}</div><small>${duel.length?pct(wb/duel.length)+' Siege':''}</small></div></div>
    ${duel.length?`<div class="cmp">${rows.map(row).join('')}</div><h3 style="margin-top:16px">Duelle</h3><div class="glist">${duel.slice(0,10).map(g=>gameRow(g,A)).join('')}</div>`:'<p class="mute">Die beiden haben in diesem Modus noch nicht gegeneinander gespielt. Neue Spiele werden ab jetzt mit allen Werten gespeichert.</p>'}`}
const BOT_ELO={easy:700,mid:900,hard:1150,pro:1400};
const eloG=g=>!['drill','chaos'].includes(g.mode)&&!g.kar; // Training, Glück und Karriere zählen nicht
function eloCalc(L=gamesLog(),U=users){const E={},N={},D={};const r=id=>isBot(id)?(BOT_ELO[id.split(':')[1]]||900):isGuest(id)?1000:(E[id]??1000);
  for(const g of L.slice().reverse()){if(!eloG(g)||!g.pl||g.pl.length<2||!g.win)continue;const W=g.pl.find(p=>p.id===g.win);if(!W)continue;
    const mem=p=>p.members||[p.id],rt=p=>{const m=mem(p);return m.reduce((a,x)=>a+r(x),0)/m.length},K=32/(g.pl.length-1),dl={},rw=rt(W);
    for(const l of g.pl){if(l===W)continue;const d=K*(1-1/(1+10**((rt(l)-rw)/400)));for(const x of mem(W))dl[x]=(dl[x]||0)+d;for(const x of mem(l))dl[x]=(dl[x]||0)-d}
    for(const[x,d]of Object.entries(dl))if(!noTrack(x)){E[x]=r(x)+d;N[x]=(N[x]||0)+1;D[x]=d}}
  return U.filter(u=>!noTrack(u.id)).map(u=>({id:u.id,n:u.name,e:E[u.id]??1000,g:N[u.id]||0,d:D[u.id]||0})).sort((a,b)=>b.e-a.e||b.g-a.g)}
function renderElo(){const T=eloCalc();$('#eloBox').innerHTML=`<p class="mute" style="margin:0 0 10px">Jeder startet mit 1000. Ein Sieg gegen Stärkere bringt viele Punkte, eine Niederlage gegen Schwächere kostet viele. Bots zählen mit fester Stärke (Einfach 700 bis Pro 1400), Gäste mit 1000. Chaos, Karriere und Doppel-Challenge zählen nicht.</p>
  <table class="lg elo"><tr><th>#</th><th>Spieler</th><th>ELO</th><th>Spiele</th><th>Letztes Spiel</th></tr>${T.map((r,i)=>`<tr class="${i===0&&r.g?'top1':''}"><td>${i+1}</td><td>${esc(r.n)}</td><td><b>${Math.round(r.e)}</b></td><td>${r.g}</td><td class="${r.d>0?'up':r.d<0?'dn':''}">${r.g?(r.d>0?'▲ +':'▼ ')+Math.round(r.d):'–'}</td></tr>`).join('')}</table>`}
let histN=60;
function renderStats(){renderPlayer();renderVs();renderHeat();renderKasse();renderElo();
  const L=gamesLog();$('#hist').innerHTML=L.slice(0,histN).map(g=>`<div class="gi gx"><span class="res w">${g.boss?(g.boss.w?'🏆 Alle zusammen':'👹 '+(BOSSE[g.boss.lv]||BOSSE.mid).n):'🏆 '+esc((g.pl.find(p=>p.id===g.win)||{}).n||uname(g.win))}</span><div><b>${g.kar?'Karriere':esc(MODES[g.mode]||g.mode)}${g.start?' '+g.start:''}</b><br><small>${when(g.t)} · ${g.pl.map(p=>esc(p.n||uname(p.id))+(p.avg!=null?' (Ø '+p.avg.toFixed(1)+')':'')).join(' · ')}</small></div><b>${g.pl.map(p=>p.legs).join(':')}</b><button data-gdel="${esc(gkey(g))}" aria-label="Spiel vom ${when(g.t)} löschen" title="Spiel löschen">🗑</button></div>`).join('')+(L.length>histN?`<button id="histMore">Ältere Spiele anzeigen (${L.length-histN})</button>`:'')||'<p class="mute">Noch keine Spiele.</p>'}
$('#hist').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='histMore'){histN+=60;renderStats();return}const g=gamesLog().find(x=>gkey(x)===b.dataset.gdel);if(!g)return;
  ask(`<h3>Dieses Spiel löschen?</h3><p><b>${esc(MODES[g.mode]||g.mode)}${g.start?' '+g.start:''}</b> vom ${when(g.t)}<br>${g.pl.map(p=>esc(p.n||uname(p.id))).join(' – ')} · ${g.pl.map(p=>p.legs).join(':')}</p><p>Es zählt danach nicht mehr für Siege, Schnitt, Rekorde und ELO. Bussen bleiben in der Kasse.${g.h?'':' Bei diesem älteren Spiel bleiben die Würfe in Heatmap und Schwächen-Finder, weil sie nicht einzeln gespeichert sind.'}</p>${piNet.st?'<p>Das gilt auch für den Pi und alle anderen Geräte.</p>':''}`,'Spiel löschen','delgame',`data-k="${esc(gkey(g))}"`)});
