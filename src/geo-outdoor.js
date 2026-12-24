// A separate descriptive layer. It never changes the drawing or the evaluation score.
function outdoor(d){
 const items=(d.items||[]).filter(a=>!a.off);
 const blocks=items.filter(a=>['building','hill'].includes(a.kind)&&a.w>0&&a.h>0);
 const lines=items.filter(a=>a.kind==='water'||a.kind==='road');
 if(!blocks.length&&!lines.length)return '';
 const g=d.boundary?.length>=3?centroid(d.boundary):null;
 const buildings=blocks.filter(a=>a.kind==='building');
 const main=buildings.find(a=>g&&nearRect(g.O,a)<1e-6)||buildings[0];
 const O=d.pivot||g?.O||(main&&center(main));
 const row=(k,v)=>'<div class="lineItem"><span>'+k+'</span><b>'+v+'</b></div>';
 const sub=t=>'<div class="sub gap">'+t+'</div>';
 const title='<h2>外局 · 围合与弯势</h2>';
 const hasNorth=Number.isFinite(d.north);
 let html='';
 if(O){
  const same=main&&distance(center(main),O)<.01;
  const ref=d.pivot?'手动立极':same?esc(typ(main))+'中心':'户界形心';
  html+=row('参照点',ref+' ('+round(O.x)+', '+round(O.y)+')');
  // Unwrap a rectangle's corner angles around its centre; skip footprints containing O.
  const spans=[];
  for(const b of blocks){
   if(nearRect(O,b)<1e-6)continue;
   const c=ang(minus(center(b),O));
   const a=polygon(b).map(p=>norm(ang(minus(p,O))-c+180)-180);
   spans.push([c+Math.min(...a),c+Math.max(...a)]);
  }
  // Exact union of projected angular intervals in a sector, including north crossings.
  function covered(axis,width){
   const start=norm(axis)-width/2,stop=start+width,parts=[];
   for(const [l,h] of spans)for(const k of [-360,0,360]){
    if(h+k>start&&l+k<stop)parts.push([Math.max(start,l+k),Math.min(stop,h+k)]);
   }
   let end=start,sum=0;
   for(const [l,h] of parts.sort((a,b)=>a[0]-b[0])){
    sum+=Math.max(0,h-Math.max(l,end));end=Math.max(end,h);
   }
   return Math.round(sum/width*100)+'%';
  }
  if(spans.length){
   if(hasNorth){
    html+=sub('八方 · 每向 45°');
    for(let i=0;i<4;i++)html+=row(sdir[i]+' / '+sdir[i+4],covered(d.north+i*45,45)+' / '+covered(d.north+(i+4)*45,45));
   }else html+=sub('尚未标北，八方围合度待定。');
   const door=items.find(a=>a.kind==='entry'&&a.id===d.front)||items.find(a=>a.kind==='entry');
   const valid=door&&distance(...ends(door))>.01&&(door.flip!=null||atAxis(door)>.01);
   function atAxis(a){const [u,v]=ends(a);return Math.abs(cross(unit(minus(v,u)),minus(O,u)))}
   if(valid){
    const axis=bearing({north:0},door,{O});
    html+=sub('四象 · 以'+esc(typ(door))+'外法线为前，每侧 90°');
    html+=row('前朱雀 / 后玄武',covered(axis,90)+' / '+covered(axis+180,90));
    html+=row('左青龙 / 右白虎',covered(axis-90,90)+' / '+covered(axis+90,90));
   }else html+=sub('主门朝外方向未定，暂不分四象。');
   html+=sub('占比为楼体与山丘在各方向覆盖的平面角度比例。重叠只计一次，略去包含参照点的轮廓。未计高度与日照。');
  }else html+=sub('尚无参照点外的楼体或山丘可计算围合度。');
 }else html+=sub('请标出户界或主体楼，才能计算围合度和弯势相对位置。');

 // A bend requires exactly two unambiguous centreline endpoints of the same kind.
 const tol=2;
 for(const kind of ['water','road']){
  const seg=lines.filter(a=>a.kind===kind);
  if(!seg.length)continue;
  const points=[],bends=[];
  let skipped=false;
  for(const a of seg){
   const [p,q]=ends(a);
   if(!(distance(p,q)>tol)){skipped=true;continue}
   points.push({p,q,a},{p:q,q:p,a});
  }
  for(let i=0;i<points.length;i++){
   const first=points[i];
   const near=points.filter(v=>v!==first&&distance(v.p,first.p)<=tol);
   if(near.length>1)skipped=true;
   if(near.length!==1)continue;
   const second=near[0];
   if(points.indexOf(second)<i)continue;
   if(points.some(v=>v!==first&&v!==second&&distance(v.p,second.p)<=tol)){skipped=true;continue}
   const A=first.q,C=second.q,B=plus(first.p,minus(second.p,first.p),.5);
   const u=unit(minus(B,A)),v=unit(minus(C,B)),chord=distance(A,C);
   const turn=Math.acos(clip(dot(u,v),-1,1))/D;
   const name=esc(typ(first.a))+' · '+esc(typ(second.a));
   let desc='';
   if(chord<=tol||turn>179.95){
    desc='近乎折返，无法稳定估算曲率与朝向。';
   }else if(turn<.05){
    desc='近直线，曲率约为 0，无明确弯向。';
   }else{
    // Menger curvature (inverse circumradius), invariant under reversing both segments.
    const curvature=2*Math.abs(cross(u,v))/chord*(d.ppm||1);
    const inward=unit(minus(v,u));
    const rel=O&&distance(O,B)>tol?dot(inward,unit(minus(O,B))):null;
    const side=rel==null?'相对位置待定':Math.abs(rel)<.0872?'参照点近侧向':rel>0?'凹面朝向参照点':'凸面朝向参照点';
    const direction=hasNorth?'弯口朝'+sdir[sector(ang(inward)-d.north)]:'未标北，方位待定';
    desc='三点曲率约 '+Number(curvature.toPrecision(3))+(d.ppm?' m⁻¹':' px⁻¹')+'，'+direction+'，'+side+'。';
   }
   bends.push({name,turn,desc,r:O?distance(O,B):0});
  }
  html+=sub(NAMES[kind]+' · '+seg.length+' 段');
  if(!bends.length)html+=sub('未找到可判读的连续折点。请让同类线段的端点相接。');
  for(const b of bends.sort((a,b)=>a.r-b.r).slice(0,4))html+=row(b.name,'转折 '+round(b.turn)+'°')+sub(b.desc);
  if(bends.length>4)html+=sub(O?'仅列最近 4 个折点。':'仅列前 4 个折点。');
  if(skipped)html+=sub('已略过分叉或过短线段。');
 }
 if(lines.length)html+=sub('同类端点相距 2 px 内视为相接。弯口取内角平分线，曲率为三点外接圆半径的倒数，无法推断水流或车流方向。');
 return title+'<div class="group">'+html+'</div><div class="tip">外局仅描述图上几何关系，不计入评分，也不据此断吉凶。</div>';
}
