/* Startseite, Spielstand, Fenster */
/* ---------- Rendering ---------- */
function sumHome(){const m=cfg.mode,tx=id=>{const e=$('#'+id);return e.selectedIndex<0?'':e.options[e.selectedIndex].text},legs=+cfg.legs,a=[];
  if(m==='karriere'){$('#sumT').textContent='Karriere';$('#sumS').textContent=karriere.kurz();return}
  if(m==='x01'){a.push(tx('out'));if(+cfg.din)a.push('Double In')}
  else if(m==='shanghai'||m==='high')a.push((+cfg.rounds[m])+' Runden');else if(m==='elim')a.push('Ziel '+cfg.etarget);else if(m==='killer')a.push(cfg.lives+' Leben');else if(m==='atc'){if(+cfg.atcm)a.push('Double zählt 2, Triple 3');if(cfg.atcb===0)a.push('ohne Bull')}
  else if(m==='revier')a.push(cfg.fields+' Felder zum Sieg');else if(m==='boss')a.push('Stufe '+tx('bossLv'));else if(m==='drill')a.push('Ziel '+tx('dtarget'),tx('dmin'));
  if(m==='boss')a.push(cfg.players.length+' gegen einen');else if(+cfg.sets>0)a.push(cfg.sets+' Sets',legs+(legs===1?' Leg pro Set':' Legs pro Set'));else a.push(legs+(legs===1?' Leg':' Legs')+' zum Sieg');
  if(m==='chaos')a.unshift('Start '+cfg.start,tx('out'),tx('chd').replace(/^J/,'neue Karte j').replace(/^A/,'neue Karte a'));
  $('#sumT').textContent=m==='x01'?cfg.start:MODES[m];$('#sumS').textContent=a.filter(Boolean).join(', ');
  $('#sumO').textContent=[cfg.rnd?'Zufällig':'Wie angetippt',m==='boss'?'alle gemeinsam':cfg.team?'Doppel 2 gegen 2':'jeder für sich',cfg.bulloff&&m!=='boss'?'mit Bull-Off':''].filter(Boolean).join(', ')}
// Wer am meisten gespielt hat, steht auf der Startseite zuerst. Bei Gleichstand bleibt die Reihenfolge, in der sie angelegt wurden
function nachSpielen(){const S=store.get('stats',{}),n=u=>(S[u.id]||{}).games||0;return[...users].sort((a,b)=>n(b)-n(a))}
function renderHome(){const kar=cfg.mode==='karriere';queueMicrotask(fitHome);
  $('#modeSel').innerHTML=Object.entries(MODES).map(([k,v])=>`<option value="${k}" ${cfg.mode===k?'selected':''}>${v}</option>`).join('');
  $('#x01opt').classList.toggle('hide',cfg.mode!=='x01'&&cfg.mode!=='chaos');$('#din').parentElement.classList.toggle('hide',cfg.mode==='chaos');$('#chOpt').classList.toggle('hide',cfg.mode!=='chaos');$('#chd').value=cfg.chd||2;$('#atcOpt').classList.toggle('hide',cfg.mode!=='atc');$('#atcm').value=+cfg.atcm||0;$('#atcb').value=cfg.atcb===0?0:1;
  const ro=cfg.mode==='shanghai'?[7,10,20]:cfg.mode==='high'?[5,7,10,15,20]:null;
  $('#rndOpt').classList.toggle('hide',!ro);
  if(ro){$('#rounds').innerHTML=ro.map(r=>`<option ${+cfg.rounds[cfg.mode]===r?'selected':''}>${r}</option>`).join('')}
  $('#elimOpt').classList.toggle('hide',cfg.mode!=='elim');$('#killOpt').classList.toggle('hide',cfg.mode!=='killer');$('#rvOpt').classList.toggle('hide',cfg.mode!=='revier');$('#drOpt').classList.toggle('hide',cfg.mode!=='drill');$('#bossOpt').classList.toggle('hide',cfg.mode!=='boss');for(const k of['sets','legs'])$('#'+k).parentElement.classList.toggle('hide',cfg.mode==='boss'||kar);
  $('#karOpt').classList.toggle('hide',!kar);if(kar)$('#karLv').value=karriere.stufe(karriere.wer());for(const k of['karBtn','tourBtn'])$('#'+k).classList.toggle('hide',kar!==(k==='karBtn'));
  for(const e of $$('.nokar'))e.classList.toggle('hide',kar);$('#plusU').textContent=kar?'+ Neuer Spieler':'+ Neuer Spieler, Gast oder Bot';$('#werT').textContent=kar?'Du spielst allein gegen Bots':'Reihenfolge = Wurfreihenfolge';$('#bossLv').value=cfg.boss||'mid';$('#dtarget').value=cfg.dtarget||16;$('#dmin').value=cfg.dmin||5;$('#fields').value=cfg.fields;$('#rnd').checked=!!cfg.rnd;
  $('#rules').textContent=RULES[cfg.mode];
  $('#start').value=cfg.start;$('#out').value=cfg.out;$('#din').value=cfg.din;$('#legs').value=cfg.legs;$('#sets').value=cfg.sets||0;$('#legsLab').textContent=+cfg.sets>0?'Legs pro Set (First to)':'Legs zum Sieg';$('#team').checked=!!cfg.team;$('#bulloff').checked=!!cfg.bulloff;$('#etarget').value=cfg.etarget;$('#lives').value=cfg.lives;
  $('#ulist').innerHTML=(users.length?nachSpielen().map(u=>{const k=kar?(u.id===karriere.wer()?0:-1):cfg.players.indexOf(u.id);return `<button data-u="${u.id}" class="${k>=0?'on':''}">${k>=0&&!cfg.rnd&&!kar?(k+1)+'. ':''}${esc(u.name)}</button>`}).join(''):'<span class="mute">Noch keine Spieler. Lege mit dem Knopf darunter den ersten an.</span>')+(kar?'':cfg.players.filter(isGuest).map(id=>`<button data-u="${id}" class="on bot" title="Gast: zählt nicht in der Statistik. Antippen zum Entfernen">${cfg.rnd?'':(cfg.players.indexOf(id)+1)+'. '}👤 ${uname0(id)} ✕</button>`).join('')+cfg.players.filter(isBot).map(id=>`<button data-u="${id}" class="on bot" title="Antippen zum Entfernen">${cfg.rnd?'':(cfg.players.indexOf(id)+1)+'. '}🤖 ${botLvl(id).n} ✕</button>`).join(''));
  sumHome();if(kar){const w=karriere.wer();$('#go').disabled=!w;$('#go').textContent=w?'Spiel starten':'Spieler anlegen';return}
  const need=cfg.mode==='killer'||cfg.mode==='elim'?2:1;
  $('#go').disabled=cfg.players.length<need;
  $('#go').textContent=cfg.players.length<need?(need===2?'Mindestens 2 Spieler wählen':'Spieler wählen'):'Spiel starten';
  if(cfg.team&&cfg.mode!=='boss'&&(cfg.players.length<4||cfg.players.length%2)){$('#go').disabled=true;$('#go').textContent='Doppel: 4, 6 oder 8 Spieler wählen'}
}
function show(id){document.body.dataset.scr=id;wake.set(id==='game');if(id!=='game'){const c=$('#celeb');if(c&&c.className!=='hide'){c.className='hide'}}$$('.sheet').forEach(x=>x.classList.add('hide'));['home','game','stats','tour','settings','karriere'].forEach(s=>$('#'+s).classList.toggle('hide',s!==id));window.scrollTo(0,0);fit(true);lauf.merken()}

/* Handy: so dicht wie nötig setzen, damit das ganze Spiel ohne Scrollen auf den Bildschirm passt. Stufe 0 ist die luftigste.
   Die Stufe steigt während eines Spiels nur, sonst würden die Tasten unter dem Finger wandern. */
let dicht=0; // 5 heisst: Stufe 4 und dazu .eng, für ganz kleine iPhones
function fit(neu){const g=$('#gl'),b=document.body,st=()=>{b.dataset.d=Math.min(dicht,4);b.classList.toggle('eng',dicht>4)};if(neu)dicht=0;if((b.dataset.scr||'home')==='home')return fitHome();if(!G||b.dataset.scr!=='game')return;st();if(!b.classList.contains('phone')||link.disp)return;
  while(dicht<5&&(g.scrollHeight>g.clientHeight+1||g.scrollWidth>g.clientWidth+1)){dicht++;st()}}
// Startseite: Stufe 0 bis 3, bis alles auf den Bildschirm passt. Bei sehr vielen Spielern bleibt sie scrollbar
function fitHome(){const b=document.body,d=document.scrollingElement;let h=0;if((b.dataset.scr||'home')!=='home')return;b.dataset.h=0;if(!b.classList.contains('phone')||b.classList.contains('quer'))return;
  while(h<3&&d.scrollHeight>innerHeight+1)b.dataset.h=++h}
// ungefähre Breite der grossen Zahl in Ziffern, danach richtet sich die Schrift ohne Eingabefeld
const bigZ=(m,p)=>m==='killer'?(p.lives>0?p.lives*1.9:2):m==='revier'?4:m==='atc'&&p.ti===20?4:Math.max(2,String(m==='x01'||m==='chaos'?p.rem:m==='cricket'?Math.max(100,...G.P.map(o=>o.cp)):p.sc).length); // Cricket: alle gleich gross, auch ab 100
const mprOf=p=>p.st.marks/Math.max(1,p.st.darts)*3;
const nmOf=id=>G&&G.nm&&G.nm[id]||uname0(id),eloOf=id=>G&&G.elo&&G.elo[id]!=null?` <small class="elo">(${G.elo[id]})</small>`:'';
function render(){
  if(!G)return;setTimeout(miniBoard,0);
  const mode=G.cfg.mode,mr=maxRounds();if(G.legOver==null)kpBuild(kpKeys());
  $('#gTitle').textContent=G.cfg.kar?karTitel():mode==='x01'||mode==='chaos'?(mode==='chaos'?'Chaos':G.cfg.start)+' · '+({double:'Double Out',master:'Master Out',single:'Single Out'}[G.cfg.out]):MODES[mode];
  $('#gSub').textContent=mode==='boss'?`Runde ${G.round} · Stufe ${BOSSE[G.boss.lv].l}`:(+G.cfg.sets>0?`Set ${G.set||1} · Leg ${G.leg} · First to ${G.cfg.sets} Sets (${G.cfg.legs} Legs pro Set)`:`Leg ${G.leg} · First to ${G.cfg.legs}`)+(mr?` · Runde ${Math.min(G.round,mr)}/${mr}`:'')+(mode==='chaos'?` · Runde ${G.round}`:'')+(G.cfg.kar?` · ★ ${karBonus(G.cfg.kar.lv,G.cfg.kar.i).t}`:'');
  $('#gl').dataset.m=mode;$('#pcs').dataset.n=G.P.length;
  $('#pcs').innerHTML=G.P.map((p,i)=>{
    let big,sub;
    if(mode==='x01'){big=p.rem;sub=`Ø ${avg(p.st).toFixed(1)}<span class="x2"> · Darts ${p.legD}</span>`}
    else if(mode==='chaos'){big=p.rem;sub=`Darts ${p.legD}`}
    else if(mode==='cricket'){big=p.cp;sub=`Darts ${p.legD}`}
    else if(mode==='drill'){big=p.sc;sub=`Treffer · ${p.legD?Math.round(p.sc/p.legD*100):0} %<span class="x2"> · Darts ${p.legD}</span>`}
    else if(mode==='bobs'){big=p.sc;sub=p.lives<=0?'Game Over':p.ti>=ATC.length?'Fertig':`Ziel D${bu(ATC[p.ti])}<span class="x2"> · ${p.ti+1}/21</span>`}
    else if(mode==='atc'){big=p.ti>=atcN()?'✓':(bu(ATC[p.ti]));sub=`Ziel<span class="x2"> · Darts ${p.legD}</span>`}
    else if(mode==='killer'){big=p.lives>0?'♥'.repeat(p.lives):'✕';sub=`Zahl <b>${p.kn}</b>${p.lives<=0?' · raus':p.killer?' · Killer':'<span class="x2"> · noch kein Killer</span>'}`}
    else if(mode==='elim'){big=p.sc;sub=`Noch ${G.cfg.etarget-p.sc}`}
    else if(mode==='revier'){big=`<span style="color:${RVC[i%RVC.length]}">${rvOwn(i)}</span><small style="font-size:.45em"> / ${G.cfg.fields}</small>`;sub=`Felder<span class="x2"> · ${Object.values(G.rv||{}).filter(f=>f.o===i&&f.n<3).length} im Aufbau</span>`}
    else if(mode==='boss'){big=p.sc;sub=`Schaden · Darts ${p.legD}`}
    else{big=p.sc;sub=`Darts ${p.legD}`}
    const lw=+G.cfg.sets>0?(p.sl||0):p.legs,legs=(+G.cfg.sets>0?`<span class="setb"><span>Sets </span>${p.sets||0}</span>`:'')+(+G.cfg.legs>1?`<span class="legs" data-l="${lw}/${G.cfg.legs}">${[...Array(+G.cfg.legs)].map((_,k)=>`<i class="${k<lw?'w':''}"></i>`).join('')}</span>`:'');
    const last=p.last?`Zuletzt: ${p.last.darts.map(lbl).join(' ')}${p.last.darts.some(d=>d.bust)?' · Bust':mode==='revier'?'':' = '+chPlus(p.last.score)}`:'&nbsp;';
    return `<div class="pc ${i===G.cur&&G.legOver==null?'act':''}" style="${mode==='killer'&&p.lives<=0?'opacity:.45':''}"><div class="nm"><span>${p.members?p.members.map((m,k)=>`<span class="mem">${k===(p.mi||0)&&i===G.cur?`<b class="thr"><span class="pf">▶ </span>${esc(nmOf(m))}</b>`:esc(nmOf(m))}${eloOf(m)}</span>`).join('<span class="und"> & </span>'):esc(p.name)+eloOf(p.id)}</span><span class="lgs">${legs}</span></div><div class="big num" style="--z:${bigZ(mode,p)}${mode==='killer'?';color:var(--red);font-size:40px':''}">${big}</div><div class="lt">${sub}</div><div class="lt">${last}</div></div>`}).join('');
  if(mode==='cricket'){
    $('#crk').innerHTML=`<div class="scroll"><table class="cricket"><tr><th></th>${G.P.map((p,i)=>`<th${i===G.cur?' class="cur"':''}>${esc(p.name)}</th>`).join('')}</tr>${[25,...CR.filter(x=>x!==25)].map(n=>`<tr><td>${bu(n)}</td>${G.P.map((p,i)=>{const m=p.marks[n];return `<td class="${m>=3?'cl ':''}${i===G.cur?'cur':''}">${['·','/','✕','Ⓧ'][m]}</td>`}).join('')}</tr>`).join('')}<tr class="mpr" title="Marks pro Runde"><td><span>MPR</span></td>${G.P.map((p,i)=>`<td${i===G.cur?' class="cur"':''}><span>${mprOf(p).toFixed(2)}</span></td>`).join('')}</tr></table></div>`;
  }else if(mode==='split'){
    $('#crk').innerHTML=`<div class="chips" style="margin-bottom:10px">${SPLIT.map((t,i)=>`<span class="slot ${i===G.round-1?'t':i<G.round-1?'f':''}" style="min-height:36px;font-size:18px;padding:0 10px">${bu(t)}</span>`).join('')}</div>`;
  }else if(mode==='revier'){
    $('#crk').innerHTML=`<div class="lab">Reviere</div><div class="rv">${ATC.map(n=>{const f=(G.rv||{})[n],c=f&&f.o>=0?RVC[f.o%RVC.length]:'';const full=f&&f.n>=3;
      return `<div class="rvf" style="${c?(full?`background:${c};color:#fff;border-color:${c}`:`border-color:${c};color:${c}`):''}"><b>${bu(n)}</b><i>${f&&f.o>=0?(full?Object.entries(f.a||{}).filter(([,v])=>v>0).map(([x,v])=>`<span style="color:${RVC[x%RVC.length]};background:#fff;border-radius:4px;padding:0 2px">⚔${v}</span>`).join(' ')||'●●●':'●'.repeat(f.n)+'○'.repeat(3-f.n)):''}</i></div>`}).join('')}</div>`;
  }else if(mode==='boss')bossRender();else if(mode==='chaos')chaosRender();else $('#crk').innerHTML='';
  const hf=chFeld(),hb=chBoese();$$('#kp [data-n]').forEach(b=>{b.classList.toggle('heiss',hf.includes(+b.dataset.n));b.classList.toggle('boese',hb.includes(+b.dataset.n))});
  // gross = Tafel, die sich den Platz mit den Spielern teilt, zeile = schmale Zeile darüber
  $('#gl').dataset.t=!$('#crk').firstChild?'':['cricket','revier','boss'].includes(mode)?'gross':'zeile';
  const t=G.turn;
  const hd=!t.length&&G.hold&&Date.now()-G.hold.t<HALT?G.hold:null,td=hd?hd.darts:t;
  $('#turn').innerHTML=[0,1,2].map(i=>`<div class="slot ${td[i]?'f':''}" data-slot="${i}" title="${td[i]?'Klicken zum Korrigieren':''}" style="${hd?'border-color:var(--red)':''}">${td[i]?lbl(td[i])+(td[i].v!=null&&td[i].v!==val(td[i])?`<small class="chv${td[i].v<0?' minus':''}">${chPlus(td[i].v)}</small>`:''):''}</div>`).join('')+`<div class="slot t" style="${hd?'background:var(--red);border-color:var(--red);color:#fff':''}">${hd?chPlus(hd.score):t.length?chPlus(turnScore()):'–'}</div>`;
  let h;const p=G.P[G.cur],nm=`<b>${esc(thrName(p))}</b>`;
  if(G.legOver!=null)h='';
  else if(mode==='x01'){
    if(!p.inn)h=`${nm}: Double zum Einstieg`;
    else{const co=p.rem<=170?checkout(p.rem,3-t.length,G.cfg.out,favOf(thrId(p))):null;
      h=`${nm} ist dran`+(co?` · Checkout: <b>${co.map(lbl).join(' ')}</b>`:'')}}
  else if(mode==='chaos'){const w=chaosWeg(p.rem,favOf(thrId(p)));h=`${nm} ist dran`+(w?` · Checkout: <b>${w.map(lbl).join(' ')}</b>`:'')}
  else if(mode==='atc')h=`${nm} wirft auf ${bu(ATC[p.ti])}`;
  else if(mode==='drill')h=`${nm} wirft auf <b>${G.cfg.dtarget==25?'Bull':'D'+G.cfg.dtarget}</b> · ⏱ <b id="dclock">${dClock()}</b>`;
  else if(mode==='bobs')h=`${nm} wirft auf <b>D${bu(ATC[p.ti])}</b> · Treffer +${ATC[p.ti]===25?50:ATC[p.ti]*2}, keiner −${ATC[p.ti]===25?50:ATC[p.ti]*2}`;
  else if(mode==='shanghai')h=`${nm} wirft auf die <b>${G.round}</b>`;
  else if(mode==='split')h=`${nm} wirft auf <b>${splitLbl(SPLIT[G.round-1])}</b>`;
  else if(mode==='killer')h=p.killer?`${nm} ist Killer: triff das Double einer Gegnerzahl`:`${nm}: triff <b>D${p.kn}</b>, um Killer zu werden`;
  else if(mode==='revier')h=`${nm} ist dran · noch ${Math.max(0,G.cfg.fields-rvOwn(G.cur))} Feld${G.cfg.fields-rvOwn(G.cur)===1?'':'er'} bis zum Sieg`;
  else if(mode==='boss')h=`${nm} ist dran`+(G.msg?'':` · die <b>${G.boss.w}</b> zählt doppelt`);
  else h=`${nm} ist dran`;
  if(G.msg&&!(mode==='chaos'&&G.msg.startsWith(chK().i)))h=`<b>${esc(G.msg)}</b> · `+h;
  if(hd&&G.legOver==null&&!G.msg.startsWith('⚠'))h=`<b>${esc(G.P[hd.p].name)}: ${esc(String(chPlus(hd.score)))}${hd.darts.some(d=>d.bust)?' (Bust)':''}</b> · `+h;
  if(G.cfg.kar&&G.legOver==null)h+=`<span class="kout"> · ${karOut(G.cfg)}</span>`; // nur sichtbar, wo unten der Titel fehlt
  $('#hint').innerHTML=h;$('#hint').classList.toggle('warnt',G.legOver==null&&G.msg.startsWith('⚠'));$('#hint').classList.toggle('lang',$('#hint').textContent.length>88);
  $('#undo').disabled=!hist.length;for(const id of['kpUndo','padUndo'])if($('#'+id))$('#'+id).disabled=!hist.length;
  bossKeys();cam.draw();fit();
  link.send();botTick();lauf.merken();
}

function modal(html){piNet.fenster(false);$('#modBox').innerHTML=html;$('#mod').classList.remove('hide')}
// Meldung mit OK, Rückfrage mit Knopf und Abbrechen
const note=(t,h)=>modal(`${h?`<h3>${h}</h3>`:''}<p>${t}</p><div class="row"><button data-act="close">OK</button></div>`);
const ask=(html,btn,act,x='')=>modal(`${html}<div class="row"><button class="pri" data-act="${act}" ${x}>${btn}</button><button data-act="close">Abbrechen</button></div>`);
function closeMod(){piNet.fenster(false);$('#mod').classList.add('hide')}
const piBull=()=>{if(G)piNet.cmd('ended')};
function statRows(){
  const mode=G.cfg.mode;
  if(mode!=='x01'){const sc=SCORE_MODES.includes(mode);
    return `<table class="st"><tr><th>Spieler</th>${isBoss()?'<th>Schaden</th>':`<th>Legs</th>${sc?'<th>Punkte</th>':''}`}<th>Darts</th></tr>${G.P.map(p=>`<tr><td>${esc(p.name)}</td>${isBoss()?'':`<td>${p.legs}</td>`}${sc?`<td>${p.sc}</td>`:''}<td>${p.st.darts}</td></tr>`).join('')}</table>`}
  return `<div class="scroll"><table class="st"><tr><th>Spieler</th><th>Legs</th><th>Ø</th><th>First 9</th><th>180</th><th>140+</th><th>100+</th><th>High</th><th>Checkout</th></tr>${G.P.map(p=>{const s=p.st;
    return `<tr><td>${esc(p.name)}</td><td>${p.legs}</td><td>${avg(s).toFixed(1)}</td><td>${a9(s).toFixed(1)}</td><td>${s.s180}</td><td>${s.s140}</td><td>${s.s100}</td><td>${s.hi}</td><td>${s.coH}/${s.coA}${s.hiCo?' · '+s.hiCo:''}</td></tr>`}).join('')}</table></div>`;
}
function gameStats(){const mode=G.cfg.mode,P=G.P,gd=G.gd||{},pc=(a,b)=>b?Math.round(a/b*100)+' %':'–',f1=x=>x.toFixed(1);
  const D=P.map((p,i)=>gd[i]||[]),lbl=([n,m])=>n===0?(TGM.includes(mode)?'0':'Miss'):n===25?(m===2?'Bull':'Single Bull'):(m===3?'T':m===2?'D':'S')+n;
  const rows=[['Gewonnen',P.map(p=>(isBoss()?G.boss.win:p===P[G.legOver])?'🏆':'')]];
  if(+G.cfg.sets>0)rows.push(['Sets',P.map(p=>p.sets||0)]);if(!isBoss())rows.push(['Legs',P.map(p=>p.legs)]);rows.push(['Darts',P.map(p=>p.st.darts)]);
  if(mode==='x01'){rows.push(['Ø (3 Darts)',P.map(p=>f1(avg(p.st)))],['Ø First 9',P.map(p=>f1(a9(p.st)))],['Höchste Aufnahme',P.map(p=>p.st.hi)],
    ['180',P.map(p=>p.st.s180)],['140+',P.map(p=>p.st.s140)],['100+',P.map(p=>p.st.s100)],['60+',P.map(p=>p.st.scores.filter(x=>x>=60&&x<100).length)],
    ['Checkout',P.map(p=>p.st.coA?`${p.st.coH}/${p.st.coA} (${pc(p.st.coH,p.st.coA)})`:'–')],['Höchstes Checkout',P.map(p=>p.st.hiCo||'–')],
    ['Bestes Leg',P.map(p=>{const l=p.st.legDarts.filter(x=>x>0);return l.length?Math.min(...l)+' Darts':'–'})],
    ['Ø Darts pro Leg',P.map(p=>{const l=p.st.legDarts.filter(x=>x>0);return l.length?f1(l.reduce((a,b)=>a+b,0)/l.length):'–'})]);}
  if(mode==='cricket')rows.push(['MPR (Marks/Runde)',P.map(p=>p.st.darts?(p.st.marks/p.st.darts*3).toFixed(2):'–')],['Marks',P.map(p=>p.st.marks)]);
  if(mode!=='x01'&&mode!=='cricket'&&P.some(p=>p.sc!=null))rows.push([isBoss()?'Schaden':'Punkte',P.map(p=>p.sc??'–')]);
  rows.push(['Board getroffen',D.map(d=>pc(d.filter(x=>x[0]>0).length,d.length))],['Triples',D.map(d=>{const k=d.filter(x=>x[1]===3).length;return k?`${k} (${pc(k,d.length)})`:'0'})],
    ['Doubles',D.map(d=>{const k=d.filter(x=>x[1]===2&&x[0]>0).length;return k?`${k} (${pc(k,d.length)})`:'0'})],['Bull',D.map(d=>d.filter(x=>x[0]===25).length)],['Daneben',D.map(d=>d.filter(x=>x[0]===0).length)],
    ['Lieblingsfelder',D.map(d=>{const c={};for(const x of d)if(x[0]>0){const k=lbl(x);c[k]=(c[k]||0)+1}return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${k} ×${v}`).join('<br>')||'–'})]);
  const tl=mode==='x01'?`<h3 style="margin:6px 0 0">Aufnahmen</h3>${P.map(p=>{const sc=p.st.scores,mx=Math.max(60,...sc);return `<div style="display:grid;gap:2px"><small class="mute">${esc(p.name)}</small><div style="display:flex;align-items:flex-end;gap:2px;height:46px">${sc.map(v=>`<i title="${v}" style="flex:1;max-width:14px;min-width:3px;height:${Math.max(2,v/mx*46)}px;border-radius:2px;background:${v>=140?'var(--green)':v>=100?'#e0b040':v>=60?'var(--mute)':'var(--red)'}"></i>`).join('')}</div></div>`}).join('')}`:'';
  modal(`<h2>📊 Spielstatistik</h2><p class="mute">${esc(MODES[mode]||mode)}${mode==='x01'?' · '+G.cfg.start:''}${gGuest()?' · Spiel mit Gast (nicht gespeichert)':''}</p>
  <div class="scroll"><table class="st gst"><tr><th></th>${P.map(p=>`<th>${esc(p.name)}</th>`).join('')}</tr>${rows.map(([k,v])=>`<tr><td class="mute">${k}</td>${v.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>${tl}
  <div class="row"><button class="pri" data-act="gsback">Zurück</button></div>`)}
function showLegEnd(){
  const K=G.over&&G.cfg.kar?karriere.ende():null;
  const w=G.P[G.legOver];
  modal(`<h2>${isBoss()?bossTitle():`${G.over?'Spiel':G.setWon?'Set':'Leg'} gewonnen: ${esc(w.name)}`}</h2>${+G.cfg.sets>0?`<p style="font-weight:700">Sets: ${G.P.map(o=>esc(o.name)+' '+(o.sets||0)).join(' · ')}</p>`:''}${isBoss()?bossSum():`<p class="mute">${G.msg?esc(G.msg)+' · ':''}${w.legD} Darts im Leg</p>`}${!G.over&&G.nx?`<p id="legNx" style="font-weight:700">${esc(G.nx)}</p>`:''}${K?K.h:''}${G.over?abzNeuHTML(G.abz):''}${statRows()}
  <div class="row">${K?K.b:G.over?(G.tourM?`<button class="pri" data-act="tour">Weiter zum Turnier</button><button data-act="gstats">📊 Spielstatistik</button>`:`<button class="pri" data-act="rematch">Revanche</button><button data-act="gstats">📊 Spielstatistik</button><button data-act="home">Neues Spiel</button>`):`<button class="pri" data-act="next">Nächstes Leg</button>`}<button data-act="undo">↶ Letzten Dart zurück</button></div>`);
}
