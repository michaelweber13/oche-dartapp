/* Startseite bedienen */
/* ---------- Events ---------- */
$('#heroBoard').innerHTML=boardSVG('');
$('#dtarget').innerHTML=ATC.map(n=>`<option value="${n}">${n===25?'Bull':'D'+n}</option>`).join('');
$('#spFav').innerHTML='<option value="0">Lieblings-Doppel: keins</option>'+[25,...ATC.slice(0,20)].reverse().map(n=>`<option value="${n}">Lieblings-Doppel: ${n===25?'Bull':'D'+n}</option>`).join('');
renderHome();
$('#home').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode){cfg.mode=b.dataset.mode;saveCfg();renderHome()}
  if(b.dataset.u&&cfg.mode==='karriere'){cfg.karU=b.dataset.u;saveCfg();renderHome()}
  else if(b.dataset.u){const k=cfg.players.indexOf(b.dataset.u);if(k>=0)cfg.players.splice(k,1);else if(cfg.players.length<8)cfg.players.push(b.dataset.u);saveCfg();renderHome()}
});
$('#home').addEventListener('change',e=>{const t=e.target;
  if(['start','din','legs','etarget','lives','fields','sets','dtarget','dmin','chd','atcm','atcb'].includes(t.id)){cfg[t.id]=+t.value;if(t.id==='sets')renderHome()}
  if(t.id==='team'||t.id==='bulloff'){cfg[t.id]=t.checked;renderHome()}
  if(t.id==='out')cfg.out=t.value;
  if(t.id==='karLv')karriere.setStufe(t.value);
  if(t.id==='bossLv')cfg.boss=t.value;
  if(t.id==='rnd'){cfg.rnd=t.checked;renderHome()}
  if(t.id==='rounds')cfg.rounds[cfg.mode]=+t.value;
  saveCfg();sumHome()});
const addUser=()=>{const n=$('#newU').value.trim();if(!n)return;
  let u=users.find(x=>x.name.toLowerCase()===n.toLowerCase());
  if(!u){u={id:uid(),name:n};users.push(u);store.set('users',users);piNet.op('user',{u})}
  if(cfg.mode==='karriere')cfg.karU=u.id;
  else if(!cfg.players.includes(u.id)&&cfg.players.length<8)cfg.players.push(u.id);
  saveCfg();$('#newU').value='';renderHome()};
$('#addU').onclick=addUser;
$('#addGuest').onclick=()=>{if(cfg.players.length>=8)return;let n=1;while(cfg.players.includes('guest:'+n))n++;ask(`<h3>Gast hinzufügen</h3><p class="mute">Gäste spielen normal mit, landen aber nicht in der Statistik.</p><label>Name<input id="gName" maxlength="24" placeholder="Gast ${n}"></label>`,'Hinzufügen','guestOk',`data-n="${n}"`);setTimeout(()=>$('#gName')&&$('#gName').focus(),50)};
$('#addBot').onclick=()=>{const id='bot:'+$('#botLvl').value;if(!cfg.players.includes(id)&&cfg.players.length<8)cfg.players.push(id);saveCfg();renderHome()};
$('#newU').onkeydown=e=>{if(e.key==='Enter')addUser()};
