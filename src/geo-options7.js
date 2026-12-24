// Multi-objective, bounded search. Only loose furniture may move.
// Traditional labels describe a candidate, never substitute for clearance or reachability.
function set7(d,moves){
 const items=d.items.map(b=>moves.find(m=>m.b?.id===b.id)?.item||b);
 for(const m of moves)if(!m.b)items.push(m.item);
 return {...d,items}
}
function reserve7(d,a){
 const sides=poseQuality(d,a).map(s=>s/d.ppm);
 return {sides,free:[...sides].sort((a,b)=>b-a)[1]||0}
}
function support7(d,a){
 // Test whether the back of the headboard/sofa faces a solid wall.
 if(!['bed','sofa'].includes(a.kind))return false;
 let n=vecAt(a.rot||0),o=center(a),t=normal(n),outer=projectRange(o,n,polygon(a))[1],span=projectRange(o,t,polygon(a));
 const walls=d.items.filter(b=>b.kind==='wall'&&!b.off);
 const holes=d.items.filter(b=>['entry','door','window'].includes(b.kind)&&!b.off);
 const front=(b,k)=>{
  const seg=ends(b),u=projectRange(o,n,seg),v=projectRange(o,t,seg);
  return Math.abs(u[1]-u[0])<.10*d.ppm&&Math.abs((u[0]+u[1])/2-outer)<(b.t||0)/2+.20*d.ppm&&overlap(span,v)>(span[1]-span[0])*k
 };
 return walls.some(b=>front(b,.58))&&!holes.some(b=>front(b,.12))
}
const emptyTypes7={bedroom:'bed',living:'sofa',study:'desk',dining:'table'};
function emptyRooms7(d){
 return d.items.filter(r=>!r.off&&r.kind==='room'&&!r.auto&&Object.hasOwn(emptyTypes7,r.use)&&
  !d.items.some(a=>!a.off&&a.kind===emptyTypes7[r.use]&&roomContains(r,center(a))))
}
function place7(d,r,o){
 const pool=[],P=d.ppm,g=domain({...d,scope:null}),k=emptyTypes7[r.use];
 const spec={bed:[o.bedWidth||1.5,2,'双人床'],sofa:[2.15,.91,'沙发'],desk:[1.2,.6,'书桌'],table:[1.4,.82,'餐桌']}[k];
 let newId='f7_'+uid();const margin=.13*P;
 const gates=d.items.filter(b=>!b.off&&['door','entry'].includes(b.kind));
 for(let rot of [0,90,180,270]){
  const w=P*spec[rot%180?1:0],h=P*spec[rot%180?0:1];
  if(w>r.w||h>r.h)continue;
  for(let i of [0,.2,.5,.8,1])for(let j of [0,.2,.5,.8,1]){
   const x=r.x+margin+i*(r.w-w-2*margin),y=r.y+margin+j*(r.h-h-2*margin);
   const a={id:newId,kind:k,label:'拟增'+spec[2],rot,w,h,x,y,proposal7:true};
   if(!roomFits(r,a)||!pathClear(d,a,r,0,0))continue;
   if(gates.some(b=>beamHit({...b,t:Math.max(b.t||0,P*.72)},a)))continue;
   const next={...d,items:d.items.concat(a)},back=support7(next,a),free=reserve7(next,a).free;
   if(free<.32)continue;
   const m={b:null,item:a,path:[],room:r,from:'新增',to:geomLabel(g,a),length:0,back,free};
   pool.push(m)
  }
 }
 return pool
}
async function schemes7(source,o={}){
 const d={...source,items:source.items.filter(a=>!a.off)},P=d.ppm;
 const base=analyze(d),old=geoConflicts(base),errors=[];
 const diameter=o.diameter??.5,limit=o.radius??1.6,scope=domain({...d,scope:null});
 const stats={probed:0,shortlist:0,traffic:0,rejected:0};
 const output={base,old,stats,reason:errors,variants:[],diameter};
 if(base.gate)errors.push(base.gate);
 if(!P)errors.push('请先用已知长度校准图纸比例');
 if(!d.boundary?.length||!goodPoly(d.boundary))errors.push('需核对闭合户界');
 if(!d.items.some(a=>a.kind==='wall')||!base.entryDoor)errors.push('需要墙体与入户门');
 if(o.keepZone&&d.north==null)errors.push('锁定九宫前需先标定真北');
 if(d.items.some(a=>a.kind==='building'))errors.push('仅用于单户室内布置');
 if(errors.length)return output;
 const graph=buildSpace(d,{diameter}),paths=graph.nodes.filter(n=>n.reachable&&!n.inferred);
 const empty=emptyRooms7(d).filter(r=>paths.some(p=>p.id===r.id));
 const active=d.items.filter(a=>canRelocate(a)&&!(o.locked||[]).includes(a.id));
 const add=o.add??(!active.length&&!!empty.length);
 if(!paths.length){errors.push('该通行宽度下未找到从入户门可达的房间，请复核门洞与户界。');return output}
 output.start=paths.length;output.rooms=graph.nodes.filter(a=>!a.inferred).length;
 output.total=active.length;output.add=add;
 const byKey=new Map(old.map(h=>[h.key,h])),pool=[],groups=[];
 const find=(s,id)=>s.nodes.find(a=>a.id===id),g=domain({...d,scope:null});
 const protectedSight=new Set(graph.sights.filter(s=>!s.visible&&s.a===graph.stats.entry).map(s=>s.b));
 const targets=new Set(old.flatMap(z=>[z.a,z.b]));
 active.sort((a,b)=>Number(targets.has(b.id))-Number(targets.has(a.id)));
 function inspect(moves){
  stats.probed++;
  let next=set7(d,moves),result=analyze(next),hits=geoConflicts(result);
  if(result.gate||hits.some(h=>!byKey.has(h.key)||(h.amount||0)>(byKey.get(h.key).amount||0)+.01))return;
  let removed=old.filter(h=>!hits.some(q=>q.key===h.key));
  const free=moves.map(m=>reserve7(next,m.item).free),gain=free.map((v,i)=>v-(moves[i].initial||0));
  const backed=moves.filter(m=>support7(next,m.item)).length;
  const extended=moves.filter(m=>!m.b).length;
  if(!extended&&!removed.length&&!gain.some(x=>x>.08)&&backed<=moves.filter(m=>m.wasBacked).length)return;
  if(free.some((v,i)=>v<.24&&gain[i]<-.01))return;
  let q={moves,hits,removed,extended,backed,gain:gain.reduce((a,b)=>a+b,0),free:Math.min(...free),distance:moves.reduce((s,m)=>s+m.length/P,0),
   private:removed.filter(z=>/穿堂|镜面|门冲床|两门/.test(z.name)).length,score:result.score};
  pool.push(q);return q
 }
 const priority={
  balance:q=>q.removed.length*6+q.private*1.5+q.backed*1.6+q.extended*4+Math.min(1.4,q.free)+q.gain*.6-.58*q.distance,
  clear:q=>q.free*5+q.gain+q.removed.length+.35*q.backed-.12*q.distance,
  light:q=>q.removed.length*.7+q.backed*.35-4*q.distance-1.5*q.moves.length+Math.min(q.free,.7)*.41,
  private:q=>q.private*9+q.removed.length*2+q.backed*2+q.extended*2-q.distance*.25
 };
 const wait=()=>new Promise(r=>setTimeout(r,0));
 const goal=o.goal&&Object.hasOwn(priority,o.goal)?o.goal:'balance';
 if(add){
  const rooms=o.room?empty.filter(r=>r.id===o.room):empty;
  if(!rooms.length){errors.push('没有可达且缺少对应家具的已确认房间。请先确认用途或切换为移位。');return output}
  for(let r of rooms.slice(0,5)){
   const starts=place7(d,r,o),group=[];
   for(let m of starts){const q=inspect([m]);if(q)group.push(q)}
   if(group.length)groups.push(group);
   await wait();if(o.cancel?.())return output
  }
 }else{
  if(!active.length){errors.push('没有可移动的已确认家具。可取消锁定或选择空房补配。');return output}
  for(let a of active.slice(0,10)){
   const r=relocationRoom(d,a);if(!r||!paths.some(p=>p.id===r.id))continue;
   let initial=reserve7(d,a).free,wasBacked=support7(d,a),group=[];
   let max=Math.min(24,Math.round(limit*10)),probes=[];
   for(let i=-max;i<=max;i++)for(let j=-max;j<=max;j++){
    let l=Math.abs(i)+Math.abs(j);if(!l||l>max||i&&j&&((i%2)||(j%2)))continue;
    let x=round(i*.1*P,5),y=round(j*.1*P,5),item={...a,x:a.x+x,y:a.y+y};
    if(o.keepZone&&scope.read(center(a)).grid!==scope.read(center(item)).grid)continue;
    let path=pathClear(d,a,r,x,y);if(!path)continue;
    probes.push({b:a,item,initial,wasBacked,path,room:r,length:Math.abs(x)+Math.abs(y),from:geomLabel(g,a),to:geomLabel(g,item)})
   }
   probes.sort((a,b)=>a.length-b.length);
   const cap=targets.has(a.id)?145:44;
   for(let t=0;t<Math.min(cap,probes.length);t++){
    let q=inspect([probes[Math.floor(t*Math.max(1,probes.length/cap))]]);if(q)group.push(q)
   }
   if(group.length)groups.push(group);
   await wait();if(o.cancel?.())return output
  }
 }
 const sortBy=(arr,f)=>arr.slice().sort((a,b)=>priority[f](b)-priority[f](a)||a.distance-b.distance);
 // Beam of complementary placements. Each move is rechecked with all earlier moves present.
 for(const mode of new Set([goal,'balance','light','clear','private'])){
  let lead=groups.map(z=>sortBy(z,mode)[0]).sort((a,b)=>priority[mode](b)-priority[mode](a));
  for(let i=0;i<Math.min(3,lead.length);i++){
   let chain=[...lead[i].moves];
   for(let j=i+1;j<lead.length&&chain.length<4;j++){
    const next=set7(d,chain),m=lead[j].moves[0];
    const path=m.b?pathClear(next,m.b,m.room,m.item.x-m.b.x,m.item.y-m.b.y):pathClear(next,m.item,m.room,0,0);
    if(!path)continue;
    let q=inspect([...chain,{...m,path:m.b?path:[]}]);if(q)chain=q.moves
   }
  }
 }
 stats.shortlist=pool.length;
 const orders=[...new Set([goal,add?'clear':'light',add?'private':'clear','balance','private'])],ranks=orders.map(n=>sortBy(pool,n));
 const vetted=[],seen=new Set(),distinguish=(q,r)=>q.moves.length!==r.moves.length||q.moves.some(m=>{
  let z=r.moves.find(u=>u.item.id===m.item.id);
  return !z||distance(center(z.item),center(m.item))>=P*.24||m.item.w!==z.item.w
 });
 for(let i=0;i<pool.length&&stats.traffic<26&&vetted.length<9;i++){
  for(let j=0;j<ranks.length;j++){
   let q=ranks[j][i];if(seen.has(q)||vetted.some(z=>!distinguish(q,z)))continue;
   seen.add(q);const temp=set7(d,q.moves),test=buildSpace(temp,{diameter});stats.traffic++;
   const newIds=new Set(q.moves.filter(m=>!m.b).map(m=>m.item.id));
   if(paths.some(n=>!find(test,n.id)?.reachable)||test.sights.some(s=>s.visible&&s.a===test.stats.entry&&(protectedSight.has(s.b)||newIds.has(s.b))&&temp.items.some(t=>t.id===s.b&&['bed','stove'].includes(t.kind)))){
    stats.rejected++;continue
   }
   q.reach=test.nodes.filter(a=>!a.inferred&&a.reachable).length;
   q.routes=q.moves.map(m=>[find(graph,m.room.id)?.distance,find(test,m.room.id)?.distance]);
   vetted.push(q);if(stats.traffic>=26||vetted.length>=9)break
  }
  if(i%5===0){await wait();if(o.cancel?.())return output}
 }
 for(let which of orders){
  let q=sortBy(vetted.filter(a=>!output.variants.includes(a)),which)[0];
  if(q){q.goal=which;output.variants.push(q)}
  if(output.variants.length===3)break
 }
 for(let q of sortBy(vetted,goal))if(output.variants.length<3&&!output.variants.includes(q)){q.goal=goal;output.variants.push(q)}
 if(!output.variants.length)errors.push('没有找到同时满足当前房间边界、通行和复核条件的摆法。请检查底图或更改搜索范围。');
 return output
}
