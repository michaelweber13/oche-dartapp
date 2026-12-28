/* Bilderkennung: Scheibe finden (autoCal), Veränderung (diffMask), Dartspitze (tipOf) */
/* ---------- Vision ---------- */
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let mx=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[mx][i]))mx=r;
  [A[i],A[mx]]=[A[mx],A[i]];[b[i],b[mx]]=[b[mx],b[i]];for(let r=0;r<n;r++){if(r===i)continue;const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
  return b.map((v,i)=>v/A[i][i])}
function homog(src,dst){const A=[],b=[];
  for(let i=0;i<4;i++){const[x,y]=src[i],[u,v]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v)}
  const h=solve(A,b);return[...h,1]}
function inv3(m){const[a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,det=a*A+b*B+c*C;
  return[A/det,-(b*i-c*h)/det,(b*f-c*e)/det,B/det,(a*i-c*g)/det,-(a*f-c*d)/det,C/det,-(a*h-b*g)/det,(a*e-b*d)/det]}
const app=(H,x,y)=>{const w=H[6]*x+H[7]*y+H[8];return[(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]};
const calB=r=>[0,90,180,270].map(a=>{const t=(a+r)*Math.PI/180;return[170*Math.sin(t),170*Math.cos(t)]});
let W=560;
const work=document.createElement('canvas'),wctx=work.getContext('2d',{willReadFrequently:true});
const base=document.createElement('canvas'),bctx=base.getContext('2d');
const mcv=document.createElement('canvas'),mctx=mcv.getContext('2d');
const srcDims=(sw,sh,rot)=>rot%180?[sh,sw]:[sw,sh];
// draw source rotated + cropped (digital zoom/pan) into ctx at outW x outH
function paint(ctx,src,sw,sh,o,outW){
  const[rw,rh]=srcDims(sw,sh,o.rot),cw=rw/o.zoom,ch=rh/o.zoom,x0=(rw-cw)*o.px,y0=(rh-ch)*o.py,s=outW/cw;
  ctx.setTransform(s,0,0,s,-x0*s,-y0*s);
  if(o.rot===90){ctx.translate(rw,0);ctx.rotate(Math.PI/2)}
  else if(o.rot===180){ctx.translate(rw,rh);ctx.rotate(Math.PI)}
  else if(o.rot===270){ctx.translate(0,rh);ctx.rotate(-Math.PI/2)}
  ctx.drawImage(src,0,0,sw,sh);ctx.setTransform(1,0,0,1,0,0);
}
function blur3(a,w,h){ // separable 3x3 box blur on RGB triplets
  const t=new Float32Array(a.length),o=new Uint8ClampedArray(a.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*3,l=x>0?i-3:i,r=x<w-1?i+3:i;
    t[i]=(a[l]+a[i]+a[r])/3;t[i+1]=(a[l+1]+a[i+1]+a[r+1])/3;t[i+2]=(a[l+2]+a[i+2]+a[r+2])/3}
  const rs=w*3;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*3,u=y>0?i-rs:i,d=y<h-1?i+rs:i;
    o[i]=(t[u]+t[i]+t[d])/3;o[i+1]=(t[u+1]+t[i+1]+t[d+1])/3;o[i+2]=(t[u+2]+t[i+2]+t[d+2])/3}
  return o}
function grab(src,sw,sh,o,ww=W){
  const[rw,rh]=srcDims(sw,sh,o.rot),h=Math.round(ww*rh/rw);work.width=ww;work.height=h;paint(wctx,src,sw,sh,o,ww);
  const d=wctx.getImageData(0,0,ww,h).data,n=ww*h,a=new Uint8ClampedArray(n*3);
  for(let i=0;i<n;i++){a[i*3]=d[i*4];a[i*3+1]=d[i*4+1];a[i*3+2]=d[i*4+2]}
  return{w:ww,h,px:blur3(a,ww,h)};
}
// change mask with local exposure compensation: per 32px block and channel fit B = g*A + o
// (handles auto exposure, light changes and soft shadows; a dart only covers a small part of a block)
function diffMask(A,B,thr,roi){const w=A.w,h=A.h,n=w*h,m=new Uint8Array(n),S=32,bx=Math.ceil(w/S),by=Math.ceil(h/S),nb=bx*by,
  sa=new Float64Array(nb*3),sb=new Float64Array(nb*3),saa=new Float64Array(nb*3),sab=new Float64Array(nb*3),cnt=new Float64Array(nb),G=new Float32Array(nb*3),O=new Float32Array(nb*3);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(roi&&!roi[i])continue;const k=((y/S)|0)*bx+((x/S)|0),j=i*3;cnt[k]++;
    for(let c=0;c<3;c++){const a=A.px[j+c],b=B.px[j+c],q=k*3+c;sa[q]+=a;sb[q]+=b;saa[q]+=a*a;sab[q]+=a*b}}
  for(let k=0;k<nb;k++)for(let c=0;c<3;c++){const q=k*3+c,N=cnt[k];if(!N)continue;const den=N*saa[q]-sa[q]*sa[q];
    let g=den>N*N*25?(N*sab[q]-sa[q]*sb[q])/den:1;g=Math.min(1.6,Math.max(.6,g));G[q]=g;O[q]=(sb[q]-g*sa[q])/N}
  const D=new Uint8ClampedArray(n);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(roi&&!roi[i])continue;const k=(((y/S)|0)*bx+((x/S)|0))*3,j=i*3;let dd=0;
    for(let c=0;c<3;c++){const e=Math.abs(B.px[j+c]-G[k+c]*A.px[j+c]-O[k+c]);if(e>dd)dd=e}
    D[i]=dd;if(dd>thr)m[i]=1}
  m.dd=D;return m}
// keep pixels with >=min set pixels in 3x3 (min=3 removes speckles but keeps 1px-thin lines), min=1 on empty px = dilate
function morph(m,w,h,min){const o=new Uint8Array(m.length);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;let c=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)c+=m[i+dy*w+dx];
    o[i]=min===1?(c>=1?1:0):(m[i]&&c>=min?1:0)}
  return o}
function comps(m,w,h,minA){const lab=new Int32Array(m.length),out=[];let id=0;const stack=new Int32Array(m.length);
  for(let s=0;s<m.length;s++){if(!m[s]||lab[s])continue;id++;let sp=0;const px=[];stack[sp++]=s;lab[s]=id;
    while(sp){const i=stack[--sp];px.push(i);const x=i%w,y=(i/w)|0;
      if(x>0&&m[i-1]&&!lab[i-1]){lab[i-1]=id;stack[sp++]=i-1}if(x<w-1&&m[i+1]&&!lab[i+1]){lab[i+1]=id;stack[sp++]=i+1}
      if(y>0&&m[i-w]&&!lab[i-w]){lab[i-w]=id;stack[sp++]=i-w}if(y<h-1&&m[i+w]&&!lab[i+w]){lab[i+w]=id;stack[sp++]=i+w}}
    if(px.length>=minA)out.push({px,area:px.length})}
  return out.sort((a,b)=>b.area-a.area)}
// merge fragments of one dart (point, barrel, flight often split) whose bounding boxes are close
function group(cs,w,gap){
  const bb=cs.map(c=>{let x0=1e9,y0=1e9,x1=-1,y1=-1;for(const i of c.px){const x=i%w,y=(i/w)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return[x0,y0,x1,y1]});
  const par=cs.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
  for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const a=bb[i],b=bb[j];
    if(a[0]-gap<=b[2]&&b[0]-gap<=a[2]&&a[1]-gap<=b[3]&&b[1]-gap<=a[3])par[f(i)]=f(j)}
  const g={};cs.forEach((c,i)=>{const r=f(i),a=(g[r]=g[r]||[]);for(const q of c.px)a.push(q)});
  return Object.values(g).map(px=>({px,area:px.length})).sort((a,b)=>b.area-a.area)}
// Dart tip: with known camera side the tip is the blob end pointing towards the camera side
// (darts stick out of the board towards the thrower, which appears away from the camera side).
const SIDE={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]};
function tipOf(c,w,side,fd){
  let mx=0,my=0;const n=c.px.length;for(const i of c.px){mx+=i%w;my+=(i/w)|0}mx/=n;my/=n;
  let sxx=0,syy=0,sxy=0;for(const i of c.px){const dx=i%w-mx,dy=((i/w)|0)-my;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy}
  const th=0.5*Math.atan2(2*sxy,sxx-syy),vx=Math.cos(th),vy=Math.sin(th);
  let tmin=1e9,tmax=-1e9;const T=c.px.map(i=>{const dx=i%w-mx,dy=((i/w)|0)-my,t=dx*vx+dy*vy,q=-dx*vy+dy*vx;if(t<tmin)tmin=t;if(t>tmax)tmax=t;return[t,q,i]});
  const L=tmax-tmin,mean=sel=>{let x=0,y=0,k=0;for(const[t,,i]of T)if(sel(t,i)){x+=i%w;y+=(i/w)|0;k++}return k?{x:x/k+.5,y:y/k+.5}:{x:mx+.5,y:my+.5}};
  const spread=sel=>{let a=1e9,b=-1e9,k=0;for(const[t,q]of T)if(sel(t)){a=Math.min(a,q);b=Math.max(b,q);k++}return k?b-a:0};
  const wMid=spread(()=>true),elong=L>=Math.max(8,wMid*1.6);
  // unknown side (camera in front): darts hang with the flight up, so the tip is the lower end unless learned otherwise
  const dir=SIDE[side]||(fd?[-fd[0],-fd[1]]:[0,1]);
  if(!elong){let pm=-1e9;for(const i of c.px)pm=Math.max(pm,(i%w)*dir[0]+((i/w)|0)*dir[1]);
    const p=mean((t,i)=>(i%w)*dir[0]+((i/w)|0)*dir[1]>=pm-3);return{...p,conf:'mittel'}}
  const A=mean(t=>t<tmin+L*.06),B=mean(t=>t>tmax-L*.06);
  const pa=A.x*dir[0]+A.y*dir[1],pb=B.x*dir[0]+B.y*dir[1];
  // the flight is much wider than the point: a clear width difference overrides the side rule
  const wA=spread(t=>t<tmin+L*.25),wB=spread(t=>t>tmax-L*.25);
  if(Math.max(wA,wB)>=Math.max(4,1.5*Math.min(wA,wB))){const T0=wA<wB?A:B,F=wA<wB?B:A,n=Math.hypot(F.x-T0.x,F.y-T0.y)||1;
    return{...T0,conf:'gut',fdir:[(F.x-T0.x)/n,(F.y-T0.y)/n]}}
  // learned direction tip->flight from earlier clear darts beats the geometric side guess
  if(fd){const qa=(B.x-A.x)*fd[0]+(B.y-A.y)*fd[1];if(Math.abs(qa)>L*.3)return{...(qa>0?A:B),conf:'gut'}}
  return{...(pa>=pb?A:B),conf:Math.abs(pa-pb)>L*.3?'gut':'mittel'}
}

/* ---------- Automatic board detection ----------
   1. classify red/green pixels (double + triple ring segments)
   2. biggest ring-shaped red/green blob = double ring -> first affine guess from its covariance
   3. refine a full perspective homography by locating the 4 ring edges (170/162/107/99 mm) along rays
   4. find the red/green phase on the double ring; 20 = the red segment pointing most "up" in the image */
const mul3=(A,B)=>{const C=new Array(9).fill(0);for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)C[i*3+j]+=A[i*3+k]*B[k*3+j];return C};
function hfit(pairs){ // least-squares homography board->image with Hartley normalisation
  const norm=pts=>{let mx=0,my=0;for(const[x,y]of pts){mx+=x;my+=y}mx/=pts.length;my/=pts.length;let d=0;for(const[x,y]of pts)d+=Math.hypot(x-mx,y-my);d=d/pts.length||1;const s=Math.SQRT2/d;return[s,0,-s*mx,0,s,-s*my,0,0,1]};
  const Ta=norm(pairs.map(p=>p[0])),Tb=norm(pairs.map(p=>p[1]));
  const N=Array.from({length:8},()=>new Float64Array(8)),v=new Float64Array(8);
  for(const[[X,Y],[U,V]]of pairs){const[x,y]=app(Ta,X,Y),[u,w]=app(Tb,U,V);
    const r1=[x,y,1,0,0,0,-u*x,-u*y],r2=[0,0,0,x,y,1,-w*x,-w*y];
    for(let i=0;i<8;i++){v[i]+=r1[i]*u+r2[i]*w;for(let j=0;j<8;j++)N[i][j]+=r1[i]*r1[j]+r2[i]*r2[j]}}
  const h=solve(N.map(r=>[...r]),[...v]);const Hn=[...h,1];
  const H=mul3(mul3(inv3(Tb),Hn),Ta);return H.map(x=>x/H[8]);
}
function rgClass(f,strict){const loose=strict==='loose';const n=f.w*f.h,c=new Uint8Array(n),p=f.px,rs=loose?.4:strict?.62:.48,gs=loose?.2:strict?.5:.38,smin=loose?16:26;
  for(let i=0;i<n;i++){const r=p[i*3],g=p[i*3+1],b=p[i*3+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),s=mx-mn;
    if(mx<40||s<smin)continue;const q=s/mx;
    let hue;if(mx===r)hue=((g-b)/s*60+360)%360;else if(mx===g)hue=(b-r)/s*60+120;else hue=(r-g)/s*60+240;
    if((hue<16||hue>328)&&q>=rs)c[i]=1;else if(hue>=80&&hue<=175&&q>=gs)c[i]=2}
  return c}

// RANSAC ellipse through the outermost red/green pixel per direction (= outer edge of the double ring); robust against logos and wall colour
function conicFit(P){const N=Array.from({length:5},()=>new Float64Array(5)),v=new Float64Array(5);
  for(const[x,y]of P){const r=[x*y,y*y,x,y,1],t=-x*x;for(let i=0;i<5;i++){v[i]+=r[i]*t;for(let j=0;j<5;j++)N[i][j]+=r[i]*r[j]}}
  let q;try{q=solve(N.map(r=>[...r]),[...v])}catch(e){return null}if(!q||q.some(z=>!isFinite(z)))return null;
  const[B,C,D,E,F]=q;if(B*B-4*C>=0)return null;const det=4*C-B*B,cx=(B*E-2*C*D)/det,cy=(B*D-2*E)/det;
  const g=cx*cx+B*cx*cy+C*cy*cy-F;if(g<=0)return null;return{cx,cy,a:1/g,b:B/2/g,c:C/g}}
function ellInit(pts,w){if(pts.length<20)return null;const rho=(e,[x,y])=>{const dx=x-e.cx,dy=y-e.cy;return Math.sqrt(e.a*dx*dx+2*e.b*dx*dy+e.c*dy*dy)};
  let best=null,bn=0;for(let it=0;it<400;it++){const S=[];for(let k=0;k<5;k++)S.push(pts[(Math.random()*pts.length)|0]);const e=conicFit(S);if(!e)continue;
    const ax=1/Math.sqrt(Math.min(e.a,e.c));if(!(ax>w*.03&&ax<w))continue;let n=0;for(const p of pts)if(Math.abs(rho(e,p)-1)<.035)n++;if(n>bn){bn=n;best=e}}
  if(!best||bn<Math.max(16,pts.length*.3))return null;
  let e=best;for(let r=0;r<3;r++){const inl=pts.filter(p=>Math.abs(rho(e,p)-1)<.03);const e2=conicFit(inl);if(!e2)break;e=e2}
  // symmetric A with A^T Q A = I/170^2  ->  A = Q^(-1/2)/170
  const tr=e.a+e.c,dt=e.a*e.c-e.b*e.b,l1=tr/2+Math.sqrt(tr*tr/4-dt),l2=tr/2-Math.sqrt(tr*tr/4-dt);let ux=e.b,uy=l1-e.a;if(Math.abs(ux)+Math.abs(uy)<1e-12){ux=1;uy=0}const un=Math.hypot(ux,uy);ux/=un;uy/=un;
  const s1=1/Math.sqrt(l1)/170,s2=1/Math.sqrt(l2)/170;const A=[s1*ux*ux+s2*uy*uy,(s1-s2)*ux*uy,(s1-s2)*ux*uy,s1*uy*uy+s2*ux*ux];
  return{cx:e.cx,cy:e.cy,A,n:bn}}
function autoCal(f,up){const R=[];for(const st of [false,true,'loose'])for(const ne of [false,true]){const r=autoCal1(f,up,st,ne);if(r.ok)return r;R.push(r)}
  return R.filter(r=>r.H).sort((a,b)=>(b.used||0)-(a.used||0))[0]||R[0]}
function autoCal1(f,up,strict,noEll){
  const w=f.w,h=f.h,cls=rgClass(f,strict),rg=new Uint8Array(w*h);for(let i=0;i<rg.length;i++)rg[i]=cls[i]?1:0;
  let dil=rg;for(let k=Math.max(1,Math.round(w/420));k>0;k--)dil=morph(dil,w,h,1);
  const cs=group(comps(dil,w,h,30),w,Math.round(w/160));
  // ring candidate: large bbox, hollow (centre not part of blob)
  let best=null,bs=0;
  for(const c of cs.slice(0,12)){let x0=1e9,y0=1e9,x1=-1,y1=-1,mx=0,my=0;for(const i of c.px){const x=i%w,y=(i/w)|0;mx+=x;my+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    mx/=c.area;my/=c.area;const bw=x1-x0,bh=y1-y0;if(bw<w*.08||bh<h*.08)continue;
    const fill=c.area/(bw*bh);if(fill>.45)continue; // ring is sparse inside its box
    const sc=bw*bh*(dil[(Math.round(my))*w+Math.round(mx)]?.3:1);if(sc>bs){bs=sc;best={c,mx,my}}}
  // all green pixels of the frame (green hardly occurs outside the board): their centroid is close to the board centre
  const GP=[];let gx=0,gy=0;for(let i=0;i<cls.length;i++)if(cls[i]===2){GP.push(i);gx+=i%w;gy+=(i/w)|0}
  if(GP.length>=150){gx/=GP.length;gy/=GP.length;if(!best)best={c:{px:GP,area:GP.length},mx:gx,my:gy}}
  if(!best)return{ok:false,why:'Keine rot/grünen Ringe gefunden'};
  // affine guess: thin ring of mean r^2 E -> cov = A A^T * E/2
  let a,b,d;{let sxx=0,syy=0,sxy=0;for(const i of best.c.px){const dx=i%w-best.mx,dy=((i/w)|0)-best.my;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy}
    const n=best.c.area,E=(170*170+162*162)/2;a=2*sxx/n/E;b=2*sxy/n/E;d=2*syy/n/E}
  let A;{const tr=a+d,det=a*d-b*b,s=Math.sqrt(Math.max(det,1e-9)),t=Math.sqrt(tr+2*s);A=[(a+s)/t,b/t,b/t,(d+s)/t]}
  {const NB=120,far=[new Array(NB).fill(null),new Array(NB).fill(null)],ocx=GP.length>=150?gx:best.mx,ocy=GP.length>=150?gy:best.my;
    for(let i=0;i<cls.length;i++){const c=cls[i];if(!c)continue;const dx=i%w-ocx,dy=((i/w)|0)-ocy,dd=dx*dx+dy*dy,bi=Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*NB)%NB,F=far[c-1];if(!F[bi]||dd>F[bi][2])F[bi]=[i%w+.5,((i/w)|0)+.5,dd]}
    // second candidate per bin: outermost pixel of each colour that is still inside 1.3x the first guess (skips far wall pixels)
    const gmax=far[1].map((p,k)=>Math.max(...[-2,-1,0,1,2].map(o=>{const q=far[1][(k+o+NB)%NB];return q?q[2]:0})));
    const P=[...far[1].filter(Boolean),...far[0].filter((p,k)=>p&&gmax[k]>0&&p[2]<=gmax[k]*1.3)].map(p=>[p[0],p[1]]);const el=noEll?null:ellInit(P,w);if(el){A=el.A;best.mx=el.cx;best.my=el.cy}}
  let H=[A[0],-A[1],best.mx,A[2],-A[3],best.my,0,0,1];
  const at=(x,y)=>{const[u,v]=app(H,x,y),xi=Math.floor(u),yi=Math.floor(v);return xi<0||yi<0||xi>=w||yi>=h?-1:yi*w+xi};
  let rms=0,used=0;
  const phaseOf=()=>{const lab=[];for(let ad=0;ad<360;ad+=1)for(const R of [166,103]){const ar=ad*Math.PI/180,i=at(R*Math.sin(ar),R*Math.cos(ar));const c=i<0?0:cls[i];if(c)lab.push([ad,c===1?1:-1])}
    let bp=0,bsc=-1e9;for(let ph=0;ph<36;ph+=.25){let sc=0;for(const[ad,l]of lab){const m=((ad-ph)%36+36)%36;sc+=l*(m<9||m>=27?1:-1)}if(sc>bsc){bsc=sc;bp=ph}}
    return[bp,lab.length?bsc/lab.length:0]};
  const clsAt=(R,ad)=>{const ar=ad*Math.PI/180,i=at(R*Math.sin(ar),R*Math.cos(ar));return i<0?0:cls[i]};
  for(const[it,range]of [16,12,8,6,4,3,3,2].entries()){
    const pairs=[];
    const edgeAt=(R,dir,sn,co)=>{let bestD=null;
      for(let dd=-range;dd<=range;dd+=.5){
        const st=k=>{const i=at((R+dd+k)*sn,(R+dd+k)*co);return i<0?-1:rg[i]};
        const inn=[st(-.5),st(-1.5),st(-2.5)],out=[st(.5),st(1.5),st(2.5)];
        const want=dir>0?[1,0]:[0,1];
        if(inn.filter(x=>x===want[0]).length>=2&&out.filter(x=>x===want[1]).length>=2&&inn[0]===want[0]&&out[0]===want[1]){if(bestD===null||Math.abs(dd)<Math.abs(bestD))bestD=dd}}
      return bestD===null?null:app(H,(R+bestD)*sn,(R+bestD)*co)};
    // centre line of each ring = midpoint of its two edges (cancels blur/threshold bias of the edges)
    for(const[Ro,Ri,Rm]of [[170,162,166],[107,99,103]])for(let ad=0;ad<360;ad+=3){const ar=ad*Math.PI/180,sn=Math.sin(ar),co=Math.cos(ar);
      const po=edgeAt(Ro,1,sn,co),pi=edgeAt(Ri,-1,sn,co);
      if(po&&pi)pairs.push([[Rm*sn,Rm*co],[(po[0]+pi[0])/2,(po[1]+pi[1])/2]]);
      else if(it<3&&(po||pi))pairs.push(po?[[Ro*sn,Ro*co],po]:[[Ri*sn,Ri*co],pi])}
    if(pairs.length<24)return{ok:false,why:'Ringkanten nicht gefunden'};
    if(it>=2){ // tangential constraints: red/green borders on double and triple ring fix the centre and rotation
      const[bp]=phaseOf();
      for(let j=0;j<20;j++){const bd=bp+9+18*j;for(const R of [166,103]){
        let found=null;for(let de=-5;de<=5;de+=.25){
          const l=clsAt(R,bd+de-.5)||clsAt(R,bd+de-1.25),r=clsAt(R,bd+de+.5)||clsAt(R,bd+de+1.25);
          if(l&&r&&l!==r&&(found===null||Math.abs(de)<Math.abs(found)))found=de}
        if(found!==null){const t=bd*Math.PI/180,t2=(bd+found)*Math.PI/180,q=app(H,R*Math.sin(t2),R*Math.cos(t2));for(let rep=0;rep<3;rep++)pairs.push([[R*Math.sin(t),R*Math.cos(t)],q])}}}
      // black/white single segments: big, high-contrast wires -> strong rotation/centre constraints even at low resolution
      const lum=(R,ad)=>{const ar=ad*Math.PI/180,[u,v]=app(H,R*Math.sin(ar),R*Math.cos(ar)),xi=Math.floor(u),yi=Math.floor(v);if(xi<0||yi<0||xi>=w||yi>=h)return null;const k=(yi*w+xi)*3;return f.px[k]+f.px[k+1]+f.px[k+2]};
      for(let j=0;j<20;j++){const bd=bp+9+18*j;for(const R of [140,125,75,55]){let bg=0,bf=null;
        for(let de=-4;de<=4;de+=.25){const l=lum(R,bd+de-.75),r=lum(R,bd+de+.75);if(l===null||r===null)continue;const g=Math.abs(l-r)-Math.abs(de)*6;if(g>bg){bg=g;bf=de}}
        if(bf!==null&&bg>90){const t=bd*Math.PI/180,t2=(bd+bf)*Math.PI/180;const q=app(H,R*Math.sin(t2),R*Math.cos(t2));for(let rep=0;rep<2;rep++)pairs.push([[R*Math.sin(t),R*Math.cos(t)],q])}}}
    }
    let Hn=hfit(pairs);
    const res=pairs.map(([p,q])=>{const[u,v]=app(Hn,p[0],p[1]);return Math.hypot(u-q[0],v-q[1])});
    const med=[...res].sort((x,y)=>x-y)[res.length>>1]||1;
    const keep=pairs.filter((_,i)=>res[i]<=Math.max(1.5,med*2.5));
    if(keep.length>=24)Hn=hfit(keep);
    H=Hn;used=keep.length;rms=Math.sqrt(keep.reduce((s,[p,q])=>{const[u,v]=app(H,p[0],p[1]);return s+(u-q[0])**2+(v-q[1])**2},0)/keep.length);
  }
  const[bp,phaseQ]=phaseOf();
  // choose which red segment is the 20: the one pointing closest to "up" in the image
  const[c0x,c0y]=app(H,0,0);let th=bp,bd=-2;
  for(let j=0;j<10;j++){const t=(bp+36*j)*Math.PI/180,[ux,uy]=app(H,170*Math.sin(t),170*Math.cos(t)),L=Math.hypot(ux-c0x,uy-c0y)||1,dt=((ux-c0x)*up[0]+(uy-c0y)*up[1])/L;if(dt>bd){bd=dt;th=bp+36*j}}
  const T=th*Math.PI/180,ct=Math.cos(T),stt=Math.sin(T);
  const Hf=mul3(H,[ct,stt,0,-stt,ct,0,0,0,1]);
  // verify: predicted colours vs observed on both rings
  let ok=0,cnt=0;for(let i=0;i<20;i++)for(const R of [166,103]){for(const off of [-4,0,4]){const a2=(i*18+off)*Math.PI/180,[u,v]=app(Hf,R*Math.sin(a2),R*Math.cos(a2)),xi=Math.floor(u),yi=Math.floor(v);if(xi<0||yi<0||xi>=w||yi>=h)continue;const c=cls[yi*w+xi];if(!c)continue;cnt++;if(c===(i%2===0?1:2))ok++}}
  const colorQ=cnt?ok/cnt:0;
  const good=used>=60&&rms<1.6&&colorQ>.85&&phaseQ>.62;
  return{ok:good,H:Hf,rms,used,colorQ,phaseQ,why:good?'':'Erkennung unsicher (Ringe '+used+', Farbtreffer '+Math.round(colorQ*100)+' %)'};
}
