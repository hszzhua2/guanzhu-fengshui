// V4 room footprints. All coordinates are absolute drawing pixels, rings do
// not repeat the first vertex. x/y/w/h describe the envelope for old readers.
function validRoomRing(ps){
 if(!Array.isArray(ps)||ps.length<3||ps.length>500||
  !ps.every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.abs(v.x)<=1e6&&Math.abs(v.y)<=1e6)||!centroid(ps))return false;
 const n=ps.length;
 const side=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 for(let i=0;i<n;i++){
  const a=ps[i],b=ps[(i+1)%n],u=ps[(i+2)%n];
  if(distance(a,b)<.0001||Math.abs(side(a,b,u))<1e-9&&dot(minus(a,b),minus(u,b))>0)return false;
  for(let j=i+2;j<n;j++){
   if(!i&&j===n-1)continue;
   const c=ps[j],d=ps[(j+1)%n];
   if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.max(c.x,d.x)<Math.min(a.x,b.x)||
      Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.max(c.y,d.y)<Math.min(a.y,b.y))continue;
   if(side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0)return false;
  }
 }
 return true
}
function roomLabelPoint(r){
 if(!r.poly)return r.tag||pt(r.x+r.w/2,r.y+r.h/2);
 if(r.tag&&inPoly(r.tag,r.poly))return r.tag;
 const c=centroid(r.poly).O;
 if(inPoly(c,r.poly))return c;
 // The centroid of a U or L may lie outside. Choose a strictly interior
 // scanline midpoint with good clearance; keep the true centroid for 立极.
 const ys=[...new Set(r.poly.map(p=>p.y))].sort((a,b)=>a-b),edges=pairs(r.poly);
 let best=null,score=-Infinity;
 for(let i=1;i<ys.length;i++){
  const y=(ys[i]+ys[i-1])/2,xs=[];
  for(const [a,b] of edges)if((a.y>y)!==(b.y>y))xs.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
  xs.sort((a,b)=>a-b);
  for(let j=1;j<xs.length;j+=2){
   const p=pt((xs[j]+xs[j-1])/2,y),w=xs[j]-xs[j-1],h=ys[i]-ys[i-1],s=Math.min(w,h)*Math.sqrt(w*h);
   if(s>score){score=s;best=p}
  }
 }
 return best
}
function roomShape(poly,tag){
 const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
 return {poly,x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y,tag:roomLabelPoint({poly,tag})}
}
// Simplify two open chains of a closed ring. No rounding of wall intersections.
function simplifyRoomRing(ps,tol){
 if(ps.length<3||ps.length>6000)return [];
 let start=0,end=0;
 for(let i=1;i<ps.length;i++)if(ps[i].x<ps[start].x||ps[i].x===ps[start].x&&ps[i].y<ps[start].y)start=i;
 const p=ps.slice(start).concat(ps.slice(0,start+1));
 for(let i=1;i<ps.length;i++)if(distance(p[i],p[0])>distance(p[end],p[0]))end=i;
 const open=[[0,end],[end,ps.length]],keep=new Set([0,end]);
 while(open.length){
  const [a,b]=open.pop();
  let k=-1,h=tol;
  for(let j=a+1;j<b;j++){const s=atLine(p[j],p[a],p[b]);if(s>h){k=j;h=s}}
  if(k>=0){
   keep.add(k);if(keep.size>500)return [];
   open.push([a,k],[k,b])
  }
 }
 return [...keep].sort((a,b)=>a-b).map(i=>pt(p[i].x,p[i].y))
}
function inferredRoomShape(n){
 const ps=n.poly,step=n.cellStep||0;
 if(!ps?.length)return {...n.box};
 // A one-ring GeoJSON-style footprint cannot encode an isolated shaft or
 // inner island. Never fill over it: only the inscribed rectangle is safe.
 const outer=centroid(ps)?.area;
 if(!outer||n.floorArea&&Math.abs(outer-n.floorArea)>Math.max(.001,step*step*.1))return {...n.box};
 for(const f of [.82,.38,0]){
  const ring=simplifyRoomRing(ps,Math.max(.00001,step*f));
  if(validRoomRing(ring)&&inPoly(n,ring))return roomShape(ring,pt(n.x,n.y))
 }
 return {...n.box}
}
// Detect any positive-length part of a wall axis strictly inside a candidate.
// A wall coincident with a side is allowed, including partial collinear joins.
function wallInsideRoom(shape,lines){
 const edges=pairs(shape.poly);
 for(const line of lines){
  const [a,b]=ends(line);
  if(Math.max(a.x,b.x)<=shape.x||Math.min(a.x,b.x)>=shape.x+shape.w||
     Math.max(a.y,b.y)<=shape.y||Math.min(a.y,b.y)>=shape.y+shape.h)continue;
  const dir=minus(b,a),cuts=[0,1],u=dot(dir,dir);
  if(!u)continue;
  for(const [c,d] of edges){
   const h=hit(a,dir,c,minus(d,c));
   if(h&&h.t>0&&h.t<1&&h.s>=-1e-7&&h.s<=1+1e-7)cuts.push(h.t);
   if(!h&&atLine(c,a,b)<1e-6)cuts.push(clip(dot(minus(c,a),dir)/u,0,1))
  }
  cuts.sort((x,y)=>x-y);
  for(let j=1;j<cuts.length;j++){
   if(cuts[j]-cuts[j-1]<1e-7)continue;
   const p=plus(a,dir,(cuts[j]+cuts[j-1])/2);
   if(inPoly(p,shape.poly)&&!edges.some(([c,d])=>atLine(p,c,d)<1e-5))return true
  }
 }
 return false
}
function enhanceRooms(d,opts={}){
 const items=d.items||[],rooms=items.filter(a=>a.kind==='room'&&!a.off);
 const lines=items.filter(a=>!a.off&&['wall','door','entry','window'].includes(a.kind));
 const walls=lines.filter(a=>a.kind==='wall'),ids=new Set(items.map(a=>a.id));
 for(const r of rooms)if(r.poly){
  if(!validRoomRing(r.poly))throw Error('房间多边形有重合顶点、自交或退化边。');
  Object.assign(r,roomShape(r.poly,r.tag))
 }
 if(rooms.length>128||lines.length>1100)return d;
 const boundary=(!d.boundaryAuto||d.fromWalls)&&d.boundary?.length>=3?d.boundary:[];
 if(!boundary.length&&!walls.length)return d;
 const plan={...d,boundary,items:lines};
 // Independent mask pass suppresses wall-scale slivers and verifies all faces.
 // Unclosed wall chains cannot use a guessed bounding rectangle to fake a room.
 const settings={segments:true,bridge:opts.bridge??walls.some(a=>a.auto)};
 const res=buildSpace(plan,settings),faces=[];
 const outline=boundary.length?pairs(boundary).map(([a,b])=>({kind:'wall',x1:a.x,y1:a.y,x2:b.x,y2:b.y,t:0})):[];
 angleOutline({items:lines.concat(outline)},false,faces);
 const exact=[];
 for(const ps of faces){
  const ring=simplifyRoomRing(ps,1e-5);
  if(!validRoomRing(ring))continue;
  const shape=roomShape(ring);
  if(!wallInsideRoom(shape,walls))exact.push({...shape,area:centroid(ring).area})
 }
 const regions=[];
 for(const n of res.nodes){
  const raw=inferredRoomShape(n);
  if(!raw.poly)continue;
  const match=exact.filter(f=>f.area>=n.floorArea*.91&&f.area<=n.floorArea*1.9&&inPoly(n,f.poly)&&
   !res.nodes.some(o=>o!==n&&inPoly(o,f.poly))).sort((a,b)=>a.area-b.area)[0];
  const shape=match?roomShape(match.poly,pt(n.x,n.y)):raw;
  if(!match&&wallInsideRoom(shape,walls)){
   const ring=simplifyRoomRing(n.poly,1e-5);
   if(!validRoomRing(ring))continue;
   Object.assign(shape,roomShape(ring,pt(n.x,n.y)));
   if(wallInsideRoom(shape,walls))continue
  }
  regions.push({shape,n,matched:[],exact:!!match})
 }
 const unassigned=[];
 for(const r of rooms){
  const anchor=r.tag||roomLabelPoint(r);
  let owner,best=0;
  for(const reg of regions){
   const p=reg.shape;
   if(p.x>=r.x+r.w||p.y>=r.y+r.h||p.x+p.w<=r.x||p.y+p.h<=r.y)continue;
   let votes=inPoly(anchor,p.poly)?(r.tag?51:12):0;
   if(roomContains(r,reg.n))votes+=4;
   for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const v=pt(r.x+r.w*(i+.5)/5,r.y+r.h*(j+.5)/5);
    if((!r.poly||inPoly(v,r.poly))&&inPoly(v,p.poly))votes++
   }
   if(votes>best){best=votes;owner=reg}
  }
  if(owner&&best>=3)owner.matched.push(r);else unassigned.push(r)
 }
 let serial=0,count=rooms.length;
 const editable=r=>!r.poly&&r.auto&&!r.fixed;
 const clipRooms=unassigned.filter(editable),open=[];
 function append(shape,confidence){
  if(opts.add===false||count>=128||items.length>=600)return;
  let id;do{id='zone4_'+(++serial)}while(ids.has(id));ids.add(id);
  items.push({kind:'room',id,use:'other',label:'未分类',rot:0,auto:true,confidence,...shape});
  count++
 }
 for(const reg of regions){
  const {shape,n,matched}=reg;
  if(matched.length===1){
   const r=matched[0];
   if(!editable(r))continue;
   if(!reg.exact&&n.floorArea>1.34*r.w*r.h&&shape.w*shape.h>1.85*r.w*r.h){
    // A narrow unrecognised break in a partition can cause a region to
    // swallow several rooms. Preserve the seed and inspect the remainder.
    clipRooms.push(r);open.push(reg)
   }else Object.assign(r,roomShape(shape.poly,r.tag||shape.tag))
  }else if(matched.length>1){
   // Living, dining and entrance tags can legitimately share one open cell.
   // A whole-face assignment here would erase the other semantic regions.
   clipRooms.push(...matched.filter(editable))
  }else if(opts.add!==false&&count<128&&items.length<600){
   if(rooms.some(r=>!editable(r)&&roomContains(r,n)))continue;
   append(shape,reg.exact?.64:.48)
  }
 }
 if(clipRooms.length){
  const named=buildSpace({...plan,items:lines.concat(items.filter(a=>a.kind==='room'))},settings);
  for(const r of clipRooms){
   const n=named.nodes.find(n=>n.id===r.id);
   if(!n?.poly?.length)continue;
   const shape=inferredRoomShape(n);
   const alternatives=[shape.poly,simplifyRoomRing(n.poly,.00001),polygon(n.box)];
   for(const ps of alternatives){
    if(!ps||!validRoomRing(ps))continue;
    if(ps===alternatives[1]&&(!shape.poly||Math.abs(centroid(ps).area-n.floorArea)>.001))continue;
    const clipped=roomShape(ps,r.tag||shape.tag);
    if(wallInsideRoom(clipped,walls))continue;
    Object.assign(r,clipped);break
   }
  }
  for(const n of named.nodes)if(n.inferred&&open.some(reg=>inPoly(n,reg.shape.poly))){
   const s=inferredRoomShape(n);
   if(!s.poly||wallInsideRoom(s,walls))continue;
   append(s,.41)
  }
 }
 divideRoomInstances(d,d.items.filter(a=>a.kind==='room'&&!a.off));
 return d
}

// Recover instances from a merged semantic patch. A chord is accepted only
// along a substantial wall axis. No imaginary divider is created between beds.
// The chord must intersect the ring twice, so notches and internal voids
// cannot be bridged by a clipping line through disjoint parts of the room.
function divideRoomInstances(d,rooms){
 const walls=d.items.filter(a=>a.kind==='wall'&&!a.off&&a.t>=2);
 const dim=Math.min(d.width,d.height),beds=d.items.filter(a=>a.kind==='bed'&&!a.off),wet=d.items.filter(a=>!a.off&&/坐便|马桶|浴缸/.test(a.label||''));
 let budget=Math.min(48,128-rooms.length,600-d.items.length);
 if(!walls.length||budget<=0||rooms.length>128||!Number.isFinite(dim))return;
 const ids=new Set(d.items.map(a=>a.id));for(let a of rooms)ids.add(a.id);
 let serial=0;
 for(let idx=0;idx<rooms.length&&budget>0;idx++){
  const r=rooms[idx];
  if(!r.auto||r.off||r.fixed||r.use!=='other'||!r.poly||r.poly.length>100||r.fromNet&&!['bedroom','wc','kitchen'].includes(r.guess))continue;
  const area=roomArea(r),short=Math.min(r.w,r.h);
  if(short<dim*.065||area<dim*dim*.018)continue;
  let best=null;const points=r.poly,outer=pairs(points);
  const anchors=(r.guess==='wc'?wet:beds).filter(a=>roomContains(r,center(a)));
  for(const w of walls){
   const [a,b]=ends(w),L=distance(a,b);
   if(L<short*.42||L<Math.max(dim*.048,3.5*w.t)||
      Math.max(a.x,b.x)<r.x||Math.min(a.x,b.x)>r.x+r.w||
      Math.max(a.y,b.y)<r.y||Math.min(a.y,b.y)>r.y+r.h)continue;
   const u=unit(minus(b,a)),v=normal(u),side=p=>dot(v,minus(p,a));
   const cuts=[];
   for(let j=0;j<outer.length;j++){
    const [p,q]=outer[j],h=hit(a,u,p,minus(q,p));
    if(h&&h.s>=-1e-7&&h.s<1-1e-7)cuts.push({j,t:h.t,p:plus(a,u,h.t)})
   }
   if(cuts.length!==2)continue;
   const [m,n]=cuts;
   const begin=Math.min(m.t,n.t),end=Math.max(m.t,n.t),span=end-begin;
   if(span<short*.43||!inPoly(plus(a,u,(begin+end)/2),points))continue;
   const gap=Math.max(0,-begin)+Math.max(0,end-L),coverage=1-gap/span;
   if(coverage<.70||gap>Math.max(5.5*w.t,dim*.06))continue;
   const offset=anchors.map(f=>side(center(f)));
   const backed=offset.some(t=>t>w.t)&&offset.some(t=>t<-w.t);
   if(!backed&&(coverage<.87||gap>Math.max(2.5*w.t,dim*.028)))continue;
   if(anchors.some((f,j)=>Math.abs(offset[j])<.31*Math.min(f.w,f.h)))continue;
   const chains=[[m.p,...points.slice(m.j+1,n.j+1),n.p],
    [n.p,...points.slice(n.j+1),...points.slice(0,m.j+1),m.p]];
   const parts=chains.map(ps=>simplifyRoomRing(ps,.04));
   if(parts.some(poly=>!validRoomRing(poly)||!goodPoly(poly)))continue;
   const areas=parts.map(poly=>centroid(poly).area),ratio=Math.min(...areas)/area;
   if(ratio<(backed?.125:.195)||Math.abs(areas[0]+areas[1]-area)>area*.001)continue;
   if(parts.some(poly=>Math.max(...poly.map(p=>Math.abs(side(p))))<Math.max(dim*.042,w.t*2,short*.22)))continue;
   const score=coverage+ratio+(backed?1:0);
   if(!best||score>best.score)best={parts,score}
  }
  if(!best)continue;
  let [p,q]=best.parts;
  if(r.tag&&inPoly(r.tag,q))[p,q]=[q,p];
  const originalTag=r.tag;
  Object.assign(r,roomShape(p,originalTag),{partitioned:true});
  let id;do{id='split5_'+(++serial)}while(ids.has(id));ids.add(id);
  const twin={...r,id,...roomShape(q)};
  if(!twin.fromNet){delete twin.guess;delete twin.vote;twin.label='未分类'}
  rooms.push(twin);
  if(d.items.includes(r))d.items.push(twin);
  budget--;idx--
 }
}
