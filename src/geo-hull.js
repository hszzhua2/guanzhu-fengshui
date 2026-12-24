// Trace arbitrary-angle closed wall axes, including segmented lines and door/window inserts.
// Coordinates are in drawing pixels. Failure returns null so the orthogonal solver can run.
// Deliberately no convex-hull fallback: it would invent walls across a missing concave corner.
function angleOutline(d,omit=false,faces=null){
 const line=a=>!a.off&&['wall','window','door','entry'].includes(a.kind)&&[a.x1,a.x2,a.y1,a.y2].every(Number.isFinite);
 const input=(d.items||[]).filter(line),rooms=(d.items||[]).filter(a=>a.kind==='room'&&!a.off);
 const balcony=rooms.filter(r=>r.use==='balcony');
 if(input.length<3||input.length>460||rooms.length>180)return null;
 const pt=(x,y)=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),cross=(x,y,u,v)=>x*v-y*u;
 const X=input.flatMap(a=>[a.x1,a.x2]),Y=input.flatMap(a=>[a.y1,a.y2]);
 const w=Math.max(...X)-Math.min(...X),h=Math.max(...Y)-Math.min(...Y),span=Math.min(w,h);
 if(!(span>2)||!Number.isFinite(w+h))return null;
 const eps=Math.min(3,Math.max(.18,span*.0026));
 const tilted=(x,y)=>Math.min(Math.abs(x),Math.abs(y))>Math.max(.8*eps,.027*Math.hypot(x,y));
 if(!faces&&!input.some(l=>tilted(l.x1-l.x2,l.y1-l.y2)))return null;
 const segs=[],points=[],key=new Map();
 function vertex(x,y){
  const k=Math.round(x*1e5)+','+Math.round(y*1e5);
  if(!key.has(k)){key.set(k,points.length);points.push(pt(x,y))}
  return key.get(k);
 }
 function add(a,b,thick){
  const len=dist(a,b);if(len<eps*.45)return;
  const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
  segs.push({a,b,len,ux,uy,cuts:[vertex(a.x,a.y),vertex(b.x,b.y)],tol:Math.max(eps,Math.min(span*.027,(thick||0)*.82))});
 }
 for(const l of input)add(pt(l.x1,l.y1),pt(l.x2,l.y2),l.t);
 const along=(s,p)=>(p.x-s.a.x)*s.ux+(p.y-s.a.y)*s.uy;
 const offset=(s,p)=>Math.abs(cross(p.x-s.a.x,p.y-s.a.y,s.ux,s.uy));
 const on=(s,p)=>along(s,p)>=-s.tol&&along(s,p)<=s.len+s.tol&&offset(s,p)<=s.tol;
 // A balcony may open directly into the living room. Only use an explicit room
 // side as the omit boundary if both its endpoints are supported by the wall network.
 if(omit)for(const r of balcony){
  const x=r.x,y=r.y,u=x+r.w,v=y+r.h;
  if(![x,y,u,v].every(Number.isFinite))continue;
  const corners=r.poly?.length>=3?r.poly:[pt(x,y),pt(x,v),pt(u,v),pt(u,y)];
  for(let i=0;i<corners.length;i++){
   const a=corners[i],b=corners[(i+1)%corners.length];
   if(!segs.some(s=>on(s,a))||!segs.some(s=>on(s,b))||segs.some(s=>on(s,a)&&on(s,b)))continue;
   add(a,b,eps);
  }
 }
 if(segs.length>480)return null;
 // Every crossing is a vertex. Near-perpendicular support lines may extend by at
 // most their pen thickness, but unrelated interior gaps are never spanned.
 let count=0;
 for(let i=0;i<segs.length;i++)for(let j=0;j<i;j++){
  const s=segs[i],t=segs[j],D=cross(s.ux,s.uy,t.ux,t.uy),tol=Math.max(s.tol,t.tol);
  if(Math.abs(D)>.04){
   const x=t.a.x-s.a.x,y=t.a.y-s.a.y;
   const u=cross(x,y,t.ux,t.uy)/D,v=cross(x,y,s.ux,s.uy)/D;
   if(u>=-tol&&u<=s.len+tol&&v>=-tol&&v<=t.len+tol){
    const k=vertex(s.a.x+u*s.ux,s.a.y+u*s.uy);
    s.cuts.push(k);t.cuts.push(k);count++;
   }
  }
  if(Math.abs(D)<.18){
   // Collinear fragments, overlaps and small pen offsets.
   for(const [a,b] of [[s,t],[t,s]])for(const idx of [0,1]){
    const k=a.cuts[idx],p=points[k],v=along(b,p),r=offset(b,p);
    if(v< -tol||v>b.len+tol||r>tol)continue;
    const gap=Math.hypot(r,Math.max(0,-v,v-b.len));
    if(gap>tol||r>eps&&Math.min(Math.abs(v),Math.abs(v-b.len))>tol)continue;
    b.cuts.push(k);count++;
   }
  }
  if(count>7500||points.length>5500)return null;
 }
 const adj=points.map(()=>new Set());
 for(const s of segs){
  const cuts=Array.from(new Set(s.cuts)).sort((a,b)=>along(s,points[a])-along(s,points[b])||a-b);
  for(let j=1;j<cuts.length;j++){
   const i=cuts[j-1],k=cuts[j];
   if(dist(points[i],points[k])<1e-5)continue;
   adj[i].add(k);adj[k].add(i);
  }
 }
 const neighbours=adj.map((s,i)=>{
  const a=points[i],angle=j=>Math.atan2(points[j].y-a.y,points[j].x-a.x);
  return [...s].sort((u,v)=>angle(u)-angle(v));
 });
 const area=ps=>ps.reduce((v,p,i)=>{const q=ps[(i+1)%ps.length];return v+p.x*q.y-p.y*q.x},0)/2;
 function inside(p,ps){
  let c=false;
  for(let i=0;i<ps.length;i++){
   const a=ps[i],b=ps[(i+1)%ps.length];
   if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;
  }
  return c;
 }
 const middle=r=>r.tag&&Number.isFinite(r.tag.x)&&Number.isFinite(r.tag.y)?r.tag:pt(r.x+r.w/2,r.y+r.h/2);
 const keyOf=(a,b)=>a*points.length+b;
 const seen=new Set(),border=new Set();
 // Walk the right-hand face of each directed half-edge in drawing coordinates.
 // Opposite edges of two enclosed faces cancel, including dangling wall stubs.
 for(let i=0;i<points.length;i++)for(const j of neighbours[i]){
  if(seen.has(keyOf(i,j)))continue;
  const path=[];let a=i,b=j;
  do{
   const e=keyOf(a,b);
   if(seen.has(e))return null;
   seen.add(e);path.push(a);
   const around=neighbours[b],t=around.indexOf(a);
   a=b;b=around[(t-1+around.length)%around.length];
  }while(a!==i||b!==j);
  const ps=path.map(v=>points[v]);
  if(area(ps)<=1e-6||omit&&balcony.some(r=>inside(middle(r),ps)))continue;
  if(faces){faces.push(ps);continue}
  for(let k=0;k<path.length;k++){
   const u=path[k],v=path[(k+1)%path.length];
   if(!border.delete(keyOf(v,u)))border.add(keyOf(u,v));
  }
 }
 if(!border.size)return null;
 const trace=new Map(),loops=[];
 for(const n of border){
  const a=Math.floor(n/points.length),b=n%points.length;
  if(trace.has(a))return null;
  trace.set(a,b);
 }
 while(trace.size){
  const start=trace.keys().next().value,poly=[];
  let a=start;
  do{
   poly.push(points[a]);const b=trace.get(a);
   if(b==null)return null;
   trace.delete(a);a=b;
  }while(a!==start);
  const z=area(poly);if(z>eps*eps)loops.push({poly,z});
 }
 if(!loops.length)return null;
 loops.sort((a,b)=>b.z-a.z);
 const {poly,z}=loops[0];
 if(z<w*h*.12||poly.length>1100)return null;
 if(loops.slice(1).some(l=>l.z>z*.018&&!inside(l.poly[0],poly)))return null;
 // A pair of almost-collinear segments can leave a short transverse jog at a
 // joint. Suppress it only when both longer axes support the same continuation.
 const pens=input.map(s=>s.t||0).sort((a,b)=>a-b);
 const jitter=Math.max(eps,Math.min(span*.011,pens[Math.floor(pens.length/2)]*.42));
 for(let i=poly.length-1;i>=0&&poly.length>5;i--){
  if(i>=poly.length)continue;
  const n=poly.length,a=poly[(i+n-1)%n],b=poly[i],c=poly[(i+1)%n],e=poly[(i+2)%n];
  if(dist(b,c)>jitter||dist(a,b)<jitter*3||dist(c,e)<jitter*3)continue;
  const length=dist(a,e);
  if(length<.94*(dist(a,b)+dist(c,e)))continue;
  const off=p=>Math.abs(cross(p.x-a.x,p.y-a.y,e.x-a.x,e.y-a.y))/length;
  if(off(b)>jitter||off(c)>jitter)continue;
  if(i===n-1){poly.pop();poly.shift()}else poly.splice(i,2);
 }
 // Remove tiny drafting noise and nearly-collinear join points. Preserve all
 // genuine corners, especially reentrant corners and oblique exterior walls.
 let changed=true;
 while(changed&&poly.length>=4){
  changed=false;
  for(let i=poly.length-1;i>=0&&poly.length>=4;i--){
   const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];
   const h=dist(a,c);if(!h)return null;
   const dz=Math.abs(cross(c.x-a.x,c.y-a.y,b.x-a.x,b.y-a.y))/h;
   if(dz<=eps*1.28&&dist(a,b)+dist(b,c)-h<=eps*.8||dist(a,b)<1.01){
    poly.splice(i,1);changed=true;
   }
  }
 }
 if(poly.length<3||poly.length>500||!poly.some((p,i)=>{const q=poly[(i+1)%poly.length];return tilted(p.x-q.x,p.y-q.y)}))return null;
 if(rooms.some(r=>!(omit&&r.use==='balcony')&&!inside(middle(r),poly)))return null;
 // A tiny closed internal room does not define the whole dwelling.
 function near(p,tol){
  if(inside(p,poly))return true;
  return poly.some((a,i)=>{
   const b=poly[(i+1)%poly.length],x=b.x-a.x,y=b.y-a.y;
   const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
   return Math.hypot(a.x+t*x-p.x,a.y+t*y-p.y)<=tol;
  });
 }
 let lost=0,total=0;
 for(const s of segs){
  const m=pt((s.a.x+s.b.x)/2,(s.a.y+s.b.y)/2);
  if(omit&&balcony.some(r=>m.x>=r.x-s.tol&&m.x<=r.x+r.w+s.tol&&m.y>=r.y-s.tol&&m.y<=r.y+r.h+s.tol))continue;
  total+=s.len;
  for(const t of [.15,.5,.85]){
   const sample=pt(s.a.x+t*s.len*s.ux,s.a.y+t*s.len*s.uy);
   if(!near(sample,s.tol+eps))lost+=s.len/3;
  }
 }
 if(lost>total*.045)return null;
 if(typeof goodPoly==='function'&&!goodPoly(poly))return null;
 return poly;
}

