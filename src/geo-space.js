// Pure geometry only. Coordinates, poly, path, box and distance are in plan pixels.
// Walls and windows seal regions. Doors separate regions but permit walking.
// Membership and the walking mask are intentionally independent of each other.
function buildSpace(p,opts){
 'use strict';
 opts=opts||{};
 const nodes=[],edges=[],sights=[],warnings=[],quick=!!opts.quick;
 const stats={rooms:0,reachable:0,unreachable:0,unresolved:0,visible:0,blocked:0,entry:null,step:0,diameter:0,inferred:0};
 const result={nodes,edges,sights,warnings,stats},warn=t=>{if(!warnings.includes(t))warnings.push(t)};
 const labels={garage:'车库',storage:'储藏室',utility:'家政间',other:'未分类',entry:'玄关',living:'客厅',dining:'餐厅',bedroom:'卧室',kitchen:'厨房',wc:'卫生间',balcony:'阳台',study:'书房',corridor:'过道'};
 const pt=(x,y)=>({x,y}),mid=o=>o.x1!=null?pt((o.x1+o.x2)/2,(o.y1+o.y2)/2):pt(o.x+o.w/2,o.y+o.h/2);
 const len=o=>Math.hypot(o.x2-o.x1,o.y2-o.y1),clip=(x,l,h)=>Math.min(h,Math.max(x,l)),finite=Number.isFinite;
 const isRect=o=>[o.x,o.y,o.w,o.h].every(finite)&&o.w>0&&o.h>0;
 const a=(p?.items||[]).filter(o=>o&&!o.off),rooms=a.filter(o=>o.kind==='room'&&isRect(o));
 const furniture=a.filter(o=>['bed','stove','sofa','table','desk','object'].includes(o.kind)&&isRect(o));
 const lines=a.filter(o=>['wall','screen','entry','door','window'].includes(o.kind)&&[o.x1,o.x2,o.y1,o.y2].every(finite)&&len(o)>0);
 const holes=lines.filter(o=>o.kind!=='wall'&&o.kind!=='screen'),doors=holes.filter(o=>o.kind!=='window');
 const wall=lines.filter(o=>o.kind==='wall'),screens=lines.filter(o=>o.kind==='screen');
 const entry=doors.find(o=>o.kind==='entry'&&o.id===p.front)||doors.find(o=>o.kind==='entry');
 const boundary=(p.boundary||[]).filter(t=>t&&finite(t.x)&&finite(t.y)),hasBounds=boundary.length>=3;
 if(rooms.length>128||lines.length>1100||holes.length>220||furniture.length>480||boundary.length>1200){
  warn('图元过多，拓扑分析已暂停。请先裁到单户并清理重复线。');return result
 }
 if(!rooms.length&&!hasBounds&&!wall.length){warn('缺少户界、房间或闭合墙网，暂不能建立分区。');return result}
 if(!hasBounds)warn('未描户界，仅从封闭墙网与房间框推断分区及通行。');
 if(p.boundaryAuto||a.some(o=>o.auto))warn('包含自动提取的图元或户界。缺墙、漏门及外包矩形可能产生虚假通道，须核对原图。');
 if(!entry)warn('尚未指定入户门，无法从入口计算到达路径。');
 if(doors.filter(d=>d.kind==='entry').length>1)warn('有多个入户门，动线只从当前主门起算。');
 stats.entry=entry?.id??null;
 // Restrict the grid to the plan envelope, not the drawing's sheet or title block.
 let corners=boundary.concat(rooms.flatMap(o=>[pt(o.x,o.y),pt(o.x+o.w,o.y+o.h)]));
 if(!hasBounds)corners=corners.concat(lines.flatMap(o=>[pt(o.x1,o.y1),pt(o.x2,o.y2)]));
 const X=corners.map(t=>t.x),Y=corners.map(t=>t.y),x0=Math.min(...X),y0=Math.min(...Y),dx=Math.max(...X)-x0,dy=Math.max(...Y)-y0,span=Math.max(dx,dy);
 if(!(dx>0&&dy>0&&finite(span))){warn('绘图范围不足，请补全围护边界。');return result}
 const ppm=+p.ppm>0&&finite(+p.ppm)?+p.ppm:0;
 const step=stats.step=span/(opts.segments?400:quick?116:260),ox=x0-4*step,oy=y0-4*step,W=Math.ceil(dx/step)+9,H=Math.ceil(dy/step)+9,N=W*H;
 const cx=i=>ox+(i+.5)*step,cy=j=>oy+(j+.5)*step,pos=k=>pt(cx(k%W),cy(Math.floor(k/W)));
 const ix=x=>Math.floor((x-ox)/step),iy=y=>Math.floor((y-oy)/step);
 const cell=(x,y)=>{const i=ix(x),j=iy(y);return i<0||i>=W||j<0||j>=H?-1:i+j*W};
 const widths=doors.map(len).filter(l=>l<span*.32&&l>step*2).sort((a,b)=>a-b);
 const ref=clip(widths[Math.floor(widths.length/2)]||ppm*.9||span/11,step*5,span/5);
 const mask=()=>new Uint8Array(N),zone=new Int16Array(N),inside=mask(),fixed=mask(),seal=mask(),block=mask(),gate=new Int16Array(N);
 const queue=new Int32Array(N),near=[1,-1,W,-W],allocs=[null],floor=1e-7;
 function rect(r,f){
  let il=Math.max(1,ix(r.x)),ir=Math.min(W-2,ix(r.x+r.w)),jl=Math.max(1,iy(r.y)),jr=Math.min(H-2,iy(r.y+r.h));
  if(r.poly?.length>=3){
   for(let j=jl;j<=jr;j++){
    const y=cy(j),xs=[];
    for(let k=0;k<r.poly.length;k++){
     const a=r.poly[k],b=r.poly[(k+1)%r.poly.length];
     if((a.y>y)!==(b.y>y))xs.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
    }
    xs.sort((a,b)=>a-b);
    for(let t=0;t+1<xs.length;t+=2)for(let i=Math.max(il,ix(xs[t]));i<=Math.min(ir,ix(xs[t+1]));i++)if(cx(i)>=xs[t]&&cx(i)<xs[t+1])f(i+j*W)
   }
   return
  }
  for(let j=jl;j<=jr;j++)if(cy(j)>=r.y&&cy(j)<r.y+r.h)for(let i=il;i<=ir;i++)if(cx(i)>=r.x&&cx(i)<r.x+r.w)f(i+j*W);
 }
 function scan(r,f){
  const l=len(r),ux=(r.x2-r.x1)/l,uy=(r.y2-r.y1)/l,t=Math.max((+r.t||0)/2,.61*step),ext=t+step;
  let j0=Math.max(1,iy(Math.min(r.y1,r.y2)-ext)),j1=Math.min(H-2,iy(Math.max(r.y1,r.y2)+ext));
  let il=Math.max(1,ix(Math.min(r.x1,r.x2)-ext)),ir=Math.min(W-2,ix(Math.max(r.x1,r.x2)+ext));
  for(let j=j0;j<=j1;j++){
   const y=cy(j)-r.y1;
   let left=il,right=ir;
   if(Math.abs(uy)>.001){const a=r.x1+y*ux/uy,b=ext/Math.abs(uy);left=Math.max(left,ix(a-b));right=Math.min(right,ix(a+b))}
   for(let i=left;i<=right;i++){
    const x=cx(i)-r.x1,s=x*ux+y*uy;
    if(Math.abs(x*uy-y*ux)<=t&&s>=-.53*step&&s<=l+.53*step)f(i+j*W,cx(i),cy(j));
   }
  }
 }
 // Only a parallel opening actually on the same wall may subtract its footprint.
 const openings=new Map();
 for(const r of wall){
  const u=(r.x2-r.x1)/len(r),v=(r.y2-r.y1)/len(r),cuts=[];
  for(const d of holes){
   if(Math.abs((d.x2-d.x1)*v-(d.y2-d.y1)*u)>.15*len(d))continue;
   const m=mid(d);
   if(Math.abs((m.x-r.x1)*v-(m.y-r.y1)*u)>Math.max(.7*step,(r.t||0)*.86,(d.t||0)*.72))continue;
   const c=(m.x-r.x1)*u+(m.y-r.y1)*v,h=len(d)/2;
   if(c+h>=0&&c-h<=len(r))cuts.push([c-h,c+h]);
  }
  const cut=(x,y)=>{const s=(x-r.x1)*u+(y-r.y1)*v;for(const [l,h] of cuts)if(s>=l&&s<=h)return true;return false};
  openings.set(r,cut);
  scan(r,(k,x,y)=>{if(!cut(x,y))fixed[k]=seal[k]=1});
 }
 holes.forEach((o,i)=>scan(o,k=>{seal[k]=1;gate[k]=i+1}));
 if(opts.segments&&opts.bridge){
  // Scanner gaps narrower than a fraction of a measured doorway can leak
  // to outdoors. Close only for candidate generation. The actual walls,
  // routes and visual checks continue to use the unmodified source.
  const limit=Math.floor((opts.axisGap6||Math.min(ref*.24,span*.025))/step);
  const bridges=mask();
  for(const dir of [1,W])for(let k=0;k<N;k++){
   if(!seal[k]||seal[k+dir])continue;
   for(let i=2;i<=limit+1;i++){
    const t=k+i*dir;
    if(t>=N||dir===1&&k%W+i>=W)break;
    if(!seal[t])continue;
    for(let m=k+dir;m<t;m+=dir)bridges[m]=1;
    break
   }
  }
  for(let k=0;k<N;k++)if(bridges[k])seal[k]=1
 }
 function initializeDomain(){
  if(hasBounds){
   for(let j=1;j<H-1;j++){
    const y=cy(j),xs=[];
    for(let t=0;t<boundary.length;t++){
     const r=boundary[t],s=boundary[(t+1)%boundary.length];
     if((r.y>y)!==(s.y>y))xs.push(r.x+(y-r.y)*(s.x-r.x)/(s.y-r.y));
    }
    xs.sort((a,b)=>a-b);
    for(let t=0;t+1<xs.length;t+=2)for(let i=ix(xs[t]);i<=ix(xs[t+1]);i++)if(cx(i)>=xs[t]&&cx(i)<xs[t+1])inside[i+j*W]=1;
   }
  }else{
   const ext=mask();let n=1;ext[0]=1;queue[0]=0;
   for(let q=0;q<n;q++)for(const d of near){
    const k=queue[q]+d;if(k>=0&&k<N&&!ext[k]&&!seal[k]){ext[k]=1;queue[n++]=k}
   }
   for(let k=0;k<N;k++)inside[k]=ext[k]?0:1;
  }
  for(const r of rooms)if(!hasBounds||r.use==='balcony')rect(r,k=>{inside[k]=1});
  // Automatic bounding rectangles can include a thin strip *outside* an outer
  // wall. Do not let that strip turn into a path around the end of a wall.
  if(p.boundaryAuto&&boundary.length===4&&!p.fromWalls){
   const minX=Math.min(...boundary.map(b=>b.x)),maxX=Math.max(...boundary.map(b=>b.x));
   const minY=Math.min(...boundary.map(b=>b.y)),maxY=Math.max(...boundary.map(b=>b.y));
   const remove=r=>rect(r,k=>{if(!seal[k])inside[k]=0});
   for(const o of lines){
    if(o.kind==='screen'||o.kind==='door')continue;
    const tol=Math.max(1.5*step,Math.min(ref*.29,Math.max(o.t||0,ref*.17)));
    const m=mid(o),x=Math.min(o.x1,o.x2),y=Math.min(o.y1,o.y2);
    if(Math.abs(o.y2-o.y1)<=step){
     if(m.y>minY&&m.y-minY<=tol)remove({x,y:minY,w:len(o),h:m.y-minY});
     if(m.y<maxY&&maxY-m.y<=tol)remove({x,y:m.y,w:len(o),h:maxY-m.y});
    }
    if(Math.abs(o.x2-o.x1)<=step){
     if(m.x>minX&&m.x-minX<=tol)remove({x:minX,y,w:m.x-minX,h:len(o)});
     if(m.x<maxX&&maxX-m.x<=tol)remove({x:m.x,y,w:maxX-m.x,h:len(o)});
    }
   }
  }
  for(let k=0;k<N;k++)if(!inside[k]||seal[k])zone[k]=-1;
 }
 initializeDomain();
 // Keep semantic room labels separate even when a living/dining space is open.
 function add(r,id,box,name){
  const node={id,label:name,use:r?.use||'other',x:mid(box).x,y:mid(box).y,box:{x:box.x,y:box.y,w:box.w,h:box.h},items:[],inferred:!r,suggest:null,reason:'',reachable:null,path:[],via:[],distance:null,poly:[]};
  nodes.push(node);allocs.push({node,r,cells:[],width:0,height:0});return nodes.length;
 }
 function splitNamedRooms(){
  const designated=rooms.map(r=>({r,i:add(r,r.id,r,r.label||labels[r.use]||'未分类')}));
  for(const {r,i} of designated.sort((a,b)=>a.r.w*a.r.h-b.r.w*b.r.h)){
   // A rectangle sometimes crosses a partition. Keep the component containing the tag, or the largest part.
   const tag=r.tag&&finite(r.tag.x)&&finite(r.tag.y)?cell(r.tag.x,r.tag.y):-1;
   let chunk=[],best=0;
   rect(r,k=>{if(!zone[k])zone[k]=-2});
   rect(r,k=>{
    if(zone[k]!==-2)return;
    queue[0]=k;zone[k]=-3;let n=1,weight=0;
    for(let q=0;q<n;q++){
     const s=queue[q];if(s===tag)weight=N;
     for(const d of near)if(zone[s+d]===-2){zone[s+d]=-3;queue[n++]=s+d}
    }
    if(n+weight>best){best=n+weight;chunk=queue.slice(0,n)}
   });
   rect(r,k=>{if(zone[k]===-3)zone[k]=0});
   for(const s of chunk)zone[s]=i;
  }
 }
 splitNamedRooms();
 // Empty connected fragments are potential hallways or rooms without OCR labels.
 function partitionRemainder(){
  let inferred=0;
  for(let k=0;k<N;k++)if(zone[k]===0){
   const adjacent=new Map(),touch=new Set();let n=1,x=W,y=H,u=0,v=0;
   queue[0]=k;zone[k]=-2;
   for(let q=0;q<n;q++){
    const b=queue[q],i=b%W,j=Math.floor(b/W);
    x=Math.min(x,i);u=Math.max(u,i);y=Math.min(y,j);v=Math.max(v,j);
    for(const d of near){
     const r=b+d,t=zone[r];
     if(!t){zone[r]=-2;queue[n++]=r}
     else if(t>0)adjacent.set(t,(adjacent.get(t)||0)+1);
     else if(gate[r]&&holes[gate[r]-1].kind!=='window')touch.add(gate[r]);
    }
   }
   const area=n*(step/ref)**2,minSide=Math.min(u-x+1,v-y+1)*step/ref;
   const narrow=touch.size===0&&!adjacent.size&&minSide<.72;
   const alcove=touch.size===0&&adjacent.size===1&&area<5;
   const ok=!narrow&&!alcove&&n>=12&&minSide>.34&&area>=(touch.size>=2 ? .42 : adjacent.size ? .91 : .67);
   let z=-1;
   if(ok&&inferred<60){
    const rect={x:cx(x)-step/2,y:cy(y)-step/2,w:(u-x+1)*step,h:(v-y+1)*step};
    const hall=touch.size>=2&&area<8&&(minSide<2.15||area<3.5);
    inferred++;
    let identifier='@zone'+inferred;
    while(nodes.some(n=>n.id===identifier))identifier+='_';
    z=add(null,identifier,rect,(hall?'候选过道 ':'候选分区 ')+inferred);
    allocs[z].hall=hall;
    allocs[z].merged=area>22&&touch.size>=2;
   }else if(ok)warn('未标注分区多于 60 个，已截断。请裁剪单户并清理图元。');
   else if(adjacent.size&&!opts.segments)z=[...adjacent].filter(([i])=>!allocs[i].r?.poly).sort((a,b)=>b[1]-a[1])[0]?.[0]??-1;
   for(let q=0;q<n;q++)zone[queue[q]]=z;
  }
  for(let k=0;k<N;k++)if(zone[k]>0)allocs[zone[k]].cells.push(k);
  stats.inferred=inferred;
  if(inferred)warn('新增 '+inferred+' 个候选分区。按墙、门窗和未覆盖区域推断，采纳前请校对。');
  if(!nodes.length)warn('未形成可用分区。请补全户界、房间或缺失的围护墙线。');
 }
 partitionRemainder();
 // Find the largest axis-aligned rectangle contained in each inferred region.
 // A bounding box would often cross a wall at a concave corner.
 function sizeCandidates(){
  const heights=new Int16Array(W),left=new Int16Array(W),tall=new Int16Array(W);
  for(let j=1;j<H-1;j++){
   for(let i=1;i<W-1;){
    const z=zone[i+j*W];
    if(z<=0||!opts.segments&&!allocs[z].node.inferred){i++;continue}
    let n=0;
    while(i<W-1){
     const k=i+j*W,active=zone[k]===z;
     const h=active?(heights[i]=(zone[k-W]===z?heights[i]+1:1)):0;
     let l=i;
     while(n>0&&tall[n-1]>h){
      --n;l=left[n];const area=(i-l)*tall[n],v=allocs[z];
      if(area>(v.area||0)){
       v.area=area;
       v.node.box={x:ox+l*step,y:oy+(j+1-tall[n])*step,w:(i-l)*step,h:tall[n]*step};
      }
     }
     if(!active)break;
     if(!n||h>tall[n-1]){left[n]=l;tall[n++]=h}
     i++;
    }
   }
  }
 }
 sizeCandidates();
 // Follow the outer ring. Start at the topmost leftmost cell; interior holes
 // remain represented by the occupancy grid, never used to author a new wall.
 function contour(z){
  const cells=allocs[z].cells;if(!cells.length)return [];
  const ring=[],start=cells[0],turn=[1,W,-1,-W],isRight=[0,-1,-W-1,-W],isLeft=[-W,0,-1,-W-1];
  let v=start,d=0,old=-1;
  for(let t=0;t<=4*cells.length;t++){
   if(d!==old)ring.push(pt(ox+step*(v%W),oy+step*Math.floor(v/W)));
   old=d;v+=turn[d];if(v===start)break;
   for(const r of [(d+1)%4,d,(d+3)%4]){
    if(zone[v+isRight[r]]===z&&zone[v+isLeft[r]]!==z){d=r;break}
   }
  }
  return ring;
 }
 const owners=new Map();
 function representatives(){
  for(let z=1;z<allocs.length;z++){
   const {node,cells,r}=allocs[z];
   if(!cells.length){warn('部分房间在围护之外、相互重叠或被墙完全覆盖，须核对。');continue}
   if(!quick){node.poly=contour(z);node.floorArea=cells.length*step*step;node.cellStep=step}
   if(r?.poly&&r.tag){node.x=r.tag.x;node.y=r.tag.y}
   if(!r){
    const q=mid(node.box);node.x=q.x;node.y=q.y;
   }
   let best=Infinity;
   for(const k of cells){
    const {x,y}=pos(k),val=(x-node.x)**2+(y-node.y)**2;
    if(val<best){best=val;allocs[z].focus=k}
   }
   Object.assign(node,pos(allocs[z].focus));
  }
 }
 representatives();
 if(opts.segments)return result;
 let unmatched=0,partial=0;
 for(const f of furniture){
  const counts=new Map();let n=0;
  rect(f,k=>{n++;if(zone[k]>0)counts.set(zone[k],(counts.get(zone[k])||0)+1)});
  const m=mid(f),c=zone[cell(m.x,m.y)],top=[...counts].sort((a,b)=>b[1]-a[1]||(b[0]===c?1:a[0]===c?-1:0))[0];
  let z=top?top[0]:c;
  if(!(z>0)||n&&top&&top[1]<n*.4){unmatched++;continue}
  if(top&&top[1]<n*.7)partial++;
  allocs[z].node.items.push(f.id);owners.set(f.id,z);
 }
 if(partial)warn(partial+' 件家具仅有部分投影位于对应分区。按最大重叠归属，需校对。');
 if(unmatched)warn(unmatched+' 件家具无法稳定归属，检查是否跨墙、越界或房间遗漏。');
 stats.unmatched=unmatched;stats.partial=partial;
 const names=[
  ['wc',/卫浴|卫生间|公卫|主卫|次卫|洗手间|厕所|盥洗|浴室|洗漱|浴厕|洗浴|坐便|马桶|淋浴|浴缸|冲厕|bathroom|toilet|\bwc\b/i],
  ['kitchen',/厨房|厨区|灶台|灶具|双眼灶|电灶|燃气灶|kitchen|cooker|stove/i],
  ['bedroom',/主卧|次卧|卧房|卧室|卧[一二三四\d]|客卧|儿童房|老人房|主人房|客房|双人床|单人床|bedroom/i],
  ['living',/起居|客厅|客餐厅|沙发|living|lounge|sofa/i],
  ['dining',/餐厅|餐区|餐桌|dining/i],
  ['balcony',/阳台|露台|balcony|terrace/i],['study',/书房|书斋|读书区|study room|office/i],
  ['entry',/门厅|玄关|入户区|入户过道|entrance hall|foyer/i]
 ];
 function semantic(z){
  const {node,r,hall,merged}=allocs[z],hints=[];
  const vote=(use,s,how)=>{if(use&&s)hints.push({use,s,how})};
  if(r?.guess&&r.vote>=60&&labels[r.guess])vote(r.guess,2,(r.fromNet?'语义分区提示':'房形、图面纹理及门窗特征提示')+labels[r.guess]+'（模型支持度 '+r.vote+'%）');
  let title=String(r?.tag?.text||r?.label||'').trim();
  const text=names.find(([,exp])=>exp.test(title))?.[0];
  if(text)vote(text,r?.auto?5:6,'房间文字“'+title.slice(0,28)+'”');
  for(const f of furniture)if(owners.get(f.id)===z){
   const label=String(f.label||'');
   const key=({bed:'bedroom',stove:'kitchen',sofa:'living',desk:'study'})[f.kind];
   const low=({bed:'床',stove:'灶台',sofa:'沙发',desk:'书桌'})[f.kind];
   const strength=({bed:5,stove:5,sofa:4,desk:2})[f.kind]||0;
   if(key)vote(key,strength,'区内有'+low);
   else{
    if(/水槽/.test(label)&&/盥洗盆/.test(label))continue;
    const category=names.find(([,exp])=>exp.test(label))?.[0];
    if(category)vote(category,4,'区内有'+label.slice(0,24));
    else if(/电视柜|茶几/.test(label))vote('living',1,'区内有'+label.slice(0,24));
    else if(/书桌|写字台/.test(label))vote('study',2,'区内有书桌');
    else if(/鞋柜|换鞋凳/.test(label))vote('entry',2,'区内有鞋柜或换鞋凳');
    else if(/水槽|操作台|冰箱/.test(label))vote('kitchen',2,'区内有'+label.slice(0,24));
    else if(/衣柜/.test(label))vote('bedroom',1,'区内有衣柜');
   }
  }
  if(!text&&hall&&edges.some(e=>e.kind==='entry'&&(e.a===node.id||e.b===node.id)))vote('entry',2,'狭长分区邻接入户门和室内门');
  const sums=new Map();
  for(const h of hints){
   const k=sums.get(h.use)||{use:h.use,total:0,how:[]};
   if(!k.how.includes(h.how)){k.total+=h.s;k.how.push(h.how);sums.set(h.use,k)}
  }
  const [best,second]=[...sums.values()].sort((x,y)=>y.total-x.total);
  const known=node.use!=='other';
  if(!best){
   node.reason=known?'沿用已标注用途，暂无独立家具线索。':hall?'邻接多扇门的狭长区域，可能是过道。':'用途线索不足，待补房间名称或家具。';
  }else{
   const uncertain=second&&best.total-second.total<=1&&second.total>=3;
   if(!merged&&!uncertain&&best.total>=2)node.suggest=best.use;
   const show=v=>v.how.slice(0,3).join('、');
   node.reason=show(best)+(uncertain?'，另有'+show(second)+'。混合用途请复核。':best.total<2?'。单一弱线索，暂不分类。':best.total<=2?'。弱线索，需复核。':'。');
   if(merged)node.reason+='分区较大并邻接多扇门，可能跨越多个房间，需先核实隔墙。';
   if(node.suggest&&known&&node.suggest!==node.use)node.reason+='与当前用途不一致，保留原标注。';
   if(!known&&node.inferred&&node.suggest)node.label='候选'+labels[node.suggest]+' '+node.id.replace(/\D/g,'');
  }
 }
 // Sample the two normals of each opening. Never link a window as a door.
 const outside='@outside',states=[];
 function sample(o){
  const l=len(o),m=mid(o),ux=(o.x2-o.x1)/l,uy=(o.y2-o.y1)/l;
  const at=(s,t)=>cell(m.x+s*ux-t*uy,m.y+s*uy+t*ux);
  const jump=Math.max(step*1.15,(o.t||0)*.5+.5*step),limit=jump+Math.max(2*step,ref*.23);
  function probe(sign,s){
   for(let t=jump;t<=limit+floor;t+=step*.72){
    const k=at(s,sign*t);
    if(k<0||!inside[k])return {z:outside,k:-1};
    if(zone[k]>0)return {z:allocs[zone[k]].node.id,k};
    if(fixed[k]||gate[k]&&holes[gate[k]-1]!==o)break;
   }
   return {z:null,k:-1};
  }
  function side(sign){
   const votes=new Map();
   for(const frac of [0,.23,-.23,.38,-.38]){
    const {z}=probe(sign,frac*l);
    if(z!=null)votes.set(z,(votes.get(z)||0)+(frac===0?2:1));
   }
   return [...votes].sort((x,y)=>y[1]-x[1])[0]?.[0]??null;
  }
  const left=side(-1),right=side(1);
  let one=left,two=right;
  if(o.kind==='entry'&&one!==outside&&two!==outside){
   // In a loose automatic envelope an entrance may lie well inside the box.
   // Explicit hand-set direction is useful here. Otherwise flag the ambiguity.
   if(o.flip!=null){if(o.flip)one=outside;else two=outside}
   else if(one==null&&two!=null)one=outside;
   else if(two==null&&one!=null)two=outside;
  }
  if(one===two){if(one===outside)one=null;else two=null}
  const isBalcony=nodes.some(n=>n.use==='balcony'&&(one===n.id||two===n.id));
  const slide=o.kind==='window'&&o.sliding===true&&isBalcony&&one!==outside&&two!==outside&&one!=null&&two!=null;
  const allowed=(o.kind!=='window'||slide)&&!o.closed;
  const e={a:one,b:two,id:o.id,kind:o.kind,x:m.x,y:m.y,pass:false};
  if(o.kind==='entry'&&one!==outside&&two===outside){e.a=two;e.b=one}
  if(o.kind==='entry'&&e.a!==outside){warn('有入户门两侧均在户界内，未推测门内方向。请调整户界或指定门朝向。');e.a=null}
  if(o.kind==='door'&&(one===outside||two===outside))warn('有内门朝向户界之外，请检查是否应改为入户门或修正户界。');
  if(isBalcony&&o.kind==='window'&&!slide&&one!==outside&&two!==outside)warn('阳台与房内之间标为窗，未视作通道。若实际为落地通行门，请改标为门。');
  const record={o,edge:e,at,m,allowed,left:one,right:two,jump,limit,l};
  edges.push(e);states.push(record);return record;
 }
 holes.forEach(sample);
 for(let z=1;z<allocs.length;z++)semantic(z);
 function walkMask(){
  for(let k=0;k<N;k++)block[k]=!inside[k]||fixed[k]||gate[k]&&!states[gate[k]-1].allowed?1:0;
  for(const s of screens)scan(s,k=>{block[k]=1});
  for(const f of furniture)rect(f,k=>{block[k]=1});
 
  // Optional circular walking test in metres. Chamfer distance approximates the
  // free radius. Extend the entrance outside for erosion only, never for routing.
  if(opts.diameter>0&&!ppm)warn('尚未标定比例，足迹尺寸未启用，暂按点通行。');
  if(ppm&&opts.diameter>0&&finite(+opts.diameter)){
   stats.diameter=+opts.diameter;
   const rad=Math.min(span,ppm*stats.diameter/2)/step,dist=new Float32Array(N);
   for(let k=0;k<N;k++)dist[k]=block[k]?0:1e5;
   for(const {o,edge,l,at,left,allowed} of states)if(o.kind==='entry'&&allowed&&edge.a===outside&&edge.b!=null){
    const half=Math.min(l/2,span*1.5);
    for(let s=-half+step*.45;s<half;s+=step*.5){
     for(let j=0;j<=Math.min(Math.ceil(rad*2+5),Math.max(H,W)*2);j++){
      const k=at(s,(left===outside?-1:1)*j*step/2);
      if(k<0)break;
      if(!inside[k]&&!fixed[k])dist[k]=1e5;
     }
    }
   }
   for(let k=W+1;k<N-W-1;k++)if(dist[k])dist[k]=Math.min(dist[k],1+dist[k-1],1+dist[k-W],Math.SQRT2+dist[k-W-1],Math.SQRT2+dist[k-W+1]);
   for(let k=N-W-2;k>=W+1;k--)if(dist[k])dist[k]=Math.min(dist[k],1+dist[k+1],1+dist[k+W],Math.SQRT2+dist[k+W-1],Math.SQRT2+dist[k+W+1]);
   for(let k=0;k<N;k++)if(dist[k]-.5<rad)block[k]=1;
  }
 }
 walkMask();
 const starts=[];
 let front=null,startPoint=null;
 for(const {o,edge,at,allowed,left,right,l,limit} of states){
  if(o===entry)front=edge;
  if(!allowed||edge.a==null||edge.b==null||edge.a===edge.b)continue;
  if(o.kind!=='entry'&&(edge.a===outside||edge.b===outside))continue;
  // A crossing requires a clear strip through the opening itself and contact
  // with the correct interior cell on each side. Do not jump over a cabinet.
  const samples=clip(Math.ceil(l/step),5,42);
  for(let n=0;n<=samples;n++){
   const s=n===0?0:(Math.ceil(n/2)*(n%2?1:-1)*l/(samples+1));
   if(Math.abs(s)>l*.47)continue;
   const center=at(s,0),sides=[];let ok=true;
   if(center>=0&&inside[center]&&block[center])continue;
   for(const sign of [-1,1]){
    const expected=sign<0?left:right;
    if(expected===outside)continue;
    let end=-1;
    for(let t=0;t<=limit+step;t+=step*.42){
     const k=at(s,sign*t);
     if(k<0||!inside[k]){
      if(o.kind==='entry'&&t<Math.max(step*1.5,(o.t||0)*.6))continue;
      break;
     }
     if(block[k])break;
     if(zone[k]>0&&allocs[zone[k]].node.id===expected){end=k;break}
    }
    if(end<0){ok=false;break}
    sides.push(end);
   }
   if(ok&&sides.length){
    edge.pass=true;
    if(o===entry){
     starts.push(sides[0]);
     startPoint=pt(edge.x+s*(o.x2-o.x1)/l,edge.y+s*(o.y2-o.y1)/l);
     if(s!==0)warn('入户门中心附近有遮挡，通行改从门洞内可通过的偏侧点起算。');
    }
    break;
   }
  }
 }
 // Open contacts between named zones must not cross a window, a wall, or a door.
 function contactsBetweenRooms(){
  const contacts=new Map();
  for(let k=0;k<N;k++)if(zone[k]>0)for(const d of [1,W]){
   const u=zone[k],v=zone[k+d];if(v<=0||u===v)continue;
   const t=Math.min(u,v)*1024+Math.max(u,v);
   let c=contacts.get(t);if(!c){c={u,v,all:[],free:[]};contacts.set(t,c)}
   c.all.push(k);if(!block[k]&&!block[k+d])c.free.push(k);
  }
  for(const {u,v,all,free} of contacts.values())if(all.length*step>=Math.min(ref*.20,step*5)){
   const cs=free.length?free:all;
   const loc=pos(cs[Math.floor(cs.length/2)]);
   edges.push({a:allocs[u].node.id,b:allocs[v].node.id,id:null,kind:'open',...loc,pass:free.length>0});
  }
 }
 contactsBetweenRooms();
 const canRoute=front&&front.a===outside&&front.b!=null;
 if(entry&&!canRoute)warn('未能定位入户门内侧，暂不推断各区可达性。');
 if(canRoute&&!starts.length)warn('入户门附近未找到可通行栅格，请检查门洞、墙线、遮挡和比例。');
 function tracePaths(){
  if(canRoute&&starts.length){
   const previous=new Int32Array(N);previous.fill(-1);
   const dirs=[1,-1,W,-W,W+1,W-1,-W+1,-W-1];
   let n=0;
   for(const s of starts)if(!block[s]&&previous[s]<0){queue[n++]=s;previous[s]=s}
   for(let q=0;q<n;q++){
    const s=queue[q];
    for(let i=0;i<8;i++){
     const d=dirs[i],t=s+d;
     if(block[t]||previous[t]!==-1)continue;
     if(i>=4){
      const h=d>0?W:-W;
      if(block[s+h]||block[t-h])continue;
     }
     previous[t]=s;queue[n++]=t;
    }
   }
   // Walk through all grid cells touched by a line. A diagonal meeting the
   // corner of a solid cell is rejected too. Used only to simplify a valid path.
   function clear(a,b,visit){
    let k=a,x=a%W,y=Math.floor(a/W);
    const dx=b%W-x,dy=Math.floor(b/W)-y,sx=Math.sign(dx),sy=Math.sign(dy)*W,ax=Math.abs(dx),ay=Math.abs(dy);
    let i=0,j=0;
    while(i<ax||j<ay){
     const delta=(2*i+1)*ay-(2*j+1)*ax;
     if(delta===0){if(block[k+sx]||block[k+sy])return false;k+=sx+sy;i++;j++}
     else if(delta<0){k+=sx;i++}
     else{k+=sy;j++}
     if(block[k])return false;
     if(visit)visit(k);
    }
    return true;
   }
   for(let z=1;z<allocs.length;z++){
    const {node,cells}=allocs[z];let best=-1,cost=Infinity;
    for(const k of cells)if(previous[k]!==-1){
     const {x,y}=pos(k),val=(x-node.x)**2+(y-node.y)**2;
     if(val<cost){best=k;cost=val}
    }
    node.reachable=best!==-1;
    if(!node.reachable)continue;
    const rev=[];
    for(let k=best;k!==previous[k];k=previous[k])rev.push(k);
    rev.push(starts[0]);rev.reverse();
    const mark=k=>{
     if(zone[k]<=0)return;
     const id=allocs[zone[k]].node.id;
     if(node.via[node.via.length-1]!==id)node.via.push(id);
    };
    mark(rev[0]);
    node.path.push({...startPoint},pos(rev[0]));
    for(let i=0;i<rev.length-1;){
     let j=i+1,limit=Math.min(rev.length-1,i+512);
     while(j<limit){
      const t=Math.min(limit,i+2*(j-i));if(!clear(rev[i],rev[t]))break;
      j=t;
     }
     let hi=Math.min(limit,i+2*(j-i)-1);
     while(hi>j){
      const t=Math.ceil((hi+j)/2);if(clear(rev[i],rev[t]))j=t;else hi=t-1;
     }
     clear(rev[i],rev[j],mark);
     node.path.push(pos(rev[j]));i=j;
    }
    let length=0;
    for(let i=1;i<node.path.length;i++){
     const a=node.path[i-1],b=node.path[i];length+=Math.hypot(a.x-b.x,a.y-b.y);
    }
    node.distance=length;
   }
  }else if(canRoute)for(const n of nodes)n.reachable=false;
 }
 tracePaths();
 // Visibility is geometric, independent of the walking mask. Windows transmit
 // a sightline, unknown furniture heights are not invented.
 const opaque=[...wall,...screens].filter(o=>o.height==null||o.height>=1.5).concat(doors.filter(o=>o.closed));
 const tallItems=furniture.filter(o=>o.height>=1.5);
 function occlusion(from,to,skip){
  const u=to.x-from.x,v=to.y-from.y;
  let best=1,blocker=null;
  for(const o of opaque){
   const x=o.x1-from.x,y=o.y1-from.y,r=o.x2-o.x1,s=o.y2-o.y1,den=u*s-v*r;
   if(Math.abs(den)<floor)continue;
   const t=(x*s-y*r)/den,q=(x*v-y*u)/den;
   if(t<=floor||t>=best||q<0||q>1)continue;
   if(openings.get(o)?.(from.x+t*u,from.y+t*v))continue;
   best=t;blocker=o.id;
  }
  for(const o of tallItems)if(o.id!==skip){
   let t=0,hi=1;
   for(const [x,d,a,b] of [[from.x,u,o.x,o.x+o.w],[from.y,v,o.y,o.y+o.h]]){
    if(Math.abs(d)<floor){if(x<a||x>b){hi=-1;break}continue}
    let lo=(a-x)/d,h=(b-x)/d;
    if(lo>h)[lo,h]=[h,lo];
    t=Math.max(t,lo);hi=Math.min(hi,h);
   }
   if(t<=hi&&t<best){best=t;blocker=o.id}
  }
  return blocker;
 }
 const targets=furniture.filter(o=>['bed','stove','sofa'].includes(o.kind));
 const checks=entry?[entry,...doors.filter(o=>o!==entry)]:doors;
 if(checks.length*targets.length>480)warn('视线组合过多，仅列前 480 条，优先入户门。');
 for(const o of checks)for(const f of targets){
  if(sights.length>=480)break;
  const from=mid(o),to=mid(f),blocker=o.closed?o.id:occlusion(from,to,f.id);
  sights.push({a:o.id,b:f.id,from,to,visible:blocker==null,blocker});
 }
 stats.rooms=nodes.length;
 stats.reachable=nodes.filter(n=>n.reachable===true).length;
 stats.unreachable=nodes.filter(n=>n.reachable===false).length;
 stats.unknown=nodes.length-stats.reachable-stats.unreachable;
 stats.unresolved=edges.filter(e=>e.a==null||e.b==null).length;
 stats.visible=sights.filter(s=>s.visible).length;
 stats.blocked=sights.length-stats.visible;
 if(stats.unresolved)warn(stats.unresolved+' 处门窗两侧归属不明确，请复核门洞位置或分区。');
 if(stats.unreachable)warn(stats.unreachable+' 个分区未找到到达路径。可能因缺门、漏画开放口、障碍物或栅格精度所致。');
 return result;
}

