/* Second pass: a small classifier for ambiguous gaps. It sees geometry only. */
function portFeatures(d,o){
 const scale=Math.min(d.width,d.height),L=a=>Math.hypot(a.x2-a.x1,a.y2-a.y1);
 const A=d.items,ps=A.filter(a=>['entry','door','window'].includes(a.kind)),walls=A.filter(a=>a.kind==='wall');
 const x=(o.x1+o.x2)/2,y=(o.y1+o.y2)/2,l=L(o),t=o.t||1,ux=(o.x2-o.x1)/l,uy=(o.y2-o.y1)/l;
 const med=v=>v.slice().sort((a,b)=>a-b)[v.length>>1]||1, X=walls.flatMap(a=>[a.x1,a.x2]),Y=walls.flatMap(a=>[a.y1,a.y2]);
 const mingap=Math.min(x-Math.min(...X),Math.max(...X)-x,y-Math.min(...Y),Math.max(...Y)-y);
 const v=[+!!o.arc,+!!o.entry,+!!o.exterior,+!!o.sliding,+(o.kind==='window'),o.confidence||0,l/scale,l/t,t/scale,
   mingap/l,mingap/scale,l/med(ps.map(L)),l/med(walls.map(L)),t/med(walls.map(a=>a.t)),ps.length,walls.length,
   ps.filter(a=>a.arc).length,ps.filter(a=>a.kind==='window').length,A.filter(a=>a.kind==='room').length,
   ps.filter(a=>a.kind==='window').length/ps.length,ps.length/Math.max(1,walls.length),
   Math.min(x,y,d.width-x,d.height-y)/scale];
 for(let subset of [walls,ps]){
  const rel=subset.filter(a=>a!==o).map(a=>{
   let dx=(a.x1+a.x2)/2-x,dy=(a.y1+a.y2)/2-y,m=ux*dx+uy*dy,n=uy*dx-ux*dy;
   return {r:L(a)/l,t:a.t/t,m:m/l,n:n/l,parallel:Math.abs(ux*(a.x1-a.x2)+uy*(a.y1-a.y2))>.965*L(a)}
  });
  const lines=rel.filter(a=>a.parallel&&Math.abs(a.n)<.15),others=rel.filter(a=>a.parallel&&Math.abs(a.n)>=.15&&Math.abs(a.m)<.5+a.r*.5);
  const near=(s,k)=>Math.min(30,...s.map(k)),neigh=lines.filter(a=>Math.abs(Math.abs(a.m)-a.r/2-.5)<.12);
  const sides=[-1,1].map(sign=>near(others.filter(a=>a.n*sign>0),a=>Math.abs(a.n))).sort((a,b)=>a-b);
  v.push(lines.length,neigh.length,Math.max(0,...neigh.map(a=>a.r)),near(neigh,a=>a.r),near(neigh,a=>Math.abs(a.t-1)),
    others.length,...sides,near(rel,a=>Math.abs(a.r-1)),rel.filter(a=>Math.abs(a.r-1)<.15).length,
    near(rel,a=>Math.hypot(a.m,a.n)),rel.filter(a=>Math.abs(a.n)<1.75&&Math.abs(a.m)<1.75).length)
 }
 return v.map(x=>Math.round(Math.min(500,Math.max(-500,x))*1e4)/1e4)
}
function portVotes(d,o,forest){
 let sum=[0,0,0],v=portFeatures(d,o);
 for(let n of forest){
  while(n.length===4)n=v[n[0]]<=n[1]?n[2]:n[3];
  for(let i=0;i<3;i++)sum[i]+=n[i]
 }
 return sum.map(t=>Math.round(t/forest.length))
}
function cleanPorts(d,forest,limit=78){
 let rejected=0,changed=0;
 const flags=new Map();
 for(let a of d.items)if(a.kind==='door'||a.kind==='window'){
  let [no,door,win]=portVotes(d,a,forest);
  if(no>=limit&&!a.oblique&&!a.arc)flags.set(a,null);
  else if(door>=(a.exterior?85:58)&&a.kind==='window')flags.set(a,'door');
  else if(win>=58&&a.kind==='door'&&!a.arc)flags.set(a,'window')
 }
 let items=[];
 for(let a of d.items){
  if(!flags.has(a)){items.push(a);continue}
  const k=flags.get(a);
  if(!k){rejected++;continue}
  changed++;items.push({...a,kind:k,confidence:.53,portReview:true})
 }
 return {items,rejected,changed}
}
