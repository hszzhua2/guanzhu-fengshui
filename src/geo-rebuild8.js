// 8.0 • Reconstruct raster candidates only. Positions stay in image pixels.
(function(){
const {min,max,hypot,abs,round}=Math;
function line(a){
 const L=hypot(a.x2-a.x1,a.y2-a.y1)||.001,u=(a.x2-a.x1)/L,v=(a.y2-a.y1)/L;
 return {a,L,u,v,t:a.t||1,at:s=>({x:a.x1+u*s,y:a.y1+v*s}),off:p=>(p.y-a.y1)*u-(p.x-a.x1)*v,
 along:p=>(p.x-a.x1)*u+(p.y-a.y1)*v,par:q=>abs(u*q.v-v*q.u)<.08}
}
const fit=g=>g.openings.filter(o=>o.jambs.every(Boolean)).length;
const snapshot=g=>({...g.stats,paired:fit(g)});
function improve(d,raw){
 const S=min(d.width,d.height),rows=d.items.filter(a=>!a.off&&['wall','window','door','entry'].includes(a.kind));
 if(!raw||rows.length>265||rows.length<5||rows.some(a=>!a.auto||a.fixed))return;
 const g=wallGraph6(d),before=snapshot(g),items=d.items.map(a=>({...a})),v={...d,items};
 let walls=items.filter(a=>a.kind==='wall'&&!a.off).map(line),holes=items.filter(a=>['entry','window','door'].includes(a.kind)&&!a.off).map(line);
 const changes=[],ink=p=>{
  if(p.x<0||p.y<0||p.x>=d.width||p.y>=d.height)return false;
  const i=(Math.floor(p.x)+Math.floor(p.y)*d.width)*4;
  return (raw.data[i]+2*raw.data[i+1]+raw.data[i+2])<650
 };
 // If a heavy ink strip also yielded narrow outlines, fit one envelope.
 const discard=new Set();
 for(const a of walls){
  if(a.t>max(3,S*.005))continue;
  for(const b of walls){
   if(b===a||!a.par(b)||b.t<2.25*a.t||discard.has(b.a.id))continue;
   const P=[a.at(0),a.at(a.L)];
   if(P.some(p=>abs(b.off(p))>b.t*.5+a.t*.77||b.along(p)<-b.t||b.along(p)>b.L+b.t))continue;
   const mid=a.at(a.L/2),off=b.off(mid);
   if(abs(off)<.2*b.t||abs(off)>min(S*.015,b.t*.9))continue;
   let n=0;
   for(let k=0;k<12;k++)for(let t of [.2,.5,.8]){
    const p=a.at(a.L*(k+.5)/12);
    if(ink({x:p.x+t*b.v*off,y:p.y-t*b.u*off}))n++
   }
   if(n<31)continue;
   discard.add(a.a.id);changes.push({type:'edge',id:a.a.id,host:b.a.id,old:{...a.a}});break
  }
 }
 v.items=items.filter(a=>!discard.has(a.id));walls=walls.filter(w=>!discard.has(w.a.id));
 // Restore a jamb only on the existing opening axis. Do not snap to a
 // nearby parallel passage, shorten across a corner, or span a second port.
 const probe=discard.size?wallGraph6(v):g;
 for(const o of holes){
  const rec=probe.openings.find(q=>q.id===o.a.id);
  if(!rec||rec.jambs.every(Boolean))continue;
  const range=min(S*.023,o.L*.27,max(4,o.t*1.55));
  for(let k=0;k<2;k++){
   if(rec.jambs[k])continue;
   const p=o.at(k*o.L);let best=null;
   for(const w of walls){
    let s,penalty=0;
    if(o.par(w)){
     const ends=[w.at(0),w.at(w.L)].sort((a,b)=>distance(a,p)-distance(b,p));
     if(abs(o.off(ends[0]))>min(2.6,w.t*.38+.5))continue;
     if((o.along(ends[1])-o.along(ends[0]))*(k?1:-1)<0)continue;
     s=o.along(ends[0])
    }else{
     const cr=o.u*w.v-o.v*w.u;
     if(abs(cr)<.86)continue;
     s=w.off(o.at(0))/cr;
     const z=w.along(o.at(s));
     if(z<-.35*o.t||z>w.L+.35*o.t)continue;
     penalty=.18*range
    }
    const delta=(s-o.L*k)*(k?1:-1),q=o.at(s);
    if(delta<.1||delta>range||q.x<0||q.y<0||q.x>d.width||q.y>d.height)continue;
    if(holes.some(b=>b!==o&&abs(b.off(q))<b.t*.5&&b.along(q)>1&&b.along(q)<b.L-1))continue;
    if(!best||delta+penalty<best.cost)best={cost:delta+penalty,q,host:w.a.id}
   }
   if(best){
    const old={...o.a},x='x'+(k+1),y='y'+(k+1);
    o.a[x]=best.q.x;o.a[y]=best.q.y;
    if(line(o.a).L>1.29*o.L){Object.assign(o.a,old);continue}
    changes.push({type:'jamb',id:o.a.id,host:best.host,old})
   }
  }
 }
 let test=wallGraph6(v),after=snapshot(test);
 const safe=after.hosted>=before.hosted&&after.paired>=before.paired&&after.conflicts<=before.conflicts&&after.components<=before.components&&after.dangling<=before.dangling&&g.openings.every(o=>{
   let z=test.openings.find(t=>t.id===o.id);
   return z&&o.jambs.every((j,i)=>!j||z.jambs[i])
 });
 if(!safe||!changes.length)return {before,after:before,changes:[]};
 d.items=v.items;
 return {before,after,changes}
}
function topology8(d){
 const graph=wallGraph6(d),space=buildSpace(d,{diameter:0}),lookup=id=>d.items.find(a=>a.id===id);
 const out='@outside',rooms=d.items.filter(a=>a.kind==='room'&&!a.off);
 const doors=space.edges.filter(e=>e.kind==='door');
 const candidates=doors.map(e=>{
  const host=graph.openings.find(o=>o.id===e.id),external=(e.a===out)!==(e.b===out),other=e.a===out?e.b:e.a;
  const a=lookup(other),tag=a?.use==='other'?a.guess:a?.use;
  const paired=!!host?.jambs.every(Boolean);
  return {id:e.id,external,other,paired,score:(external?8:0)+(other&&other!==out?2:0)+(paired?2:0)+(['living','entry','corridor','dining'].includes(tag)?1:0)}
 }).sort((a,b)=>b.score-a.score);
 const best=candidates.filter(a=>a.external&&a.other&&a.other!==out&&a.paired);
 const suggested=space.stats.entry||best.length!==1?null:best[0].id;
 const issues=graph.issues.filter(e=>e.code!=='obstructed');
 for(const e of space.edges)if(e.id&&(e.a==null||e.b==null)&&!issues.some(q=>q.id===e.id))issues.push({code:'side',id:e.id,message:'开口两侧空间未确认，请核对分区与户界。'});
 for(const a of space.nodes)if(!a.inferred&&a.reachable===false)issues.push({code:'path',id:a.id,message:'未找到通行路径，请核对门洞和障碍。'});
 return {stats:snapshot(graph),walk:space.stats,candidates,suggested,issues,warnings:space.warnings,rooms:rooms.length,
  links:space.edges.map(({id,kind,a,b,pass})=>({id,kind,a,b,pass})),zones:space.nodes.map(({id,x,y,reachable,inferred})=>({id,x,y,reachable,inferred}))}
}
Object.assign(window,{topology8,improve8:improve})
})();
