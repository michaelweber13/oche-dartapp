/* Anzeige auf einem zweiten Gerät */
/* ---------- Second-screen link (WebRTC, paired by QR, no server) ---------- */
const STUN=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
const link={pc:null,dc:null,role:null,scanStream:null,scanTimer:null,disp:false,
  ok(){return typeof RTCPeerConnection!=='undefined'},nope(){note('In der Claude-Ansicht sind direkte Geräteverbindungen gesperrt. Bitte die installierte App verwenden.','Hier nicht möglich')},
  encode(desc){const s=desc.sdp,g=k=>(s.match(new RegExp('a='+k+':(\\S+)'))||[])[1]||'';
    const fp=(s.match(/a=fingerprint:sha-256 (\S+)/)||[])[1]||'';
    const c=[...s.matchAll(/a=candidate:([^\r\n]+)/g)].map(m=>m[1]).filter(x=>/ udp /i.test(x)).map(x=>x.replace(/ generation \d+.*$/,''));
    return ['OCHE1',desc.type[0],g('ice-ufrag'),g('ice-pwd'),fp,c.join(',')].join('|')},
  decode(str){const[pre,t,u,p,fp,cs]=str.trim().split('|');if(pre!=='OCHE1'||!u||!p||!fp)throw new Error('Kein gültiger Kopplungs-Code');
    const off=t==='o';
    const sdp=['v=0','o=- 4611731400430051336 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','a=msid-semantic: WMS',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0','a=ice-ufrag:'+u,'a=ice-pwd:'+p,'a=ice-options:trickle',
      'a=fingerprint:sha-256 '+fp,'a=setup:'+(off?'actpass':'active'),'a=mid:0','a=sctp-port:5000','a=max-message-size:262144',
      ...(cs?cs.split(','):[]).map(c=>'a=candidate:'+c)].join('\r\n')+'\r\n';
    return{type:off?'offer':'answer',sdp}},
  gathered(pc){return new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,3000);
    pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})})},
  newPc(stun){this.close();const pc=new RTCPeerConnection({iceServers:stun?STUN:[]});this.pc=pc;
    pc.onconnectionstatechange=()=>{if(this.pc===pc&&['failed','closed','disconnected'].includes(pc.connectionState))this.lost()};return pc},
  bind(dc){this.dc=dc;dc.onopen=()=>this.opened();dc.onclose=()=>{if(this.dc===dc)this.lost()};dc.onmessage=e=>this.msg(e.data)},
  close(){try{this.dc&&this.dc.close()}catch(e){}try{this.pc&&this.pc.close()}catch(e){}this.dc=null;this.pc=null},
  // short-code pairing: both devices meet on the free PeerJS signalling server, then talk directly (same WLAN)
  sigUrl(id){return `wss://0.peerjs.com/peerjs?key=peerjs&id=${encodeURIComponent(id)}&token=${Math.random().toString(36).slice(2,10)}&version=1.5.4`},
  sigOpen(id,on){this.sigClose();let ws;try{ws=new WebSocket(this.sigUrl(id))}catch(e){on({type:'ERROR'});return null}this.ws=ws;
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}on(m)};ws.onerror=()=>on({type:'ERROR'});
    this.hb=setInterval(()=>{try{ws.readyState===1&&ws.send('{"type":"HEARTBEAT"}')}catch(e){}},20000);return ws},
  pj(t,o){const b={type:'data',connectionId:'dc_'+(this.cid||(this.cid=Math.random().toString(36).slice(2,12)))};if(t==='OFFER')Object.assign(b,{label:'oche',reliable:true,serialization:'binary',browser:'chrome'});if(t==='ANSWER')b.browser='chrome';if(t==='CANDIDATE')b.candidate={candidate:'candidate:0 1 udp 1 0.0.0.0 9 typ host',sdpMid:'0',sdpMLineIndex:0};return Object.assign(b,o)},
  sigSend(o){if(o.payload)o.payload=this.pj(o.type,o.payload);try{this.ws&&this.ws.readyState===1&&this.ws.send(JSON.stringify(o))}catch(e){}},
  sigClose(){clearInterval(this.hb);clearTimeout(this.sigT);try{this.ws&&this.ws.close()}catch(e){}this.ws=null},
  codeDisplay(tries=0){const code=String(1000+Math.floor(Math.random()*9000)),id='wg169dart-'+code;
    this.sigOpen(id,async m=>{const el=$('#tvCode');
      if(m.type==='OPEN'){if(el)el.innerHTML=`<span class="tvc">${code}</span>`;return}
      if(m.type==='ID-TAKEN'){if(tries<5)this.codeDisplay(tries+1);return}
      if(m.type==='ERROR'){if(el)el.innerHTML='<span class="mute">Code nicht verfügbar (kein Internet?). Bitte unten den QR-Code nutzen.</span>';return}
      if(m.type==='OFFER'&&m.payload&&m.payload.sdp){this.role='display';const pc=this.newPc(true);pc.ondatachannel=e=>this.bind(e.channel);
        await pc.setRemoteDescription(m.payload.sdp);await pc.setLocalDescription(await pc.createAnswer());await this.gathered(pc);
        this.sigSend({type:'ANSWER',dst:m.src,payload:{sdp:{type:'answer',sdp:pc.localDescription.sdp}}});if(el)el.innerHTML='<b>Verbinde …</b>'}})},
  codePhone(code){code=String(code||'').replace(/\D/g,'');const st=t=>{const e=$('#codeSt');if(e)e.innerHTML=t};if(code.length!==4){st('<span class="red">Bitte die 4-stellige Zahl vom Fernseher eingeben.</span>');return}
    this.stopScan();this.role='phone';st('Suche Anzeige …');const me='wg169p-'+Math.random().toString(36).slice(2,10);
    this.sigOpen(me,async m=>{
      if(m.type==='OPEN'){const pc=this.newPc(true);this.bind(pc.createDataChannel('oche'));await pc.setLocalDescription(await pc.createOffer());await this.gathered(pc);
        this.sigSend({type:'OFFER',dst:'wg169dart-'+code,payload:{sdp:{type:'offer',sdp:pc.localDescription.sdp}}});
        this.sigT=setTimeout(()=>{if(!this.dc||this.dc.readyState!=='open')st('<span class="red">Keine Anzeige mit diesem Code gefunden. Code prüfen, beide Geräte im selben WLAN?</span>')},15000);return}
      if(m.type==='ANSWER'&&m.payload&&m.payload.sdp&&this.pc){await this.pc.setRemoteDescription(m.payload.sdp);st('Verbinde …');return}
      if(m.type==='EXPIRE')st('<span class="red">Keine Anzeige mit diesem Code gefunden.</span>');
      if(m.type==='ERROR')st('<span class="red">Server nicht erreichbar (kein Internet?). Dann bitte den QR-Code scannen.</span>')})},
  // display device: creates offer
  async startDisplay(){
    if(!this.ok())return this.nope();
    this.role='display';const pc=this.newPc();this.bind(pc.createDataChannel('oche'));
    await pc.setLocalDescription(await pc.createOffer());await this.gathered(pc);
    const code=this.encode(pc.localDescription);
    modal(`<h3>Als Anzeige nutzen</h3><p>Am Handy (dem Gerät, das die Punkte zählt) in den Einstellungen <b>Anzeige koppeln</b> drücken und diese Zahl eintippen. Beide Geräte im selben WLAN.</p>
      <div id="tvCode" class="tvcode"><span class="mute">Code wird erstellt …</span></div>
      <details><summary>Mit Kamera koppeln (QR-Code, ohne Internet)</summary><p>Handy: <b>Anzeige koppeln</b> und diesen Code scannen.</p>
      <div id="qrBox" style="background:#fff;padding:12px;border-radius:12px;justify-self:center"></div>
      <p><b>Schritt 2:</b> Danach zeigt das Handy einen Code. Den hier scannen:</p>
      <div class="row"><button class="pri" data-act="scan">Antwort-Code scannen</button><button data-act="linkcancel">Abbrechen</button></div>
      <div id="scanBox"></div>
      <details><summary>Code als Text</summary><textarea readonly style="width:100%;height:70px;font-size:12px">${esc(code)}</textarea><textarea id="pasteCode" placeholder="Antwort-Code hier einfügen" style="width:100%;height:70px;font-size:12px"></textarea><button data-act="pasted">Übernehmen</button></details></details>`);
    this.qr($('#qrBox'),code);this.codeDisplay();
  },
  // scoring phone: answers
  startPhone(){
    if(!this.ok())return this.nope();
    this.role='phone';
    modal(`<h3>Anzeige koppeln</h3><p>Auf dem Fernseher oder Laptop in den Einstellungen „Als Anzeige nutzen“ öffnen und die angezeigte <b>4-stellige Zahl</b> hier eintippen. Beide Geräte müssen im selben WLAN sein.</p>
      <div class="row" style="flex-wrap:nowrap"><input id="tvIn" inputmode="numeric" maxlength="4" placeholder="z. B. 4821" style="font:700 28px 'Barlow Condensed',sans-serif;letter-spacing:.2em;text-align:center;max-width:180px"><button class="pri" data-act="codego">Verbinden</button></div><div id="codeSt" class="mute"></div>
      <p class="mute">Oder den QR-Code des anderen Geräts scannen:</p>
      <div id="scanBox"></div><div class="row"><button data-act="linkcancel">Abbrechen</button></div>
      <details><summary>Code als Text einfügen</summary><textarea id="pasteCode" style="width:100%;height:70px;font-size:12px"></textarea><button data-act="pasted">Übernehmen</button></details>`);
    this.scan();
  },
  async got(code){
    this.stopScan();
    try{const d=this.decode(code);
      if(this.role==='display'&&d.type==='answer'){await this.pc.setRemoteDescription(d);$('#modBox').insertAdjacentHTML('beforeend','<p><b>Verbinde …</b></p>');return}
      if(this.role==='phone'&&d.type==='offer'){
        const pc=this.newPc();pc.ondatachannel=e=>this.bind(e.channel);
        await pc.setRemoteDescription(d);await pc.setLocalDescription(await pc.createAnswer());await this.gathered(pc);
        const code2=this.encode(pc.localDescription);
        modal(`<h3>Anzeige koppeln, Schritt 2 von 2</h3><p>Jetzt diesen Code mit dem Anzeige-Gerät scannen („Antwort-Code scannen“).</p>
          <div id="qrBox" style="background:#fff;padding:12px;border-radius:12px;justify-self:center"></div>
          <details><summary>Code als Text</summary><textarea readonly style="width:100%;height:70px;font-size:12px">${esc(code2)}</textarea></details>
          <div class="row"><button data-act="linkcancel">Abbrechen</button></div>`);
        this.qr($('#qrBox'),code2);return}
      throw new Error('Falscher Code für diesen Schritt')
    }catch(e){$('#modBox').insertAdjacentHTML('beforeend',`<p class="red">${esc(e.message)}</p>`)}
  },
  qr(el,text){const q=qrcode(0,'L');q.addData(text);q.make();const n=q.getModuleCount(),s=Math.max(3,Math.floor(Math.min(320,innerWidth-80)/n));
    const c=document.createElement('canvas');c.width=c.height=n*s;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,n*s,n*s);x.fillStyle='#000';
    for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect(k*s,r*s,s,s);c.style.display='block';c.style.maxWidth='100%';el.replaceChildren(c)},
  async scan(cb){
    const box=$('#scanBox');if(!box)return;
    box.innerHTML='<video playsinline muted style="width:100%;border-radius:12px;background:#000"></video><p class="mute" style="margin:4px 0">Code ins Bild halten …</p>';
    const v=box.querySelector('video'),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
    try{this.scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});v.srcObject=this.scanStream;await v.play()}
    catch(e){box.innerHTML='<p class="red">Kamera nicht verfügbar. Nutze „Code als Text“.</p>';return}
    this.scanTimer=setInterval(()=>{if(!v.videoWidth)return;const w=Math.min(800,v.videoWidth),h=Math.round(w*v.videoHeight/v.videoWidth);c.width=w;c.height=h;x.drawImage(v,0,0,w,h);
      const r=jsQR(x.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'});if(r&&r.data.startsWith('OCHE1|'))(cb||(t=>this.got(t)))(r.data)},250)},
  stopScan(){clearInterval(this.scanTimer);this.scanStream?.getTracks().forEach(t=>t.stop());this.scanStream=null},
  opened(){closeMod();this.stopScan();
    this.sigClose();
    if(this.role==='display'){this.disp=true;document.body.classList.add('disp');show('game');$('#gTitle').textContent='Warte auf Spiel …';$('#gSub').textContent='Verbunden mit dem Zähl-Handy'}
    else{this.send()}
    linkBadge()},
  lost(){if(!this.pc&&!this.dc)return;this.close();linkBadge();
    if(this.disp){tv.aus();$('#gSub').textContent='Verbindung getrennt. Neu koppeln über „Als Anzeige nutzen“.'}},
  mkMsg(){const m={t:'s',G,fx:cfg.fx!==false,al:this.alarm};try{if(!G)m.pause=pausEigen();else{if(G.legOver==null)m.fav=favOf(thrId(G.P[G.cur]))||undefined;if(G.leg===1&&G.P.every(p=>!p.st.darts))m.vs=vsDaten()}}catch(e){}try{m.recs=recLines()}catch(e){}if(!G||G.tourM){const t=tour.get();if(t){m.tour=t;m.names={};for(const id of t.players)for(const x of isTeam(id)?teamIds(id):[id])m.names[x]=uname0(x)}}return JSON.stringify(m)},
  send(){piNet.send();if(this.role==='phone'&&this.dc&&this.dc.readyState==='open'){try{this.dc.send(this.mkMsg())}catch(e){}}},
  // jeder Alarm einmal; was beim Verbinden schon da war oder länger her ist, bleibt aus
  blaulicht(al){const id=al?al.id:'',neu=this.alId!==undefined&&id&&id!==this.alId;this.alId=id;if(!neu||!G)return;const d=wurfZahl()-al.n;if(d>=0&&d<3)setTimeout(()=>busse(al),120)},
  msg(data){if(!this.disp)return;try{const m=JSON.parse(data);if(m.t==='s'){G=m.G;this.blaulicht(m.al);wach.stand(G,m.tour);this.fxOn=m.fx??cfg.fx;if(m.names)this.names={...this.names,...m.names};if(!G&&m.tour){closeMod();tvTick(null,m.recs);tv.aus();tour.view(m.tour);return}tvTick(G&&G.tourM&&m.tour?m.tour:null,m.recs);if(!G){show('game');$('#gTitle').textContent='Warte auf Spiel …';$('#pcs').innerHTML='';$('#turn').innerHTML='';$('#hint').innerHTML='';$('#crk').innerHTML='';tv.leer(m.pause);return}
    show('game');render();tv.stand(m);{const n=G.P.reduce((a,p)=>a+(p.st&&p.st.darts||0),0);if(this.fxN!=null&&n>this.fxN&&G.legOver==null&&(m.fx??cfg.fx)!==false&&tv.hoch())setTimeout(fxShow,60);else if(this.fxN!=null&&n<this.fxN)fxHide();this.fxN=n}
    if(G.legOver!=null&&tv.hoch())modal(`<h2>${isBoss()?bossTitle():`${G.over?'Spiel':'Leg'} gewonnen: ${esc(G.P[G.legOver].name)}`}</h2>${isBoss()?bossSum():''}${!G.over&&G.nx?`<p style="font-weight:700">${esc(G.nx)}</p>`:''}${statRows()}`);else closeMod()}}catch(e){}},
};
let recC=null;
function recLines(){if(recC&&Date.now()-recC.t<30000)return recC.l;const L=gamesLog(),l=[];let hc=null,ba=null,n180={};
  for(const g of L)for(const p of g.pl){if(noTrack(p.id)||p.old)continue;if(p.hiCo&&(!hc||p.hiCo>hc.v))hc={v:p.hiCo,n:p.n};if(g.mode==='x01'&&p.avg!=null&&p.darts>=9&&(!ba||p.avg>ba.v))ba={v:p.avg,n:p.n};if(p.s180)n180[p.n]=(n180[p.n]||0)+p.s180}
  if(hc)l.push(`🎯 Höchstes Finish: ${hc.v} (${hc.n})`);if(ba)l.push(`🔥 Bester Average: ${ba.v.toFixed(1)} (${ba.n})`);
  const t180=Object.entries(n180).sort((a,b)=>b[1]-a[1])[0];if(t180)l.push(`💯 Meiste 180er: ${t180[1]} (${t180[0]})`);
  const E=eloCalc().filter(r=>r.g);if(E.length)l.push(`👑 ELO-Leader: ${E[0].n} (${Math.round(E[0].e)})`);
  const K=kasseGet(),paid=K.p.reduce((q,x)=>q+x.a,0),open=K.b.reduce((q,x)=>q+x.a,0)-paid;if(K.b.length)l.push(`💰 Bussen-Kasse: ${money(paid)} drin, ${money(Math.max(0,open))} offen`);
  const last=L.find(g=>g.win&&!noTrack(g.win));if(last)l.push(`🏆 Letzter Sieg: ${(last.pl.find(p=>p.id===last.win)||{}).n} in ${MODES[last.mode]||last.mode}`);
  for(const u of users)if(!noTrack(u.id))for(const x of abzCalc(u.id,L))if(x.st&&Date.now()-x.t<864e5)l.push(`${x.i} Neues Abzeichen: ${u.name}, ${abzText(x)}`);
  recC={t:Date.now(),l};return l}
function tvTick(t,recs){let el=document.getElementById('tvT');if(!t&&!(recs&&recs.length)){if(el)el.remove();document.body.classList.remove('tvt');return}
  if(!el){el=document.createElement('div');el.id='tvT';document.body.appendChild(el)}document.body.classList.add('tvt');
  if(!t){const h=recs.map(x=>`<span>${esc(x)}</span>`).join('<i>·</i>');if(el.dataset.mq!==h){el.dataset.mq=h;el.className='mqv';el.innerHTML=`<div class="mq"><div>${h}</div><div>${h}</div></div>`}return}
  el.className='';delete el.dataset.mq;
  const N=id=>id?esc(uname(id)):'offen',M=G.tourM,live=(a,b)=>{const pa=G.P.find(p=>p.id===a),pb=G.P.find(p=>p.id===b),sc=p=>G.cfg.mode==='x01'?p.rem:SCORE_MODES.includes(G.cfg.mode)?p.sc:'';
    return `<span class="tm live"><i>LIVE</i>${N(a)} <b>${+G.cfg.sets>0?`${pa.sets||0}:${pb.sets||0} Sets · `:''}${pa.legs}:${pb.legs}</b> ${N(b)}${sc(pa)!==''?` <small>${sc(pa)} – ${sc(pb)}</small>`:''}</span>`};
  let h;
  if(t.fmt==='ko'){const ri=M.ri,R=t.rounds[ri];h=`<span class="tl">${esc(tour.rname(t,{ri}))}</span>`+R.map((m,mi)=>mi===M.mi?live(m.a,m.b):m.bye?'':`<span class="tm">${N(m.a)} <b>${m.w!=null?m.la+':'+m.lb:'–'}</b> ${N(m.b)}</span>`).join('');
    if(ri+1<t.rounds.length)h+=`<span class="tl">${esc(tour.rname(t,{ri:ri+1}))}</span>`+t.rounds[ri+1].map(m=>`<span class="tm">${N(m.a)} – ${N(m.b)}</span>`).join('')}
  else{const T=tour.table(t);h=`<span class="tl">Liga</span>${live(t.matches[M.i].a,t.matches[M.i].b)}`+T.map((r,i)=>`<span class="tm">${i+1}. ${N(r.id)} <b>${r.w*2} P.</b></span>`).join('')}
  el.innerHTML=h}
function linkBadge(){const on=!!(link.dc&&link.dc.readyState==='open');$$('.linkSt').forEach(e=>{e.textContent=on?(link.disp?'Anzeige-Modus · verbunden':'Anzeige verbunden'):'';e.classList.toggle('hide',!on)})}
