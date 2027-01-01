/* Treffer-Animation, Caller, Jubel, Bussen, Hue */
// TV style: after every dart the board pops up big, the dart flies in, the camera zooms onto it, then it fades away
let fxT=null,fxRaf=0;
function fxHide(){clearTimeout(fxT);cancelAnimationFrame(fxRaf);const o=$('#hitFx');if(o){o.classList.add('out');setTimeout(()=>o.classList.add('hide'),280)}}
let celT=0,celRaf=0;
const caller={
  en(n){const o=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'],t=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
    const u=x=>x<20?o[x]:t[(x/10)|0]+(x%10?'-'+o[x%10]:'');if(n<100)return u(n);const h=(n/100)|0,r=n%100;return o[h]+' hundred'+(r?' and '+u(r):'')},
  voice(lang){const vs=speechSynthesis.getVoices(),L=lang==='de'?'de':'en';return vs.find(v=>v.lang.startsWith(L)&&/male|daniel|george|arthur|ryan|guy|uk|gb/i.test(v.name+v.lang))||vs.find(v=>v.lang.startsWith(L==='en'?'en-GB':'de-DE'))||vs.find(v=>v.lang.startsWith(L))||null},
  /* Eine neue Ansage schneidet die laufende nie mitten im Wort ab: Der angefangene Teil wird fertig gesprochen, was davon noch nicht begonnen hat, entfällt. */
  sq:[],su:null,st:0,
  say(...parts){if((cfg.caller||'en')==='off'||!window.speechSynthesis)return;this.sq=parts.filter(Boolean);if(!this.su)this.sayNext()},
  sayNext(){clearTimeout(this.st);this.su=null;const txt=this.sq.shift();if(!txt)return;const lang=cfg.caller||'en';
    try{const u=this.su=new SpeechSynthesisUtterance(txt),end=()=>{if(this.su===u)this.sayNext()};u.lang=lang==='de'?'de-DE':'en-GB';const v=this.voice(lang);if(v)u.voice=v;u.rate=lang==='de'?1:.92;u.pitch=.9;
      u.onend=u.onerror=end;this.st=setTimeout(()=>{if(this.su===u){speechSynthesis.cancel();end()}},2500+txt.length*120); // manche Browser melden das Ende nicht
      speechSynthesis.speak(u)}catch(e){this.su=null}},
  idx:{"s0":[0.3,0.783],"s1":[1.383,0.592],"s2":[2.275,0.504],"s3":[3.079,0.602],"s4":[3.981,0.631],"s5":[4.912,0.637],"s6":[5.849,0.721],"s7":[6.87,0.648],"s8":[7.817,0.56],"s9":[8.677,0.667],"s10":[9.644,0.466],"s11":[10.41,0.589],"s12":[11.298,0.513],"s13":[12.111,0.755],"s14":[13.165,0.796],"s15":[14.262,0.699],"s16":[15.261,0.72],"s17":[16.281,0.926],"s18":[17.506,0.93],"s19":[18.737,0.763],"s20":[19.799,0.586],"s21":[20.685,0.8],"s22":[21.785,0.834],"s23":[22.919,0.771],"s24":[23.99,0.822],"s25":[25.112,0.996],"s26":[26.408,0.946],"s27":[27.654,0.759],"s28":[28.714,0.809],"s29":[29.822,0.789],"s30":[30.911,0.487],"s31":[31.698,0.935],"s32":[32.933,0.827],"s33":[34.06,1.007],"s34":[35.367,0.712],"s35":[36.379,0.951],"s36":[37.63,1.474],"s37":[39.404,0.817],"s38":[40.521,0.883],"s39":[41.704,1.002],"s40":[43.005,0.7],"s41":[44.006,0.786],"s42":[45.091,0.92],"s43":[46.312,1.057],"s44":[47.669,0.869],"s45":[48.837,0.943],"s46":[50.08,1.033],"s47":[51.413,0.824],"s48":[52.537,0.833],"s49":[53.67,0.903],"s50":[54.873,0.556],"s51":[55.729,0.747],"s52":[56.776,0.865],"s53":[57.941,1.031],"s54":[59.272,0.879],"s55":[60.451,0.905],"s56":[61.656,0.942],"s57":[62.898,0.895],"s58":[64.094,0.942],"s59":[65.336,0.987],"s60":[66.623,0.636],"s61":[67.559,0.872],"s62":[68.731,1.036],"s63":[70.067,0.907],"s64":[71.274,0.98],"s65":[72.554,1.097],"s66":[73.951,0.969],"s67":[75.22,1.004],"s68":[76.523,1.024],"s69":[77.847,0.918],"s70":[79.065,0.718],"s71":[80.083,0.977],"s72":[81.36,0.917],"s73":[82.578,0.982],"s74":[83.859,1.007],"s75":[85.166,1.104],"s76":[86.57,1.221],"s77":[88.091,1.006],"s78":[89.396,0.879],"s79":[90.575,0.919],"s80":[91.794,0.549],"s81":[92.643,0.794],"s82":[93.737,1.233],"s83":[95.27,0.796],"s84":[96.366,0.794],"s85":[97.46,0.867],"s86":[98.628,0.841],"s87":[99.769,0.765],"s88":[100.834,0.923],"s89":[102.057,0.728],"s90":[103.085,0.746],"s91":[104.131,0.877],"s92":[105.308,0.902],"s93":[106.51,0.945],"s94":[107.755,0.88],"s95":[108.935,0.881],"s96":[110.116,0.875],"s97":[111.291,0.953],"s98":[112.544,0.8],"s99":[113.645,0.84],"s100":[114.785,0.856],"s101":[115.941,1.406],"s102":[117.647,1.336],"s103":[119.283,1.532],"s104":[121.116,1.362],"s105":[122.778,1.449],"s106":[124.527,1.572],"s107":[126.399,1.346],"s108":[128.045,1.337],"s109":[129.682,1.087],"s110":[131.069,1.313],"s111":[132.682,1.313],"s112":[134.295,1.278],"s113":[135.873,1.434],"s114":[137.607,1.648],"s115":[139.555,1.393],"s116":[141.248,1.358],"s117":[142.906,1.731],"s118":[144.936,1.952],"s119":[147.189,1.841],"s120":[149.329,1.464],"s121":[151.093,1.434],"s122":[152.827,1.749],"s123":[154.876,1.668],"s124":[156.844,1.506],"s125":[158.65,2.187],"s126":[161.137,1.613],"s127":[163.05,1.656],"s128":[165.006,1.533],"s129":[166.839,1.632],"s130":[168.771,1.178],"s131":[170.248,1.796],"s132":[172.344,1.553],"s133":[174.197,1.596],"s134":[176.093,1.444],"s135":[177.837,1.427],"s136":[179.564,1.57],"s137":[181.434,1.816],"s138":[183.551,1.504],"s139":[185.355,1.512],"s140":[187.167,1.418],"s141":[188.885,1.889],"s142":[191.075,1.749],"s143":[193.124,1.416],"s144":[194.84,1.476],"s145":[196.616,2.0],"s146":[198.916,1.737],"s147":[200.953,1.698],"s148":[202.951,1.519],"s149":[204.77,1.437],"s150":[206.507,1.27],"s151":[208.078,1.72],"s152":[210.097,1.604],"s153":[212.002,1.555],"s154":[213.856,1.761],"s155":[215.918,1.605],"s156":[217.823,1.942],"s157":[220.065,1.898],"s158":[222.263,1.519],"s159":[224.082,1.778],"s160":[226.161,1.209],"s161":[227.67,1.653],"s162":[229.623,1.339],"s163":[231.262,1.502],"s164":[233.064,1.427],"s165":[234.792,1.618],"s166":[236.71,1.836],"s167":[238.846,1.919],"s168":[241.065,1.823],"s169":[243.188,1.82],"s170":[245.308,1.545],"s171":[247.153,1.84],"s172":[249.293,1.697],"s173":[251.29,1.571],"s174":[253.161,1.912],"s175":[255.373,1.8],"s176":[257.473,1.896],"s177":[259.669,1.663],"s178":[261.632,1.595],"s179":[263.528,1.554],"s180":[265.381,1.814],"r2":[267.495,1.218],"r3":[269.013,1.298],"r4":[270.611,1.245],"r5":[272.156,1.25],"r6":[273.706,1.525],"r7":[275.531,1.139],"r8":[276.97,1.201],"r9":[278.471,1.237],"r10":[280.008,1.314],"r11":[281.622,1.61],"r12":[283.532,1.468],"r13":[285.3,1.795],"r14":[287.396,1.254],"r15":[288.95,1.636],"r16":[290.886,1.915],"r17":[293.101,1.671],"r18":[295.071,1.757],"r19":[297.129,1.499],"r20":[298.928,1.143],"r21":[300.371,1.356],"r22":[302.027,1.433],"r23":[303.76,1.465],"r24":[305.525,1.542],"r25":[307.367,1.719],"r26":[309.386,1.514],"r27":[311.2,1.559],"r28":[313.059,1.816],"r29":[315.175,1.442],"r30":[316.917,1.487],"r31":[318.704,1.626],"r32":[320.631,1.642],"r33":[322.573,1.68],"r34":[324.553,1.742],"r35":[326.595,2.248],"r36":[329.143,1.601],"r37":[331.044,1.448],"r38":[332.792,1.839],"r39":[334.93,1.417],"r40":[336.648,1.79],"r41":[338.737,1.696],"r42":[340.734,1.399],"r43":[342.433,1.719],"r44":[344.451,1.964],"r45":[346.715,1.468],"r46":[348.483,1.629],"r47":[350.413,1.616],"r48":[352.329,1.299],"r49":[353.928,1.444],"r50":[355.672,1.288],"r51":[357.26,1.665],"r52":[359.225,1.715],"r53":[361.24,1.832],"r54":[363.372,1.802],"r55":[365.474,1.834],"r56":[367.608,1.846],"r57":[369.754,1.36],"r58":[371.414,1.523],"r59":[373.237,1.45],"r60":[374.987,1.416],"r61":[376.704,1.754],"r62":[378.757,1.45],"r63":[380.507,1.63],"r64":[382.437,2.098],"r65":[384.835,1.749],"r66":[386.884,1.716],"r67":[388.9,2.132],"r68":[391.331,1.504],"r69":[393.136,1.492],"r70":[394.927,1.759],"r71":[396.987,1.6],"r72":[398.887,1.625],"r73":[400.811,1.769],"r74":[402.88,2.057],"r75":[405.237,1.756],"r76":[407.293,1.656],"r77":[409.249,1.765],"r78":[411.314,1.432],"r79":[413.046,1.775],"r80":[415.121,1.466],"r81":[416.886,1.491],"r82":[418.678,1.634],"r83":[420.611,1.44],"r84":[422.351,1.6],"r85":[424.251,1.537],"r86":[426.088,1.842],"r87":[428.231,1.663],"r88":[430.193,1.909],"r89":[432.402,1.837],"r90":[434.539,1.259],"r91":[436.099,1.487],"r92":[437.885,1.755],"r93":[439.94,1.812],"r94":[442.053,1.61],"r95":[443.963,1.734],"r96":[445.997,1.558],"r97":[447.855,1.884],"r98":[450.039,2.028],"r99":[452.367,1.797],"r100":[454.465,1.216],"r101":[455.981,1.812],"r102":[458.092,2.481],"r103":[460.873,1.842],"r104":[463.016,2.053],"r105":[465.369,2.291],"r106":[467.959,1.901],"r107":[470.161,2.07],"r108":[472.531,2.185],"r109":[475.016,1.985],"r110":[477.301,1.875],"r111":[479.476,2.32],"r112":[482.096,2.088],"r113":[484.484,2.128],"r114":[486.911,2.066],"r115":[489.277,2.4],"r116":[491.977,2.743],"r117":[495.02,2.429],"r118":[497.749,2.436],"r119":[500.485,2.291],"r120":[503.076,2.344],"r121":[505.72,2.317],"r122":[508.337,1.961],"r123":[510.598,2.877],"r124":[513.775,2.652],"r125":[516.726,2.205],"r126":[519.232,2.557],"r127":[522.089,2.656],"r128":[525.045,1.991],"r129":[527.335,2.409],"r130":[530.045,1.851],"r131":[532.196,2.368],"r132":[534.863,2.178],"r133":[537.341,2.269],"r134":[539.91,2.131],"r135":[542.341,1.904],"r136":[544.545,2.438],"r137":[547.282,2.44],"r138":[550.022,2.079],"r139":[552.402,2.455],"r140":[555.157,2.207],"r141":[557.664,2.033],"r142":[559.997,2.028],"r143":[562.325,2.713],"r144":[565.338,2.16],"r145":[567.799,1.805],"r146":[569.904,2.544],"r147":[572.747,2.557],"r148":[575.604,2.075],"r149":[577.98,2.398],"r150":[580.677,2.372],"r151":[583.349,2.288],"r152":[585.937,2.361],"r153":[588.598,2.345],"r154":[591.243,2.451],"r155":[593.995,2.544],"r156":[596.839,2.554],"r157":[599.693,2.237],"r158":[602.23,2.515],"r159":[605.046,2.449],"r160":[607.795,2.002],"r161":[610.097,2.306],"r162":[612.703,2.332],"r163":[615.335,2.721],"r164":[618.356,2.659],"r165":[621.315,2.24],"r166":[623.855,2.196],"r167":[626.351,2.692],"r168":[629.342,2.149],"r169":[631.791,2.051],"r170":[634.142,2.219],"leg":[636.66,1.636],"match":[638.597,1.749],"bust":[640.646,0.848],"boss":[645.241,1.165],"bosshit":[646.706,1.372],"bossrage":[648.378,1.333],"bosswin":[650.01,2.146],"bosslose":[652.456,1.896]},ac:null,buf:null,loading:null,srcs:[],wart:null,
  load(){if(this.buf||this.loading||this.failed||location.protocol==='file:')return this.loading;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;if(!this.ac){this.ac=new A({latencyHint:'playback'}); // grosser Puffer: Kamera und Animationen bringen den Ton nicht ins Stocken
      this.ac.onstatechange=()=>{if(this.ac.state!=='running')this.drop()}} // Ton weg (Anruf, App im Hintergrund): Rest nicht später nachholen
    this.loading=fetch('voice/caller-en.mp3?v=81').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>this.ac.decodeAudioData(b,ok,no))).then(b=>{this.buf=b;return b}).catch(()=>{this.loading=null;this.failed=true;return null});return this.loading},
  unlock(){if((cfg.caller||'en')!=='en')return;this.load();if(this.ac&&this.ac.state!=='running')this.ac.resume().catch(()=>{})},
  drop(){for(const s of this.srcs)try{s.sn.stop()}catch(e){}this.srcs=[]},
  stop(){this.wart=null;this.drop();this.sq=[];this.su=null;clearTimeout(this.st);if(window.speechSynthesis)speechSynthesis.cancel()},
  play(keys){if((cfg.caller||'en')!=='en')return false;keys=keys.filter(k=>this.idx[k]);if(!keys.length)return false;if(!this.buf){this.load();return false}
    if(this.su)return false; // die Gerätestimme spricht noch, sie übernimmt auch diese Ansage
    if(this.ac.state==='running'){this.wart=null;return this.plan(keys)}
    const w=this.wart={keys,t:Date.now()};this.ac.resume().then(()=>{if(this.wart!==w)return;this.wart=null;if(Date.now()-w.t<1500)this.plan(keys)}).catch(()=>{});return true},
  plan(keys){try{const now=this.ac.currentTime;let t=now+.05;
      this.srcs=this.srcs.filter(s=>{if(s.t<=now+.05){if(s.e>now)t=Math.max(t,s.e+.15);return s.e>now}s.sn.stop();return false});
      for(const k of keys){const[o,d]=this.idx[k],sn=this.ac.createBufferSource();sn.buffer=this.buf;sn.connect(this.ac.destination);sn.start(t,o,d);this.srcs.push({sn,t,e:t+d});t+=d+.15}return true}catch(e){return false}},
  turn(pi){const lang=cfg.caller||'en';if(lang==='off')return;const p=G.P[pi],mode=G.cfg.mode,de=lang==='de';
    if(isBoss()&&G.legOver!=null){this.call(G.boss.win?'bosswin':'bosslose');return}
    if(G.legOver!=null){const w=G.P[G.legOver];if(!de&&this.play([G.over?'match':'leg']))return;
      this.say(de?(G.over?`Spiel, Satz und Sieg: ${w.name}!`:`Leg für ${w.name}!`):(G.over?'Game shot, and the match!':'Game shot, and the leg!'));return}
    if(!p.last)return;const bust=p.last.darts.some(d=>d.bust),sc=p.last.score,scoring=mode==='x01'||mode==='chaos'||SCORE_MODES.includes(mode);
    const nx=G.P[G.cur],req=mode==='x01'&&nx&&nx.rem<=170&&nx.rem>1&&nx.inn&&checkout(nx.rem,3,G.cfg.out)?nx.rem:0;
    const keys=[];if(scoring){if(bust||sc===0)keys.push('s0');else if(sc>0&&sc<=180)keys.push('s'+sc)}if(req)keys.push('r'+req);if(isBoss()){if(G.boss.rn)keys.push('bossrage');if(G.cur===G.starter&&G.boss.ev==='hit')keys.push('bosshit')}
    if(!de&&keys.length){setTimeout(()=>{this.play(keys)||this.fallback(keys)},300);return}
    let t='';if(scoring){t=bust||!sc?(de?'Kein Score':'No score'):de?(sc===180?'Hundertachtzig!':sc>=100?`${sc}!`:String(sc)):this.en(Math.abs(sc));if(sc<0&&!bust){const pm=mode==='chaos'?'plus':'minus';t=`${pm} ${de?-sc:this.en(-sc)}`}}
    const T=[t,...keys.filter(k=>this.txt[k]).map(k=>this.txt[k][de?1:0]),req?(de?`Du brauchst ${req}.`:`You require ${this.en(req)}.`):''];setTimeout(()=>this.say(...T),350)},
  // Ansagen ohne Zahl: [englisch, deutsch]
  txt:{boss:['Here comes the boss!','Der Boss kommt!'],bosshit:['The boss strikes back!','Der Boss schlägt zurück!'],bossrage:['The boss is furious!','Der Boss ist wütend!'],bosswin:['The boss is down! What a victory!','Der Boss ist besiegt!'],bosslose:['Game over! The boss wins!','Vorbei! Der Boss gewinnt!']},
  call(k){const l=cfg.caller||'en';if(l==='off'||link.disp)return;setTimeout(()=>{if(l==='de'||!this.play([k]))this.say(this.txt[k][l==='de'?1:0])},200)},
  fallback(keys){this.say(...keys.map(k=>this.txt[k]?this.txt[k][0]:k==='s0'?'No score':k[0]==='s'?this.en(+k.slice(1)):'You require '+this.en(+k.slice(1))))}};
if(window.speechSynthesis)speechSynthesis.onvoiceschanged=()=>{};
const setCaller=c=>{cfg.caller=c;saveCfg();swUI();caller.stop();if(cfg.caller==='en'){caller.unlock();(caller.loading||Promise.resolve()).then(()=>{caller.play(['s180'])||caller.say('One hundred and eighty!')})}else if(cfg.caller==='de')caller.say('Hundertachtzig!')};$('#callerSel').onchange=e=>setCaller(e.target.value);
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>caller.unlock(),{passive:true}));
// Einblendung ab 120 Punkten: Lob mit Name, darunter was die Aufnahme bringt
const highLob=(sc,n)=>`${sc>=180?'Maximum':sc>=140?'Sehr stark':'Stark'}, ${n}!`;
function highInfo(p){const m=G.cfg.mode;
  if(m==='x01')return p.rem<=170&&checkout(p.rem,3,G.cfg.out)?`Noch ${p.rem}: Finish möglich!`:`Noch ${p.rem} Punkte`;
  if(m==='elim')return `Noch ${G.cfg.etarget-p.sc} bis ${G.cfg.etarget}`;
  if(m==='boss')return `${BOSSE[G.boss.lv].n} hat noch ${G.boss.hp} Leben`;
  if(m==='chaos')return `Noch ${p.rem} Punkte`;
  return `Jetzt ${p.sc} Punkte`}
function celebCheck(pi){const p=G.P[pi];
  if(G.legOver!=null){if(isBoss()){if(G.boss.win)setTimeout(()=>celebrate('win','Sieg!',`${BOSSE[G.boss.lv].n} ist besiegt!`),250);return}
    const w=G.P[G.legOver],t=G.over&&G.cfg.kar&&G.cfg.kar.i===GEGNER.length-1&&!isKar(w.id)?'ist Weltmeister!':G.over?'gewinnt das Spiel!':'gewinnt das Leg!';setTimeout(()=>celebrate('win',w.name,t),250);return}
  const sc=p.last&&typeof p.last.score==='number'&&!p.last.darts.some(d=>d.bust)?p.last.score:0;
  if(sc>=120&&(['x01','chaos'].includes(G.cfg.mode)||SCORE_MODES.includes(G.cfg.mode))){const a=[sc>=180?'max':'high',String(sc),highLob(sc,p.name),highInfo(p)];setTimeout(()=>celebrate(...a),1400)}}
function celebrate(kind,big,sub,info=''){const o=$('#celeb');if(!o)return;const scr=document.body.dataset.scr;if(scr!=='game'&&!(scr==='tour'&&kind==='win'))return;fxHide();clearTimeout(celT);cancelAnimationFrame(celRaf);
  o.className='c-'+kind;o.querySelector('.cico').textContent=kind==='win'?'🏆':kind==='max'?'🔥':'🎯';
  o.querySelector('.cbig').textContent=big;o.querySelector('.csub').textContent=sub;o.querySelector('.cinf').textContent=info;
  const cv=$('#confetti'),x=cv.getContext('2d'),W0=cv.width=innerWidth,H0=cv.height=innerHeight;
  const red=matchMedia('(prefers-reduced-motion: reduce)').matches,N=red?0:kind==='win'?220:kind==='max'?180:110;
  const C=['#e63946','#f5c542','#ffffff','#2ecc71','#4dabf7'],P=[...Array(N)].map(()=>({x:W0/2+(Math.random()-.5)*W0*.3,y:H0*.45,vx:(Math.random()-.5)*16,vy:-Math.random()*16-6,r:Math.random()*6+4,a:Math.random()*6,va:(Math.random()-.5)*.3,c:C[(Math.random()*C.length)|0]}));
  const t0=performance.now(),dur=kind==='win'?4200:3000;
  const step=now=>{x.clearRect(0,0,W0,H0);for(const q of P){q.vy+=.38;q.vx*=.99;q.x+=q.vx;q.y+=q.vy;q.a+=q.va;x.save();x.translate(q.x,q.y);x.rotate(q.a);x.fillStyle=q.c;x.fillRect(-q.r/2,-q.r/4,q.r,q.r/2);x.restore()}
    if(now-t0<dur)celRaf=requestAnimationFrame(step)};celRaf=requestAnimationFrame(step);
  celT=setTimeout(()=>{o.classList.add('out');celT=setTimeout(()=>{o.className='hide';cancelAnimationFrame(celRaf)},350)},dur)}
$('#celeb').onclick=()=>{clearTimeout(celT);cancelAnimationFrame(celRaf);$('#celeb').className='hide'};
/* ---------- Busse alarm (dart in the wall) + Philips Hue police light ---------- */
let bT=0;
function siren(sec){if(cfg.siren===false)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const ac=new A(),o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';g.gain.value=.06;o.connect(g).connect(ac.destination);
  const t=ac.currentTime;for(let i=0;i<sec*2;i++){o.frequency.setValueAtTime(i%2?650:950,t+i*.5)}g.gain.setValueAtTime(.06,t+sec-.2);g.gain.linearRampToValueAtTime(0,t+sec);o.start(t);o.stop(t+sec);o.onended=()=>ac.close()}catch(e){}}
const FINE_L={wall:'Dart in der Wand',floor:'Dart am Boden'},FL={...FINE_L,bust10:'Bust unter 10 Rest',bull:'Bull-Finish verpasst'};
const fcfg=()=>({cur:'CHF',wall:5,floor:2,...(cfg.fine&&cfg.fine.v2?cfg.fine:{cur:(cfg.fine||{}).cur||'CHF'})});
const money=v=>`${fcfg().cur} ${(+v).toFixed(2)}`;
function fineAdd(id,k){if(!G||noTrack(id))return;const a=+fcfg()[k]||0;if(a<=0)return;G.fines=G.fines||[];G.fines.push({t:Date.now(),id,k,a})}
function fineFlush(){recC=null;if(!G||!G.fines||!G.fines.length)return;const K=kasseGet();K.b.push(...G.fines);piNet.op('kasse',{k:{b:G.fines,p:[]}});G.fines=[];store.set('kasse',K)}
// eine Busse löschen, auch auf dem Pi. Bezahltes bleibt in der Kasse und zählt für die nächste Busse
function bussDel(k){const S={kasse:kasseGet()},t=Date.now();PiSync.delBusse(S,k,t);store.set('kasse',S.kasse);recC=null;piNet.op('delbusse',{k,t})}
let kaN=25;
function renderKasse(){const K=kasseGet(),f=fcfg(),hu=users.filter(u=>!isBot(u.id));
  const row=u=>{const b=K.b.filter(x=>x.id===u.id),pd=K.p.filter(x=>x.id===u.id).reduce((q,x)=>q+x.a,0),sum=b.reduce((q,x)=>q+x.a,0),open=Math.max(0,sum-pd),w=b.filter(x=>x.k==='wall').length,fl=b.filter(x=>x.k==='floor').length;return{u,sum,pd,open,w,fl,n:b.length}};
  const R2=hu.map(row).sort((a,b)=>b.open-a.open),paid=K.p.reduce((q,x)=>q+x.a,0),open=R2.reduce((q,r)=>q+r.open,0);
  $('#kaBox').innerHTML=`<div class="kpis" style="margin-bottom:12px"><div class="kpi"><span>In der Kasse</span><b style="color:var(--green)">${money(paid)}</b></div><div class="kpi"><span>Noch offen</span><b style="color:#ff6b6b">${money(open)}</b></div><div class="kpi"><span>Bussen total</span><b>${K.b.length}</b></div></div>
    <div class="glist">${R2.map(r=>`<div class="gi"><span class="res ${r.open>0?'l':'w'}">${r.open>0?money(r.open):r.n?'bezahlt':'sauber'}</span><div><b>${esc(r.u.name)}</b><br><small>${r.n} Busse${r.n===1?'':'n'} · ${r.w}× Wand · ${r.fl}× Boden · bezahlt ${money(r.pd)}</small></div>${r.open>0?`<button class="pri" data-pay="${r.u.id}" data-open="${r.open.toFixed(2)}">Bezahlen</button>`:'<span></span>'}</div>`).join('')||'<p class="mute">Noch keine Spieler.</p>'}</div>
    <details style="margin-top:12px"><summary>Bussen-Regeln (0 = aus)</summary><div class="kset">${Object.entries(FINE_L).map(([k,l])=>`<label>${l}<input type="number" min="0" step="0.5" data-fine="${k}" value="${f[k]}"></label>`).join('')}<label>Währung<input data-fine="cur" value="${esc(f.cur)}" maxlength="5"></label></div></details>
    <h3 style="margin-top:16px">Letzte Buchungen</h3><div class="glist">${[...K.b.map(x=>({...x,pay:0})),...K.p.map(x=>({...x,pay:1}))].sort((a,b)=>b.t-a.t).slice(0,kaN).map(x=>`<div class="gi gk"><span class="res ${x.pay?'w':'l'}">${x.pay?'+':'−'} ${money(x.a)}</span><div>${esc(uname(x.id))}<br><small>${x.pay?'Bezahlt':FL[x.k]||x.k} · ${when(x.t)}</small></div>${x.pay?'<span></span>':`<button data-bdel="${esc(PiSync.kkey(x))}" aria-label="Busse von ${esc(uname(x.id))} vom ${when(x.t)} löschen" title="Busse löschen">🗑</button>`}</div>`).join('')+(K.b.length+K.p.length>kaN?`<button id="kaMore">Ältere Buchungen anzeigen (${K.b.length+K.p.length-kaN})</button>`:'')||'<p class="mute">Noch keine Bussen. Jeder Wand-Treffer kostet '+money(f.wall)+'.</p>'}</div>`}
/* Das Blaulicht erscheint nur auf dem Fernseher und auf zuschauenden Geräten. Das Spielgerät schickt es mit dem Spielstand hinaus (link.alarm)
   und macht selbst nur Sirene und Hue-Lampen. n = Zahl der Darts nach diesem Wurf, damit ein verpasster Alarm nicht viel später nachkommt. */
const wurfZahl=()=>G?G.P.reduce((a,p)=>a+(p.st&&p.st.darts||0),0):0;
function alarmTon(k){const ms=k==='miss';siren(ms?2:4);hue.police(ms?3:5)}
function alarmLos(name,k){const geld=+fcfg()[k]>0?` · +${money(fcfg()[k])} in die Kasse`:'';
  link.alarm={id:uid(),k,n:wurfZahl()+1,t:k==='miss'?(name?`${name}: `:'')+'Dartscheibe verfehlt':(k==='floor'?(name?`${name}: `:'')+'Pfeil am Boden':name?`${name} hat die Wand getroffen`:'Dart in der Wand')+geld};
  setTimeout(()=>alarmTon(k),50)}
function busse(al){const o=$('#busse'),ms=al.k==='miss';fxHide();clearTimeout(bT);
  o.querySelector('.btxt').textContent=ms?'VERFEHLT!':'BUSSE!';o.querySelector('.bsub').textContent=al.t;
  o.className=ms?'bmiss':'';bT=setTimeout(()=>{o.classList.add('out');bT=setTimeout(()=>o.className='hide',300)},ms?2600:4200)}
$('#busse').onclick=()=>{clearTimeout(bT);$('#busse').className='hide'};
const hue={c:store.get('hue',{ip:'',user:'',lights:[]}),
  save(){store.set('hue',this.c)},
  async req(path,method='GET',body){const r=await fetch(`http://${this.c.ip}/api${path}`,{method,body:body?JSON.stringify(body):undefined,targetAddressSpace:'local',cache:'no-store'});return r.json()},
  async find(){try{const r=await fetch('https://discovery.meethue.com/');const j=await r.json();return j&&j[0]&&j[0].internalipaddress||''}catch(e){return ''}},
  async pair(){const j=await this.req('','POST',{devicetype:'wg169#dartapp'});const x=j&&j[0];if(x&&x.success){this.c.user=x.success.username;this.save();return 'ok'}return x&&x.error?x.error.type===101?'link':x.error.description:'?'},
  async lights(){const j=await this.req(`/${this.c.user}/lights`);if(!j||Array.isArray(j))throw new Error('Zugriff verweigert');return Object.entries(j).map(([id,l])=>({id,name:l.name,col:!!(l.state&&('hue' in l.state||'xy' in l.state))}))},
  busy:false,
  async police(sec){if(cfg.hueOn===false||this.busy||!this.c.ip||!this.c.user||!this.c.lights.length)return;this.busy=true;const L=this.c.lights,api=(id,b)=>this.req(`/${this.c.user}/lights/${id}/state`,'PUT',b).catch(()=>{});
    try{const old={};for(const id of L){try{const j=await this.req(`/${this.c.user}/lights/${id}`);old[id]=j.state}catch(e){}}
      const RED={on:true,bri:254,hue:0,sat:254,transitiontime:0},BLUE={on:true,bri:254,hue:46920,sat:254,transitiontime:0};
      const n=Math.round(sec*1000/450);for(let k=0;k<n;k++){await Promise.all(L.map((id,i)=>api(id,(i+k)%2?BLUE:RED)));await new Promise(r=>setTimeout(r,450))}
      for(const id of L){const s=old[id];if(!s)continue;const b={on:s.on,transitiontime:4};if(s.on){b.bri=s.bri;if(s.colormode==='xy'&&s.xy)b.xy=s.xy;else if(s.colormode==='ct'&&s.ct)b.ct=s.ct;else if(s.hue!=null){b.hue=s.hue;b.sat=s.sat}}await api(id,b)}}
    finally{this.busy=false}},
  ui(msg){const c=this.c;modal(`<h3>💡 Philips Hue: Polizeilicht bei Busse</h3>
    <p class="mute" style="font-size:14px">Funktioniert mit der Hue Bridge im selben WLAN. Chrome fragt beim ersten Mal, ob die Seite auf Geräte im lokalen Netzwerk zugreifen darf: „Zulassen“ drücken.</p>
    <div class="pl"><input id="hueIp" placeholder="IP der Bridge, z. B. 192.168.1.20" value="${esc(c.ip)}" aria-label="IP-Adresse der Hue Bridge"><button data-act="hueFind">Suchen</button></div>
    ${c.user?`<p style="color:var(--green);font-weight:600">✓ Gekoppelt</p><div id="hueL" class="mute">Lampen werden geladen …</div>`:`<p style="font-size:14px">Zum Koppeln den runden Knopf oben auf der Bridge drücken und danach innerhalb von 30 Sekunden „Koppeln“ antippen.</p><button class="pri" data-act="huePair">Koppeln</button>`}
    ${msg?`<p style="color:var(--red);font-weight:600">${esc(msg)}</p>`:''}
    <div class="row">${c.user?'<button class="pri" data-act="hueTest">🚨 Testen</button><button data-act="hueReset">Entkoppeln</button>':''}<button data-act="close">Schließen</button></div>`);
    $('#hueIp').onchange=e=>{this.c.ip=e.target.value.trim();this.save()};
    if(c.user)this.lights().then(ls=>{const e=$('#hueL');if(!e)return;e.classList.remove('mute');e.innerHTML=`<div class="lab">Lampen für das Polizeilicht</div>`+ls.map(l=>`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-hl="${esc(l.id)}" ${c.lights.includes(l.id)?'checked':''} style="width:22px;min-height:22px" ${l.col?'':'disabled'}> ${esc(l.name)}${l.col?'':' <small class="mute">(keine Farbe)</small>'}</label>`).join('');
      $$('[data-hl]').forEach(x=>x.onchange=()=>{this.c.lights=$$('[data-hl]').filter(y=>y.checked).map(y=>y.dataset.hl);this.save()})}).catch(err=>{const e=$('#hueL');if(e)e.innerHTML=`<span class="red">Bridge nicht erreichbar (${esc(err.message||err)}). IP prüfen und den Zugriff auf das lokale Netzwerk erlauben.</span>`})}};
$('#hueBtn').onclick=()=>{hue.ui()};
$('#ringSel').value=String(cfg.ringR||32);$('#ringSel').onchange=e=>{cfg.ringR=+e.target.value;saveCfg();if(cam.Hi)cam.setH()};
function fxShow(){if(document.body.classList.contains('phone')||!G||G.cfg.mode!=='x01')return;const H=hitDarts();if(!H||!H.darts.length||$('#game').classList.contains('hide'))return;const o=$('#hitFx');if(!o)return;
  if(link.disp){o.classList.remove('mini');o.style.cssText=''}else{const mb=$('#miniB');if(!mb||!mb.offsetParent)return;const r=mb.getBoundingClientRect();if(r.width<80||r.height<80)return;
    o.classList.add('mini');o.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--fxs:${Math.min(r.width,r.height-30)}px`}
  clearTimeout(fxT);cancelAnimationFrame(fxRaf);
  const k=H.darts.length-1,d=H.darts[k];let g='';
  H.darts.forEach((dd,i)=>{const[x,y]=dartPos(dd,i),X=x.toFixed(1),Y=(-y).toFixed(1),nw=i===k;
    g+=`<g transform="translate(${X} ${Y})">${nw?'<circle class="dhit" r="9" fill="none" stroke="#fff" stroke-width="2.5" style="animation-delay:.45s"/>':''}<g class="${nw?'dfly':''}">${dartSVG(i)}</g></g>`});
  const[tx,ty]=dartPos(d,k);
  o.innerHTML=`<div class="fxb"><div class="fxname">${esc(H.p.name)} · Dart ${k+1}</div>${boardSVG('fxb').replace('<g id="fxbM"></g>',`<g id="fxbM">${g}</g>`)}<div class="fxlbl">${lbl(d)}${d.n?` <small>${val(d)}</small>`:''}</div></div>`;
  o.classList.remove('hide','out');const sv=$('#fxb');
  const Z=d.n===0?260:150,cx=Math.max(-225+Z/2,Math.min(225-Z/2,tx+20)),cy=Math.max(-225+Z/2,Math.min(225-Z/2,-ty-18));
  const t0=performance.now(),ease=t=>1-Math.pow(1-t,3),Z0=Z*1.18; // start zoomed in on the dart, slow TV push-in
  const step=now=>{const t=Math.min(1,Math.max(0,(now-t0)/1400)),e=ease(t),s=Z0+(Z-Z0)*e,x=cx-s/2,y=cy-s/2;
    sv.setAttribute('viewBox',`${x.toFixed(1)} ${y.toFixed(1)} ${s.toFixed(1)} ${s.toFixed(1)}`);if(t<1)fxRaf=requestAnimationFrame(step)};
  step(t0);fxT=setTimeout(fxHide,2900)}
$('#hitFx').onclick=fxHide;
