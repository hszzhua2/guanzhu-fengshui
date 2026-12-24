// The plan is the source of truth. Elevations are metres above finished floor.
function settings7(d){
 const h=+d.floorHeight||2.9;
 return {slab:.16,door:Math.min(2.13,h),sill:Math.min(.72,h*.55),head:Math.min(2.25,h),section:Math.min(1.135,h),...d.param7}
}
function readBuild7(obj,local=false){
 if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('三维参数格式错误');
 const out={};
 for(const k of local?['top','sill']:['slab','sill','head','door','section']){
  if(obj[k]==null)continue;
  const min=k==='sill'?0:k==='slab'?.01:.1;
  if(!Number.isFinite(obj[k])||obj[k]<min||obj[k]>(k==='slab'?1:30))throw Error('构件参数超限');
  out[k]=obj[k]
 }
 return out
}
function checkBuild7(d){
 const p=settings7(d),H=d.floorHeight||2.9;
 if(p.head>H||p.door>H||p.sill+.1>p.head||p.section>H||p.section<.3)return '请确认门窗顶高和剖切高度不超过层高，窗净高至少 0.10 m。';
 for(let a of d.items)if(!a.off&&a.build7){
  const sill=a.kind==='window'?(a.build7.sill??p.sill):0,top=a.build7.top??(a.kind==='window'?p.head:a.kind==='wall'?H:p.door);
  if(sill+.1>top||top>H)return typ(a)+' · '+a.id+' 的构件高度与层高或窗台冲突。'
 }
 return ''
}
function assembly7(d){
 const profile=settings7(d),H=d.floorHeight||2.9,P=d.ppm||0;
 const g=wallGraph6(d),m=x=>P?round(x/P,4):null,val=(a)=>a.kind==='window'?[a.build7?.sill??profile.sill,a.build7?.top??profile.head]:[0,a.build7?.top??(a.kind==='wall'?H:profile.door)];
 let segments=g.instances.map(a=>{
  const parent=d.items.find(t=>t.id===a.parentId);
  return {id:a.id,wallId:a.parentId,length:m(a.length),thickness:m(a.t),top:val(parent)[1],pathPx:[a.a,a.b],ringPx:a.poly}
 });
 const openings=g.openings.map(h=>{
  const a=d.items.find(t=>t.id===h.id),[sill,top]=val(a);
  return {id:h.id,type:a.kind,hostIds:h.hostIds,width:m(distance(...ends(a))),sill,top,height:round(top-sill,3),pending:!!a.auto}
 });
 let area=d.boundary?.length>2?centroid(d.boundary)?.area:null;
 let warnings=g.issues.map(t=>t.message);
 for(let h of openings)if(h.hostIds.some(id=>val(d.items.find(t=>t.id===id))[1]<h.top-.001))warnings.push(h.id+' 超过关联墙顶，请调整标高。');
 if(!P)warnings.push('未定比例，平面量保留像素，不提供实际长度。');
 if(d.boundaryAuto||d.items.some(a=>a.auto))warnings.push('包含未确认的几何，尺寸仅作候选参考。');
 return {schema:'cn.house.components.7',units:'m',planUnits:'px',ppm:P||null,height:H,profile,area:P&&area?round(area/P/P,3):null,wallLength:P?round(g.instances.reduce((s,a)=>s+a.length,0)/P,3):null,segments,openings,warnings}
}
function applied7(d,controls,local){
 const out=clone(d);
 out.param7=readBuild7(controls);out.floorHeight=controls.floorHeight;
 for(const a of out.items){
  const q=local[a.id];if(!q)continue;
  if(q.reset)delete a.build7;else a.build7=readBuild7(q,true);
  if(a.kind==='wall'&&out.ppm&&q.t>0)a.t=q.t*out.ppm
 }
 return out
}
// COCO-compatible polygon segmentations in drawing pixels, one id per solid piece.
// Preserves overlapping caps and instance provenance without flattening to a class mask.
function wallLabels7(d,g){
 const rows=g.instances.map((s,j)=>{
  const q=d.items.find(a=>a.id===s.parentId),xs=s.poly.map(t=>t.x),ys=s.poly.map(t=>t.y);
  return {id:j+1,image_id:1,category_id:1,iscrowd:0,segmentation:[s.poly.flatMap(t=>[t.x,t.y])],area:centroid(s.poly).area,bbox:[Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)],segment:s.id,wall:q.id,auto:!!q.auto,source:q.source6||'geometry',network:q.netWall7||null}
 });
 geoDownload6(JSON.stringify({info:{schema:'cn.wall.instances.7',coverage:'partial',status:'review required',units:'px',ppm:d.ppm},images:[{id:1,width:d.width,height:d.height,file_name:d.name+'.png'}],categories:[{id:1,name:'wall'}],annotations:rows}),'application/json','json','墙实例掩膜')
}
