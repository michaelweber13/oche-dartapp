/* Abgleich-Regeln für Handy/Laptop (Browser) und Pi (Node): beide Seiten benutzen genau diese Datei.
   Geräte schicken einzelne Buchungen (ops), der Pi bucht jede genau einmal. So zählt nichts doppelt und nichts geht verloren. */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.PiSync=f()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const empty=()=>({users:[],games:[],hist:[],heat:{},dbl:{},kasse:{b:[],p:[]},stats:{},alias:{},del:{},gdel:{},heat0:0});
const lc=s=>String(s||'').trim().toLowerCase();
const gkey=g=>g.t+'|'+g.mode,kkey=x=>x.t+'|'+x.id+'|'+(x.k||'')+'|'+x.a;
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},arr=a=>Array.isArray(a)?a:[];
// alte Spieler-Ids durch die gemeinsame ersetzen (gleicher Name = gleiche Person)
function remap(x,alias){const ks=Object.keys(alias||{}).filter(k=>k.length>=4&&/^[a-z0-9]+$/i.test(k));if(!ks.length)return x;let t=JSON.stringify(x);if(t===undefined)return x;
  const re=new RegExp('(^|[^a-zA-Z0-9])('+ks.join('|')+')(?![a-zA-Z0-9])','g');const u=t.replace(re,(m,a,k)=>a+alias[k]).replace(re,(m,a,k)=>a+alias[k]);return u===t?x:JSON.parse(u)}
function addUser(S,u,force){if(!u||!u.id||!u.name)return;if(S.del[u.id]){if(!force)return;delete S.del[u.id]}
  const me=S.users.find(x=>x.id===u.id);if(me){if(force!==2){if(!me.fav&&u.fav)me.fav=u.fav}return}
  const same=S.users.find(x=>lc(x.name)===lc(u.name));if(same){S.alias[u.id]=same.id;if(!same.fav&&u.fav)same.fav=u.fav;return}
  S.users.push({...u})}
/* Ein einzelnes Spiel löschen. Heatmap und Doppelquote sind Summen: abziehen geht nur, wenn das Spiel seinen Anteil gespeichert hat (h, d, k; ab v49).
   gdel merkt sich gelöschte Spiele, damit der Abgleich mit anderen Geräten sie nicht zurückbringt. */
function delGame(S,k,t){(S.gdel=obj(S.gdel))[k]=t||1;const i=arr(S.games).findIndex(g=>g&&gkey(g)===k);if(i<0)return null;const g=S.games.splice(i,1)[0];
  if(!(g.t<S.heat0))for(const[id,s]of Object.entries(obj(g.h))){const o=obj(S.heat)[id];if(!o||!o.s)continue;for(const[f,c]of Object.entries(obj(s))){const v=(o.s[f]||0)-c;if(v>0)o.s[f]=v;else delete o.s[f]}
    if(g.k)o.pts=arr(o.pts).filter(p=>p[2]!==g.k);o.n=Object.values(o.s).reduce((q,v)=>q+v,0);if(!o.n)delete S.heat[id]}
  for(const[id,D]of Object.entries(obj(g.d))){const o=obj(S.dbl)[id];if(!o)continue;for(const[f,v]of Object.entries(obj(D))){if(!o[f]||!Array.isArray(v))continue;const a=o[f][0]-v[0];if(a>0)o[f]=[a,Math.max(0,o[f][1]-v[1])];else delete o[f]}if(!Object.keys(o).length)delete S.dbl[id]}
  for(const p of arr(g.pl))for(const id of p.members||[p.id]){const s=obj(S.stats)[id];if(!s)continue;const w=(g.boss?g.boss.w:g.win===p.id)?1:0,m=obj(s.modes)[g.mode];s.games=Math.max(0,(s.games||0)-1);s.wins=Math.max(0,(s.wins||0)-w);if(m){m.g=Math.max(0,m.g-1);m.w=Math.max(0,m.w-w)}}
  const wn=(arr(g.pl).find(p=>p.id===g.win)||{}).n;S.hist=arr(S.hist).filter(h=>!(h&&Math.abs(h.t-g.t)<3000&&h.win===wn));return g}
function addGames(S,L,force){const have=new Set(S.games.map(gkey));let n=0;for(const g of arr(L)){if(!g||!g.t||!Array.isArray(g.pl)||have.has(gkey(g)))continue;if(S.gdel[gkey(g)]){if(!force)continue;delete S.gdel[gkey(g)]}have.add(gkey(g));S.games.push(g);n++}if(n)S.games.sort((a,b)=>b.t-a.t);return n}
/* Eine einzelne Busse löschen. kasse.del merkt sie sich, damit der Abgleich sie nicht zurückbringt. Zahlungen bleiben. */
function delBusse(S,k,t){const K=S.kasse=obj(S.kasse);(K.del=obj(K.del))[k]=t||1;const n=arr(K.b).length;K.b=arr(K.b).filter(x=>kkey(x)!==k);return K.b.length<n}
function addKasse(S,K,force){K=obj(K);const del=obj(S.kasse.del);for(const k of['b','p']){const have=new Set(S.kasse[k].map(kkey));for(const x of arr(K[k]))if(x&&!have.has(kkey(x))){if(k==='b'&&del[kkey(x)]){if(!force)continue;delete del[kkey(x)]}have.add(kkey(x));S.kasse[k].push(x)}S.kasse[k].sort((a,b)=>a.t-b.t)}}
const heatOf=(S,id)=>S.heat[id]||(S.heat[id]={s:{},pts:[],n:0});
/* Heatmap zurücksetzen: heat0 ist der Zeitpunkt. Würfe von davor zählen nicht mehr, auch wenn ein anderes Gerät sie später noch schickt.
   heatNach rechnet die Heatmap aus den Spielen ab diesem Zeitpunkt neu, heatDazu zählt sie zu einer vorhandenen dazu. */
function heatNach(D,t,have){const H={},K=new Set();for(const g of arr(D.games)){if(!g||!(g.t>=t)||have&&have.has(gkey(g)))continue;if(g.k)K.add(g.k);for(const[id,s]of Object.entries(obj(g.h))){const o=H[id]||(H[id]={s:{},pts:[],n:0});for(const[f,c]of Object.entries(obj(s))){o.s[f]=(o.s[f]||0)+c;o.n+=c}}}
  for(const id in H)H[id].pts=arr(obj(obj(D.heat)[id]).pts).filter(p=>K.has(p[2]));return H}
function heatDazu(H,N){for(const[id,h]of Object.entries(N)){const t=H[id]||(H[id]={s:{},pts:[],n:0});for(const[f,c]of Object.entries(h.s)){t.s[f]=(t.s[f]||0)+c;t.n+=c}t.pts=[...t.pts,...h.pts].slice(-1500)}}
/* Ganzer Stand eines Geräts (erster Kontakt oder Import). Spiele und Kasse sind einzelne Einträge und lassen sich sauber vereinen.
   Heatmap und Doppelquote sind nur Summen: Hatten beide Seiten kein gemeinsames Spiel, wird addiert, sonst zählt der höhere Wert (sonst würde doppelt gezählt). */
function mergeBase(S,d,force,still){d=JSON.parse(JSON.stringify(obj(d)));const back=force&&!still,dg=obj(d.gdel);if(!back)for(const[k,t]of Object.entries(S.gdel))delGame(d,k,t);
  for(const u of arr(d.users))addUser(S,u,force?1:0);d=remap(d,S.alias);
  const of=(L,id)=>new Set(arr(L).filter(g=>g&&Array.isArray(g.pl)&&g.pl.some(p=>p.id===id||(p.members||[]).includes(id))).map(gkey));
  const ids=new Set([...Object.keys(obj(d.heat)),...Object.keys(obj(d.dbl))]),sum={};for(const id of ids){const a=of(S.games,id),b=of(d.games,id);sum[id]=a.size>0&&b.size>0&&![...b].some(k=>a.has(k))}
  // Zeitpunkt des Zurücksetzens nur in eine leere Heatmap übernehmen: eine vorhandene leert allein die Buchung heat0 (mit PIN)
  if(d.heat0>S.heat0&&!Object.keys(S.heat).length)S.heat0=Math.min(d.heat0,Date.now());
  if(S.heat0>(d.heat0||0)){const N=heatNach(d,S.heat0,new Set(S.games.map(gkey)));for(const id in S.del)delete N[id];heatDazu(S.heat,N);d.heat={}}
  for(const[id,h]of Object.entries(obj(d.heat))){if(!h||S.del[id])continue;const had=!!S.heat[id],t=heatOf(S,id),add=sum[id]&&had;for(const[k,c]of Object.entries(obj(h.s)))t.s[k]=add?(t.s[k]||0)+c:Math.max(t.s[k]||0,c);
    const seen=new Set(t.pts.map(p=>p.join()));t.pts=[...arr(h.pts).filter(p=>Array.isArray(p)&&!seen.has(p.join())),...t.pts].slice(-1500);t.n=Object.values(t.s).reduce((q,v)=>q+v,0)}
  for(const[id,D]of Object.entries(obj(d.dbl))){if(S.del[id])continue;const had=!!S.dbl[id],t=S.dbl[id]||(S.dbl[id]={}),add=sum[id]&&had;for(const[k,v]of Object.entries(obj(D))){if(!Array.isArray(v))continue;const o=t[k];if(!o)t[k]=v.slice(0,2);else if(add)t[k]=[o[0]+v[0],o[1]+v[1]];else if(v[0]>o[0])t[k]=v.slice(0,2)}}
  addGames(S,d.games,back);
  // fremde Löschungen nur vormerken: vorhandene Spiele löscht allein delgame (mit PIN)
  if(!back){const have=new Set(S.games.map(gkey));for(const[k,t]of Object.entries(dg))if(!have.has(k)&&!S.gdel[k])S.gdel[k]=t}
  addKasse(S,d.kasse,back);
  // wie bei den Spielen: fremde Löschungen nur vormerken, vorhandene Bussen löscht allein delbusse (mit PIN)
  if(!back){const have=new Set(S.kasse.b.map(kkey));for(const[k,t]of Object.entries(obj(obj(d.kasse).del)))if(!have.has(k))(S.kasse.del=obj(S.kasse.del))[k]=t}
  const H=new Set(S.hist.map(h=>h.t));for(const h of arr(d.hist))if(h&&!H.has(h.t))S.hist.push(h);S.hist.sort((a,b)=>b.t-a.t);S.hist=S.hist.slice(0,40);
  for(const[id,s]of Object.entries(obj(d.stats)))if(!S.del[id]&&s&&(!S.stats[id]||(s.games||0)>(S.stats[id].games||0)))S.stats[id]=s}
function applyOp(S,op){op=remap(op,S.alias);const y=op.y;
  if(y==='base')mergeBase(S,op.d,op.imp,op.still);
  else if(y==='game')addGames(S,[op.g]);
  else if(y==='heat'){if(!(op.t<S.heat0))for(const[id,h]of Object.entries(obj(op.h))){if(S.del[id])continue;const t=heatOf(S,id);for(const[k,c]of Object.entries(h.s))t.s[k]=(t.s[k]||0)+c;t.n=Object.values(t.s).reduce((q,v)=>q+v,0);t.pts=[...t.pts,...arr(h.pts)].slice(-1500)}}
  else if(y==='dbl'){for(const[id,D]of Object.entries(obj(op.d))){if(S.del[id])continue;const t=S.dbl[id]||(S.dbl[id]={});for(const[k,[a,h]]of Object.entries(D)){const o=t[k]||(t[k]=[0,0]);o[0]+=a;o[1]+=h}}}
  else if(y==='kasse')addKasse(S,op.k);
  else if(y==='stat'){for(const[id,s]of Object.entries(obj(op.s)))if(!S.del[id]&&(!S.stats[id]||(s.games||0)>=(S.stats[id].games||0)))S.stats[id]=s}
  else if(y==='user')addUser(S,op.u,1);
  else if(y==='fav'){const u=S.users.find(x=>x.id===op.id);if(u)u.fav=op.fav}
  else if(y==='deluser'){S.users=S.users.filter(u=>u.id!==op.id);S.del[op.id]=op.t||1;delete S.stats[op.id];delete S.heat[op.id];delete S.dbl[op.id]}
  else if(y==='delgame'){if(typeof op.k==='string')delGame(S,op.k,op.t)}
  else if(y==='delbusse'){if(typeof op.k==='string')delBusse(S,op.k,op.t)}
  else if(y==='heat0'){const t=Math.min(+op.t||0,Date.now());if(t>S.heat0){S.heat0=t;S.heat=heatNach(S,t)}}
  else if(y==='wipe'){S.heat0=0;S.gdel={};S.games=[];S.hist=[];S.heat={};S.dbl={};S.stats={};S.kasse={b:[],p:[]}}
  return S}
return{empty,applyOp,mergeBase,remap,gkey,kkey,delGame,delBusse,heatNach,heatDazu}});
