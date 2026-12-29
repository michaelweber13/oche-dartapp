/* Abzeichen: werden aus den gespeicherten Spielen berechnet. So gelten sie auch rückwirkend, stimmen auf allen Geräten
   überein und verschwinden wieder, wenn ein falsch gezähltes Spiel gelöscht wird. */
const ABZ_ST=['Bronze','Silber','Gold'];
// z = Schwellen für Bronze, Silber, Gold; ab = weniger ist besser; f liefert den Wert eines Spiels, s zählt zusammen statt den Bestwert zu nehmen
const x501=g=>g.mode==='x01'&&+g.start===501;
const ABZ=[
  {k:'max',i:'💯',n:'180er',z:[1,5,25],s:1,f:(g,p)=>p.s180||0,t:v=>`${v}× 180 geworfen`},
  {k:'fin',i:'🎯',n:'Hohes Finish',z:[60,100,140],f:(g,p)=>p.hiCo||0,t:v=>`Finish mit ${v}`},
  {k:'fish',i:'🐟',n:'170er-Finish',z:[170],f:(g,p)=>p.hiCo||0,t:()=>'Das höchste Finish: 170'},
  {k:'ton',i:'🔥',n:'140er',z:[1,10,50],s:1,f:(g,p)=>p.s140||0,t:v=>`${v}× 140 oder mehr`},
  {k:'avg',i:'📈',n:'Starker Schnitt',z:[40,55,70],f:(g,p)=>g.mode==='x01'&&p.darts>=9&&p.avg||0,t:v=>`Ø ${v} in einem X01-Spiel`},
  {k:'leg',i:'⚡',n:'Schnelles Leg',z:[30,21,15],ab:1,f:(g,p)=>x501(g)&&p.bl||0,t:v=>`501 in höchstens ${v} Darts`},
  {k:'nine',i:'👑',n:'Neun-Darter',z:[9],ab:1,f:(g,p)=>x501(g)&&p.bl||0,t:()=>'501 mit neun Darts'},
  {k:'mpr',i:'🦗',n:'Cricket-Könner',z:[1.5,2.5,3.5],f:(g,p)=>g.mode==='cricket'&&p.darts>=9&&p.mpr||0,t:v=>`${String(v).replace('.',',')} Marks pro Runde`},
  {k:'bob',i:'🛡️',n:"Bob's 27",z:[50,200,500],f:(g,p)=>g.mode==='bobs'&&p.best||0,t:v=>`${v} Punkte erreicht`},
  {k:'win',i:'🏆',n:'Siege',z:[5,25,100],s:1,team:1,f:(g,p)=>g.pl.length>1&&g.win===p.id?1:0,t:v=>`${v} Siege gegen andere`},
  {k:'run',i:'🚀',n:'Siegesserie',z:[3,5,10],team:1,r:1,f:(g,p)=>g.pl.length>1&&!g.boss?g.win===p.id?1:0:null,t:v=>`${v} Siege in Folge`},
  {k:'all',i:'🎲',n:'Allrounder',z:[3,6,9],team:1,m:1,f:(g,p)=>g.pl.length>1&&g.win===p.id?1:0,t:v=>`In ${v} Spielmodi gewonnen`},
  {k:'kar',i:'🎤',n:'Karriere',z:[3,9,18],f:(g,p)=>g.kar&&g.kar.s?g.kar.i+1:0,t:v=>v>=GEGNER.length?'Weltmeister':`${LIGEN[v/3-1].n} geschafft`},
  {k:'dau',i:'🎖️',n:'Stammgast',z:[10,100,500],s:1,team:1,f:()=>1,t:v=>`${v} Spiele gespielt`}];
/* Liste je Spieler: {k, i, n, st: erreichte Stufe 0 bis 3, wert, ziel: nächste Schwelle, t: Zeit der letzten Stufe} */
function abzCalc(id,L){const G2=L.filter(g=>g&&Array.isArray(g.pl)&&inG(g,id)).sort((a,b)=>a.t-b.t);
  return ABZ.map(A=>{let v=0,lauf0=0,st=0,t=0;const ms=new Set();
    for(const g of G2){const p=inG(g,id);if(p.members&&!A.team)continue;const x=A.f(g,p);
      if(A.r){if(x==null)continue;lauf0=x?lauf0+1:0;v=Math.max(v,lauf0)}
      else if(A.m){if(x)ms.add(g.mode);v=ms.size}
      else if(A.s)v+=x;
      else if(A.ab){if(x&&(!v||x<v))v=x}
      else v=Math.max(v,x);
      while(st<A.z.length&&v&&(A.ab?v<=A.z[st]:v>=A.z[st])){st++;t=g.t}}
    return{k:A.k,i:A.i,n:A.n,st,max:A.z.length,wert:v,ziel:A.z[st],t,A}})}
const abzStufe=x=>x.max===1?'Gold':ABZ_ST[x.st-1],abzText=(x,st=x.st)=>x.A.t(x.A.z[st-1]);
// neue Stufen durch das Spiel ganz oben im Verlauf
function abzNeu(ids){const L=gamesLog(),o=[];for(const id of ids){if(noTrack(id))continue;const a=abzCalc(id,L.slice(1));abzCalc(id,L).forEach((x,i)=>{if(x.st>a[i].st)o.push({n:uname0(id),i:x.i,a:x.n,s:abzStufe(x),c:x.max===1?3:x.st,t:abzText(x)})})}return o}
const abzNeuHTML=A=>A&&A.length?`<div class="abzneu"><b>Neue Abzeichen</b>${A.map(x=>`<div class="s${x.c}"><i>${x.i}</i><span><b>${esc(x.n)}: ${esc(x.a)}</b><small>${esc(x.t)} · ${x.s}</small></span></div>`).join('')}</div>`:'';
function abzHTML(id){const X=abzCalc(id,gamesLog()),n=X.reduce((q,x)=>q+x.st,0),all=X.reduce((q,x)=>q+x.max,0),f=v=>String(+(+v).toFixed(2)).replace('.',',');
  return `<h3 style="margin:16px 0 8px">Abzeichen <small class="mute">${n} von ${all}</small></h3><div class="abz">${X.map(x=>{const c=x.st?(x.max===1?3:x.st):0;
    return `<div class="s${c}"><i>${x.i}</i><span><b>${esc(x.n)}</b><small>${x.st?`${abzStufe(x)}: ${esc(abzText(x))}`:'Noch offen'}</small>${x.ziel!=null?`<small class="nx">${x.max===1?'':ABZ_ST[x.st]+': '}${esc(x.A.t(x.A.z[x.st]))}${x.wert?` (bisher ${f(x.wert)})`:''}</small>`:''}</span></div>`}).join('')}</div>`}
