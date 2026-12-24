/* Deterministic, reversible furniture-only layout search. All distances are on
   the plan until formatting. Neither the north angle nor a luck prior is fitted. */
function geoConflicts(r){
 return r.scores.flatMap(s=>s.problems.map(p=>({...p,name:s.name.split(' · ')[0],key:[s.name,p.a,p.b].join('|')})))
}
function relocationRoom(d,b){
 return d.items.filter(r=>r.kind==='room'&&!r.auto&&(!b||b.kind!=='bed'||r.use==='bedroom')&&roomFits(r,b)).sort((r,s)=>roomArea(r)-roomArea(s))[0]
}
function canRelocate(b){
 return ['bed','desk','sofa','table','object'].includes(b.kind)&&!b.fixed&&!b.auto&&!/固定|操作台|橱柜|嵌入|衣柜|水槽|洗手|台盆|洁具|冰箱|洗衣机|灶|管井|楼梯|浴缸|坐便|马桶|暖气|落地柜|橱台|洗面|洗菜/.test(typ(b))&&(b.kind!=='object'||/茶几|电视柜|边几|边柜|矮柜|鞋柜|桌|椅|活动|床头柜/.test(typ(b)))
}
function pathClear(d,b,r,x,y){
 // Axis moves use the swept volume of the *whole* piece, not a centre ray.
 const obstacles=d.items.filter(a=>a.id!==b.id&&(furnishing(a.kind)||['wall','door','entry','screen','window','mirror'].includes(a.kind)));
 const boundary=pairs(d.boundary);
 function check(x0,y0,x1,y1){
  const a={x:b.x+Math.min(x0,x1),y:b.y+Math.min(y0,y1),w:b.w+Math.abs(x0-x1),h:b.h+Math.abs(y0-y1)};
  if(a.x<r.x-.01||a.y<r.y-.01||a.x+a.w>r.x+r.w+.01||a.y+a.h>r.y+r.h+.01)return false;
  if(r.poly&&!roomFits(r,a))return false;
  if(!polygon(a).every(p=>inPoly(p,d.boundary))||boundary.some(([l,m])=>beamHit({x1:l.x,x2:m.x,y1:l.y,y2:m.y,t:.02},a)))return false;
  return !obstacles.some(t=>linekind(t.kind)?beamHit(t,a):
   overlap([a.x,a.x+a.w],[t.x,t.x+t.w])>.001&&overlap([a.y,a.y+a.h],[t.y,t.y+t.h])>.001)
 }
 if(!x||!y)return check(0,0,x,y)?[pt(x,y)]:null;
 if(check(0,0,x,0)&&check(x,0,x,y))return [pt(x,0),pt(0,y)];
 if(check(0,0,0,y)&&check(0,y,x,y))return [pt(0,y),pt(x,0)];
 return null
}
function deltaLabel(d,v){return '图'+(v.x>0?'右':v.x<0?'左':v.y>0?'下':'上')+'移 '+lenTxt(d,Math.abs(v.x||v.y))}
const geomLabel=(g,a)=>{let l=g?.read(center(a));return l?.grid?l.grid+'宫'+(l.mount?' · '+l.mount+'方':''):'方位未定'};
function moveDoc(d,moves){let items=d.items.map(a=>moves.find(m=>m.item.id===a.id)?.item||a);return {...d,items}}
function poseQuality(d,b){
 // A small secondary metric: perpendicular envelope from outer furniture
 // edge to nearest obstacle; not a general circulation or code check.
 const r=relocationRoom(d,b);if(!r)return [0,0,0,0];
 let out=[];
 for(let ax of [0,1])for(let sign of [-1,1]){
  let n=ax?pt(0,sign):pt(sign,0),tan=normal(n),o=center(b),q=projectRange(o,tan,polygon(b)),e=projectRange(o,n,polygon(b))[1];
  let limit=projectRange(o,n,polygon(r))[1]-e;
  if(r.poly)for(const [a,c] of pairs(r.poly)){
   const m=dot(minus(a,o),tan),s=dot(minus(c,a),tan);
   const t0=(q[0]-m)/s,t1=(q[1]-m)/s;
   let lo=0,hi=1;
   if(s){lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1))}
   else if(m<q[0]||m>q[1])continue;
   if(lo>hi)continue;
   const start=dot(minus(a,o),n)-e,end=dot(minus(c,a),n);
   const l=start+lo*end,h=start+hi*end;
   if(Math.max(l,h)>=0)limit=Math.min(limit,Math.max(0,Math.min(l,h)))
  }
  for(let a of d.items){
   if(a.id===b.id||!furnishing(a.kind)&&!['wall','screen','window'].includes(a.kind))continue;
   let polyA=linekind(a.kind)?panel(a):polygon(a),a0=projectRange(o,n,polyA),b0=projectRange(o,tan,polyA);
   if(a0[1]<e||overlap(q,b0)<.01)continue;
   limit=Math.min(limit,Math.max(0,a0[0]-e))
  }
  out.push(Math.max(0,limit))
 }
 return out
}
async function layoutSearch(d,options={}){
 const base=analyze(d),old=geoConflicts(base),byKey=new Map(old.map(h=>[h.key,h])),P=d.ppm;
 const list=[],reason=[],result={base,old,list,reason,visited:0,feasible:0,checked:0,blocked:0,space:null};
 if(base.gate)reason.push(base.gate);
 if(!P)reason.push('请按图上已知尺寸标定比例，再搜索实际移距');
 if(!d.items.some(a=>a.kind==='room'))reason.push('需要标出房间范围和用途');
 if(!base.entryDoor||!d.items.some(a=>a.kind==='wall'))reason.push('需要入户门和墙线');
 if(!d.boundary?.length||!goodPoly(d.boundary))reason.push('需要有效的闭合户界');
 if(reason.length)return result;
 const diameter=options.diameter??.5,topo=buildSpace(d,{diameter}),find=(sp,id)=>sp.nodes.find(n=>n.id===id);
 result.space=topo;
 if(!topo.nodes.some(n=>n.reachable&&!n.inferred)){reason.push('当前通行直径下未找到可达的已标房间，先复核入口和墙网');return result}
 const movable=[...new Set(old.map(p=>p.b))].map(id=>d.items.find(a=>a.id===id)).filter(b=>b&&canRelocate(b)&&!(options.locked||[]).includes(b.id));
 if(!movable.length){reason.push(!old.length?'已查规则没有触发项，保留当前布置。':'当前复核项没有可直接平移的活动家具。请核对门窗、固定设备和遮挡的具体条件。');return result}
 const paths=topo.nodes.filter(a=>!a.inferred&&a.reachable);
 const candidates=[],snapshot=(s)=>s.nodes.filter(a=>a.reachable&&!a.inferred).length;
 const g=domain({...d,scope:null});
 const step=.1*P,cap=Math.min(24,Math.round((options.radius||1.6)/.1)),limited=Math.max(12,Math.floor(480/Math.max(1,movable.length)));
 function inspect(moves){
  const next=moveDoc(d,moves),r=analyze(next),hits=geoConflicts(r);
  if(r.gate||hits.length>=old.length||hits.some(h=>!byKey.has(h.key)||(h.amount||0)>(byKey.get(h.key).amount||0)+.01))return;
  const removed=old.filter(h=>!hits.some(z=>z.key===h.key)),names=[...new Set(removed.map(z=>z.name))];
  let len=moves.reduce((v,m)=>v+m.length,0),clear=moves.map(m=>poseQuality(next,m.item)),clearance=Math.min(...clear.map(z=>z.slice().sort((a,b)=>b-a)[1]));
  let privacy=removed.filter(h=>/床|镜|穿堂|门冲/.test(h.name)).length;
  candidates.push({moves,r,hits,names,removed,len,clearance,clear,privacy,solved:removed.map(h=>h.key).join(',')});
  result.feasible++
 }
 for(let b of movable.slice(0,10)){
  const r=relocationRoom(d,b);if(!r||!find(topo,r.id)?.reachable){reason.push(typ(b)+'缺少完整包含它且由入口可达的房间');continue}
  const probes=[];
  for(let i=-cap;i<=cap;i++)for(let j=-cap;j<=cap;j++){
   let n=Math.abs(i)+Math.abs(j);if(!n||n>cap)continue;
   let x=round(i*step,4),y=round(j*step,4);
   if(b.x+x<r.x||b.y+y<r.y||b.x+b.w+x>r.x+r.w||b.y+b.h+y>r.y+r.h)continue;
   result.visited++;
   let item={...b,x:b.x+x,y:b.y+y};
   if(options.keepZone&&g.read(center(b)).grid!==g.read(center(item)).grid)continue;
   let moves=pathClear(d,b,r,x,y);
   if(moves)probes.push({item,b,room:r,path:moves,x,y,length:Math.abs(x)+Math.abs(y),from:geomLabel(g,b),to:geomLabel(g,item)})
  }
  probes.sort((a,b)=>a.length-b.length);
  // Spread the budget across legal axis moves and doglegs.
  const direct=probes.filter(a=>a.path.length===1),bend=probes.filter(a=>a.path.length>1);
  const n=Math.max(1,limited-direct.length),some=bend.length<=n?bend:Array.from({length:n},(_,i)=>bend[Math.floor(i*bend.length/n)]);
  for(let m of [...direct,...some])inspect([m]);
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 let prior=options.priority||'balance';
 function merit(q){return q.removed.length*(prior==='cost'?1:10)+(prior==='privacy'?q.privacy*12:0)+q.r.ok*1.2+Math.min(q.clearance/P,1.2)*(prior==='clear'?9:1)-q.len/P*(prior==='cost'?7:.32)}
 candidates.sort((a,b)=>merit(b)-merit(a)||a.len-b.len);
 const best=[...new Map(candidates.map(q=>q.moves[0].b.id).map(id=>[id,candidates.find(t=>t.moves[0].b.id===id)])).values()].slice(0,5);
 // Combine two moves only when they are executable in this order.
 for(let i=0;i<best.length;i++)for(let j=i+1;j<best.length;j++){
  const a=best[i].moves[0],b=best[j].moves[0],path=pathClear(moveDoc(d,[a]),b.b,b.room,b.x,b.y);
  if(path)inspect([a,{...b,path}])
 }
 const ranked=candidates.sort((a,b)=>merit(b)-merit(a)||a.len-b.len);
 const shortlist=[ranked[0],ranked.slice().sort((a,b)=>a.len-b.len||merit(b)-merit(a))[0],ranked.slice().sort((a,b)=>b.clearance-a.clearance||merit(b)-merit(a))[0]];
 const seen=new Set();
 for(let q of ranked)if(!seen.has(q.solved)){shortlist.push(q);seen.add(q.solved)}
 const varied=(q,v)=>q.solved!==v.solved||q.moves.length!==v.moves.length||q.moves.some((m,i)=>m.b.id!==v.moves[i].b.id||distance(center(m.item),center(v.moves[i].item))>=.27*P);
 const priorBlocked=new Set(topo.sights.filter(s=>!s.visible&&s.a===topo.stats.entry).map(s=>s.b));
 const checked=new Set();
 for(let q of [...shortlist,...ranked]){
  if(!q||checked.has(q)||list.some(v=>!varied(q,v)))continue;
  checked.add(q);
  let next=moveDoc(d,q.moves),trialSpace=buildSpace(next,{diameter});result.checked++;
  // Keep all previously accessible rooms, and do not newly expose a bed
  // or hob to the centre of the entrance.
  if(paths.some(n=>!find(trialSpace,n.id)?.reachable)||trialSpace.sights.some(s=>s.visible&&s.a===trialSpace.stats.entry&&priorBlocked.has(s.b)&&next.items.some(a=>a.id===s.b&&['bed','stove'].includes(a.kind))))result.blocked++;
  else{
   q.reach=snapshot(trialSpace);q.before=snapshot(topo);
   q.route=q.moves.map(m=>[find(topo,m.room.id)?.distance,find(trialSpace,m.room.id)?.distance]);
   list.push(q)
  }
  if(list.length>=4||result.checked>=26)break
 }
 list.sort((a,b)=>merit(b)-merit(a)||a.len-b.len);
 if(!list.length)reason.push('本轮未找到满足条件且减少复核项的平移。可核实房界、入口、尺寸和通行直径，或保留原案。');
 result.diameter=diameter;
 return result
}
