/* Turniere */
/* ---------- Tournament ---------- */
const tour={fmt:'ko',
  get(){return store.get('tour',null)},set(t){store.set('tour',t)},
  setup(){if(cfg.mode==='karriere')return;if(cfg.mode==='boss'){note('Beim Bossfight spielen alle zusammen, deshalb geht er nicht als Turnier. Bitte einen anderen Spielmodus wählen.');return}const ps=cfg.players.slice();if(cfg.team&&(ps.length<6||ps.length%2)){note('Für ein Doppel-Turnier mindestens 3 Teams wählen, also 6 oder 8 Spieler.');return}if(ps.length<3){note('Für ein Turnier mindestens 3 Spieler (oder Bots) auswählen.');return}
    $('#tSetup').classList.remove('hide');$('#tBody').innerHTML='';$('#tEnd').classList.add('hide');$('#tTitle').textContent='Neues Turnier';
    $('#tSub').textContent=`${ps.length} Spieler · ${MODES[cfg.mode]}${cfg.mode==='x01'?' '+cfg.start:''} · ${cfg.legs} Leg${cfg.legs>1?'s':''} zum Sieg`;this.info();show('tour')},
  info(){const n=cfg.team?cfg.players.length/2:cfg.players.length;$('#tInfo').textContent=this.fmt==='ko'?`Zufällige Auslosung. Wer verliert, scheidet aus. ${n} Spieler → ${Math.ceil(Math.log2(n))} Runden${n&(n-1)?', einige haben in Runde 1 ein Freilos':''}.`:`Jeder spielt einmal gegen jeden: ${n*(n-1)/2} Spiele. Sieg = 2 Punkte, danach zählt die Leg-Differenz.`},
  create(){let ps=shuffle(cfg.players.slice());if(cfg.team)ps=mkTeams(ps);const t={fmt:this.fmt,cfg:{...JSON.parse(JSON.stringify(cfg)),team:false},players:ps,t:Date.now(),done:null,finalSets:+$('#tFinal').value||0};
    if(this.fmt==='ko'){let size=1;while(size<ps.length)size*=2;const seeds=[...ps,...Array(size-ps.length).fill(null)];
      // spread byes: pair player i with seed size-1-i
      const r0=[];for(let i=0;i<size/2;i++)r0.push({a:seeds[i],b:seeds[size-1-i],w:null});t.rounds=[r0];for(let n=size/4;n>=1;n/=2)t.rounds.push([...Array(n)].map(()=>({a:null,b:null,w:null})));
      this.advance(t)}
    else{t.matches=[];const L=ps.slice();if(L.length%2)L.push(null);const n=L.length;
      for(let r=0;r<n-1;r++){for(let i=0;i<n/2;i++){const a=L[i],b=L[n-1-i];if(a&&b)t.matches.push({a:r%2?b:a,b:r%2?a:b,w:null,la:0,lb:0})}L.splice(1,0,L.pop())}}
    this.set(t);this.view()},
  advance(t){let ch=true;while(ch){ch=false;t.rounds.forEach((R,ri)=>R.forEach((m,mi)=>{
      if(m.w==null&&ri===0&&(m.a==null)!==(m.b==null)){m.w=m.a||m.b;m.bye=true;ch=true}
      if(m.w!=null&&ri+1<t.rounds.length){const nx=t.rounds[ri+1][mi>>1],k=mi%2?'b':'a';if(nx[k]!==m.w){nx[k]=m.w;ch=true}}}))}
    const fin=t.rounds[t.rounds.length-1][0];if(fin.w!=null)t.done=fin.w},
  next(t){if(t.done)return null;if(t.fmt==='ko'){for(const[ri,R]of t.rounds.entries())for(const[mi,m]of R.entries())if(m.w==null&&m.a&&m.b)return{ri,mi,a:m.a,b:m.b};return null}
    const i=t.matches.findIndex(m=>m.w==null);return i<0?null:{i,a:t.matches[i].a,b:t.matches[i].b}},
  play(){const t=this.get(),n=t&&this.next(t);if(!n)return;const keep=cfg;cfg={...JSON.parse(JSON.stringify(t.cfg)),players:[n.a,n.b],rnd:false,team:false};
    if(t.fmt==='ko'&&t.finalSets&&n.ri===t.rounds.length-1){cfg.sets=t.finalSets;cfg.legs=Math.max(3,+cfg.legs);cfg.bulloff=true}newGame();cfg=keep;G.tourM={...n,t:t.t};G.msg=`Turnier: ${this.rname(t,n)}`;render();show('game')},
  rname(t,n){if(t.fmt!=='ko')return `Spiel ${n.i+1} von ${t.matches.length}`;const k=t.rounds.length-n.ri;return k===1?'Finale':k===2?'Halbfinale':k===3?'Viertelfinale':`Runde ${n.ri+1}`},
  result(M,w,legs){const t=this.get();if(!t||t.t!==M.t)return;const L=Object.fromEntries(legs);
    if(t.fmt==='ko'){const m=t.rounds[M.ri][M.mi];m.w=w;m.la=L[m.a];m.lb=L[m.b];this.advance(t)}
    else{const m=t.matches[M.i];m.w=w;m.la=L[m.a];m.lb=L[m.b];if(t.matches.every(x=>x.w!=null))t.done=this.table(t)[0].id}
    this.set(t);if(t.done)setTimeout(()=>celebrate('win',uname(t.done),'ist Turniersieger!'),4600)},
  table(t){const S={};for(const id of t.players)S[id]={id,g:0,w:0,lf:0,la:0};
    for(const m of t.matches)if(m.w!=null){for(const[x,lx,ly]of[[m.a,m.la,m.lb],[m.b,m.lb,m.la]]){S[x].g++;S[x].lf+=lx||0;S[x].la+=ly||0;if(m.w===x)S[x].w++}}
    return Object.values(S).sort((a,b)=>b.w-a.w||(b.lf-b.la)-(a.lf-a.la)||b.lf-a.lf)},
  view(t0){const t=t0||this.get();$('#tSetup').classList.add('hide');if(!t){this.setup();return}
    $('#tEnd').classList.remove('hide');$('#tTitle').textContent=t.fmt==='ko'?'Turnier · K.-o.':'Turnier · Liga';
    $('#tSub').textContent=`${t.players.length} Spieler · ${MODES[t.cfg.mode]}${t.cfg.mode==='x01'?' '+t.cfg.start:''} · ${t.cfg.legs} Leg${t.cfg.legs>1?'s':''} zum Sieg`;
    const n=this.next(t),N=id=>id?esc(uname(id)):'<span class="tbd">offen</span>';
    let h=t.done?`<div class="champ">🏆 Turniersieger<b>${esc(uname(t.done))}</b></div>`:n?`<div class="tnext"><div><small class="mute">${this.rname(t,n)}</small><br><b>${esc(uname(n.a))} – ${esc(uname(n.b))}</b></div><button class="pri" id="tPlay" style="min-height:48px">Spiel starten</button></div>`:'';
    if(t.fmt==='ko'){h+=`<div class="bracket">${t.rounds.map((R,ri)=>`<div class="bround"><h4>${this.rname(t,{ri})}</h4>${R.map((m,mi)=>{if(m.bye)return `<div class="match"><div class="w">${N(m.w)}<span>Freilos</span></div></div>`;
        const c=x=>m.w==null?'':m.w===x?'w':'l',isN=n&&n.ri===ri&&n.mi===mi;
        return `<div class="match ${isN?'next':''}"><div class="${c(m.a)}">${N(m.a)}<span>${m.w!=null?m.la:''}</span></div><div class="${c(m.b)}">${N(m.b)}<span>${m.w!=null?m.lb:''}</span></div></div>`}).join('')}</div>`).join('')}</div>`}
    else{const T=this.table(t);h+=`<table class="lg"><tr><th>#</th><th>Spieler</th><th>Sp.</th><th>S</th><th>Legs</th><th>Pkt.</th></tr>${T.map((r,i)=>`<tr class="${i===0&&t.done?'top1':''}"><td>${i+1}</td><td>${esc(uname(r.id))}</td><td>${r.g}</td><td>${r.w}</td><td>${r.lf}:${r.la}</td><td><b>${r.w*2}</b></td></tr>`).join('')}</table>
      <div class="fx">${t.matches.map((m,i)=>`<div class="${n&&n.i===i?'next':''}"><span>${esc(uname(m.a))} – ${esc(uname(m.b))}</span><b>${m.w!=null?m.la+':'+m.lb:n&&n.i===i?'als Nächstes':'–'}</b></div>`).join('')}</div>`}
    $('#tBody').innerHTML=h;const pb=$('#tPlay');if(pb)pb.onclick=()=>this.play();show('tour');if(link.disp){$('#tTitle').textContent='🏆 '+$('#tTitle').textContent;const tn=$('#tPlay');if(tn)tn.replaceWith(Object.assign(document.createElement('b'),{className:'tlive',textContent:'Gleich geht’s los'}))}else if(!t0&&!G)link.send()}};
$('#tourBtn').onclick=()=>{const t=tour.get();if(t&&!t.done)tour.view();else tour.setup()};
$('#tFinal').onchange=()=>tour.info();
$$('#tFmt button').forEach(b=>b.onclick=()=>{tour.fmt=b.dataset.f;$$('#tFmt button').forEach(x=>x.classList.toggle('on',x===b));tour.info()});
$('#tStart').onclick=()=>tour.create();
$('#tBack').onclick=()=>{renderHome();show('home')};
$('#tEnd').onclick=()=>ask('<h3>Turnier beenden?</h3><p class="mute">Der Turnierstand wird gelöscht. Die gespielten Spiele bleiben in der Statistik.</p>','Beenden','tourEnd');
window.link=link;
