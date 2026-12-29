/* Matchdart-Moment: der nächste Dart kann das ganze Spiel beenden. Das Zählgerät rechnet, der Fernseher zeigt nur G.md an. */
const legWinsMatch=p=>+G.cfg.sets>0?(p.sl||0)+1>=+G.cfg.legs&&(p.sets||0)+1>=+G.cfg.sets:p.legs+1>=+G.cfg.legs;
// lässt sich r mit einem Dart genau werfen? out wie bei X01
const oneDart=(r,out)=>r>0&&((r%2===0&&r<=40)||r===50||(out!=='double'&&r%3===0&&r<=60)||(out==='single'&&(r<=20||r===25)));
function mdCheck(){if(!G||G.over||G.legOver!=null||G.bo||cfg.md===false||G.P.length<2)return false;const p=G.P[G.cur],m=G.cfg.mode;if(!legWinsMatch(p))return false;
  if(m==='x01')return p.inn&&oneDart(p.rem,G.cfg.out);
  if(m==='chaos')return chaosMd(p);
  if(m==='atc')return p.ti===ATC.length-1;
  if(m==='elim')return oneDart(+G.cfg.etarget-p.sc,'single');
  if(m==='killer'){const o=G.P.filter(x=>x!==p&&x.lives>0);return p.killer&&o.length===1&&o[0].lives===1}
  if(m==='cricket')return CR.some(n=>[1,2,3].some(k=>{if(n===25&&k===3)return false;const had=p.marks[n],tot=had+k,ex=tot-Math.max(3,had);
    const cp=p.cp+(ex>0&&G.P.some(o=>o!==p&&o.marks[n]<3)?ex*n:0);return CR.every(x=>(x===n?tot:p.marks[x])>=3)&&G.P.every(o=>o===p||cp>=o.cp)}));
  return false}
function mdRender(){if(!link.disp){if(mdCheck())G.md=true;else delete G.md}document.body.classList.toggle('md',!!G.md&&G.legOver==null);
  if(G.md&&G.legOver==null)$('#gTitle').textContent='Matchdart · '+thrName(G.P[G.cur])}
