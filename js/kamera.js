/* Kamera am Gerät und Trainingsmodus */
const cam={
  H:null,Hi:null,roi:null,roiN:0,ref:null,empty:null,prev:null,stable:0,state:'ready',blobs:[],bigN:0,
  stream:null,track:null,src:null,sw:0,sh:0,live:false,calibOn:false,drag:-1,dragFrom:null,timer:null,last:null,mask:null,
  o:{rot:0,zoom:1,px:.5,py:.5,side:'auto',hw:1,...store.get('camv',{})},
  cal:store.get('calib2',null),thr:store.get('thr2',22),minA:store.get('minA2',20),dbg:false,
  status(t){$('#camSt').textContent=t},
  saveO(){store.set('camv',this.o)},
  vh(){const[rw,rh]=srcDims(this.sw,this.sh,this.o.rot);return Math.round(W*rh/rw)},
  setH(){if(!this.cal||!this.sw)return;const h=this.vh();
    this.H=homog(calB(this.cal.r),this.cal.h.map(([u,v])=>[u*W,v*h]));this.Hi=inv3(this.H);
    const roi=new Uint8Array(W*h);let n=0;for(let y=0;y<h;y++)for(let x=0;x<W;x++){const[bx,by]=app(this.Hi,x,y);if(Math.hypot(bx,by)<=Math.max(380,ringR()+110)){roi[y*W+x]=1;n++}}
    this.roi=roi;this.roiN=n},
  defaultHandles(){const h=this.vh(),ar=h/W,r=.34;this.cal={r:this.cal?this.cal.r:0,h:[[.5,.5-r/ar],[.5+r,.5],[.5,.5+r/ar],[.5-r,.5]].map(([u,v])=>[u,Math.min(.97,Math.max(.03,v))])}},
  setSource(src,sw,sh){this.src=src;this.sw=sw;this.sh=sh;{const[rw]=srcDims(sw,sh,this.o.rot);W=Math.max(560,Math.min(900,Math.round(rw/this.o.zoom)))}const c=$('#view'),h=this.vh();c.width=W;c.height=h;base.width=W;base.height=h;
    if(!this.cal)this.defaultHandles();this.setH()},
  viewChanged(){this.saveO();$('#rotLbl').textContent=this.fmt();$('#zoomLbl').textContent=this.o.zoom.toFixed(1)+'×';$('#panRow').classList.toggle('hide',this.o.zoom<=1.01);
    if(!this.src)return;this.setSource(this.src,this.sw,this.sh);this.fdS=null;this.ref=this.empty=this.prev=null;this.state='ready';this.blobs=[];
    this.status('Bildausschnitt geändert. Danach „Scheibe erkennen“ drücken.');if(!this.live)this.draw()},
  fmt(){if(!this.sw)return['0°','90°','180°','270°'][this.o.rot/90];const[rw,rh]=srcDims(this.sw,this.sh,this.o.rot);return (rw>=rh?'Querformat':'Hochformat')+' · '+this.o.rot+'°'},
  async startLive(){
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('no api');
      const id=store.get('camId','');
      const tries=id?[{deviceId:{exact:id},width:{ideal:3840},height:{ideal:2160}},{deviceId:{exact:id},width:{ideal:1920},height:{ideal:1080}},{deviceId:{exact:id}}]
        :[{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}},{facingMode:'environment'},true];
      let s=null,err=null;for(const vc of tries){try{s=await navigator.mediaDevices.getUserMedia({video:vc,audio:false});break}catch(e){err=e;if(e.name==='NotAllowedError'||e.name==='SecurityError')break}}
      if(!s){this.camErr(err,id);return}
      this.listCams();$('#camNote').classList.add('hide');
      this.stream=s;this.track=s.getVideoTracks()[0];const v=$('#vid');v.srcObject=s;await v.play();
      const caps=this.track.getCapabilities?this.track.getCapabilities():{};
      if(caps.zoom&&caps.zoom.max>caps.zoom.min){const z=$('#hwZoom');z.min=caps.zoom.min;z.max=caps.zoom.max;z.step=caps.zoom.step||.1;
        z.value=Math.min(caps.zoom.max,Math.max(caps.zoom.min,this.o.hw||1));$('#hwZoomRow').classList.remove('hide');this.applyHw(+z.value)}
      this.live=true;this.autoPending=true;this.setSource(v,v.videoWidth,v.videoHeight);this.ref=this.empty=this.prev=null;this.state='ready';this.blobs=[];
      $('#rotLbl').textContent=this.fmt();
      $('#camLive').textContent='Kamera stoppen';this.status('Kamera läuft. Scheibe leer lassen …');
      const loop=()=>{if(!this.live)return;this.draw();requestAnimationFrame(loop)};loop();
      this.timer=setInterval(()=>this.tick(),250);
    }catch(e){this.photoMode(e)}
  },
  camErr(e,id){const n=e&&e.name||'';const sel=$('#camSel'),nm=id&&sel.selectedOptions[0]?sel.selectedOptions[0].textContent:'die Kamera';
    const msg=n==='NotAllowedError'||n==='SecurityError'?'Kein Zugriff auf die Kamera. Bitte im Browser (Schloss-Symbol neben der Adresse) die Kamera erlauben und neu laden.'
      :n==='NotReadableError'||n==='AbortError'?`${nm} ist belegt oder liefert kein Bild. Andere Programme schließen, die die Kamera nutzen (z. B. EOS Utility, Zoom, Teams), und nochmal starten.`
      :n==='NotFoundError'||n==='OverconstrainedError'?'Keine passende Kamera gefunden. „Kameras suchen“ drücken und die Kamera in der Liste wählen.'
      :'Kamera konnte nicht gestartet werden ('+(n||e)+').';
    if(n==='NotAllowedError'||n==='SecurityError'){this.photoMode(e)}else this.status(msg);const nt=$('#camNote');if(nt){nt.textContent=msg;nt.classList.remove('hide')}this.listCams()},
  applyHw(z){this.o.hw=z;this.saveO();try{this.track&&this.track.applyConstraints({advanced:[{zoom:z}]}).catch(()=>{})}catch(e){}},
  async listCams(ask){try{if(!navigator.mediaDevices?.enumerateDevices)return;let ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
    if(ask&&!this.live&&ds.some(d=>!d.label)){try{const t=await navigator.mediaDevices.getUserMedia({video:true,audio:false});t.getTracks().forEach(x=>x.stop())}catch(e){}ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput')}
    const sel=$('#camSel'),cur=store.get('camId','');
    sel.innerHTML='<option value="">Standardkamera</option>'+ds.map((d,i)=>`<option value="${esc(d.deviceId)}" ${d.deviceId&&d.deviceId===cur?'selected':''}>${esc(d.label||('Kamera '+(i+1)))}</option>`).join('');
    const canon=ds.some(d=>/canon|eos/i.test(d.label));
    $('#camList').textContent=ds.length?`Gefunden: ${ds.map((d,i)=>d.label||'Kamera '+(i+1)).join(' · ')}${canon?'':' – keine Canon dabei? Für die EOS R10 muss am PC „EOS Webcam Utility“ von Canon laufen und die Kamera im Video-Modus sein.'}`
      :'Keine Kamera gefunden. Kabel prüfen. Für die Canon EOS R10 braucht der PC die Canon-Software „EOS Webcam Utility“.'}catch(e){}},
  stopLive(){this.live=false;clearInterval(this.timer);this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.track=null;$('#camLive').textContent='Live-Kamera starten';this.status('Kamera aus')},
  photoMode(e){
    $('#camLive').classList.add('hide');$('#photoLab').classList.remove('hide');
    const n=$('#camNote');n.classList.remove('hide');
    n.innerHTML='Live-Kamera ist hier nicht verfügbar ('+(e&&e.name==='NotAllowedError'?'Kamerazugriff wurde verweigert, bitte in den Browser-Einstellungen erlauben':'in der Claude-Ansicht blockiert der Browser die Kamera')+'). Der <b>Foto-Modus</b> funktioniert trotzdem: Handy fest aufstellen, zuerst ein Foto der <b>leeren</b> Scheibe, dann nach jeder Aufnahme ein Foto. Für den Live-Modus die installierte App nutzen.';
    this.status('Foto-Modus: zuerst die leere Scheibe fotografieren');
  },
  frame(){return grab(this.src,this.sw,this.sh,this.o)},
  // rotated-frame px -> processed (cropped) px
  rotToProc(){const[rw,rh]=srcDims(this.sw,this.sh,this.o.rot),cw=rw/this.o.zoom,ch=rh/this.o.zoom,x0=(rw-cw)*this.o.px,y0=(rh-ch)*this.o.py,s=W/cw;return[s,0,-x0*s,0,s,-y0*s,0,0,1]},
  autoDetect(quiet){
    if(!this.src||!this.sw){this.status('Erst Kamera starten bzw. Foto der leeren Scheibe machen');return null}
    const[rw,rh]=srcDims(this.sw,this.sh,this.o.rot),Wf=Math.min(1280,Math.round(rw)),k=rw/Wf;
    const f=grab(this.src,this.sw,this.sh,{...this.o,zoom:1,px:.5,py:.5},Wf);
    const r=autoCal(f,[0,-1]);
    // small board in the frame: an unsure first fit is still good enough to zoom in and verify on the enlarged crop
    const prov=!r.ok&&r.H&&r.rms<2&&r.used>=20;const o0={...this.o};
    if(!r.ok&&!prov){if(!quiet)this.status('Automatische Erkennung fehlgeschlagen: '+r.why+'. Licht verbessern, Scheibe ganz ins Bild oder manuell kalibrieren.');return r}
    const Hr=mul3([k,0,0,0,k,0,0,0,1],r.H); // board -> rotated frame
    // auto zoom: board incl. numbers and flights (radius 260 mm) fills the frame
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let a=0;a<360;a+=10){const t=a*Math.PI/180,[u,v]=app(Hr,260*Math.sin(t),260*Math.cos(t));x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
    const z=Math.max(1,Math.min(4,rw/((x1-x0)*1.08),rh/((y1-y0)*1.08)));
    const cw=rw/z,ch=rh/z,cl=v=>Math.min(1,Math.max(0,v));
    this.o.zoom=+z.toFixed(2);this.o.px=z>1.01?cl(((x0+x1)/2-cw/2)/(rw-cw)):.5;this.o.py=z>1.01?cl(((y0+y1)/2-ch/2)/(rh-ch)):.5;
    this.saveO();$('#zoom').value=this.o.zoom;$('#panX').value=this.o.px;$('#panY').value=this.o.py;$('#zoomLbl').textContent=this.o.zoom.toFixed(1)+'×';$('#panRow').classList.toggle('hide',this.o.zoom<=1.01);
    this.setSource(this.src,this.sw,this.sh);
    let Hp=mul3(this.rotToProc(),Hr),fine=false;const h=this.vh();
    // second pass on the zoomed crop at higher resolution
    const r2=this.o.zoom>1.15?autoCal(grab(this.src,this.sw,this.sh,this.o,1280),[0,-1]):{ok:false};
    if(r2.ok){const q=W/1280,H2=mul3([q,0,0,0,q,0,0,0,1],r2.H),[a1,b1]=app(H2,0,170),[a2,b2]=app(Hp,0,170);if(Math.hypot(a1-a2,b1-b2)<W*(prov?.08:.05)){Hp=H2;fine=true}}
    if(prov&&!fine){this.o={...o0};this.saveO();this.setSource(this.src,this.sw,this.sh);if(!quiet)this.status('Automatische Erkennung fehlgeschlagen: '+r.why+'. Kamera näher heranzoomen oder „Gitter anpassen“.');return r}
    this.cal={r:0,h:calB(0).map(([x,y])=>{const[u,v]=app(Hp,x,y);return[u/W,v/h]})};this.setH();store.set('calib2',this.cal);
    // camera side from perspective: the board half nearer to the camera looks bigger
    const sc=(x,y)=>{const[a,b]=app(Hp,x,y),[c,d]=app(Hp,x+1,y),[e,g]=app(Hp,x,y+1);return Math.abs((c-a)*(g-b)-(d-b)*(e-a))};
    const lx=Math.log(sc(150,0)/sc(-150,0)),ly=Math.log(sc(0,150)/sc(0,-150)),T=Math.log(1.08);this.fdS=null;
    this.o.side=Math.max(Math.abs(lx),Math.abs(ly))<T?'auto':Math.abs(lx)>=Math.abs(ly)?(lx>0?'right':'left'):(ly>0?'top':'bottom');
    this.saveO();$('#side').value=this.o.side;
    this.ref=this.empty=this.prev=null;this.state='ready';this.blobs=[];
    this.showGrid=Date.now();this.autoMsg=true;this.status(`Scheibe erkannt${this.o.zoom>1.05?' und herangezoomt ('+this.o.zoom.toFixed(1)+'×)':''}. Kamera steht: ${({auto:'mittig',left:'links',right:'rechts',top:'oben',bottom:'unten'})[this.o.side]}. ${fine||this.o.zoom<=1.15?'':'Bitte Gitter kurz prüfen. '}Scheibe leer lassen, dann werfen.`);if(!this.live)this.draw();
    return r},
  detect(A,B,keep){const h=A.h;let m=diffMask(A,B,this.thr,this.roi);if(keep)this.dd=m.dd;m=morph(morph(m,W,h,3),W,h,1);
    const sf=W/560,mA=this.minA*sf*sf;const cs=group(comps(m,W,h,Math.max(3,mA/4)),W,Math.round(24*sf)).filter(c=>c.area>=mA);if(keep){this.mask=m;this.paintMask(m,h)}return cs},
  paintMask(m,h){if(!this.dbg)return;mcv.width=W;mcv.height=h;const id=mctx.createImageData(W,h);
    for(let i=0;i<m.length;i++)if(m[i]){id.data[i*4]=255;id.data[i*4+3]=170}else if(this.roi&&!this.roi[i]){id.data[i*4+3]=90}
    mctx.putImageData(id,0,0)},
  tooBig(cs){return cs.reduce((a,c)=>a+c.area,0)>(this.roiN||W*W)*.08},
  // a dart covers at most ~160 x 40 mm; anything much larger (arm, body, shadow) is not a dart
  dartMax(){if(!this.H)return 1e9;const[a,b]=app(this.H,0,0),[c,d]=app(this.H,10,0),[e,g]=app(this.H,0,10);const pxmm2=Math.abs((c-a)*(g-b)-(d-b)*(e-a))/100;return Math.max(150,160*40*pxmm2*1.6)},
  dartLike(c){if(c.area>this.dartMax())return false;let n=0,k=0;for(const i of c.px){if(k++%3)continue;const[bx,by]=app(this.Hi,i%W+.5,((i/W)|0)+.5);if(Math.hypot(bx,by)<Math.max(340,ringR()+70))n++}return n>=2},
  info(t){if(this.dbg)$('#dbgInfo').textContent=t},
  register(c,f){
    const fq=this.fdS&&this.fdS[2]>=2&&Math.hypot(this.fdS[0],this.fdS[1])>this.fdS[2]*.5?[this.fdS[0]/this.fdS[2],this.fdS[1]/this.fdS[2]]:null;
    const t=tipOf(c,W,this.o.side,fq);if(t.fdir){const s=this.fdS||[0,0,0];this.fdS=[s[0]+t.fdir[0],s[1]+t.fdir[1],s[2]+1]}if(!this.Hi){this.status('Bitte zuerst „Scheibe erkennen“');return null}
    // follow the faint steel point beyond the blob end along the dart axis (lower threshold)
    if(this.dd){let mx=0,my=0;for(const i of c.px){mx+=i%W;my+=(i/W)|0}mx/=c.area;my/=c.area;
      let vx=t.x-mx,vy=t.y-my;const L=Math.hypot(vx,vy);
      if(L>4){vx/=L;vy/=L;const lo=this.thr*.45;let miss=0,best=0;
        for(let s=1;s<60&&miss<3;s++){let hit=false;for(const o of [-1,0,1]){const x=Math.floor(t.x+vx*s-vy*o),y=Math.floor(t.y+vy*s+vx*o);if(x<0||y<0||x>=W||y>=f.h)continue;if(this.dd[y*W+x]>lo){hit=true;break}}
          if(hit){best=s;miss=0}else miss++}
        t.x+=vx*best;t.y+=vy*best}}
    let ax=0,ay=0;{let mx=0,my=0;for(const i of c.px){mx+=i%W;my+=(i/W)|0}mx/=c.area;my/=c.area;const L=Math.hypot(t.x-mx,t.y-my);if(L>4){ax=(t.x-mx)/L;ay=(t.y-my)/L}}
    const raw={x:t.x,y:t.y,ax,ay,h:f.h};const lr=learn.get();if(lr.n&&(ax||ay)){t.x+=ax*lr.along;t.y+=ay*lr.along}
    if(G&&G.turn.some(d=>d.src==='cam'&&d.pt&&Math.hypot(d.pt[0]*W-t.x,d.pt[1]*f.h-t.y)<2.5)){this.status('Gleicher Dart nochmal gesehen – ignoriert');return null} // same dart seen twice (vibration)
    const[bx,by]=app(this.Hi,t.x,t.y),s=scoreAt(bx,by);this.blobs.push(c.px);
    const r=addDart({...s,pt:[t.x/W,t.y/f.h],src:'cam',raw,bp:[+bx.toFixed(1),+by.toFixed(1)]});
    this.status(`Erkannt: ${lbl(s)} (Sicherheit ${t.conf})`);return r},
  tick(){
    if(!this.live||!this.src.videoWidth)return;
    const f=this.frame();this.last=f;
    if(!this.prev){this.prev=f;return}
    const mv=this.detect(this.prev,f);this.prev=f;
    if(mv.length){this.stable=0;if(this.state!=='wait')this.status('Bewegung …');this.info(`Bewegung: ${mv.length} Fleck(e), größter ${mv[0].area} px`);return}
    this.stable++;if(this.stable!==2)return;
    this.process(f);
  },
  process(f){
    if(this.autoPending&&!this.calibOn){this.autoPending=false;const r=this.autoDetect(true);if(r&&r.ok)return;if(r)this.status('Scheibe nicht automatisch gefunden ('+r.why+'). „Scheibe erkennen“ erneut versuchen oder „Gitter anpassen“.');}
    if(!this.ref||this.calibOn){this.ref=f;this.empty=f;if(!this.calibOn&&!this.autoMsg)this.status('Bereit. Leere Scheibe gespeichert – werfen!');this.autoMsg=false;return}
    let cs=this.detect(this.ref,f,true);
    this.info(`Ruhig. Veränderung zur Referenz: ${cs.length} Fleck(e)${cs.length?', größter '+cs[0].area+' px':''} · Mindestgröße ${this.minA} px`);
    if(this.state==='wait'){
      let gone=0;for(const b of this.blobs){let k=0;for(const i of b)k+=this.mask[i];if(k>b.length*.35)gone++}
      const ce=this.detect(this.empty,f);if((this.blobs.length&&gone>=Math.ceil(this.blobs.length*.6))||!ce.length||(this.Hi&&!ce.some(c=>this.dartLike(c)))){this.ref=f;this.empty=f;this.state='ready';this.blobs=[];this.status('Darts gezogen. Bereit!')}
      else this.status('Bitte Darts ziehen (oder „Darts gezogen“ drücken)');
      return}
    if(!cs.length){this.ref=f;this.bigN=0;this.status('Bereit');return}
    // darts pulled before the turn was complete: the undetected rest counts as Miss (a bust already ended the turn)
    if(cs.length&&this.blobs.length&&G&&G.turn.length&&G.turn.length<3&&G.legOver==null&&!G.over){let gone=0;const me=diffMask(this.empty,f,this.thr,this.roi);for(const bl of this.blobs){let k=0,e=0;for(const i of bl){k+=this.mask[i]?1:0;e+=me[i]?1:0}if(k>bl.length*.35&&e<bl.length*.3)gone++}
      if(gone>=Math.ceil(this.blobs.length*.6)){const n=3-G.turn.length;this.blobs=[];for(let k=0;k<n;k++){const r=addDart({n:0,m:1,src:'auto'});if(r&&r.ended)break}
        this.ref=f;this.empty=f;this.state='ready';this.blobs=[];this.status(`Darts gezogen – ${n===1?'3. Dart':'restliche Darts'} als Miss gezählt. Bereit!`);return}}
    if(this.tooBig(cs)){if(++this.bigN>=3){this.ref=f;this.empty=f;this.bigN=0;this.status('Bild/Licht hat sich verändert – Referenz erneuert.')}else this.status('Große Veränderung (Person im Bild?) – warte …');return}
    this.bigN=0;
    if(this.Hi){const big=cs.filter(c=>!this.dartLike(c));if(big.length&&big.length===cs.length){this.status('Kein Dart: Veränderung zu groß oder außerhalb der Scheibe (Person/Schatten?) – ignoriert.');return}cs=cs.filter(c=>this.dartLike(c))}
    const left=3-(G?G.turn.length:0);let r=null;
    for(const c of cs.filter((c,i)=>i===0||c.area>=cs[0].area*.5).slice(0,Math.max(1,left))){r=this.register(c,f);if(r&&r.ended)break}
    this.ref=f;if(r&&r.ended)this.state='wait';
  },
  photo(file){
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      this.setSource(img,img.naturalWidth,img.naturalHeight);$('#rotLbl').textContent=this.fmt();const f=this.frame();this.last=f;
      if(!this.empty||this.calibOn){if(!this.calibOn){const r=this.autoDetect(true);if(r&&r.ok){const g=this.frame();this.empty=g;this.ref=g;this.last=g;this.draw();return}}this.empty=f;this.ref=f;this.status(this.calibOn?'Neues Foto als leere Scheibe gespeichert.':'Leere Scheibe gespeichert. Automatische Erkennung hat nicht geklappt: „Gitter anpassen“, dann werfen und fotografieren.');this.draw();return}
      const cs=this.detect(this.ref,f,true);
      this.info(`Veränderung: ${cs.length} Fleck(e)${cs.length?', größter '+cs[0].area+' px':''}`);
      if(!cs.length){this.status('Kein neuer Dart gefunden. Ggf. Empfindlichkeit erhöhen oder manuell eingeben.');this.draw();return}
      if(this.tooBig(cs)){this.status('Bild weicht stark ab (Handy bewegt?). Bitte leere Scheibe neu fotografieren und kalibrieren.');this.draw();return}
      const left=3-(G?G.turn.length:0);let ended=false,n=0;
      for(const c of cs.slice(0,left)){const r=this.register(c,f);n++;if(r&&r.ended){ended=true;break}}
      this.status(`${n} Dart(s) erkannt: ${G.turn.map(lbl).join(' ')||'Aufnahme beendet'}`);
      if(ended){this.ref=this.empty;this.blobs=[]}else this.ref=f;this.draw()};
    img.src=url;
  },
  afterUndo(){if(this.last){this.ref=this.last;this.state='ready';this.blobs.pop()}},
  resetRef(){this.blobs=[];this.state='ready';if(this.last){this.ref=this.last;this.empty=this.last;this.status('Referenz neu gesetzt. Bereit!')}},
  draw(){
    const c=$('#view');if(!c||!this.src)return;
    const x=c.getContext('2d'),w=c.width,h=c.height;
    paint(bctx,this.src,this.sw,this.sh,this.o,w);x.drawImage(base,0,0);
    if(this.dbg&&this.mask&&mcv.width===w)x.drawImage(mcv,0,0);
    if(this.H){
      x.lineWidth=this.calibOn?1.5:1;x.strokeStyle=this.calibOn?'rgba(255,235,59,.95)':'rgba(255,255,255,.4)';
      for(const r of [R.bo,R.ti,R.to,R.di,R.do]){x.beginPath();for(let k=0;k<=72;k++){const a=k/72*Math.PI*2,[u,v]=app(this.H,r*Math.sin(a),r*Math.cos(a));k?x.lineTo(u,v):x.moveTo(u,v)}x.stroke()}
      if(this.calibOn||Date.now()-(this.showGrid||0)<6000){
        for(let i=0;i<20;i++){const a=(i*18-9)*Math.PI/180,[u1,v1]=app(this.H,R.bo*Math.sin(a),R.bo*Math.cos(a)),[u2,v2]=app(this.H,R.do*Math.sin(a),R.do*Math.cos(a));x.beginPath();x.moveTo(u1,v1);x.lineTo(u2,v2);x.stroke()}
        x.fillStyle='rgba(255,235,59,.95)';x.font='bold 13px Barlow';x.textAlign='center';x.textBaseline='middle';
        ORDER.forEach((n,i)=>{const a=i*18*Math.PI/180,[u,v]=app(this.H,186*Math.sin(a),186*Math.cos(a));x.fillText(n,u,v)});
        const[cu,cv]=app(this.H,0,0);x.strokeStyle='#fff';x.beginPath();x.arc(cu,cv,14,0,7);x.stroke();x.beginPath();x.moveTo(cu-20,cv);x.lineTo(cu+20,cv);x.moveTo(cu,cv-20);x.lineTo(cu,cv+20);x.stroke();
        this.cal.h.forEach(([u,v],i)=>{x.fillStyle='#c8102e';x.beginPath();x.arc(u*w,v*h,11,0,7);x.fill();x.fillStyle='#fff';x.font='bold 12px Barlow';x.fillText(String(ORDER[Math.round((((i*90+this.cal.r)%360)+360)%360/18)%20]),u*w,v*h)});
        if(this.drag>=0&&this.drag<4){const[u,v]=this.cal.h[this.drag],px=u*w,py=v*h,S=200,src=34,lx=px<w/2?w-S-8:8,ly=py<h/2?h-S-8:Math.min(140,h-S-8);
          x.save();x.beginPath();x.rect(lx,ly,S,S);x.clip();x.imageSmoothingEnabled=false;x.drawImage(base,px-src,py-src,src*2,src*2,lx,ly,S,S);
          // project the ring near the handle into the loupe
          x.strokeStyle='rgba(255,235,59,.9)';x.lineWidth=1;const k=S/(src*2);x.beginPath();
          for(let j=0;j<=360;j++){const a=j/360*Math.PI*2,[uu,vv]=app(this.H,R.do*Math.sin(a),R.do*Math.cos(a));const X=lx+(uu-px+src)*k,Y=ly+(vv-py+src)*k;j?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke();
          x.strokeStyle='#ff1744';x.beginPath();x.moveTo(lx+S/2,ly);x.lineTo(lx+S/2,ly+S);x.moveTo(lx,ly+S/2);x.lineTo(lx+S,ly+S/2);x.stroke();x.restore();
          x.strokeStyle='#fff';x.lineWidth=2;x.strokeRect(lx,ly,S,S)}
      }
    }
    const hdd=G&&!G.turn.length&&G.hold&&Date.now()-G.hold.t<3000?G.hold.darts:null;
    if(G)(hdd||G.turn).forEach(d=>{if(!d.pt)return;const[u,v]=d.pt;x.strokeStyle='#14ff7a';x.lineWidth=2.5;x.beginPath();x.arc(u*w,v*h,7,0,7);x.stroke();
      x.fillStyle='#14ff7a';x.font='bold 15px Barlow';x.textAlign='left';x.textBaseline='alphabetic';x.fillText(lbl(d),u*w+10,v*h-6)});
  },
  pos(e){const c=$('#view'),r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]},
  down(e){if(!this.src)return;const[u,v]=this.pos(e),c=$('#view'),ar=c.height/c.width;
    if(this.calibOn){let bi=-1,bd=.07;this.cal.h.forEach(([a,b],i)=>{const d=Math.hypot(a-u,(b-v)*ar);if(d<bd){bd=d;bi=i}});
      if(bi<0&&this.Hi){const[bx,by]=app(this.Hi,u*W,v*c.height);if(Math.hypot(bx,by)<120)bi=4}
      this.drag=bi;this.dragFrom={u,v,h:this.cal.h.map(p=>[...p])};if(bi>=0)c.setPointerCapture(e.pointerId);this.draw();return}
    if(!this.Hi){this.status('Bitte zuerst „Scheibe erkennen“');return}
    const[bx,by]=app(this.Hi,u*W,v*c.height),s=scoreAt(bx,by);const r=addDart({...s,pt:[u,v],src:'tap',bp:[+bx.toFixed(1),+by.toFixed(1)]});
    this.status(`Manuell gesetzt: ${lbl(s)}`);if(this.last)this.ref=this.last;
    if(r&&r.ended){if(this.live)this.state='wait';else{this.ref=this.empty;this.blobs=[]}}this.draw()},
  move(e){if(this.drag<0)return;const[u,v]=this.pos(e),cl=z=>Math.min(1,Math.max(0,z));
    if(this.drag===4){const du=u-this.dragFrom.u,dv=v-this.dragFrom.v;this.cal.h=this.dragFrom.h.map(([a,b])=>[cl(a+du),cl(b+dv)])}
    else this.cal.h[this.drag]=[cl(u),cl(v)];
    this.setH();if(!this.live)this.draw()},
  up(){if(this.drag>=0){this.drag=-1;store.set('calib2',this.cal);if(!this.live)this.draw()}},
};
// Datei am Handy teilen, sonst herunterladen
const pad2=x=>String(x).padStart(2,'0');
async function saveFile(name,data){const file=new File([JSON.stringify(data)],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})&&/Android|iPhone|iPad/i.test(navigator.userAgent)){await navigator.share({files:[file],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
/* ---------- Trainingsmodus: real camera images + the correct scores, exported as one file ---------- */
const train={on:store.get('trainOn',false),mute:false,pend:null,emptyJ:null,n:0,
  db(){return this._db||(this._db=new Promise((ok,no)=>{const r=indexedDB.open('oche-train',1);r.onupgradeneeded=()=>r.result.createObjectStore('rec',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
  async tx(mode,fn){const d=await this.db();return new Promise((ok,no)=>{const t=d.transaction('rec',mode),st=t.objectStore('rec');const q=fn(st);t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})},
  jpg(){const c=cam;if(!c.src||!c.sw)return null;const k=Math.min(1,1600/Math.max(c.sw,c.sh)),cv=document.createElement('canvas');cv.width=Math.round(c.sw*k);cv.height=Math.round(c.sh*k);
    try{cv.getContext('2d').drawImage(c.src,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',.85)}catch(e){return null}},
  snapEmpty(){if(this.on)this.emptyJ=this.jpg()},
  darts(pi){const p=G&&G.P[pi];return p&&p.last?p.last.darts.map(d=>({n:d.n,m:d.m,pt:d.pt,src:d.src})):[]},
  capture(pi){if(!this.on||!cam.src)return;if(this.pend&&this.pend.pi===pi)return; // same turn ended again after undo/correction: keep the first detection
    this.finalize();const img=this.jpg();if(!img)return;
    this.pend={t:Date.now(),pi,player:G.P[pi].name,mode:G.cfg.mode,live:!!cam.live,o:{...cam.o},cal:cam.cal,thr:cam.thr,minA:cam.minA,W,sw:cam.sw,sh:cam.sh,learn:learn.get(),empty:this.emptyJ,img,det:this.darts(pi)}},
  finalize(){const r=this.pend;if(!r)return;this.pend=null;const f=this.darts(r.pi);r.fin=f.length?f:r.det;
    r.corrected=JSON.stringify(r.fin.map(d=>[d.n,d.m]))!==JSON.stringify(r.det.map(d=>[d.n,d.m]));this.tx('readwrite',st=>st.add(r)).then(()=>this.ui()).catch(()=>{})},
  async count(){try{return await this.tx('readonly',st=>st.count())}catch(e){return 0}},
  async ui(){const e=$('#trainInfo');if(!e)return;this.n=await this.count();e.textContent=this.on?`Trainingsmodus an · ${this.n} Aufnahme${this.n===1?'':'n'} gespeichert`:`Trainingsmodus aus${this.n?' · '+this.n+' Aufnahmen gespeichert':''}`;
    $('#trainExp').disabled=!this.n&&!this.pend},
  async exportFile(){this.finalize();await new Promise(r=>setTimeout(r,150));const recs=await this.tx('readonly',st=>st.getAll());if(!recs||!recs.length){this.ui();return}
    const d=new Date();await saveFile(`wg169-training-${d.getFullYear()}${pad2(d.getMonth()+1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}.json`,{app:'WG 169',v:1,created:d.toISOString(),ua:navigator.userAgent,records:recs})},
  async clear(){this.pend=null;await this.tx('readwrite',st=>st.clear());this.ui()}};
{let _e=null;Object.defineProperty(cam,'empty',{get(){return _e},set(v){_e=v;if(v)train.snapEmpty()},configurable:true})}
