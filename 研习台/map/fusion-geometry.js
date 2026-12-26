'use strict';
// Site-scale WGS84 tangent plane. +X east, +Y elevation (metres), +Z south.
// All surfaces, footprints, picked points and annotation tips use the same two
// triangles per DEM cell. Interpolation must agree even on steep triangles.
function siteFrame(d){
 const rad=Math.PI/180,lat=(d.north+d.south)/2,lng=(d.east+d.west)/2;
 const a=6378137,e2=.006694379990141316,den=1-e2*Math.sin(lat*rad)**2;
 const east=rad*a*Math.cos(lat*rad)/Math.sqrt(den),north=rad*a*(1-e2)/den**1.5;
 const width=(d.east-d.west)*east,depth=(d.north-d.south)*north;
 const xy=([lon,latitude])=>[(lon-lng)*east,(lat-latitude)*north];
 const ll=(x,z)=>[lat-z/north,lng+x/east];
 function altitude(x,z){
  const u=Math.max(0,Math.min(d.w-1,(x/width+.5)*(d.w-1))),v=Math.max(0,Math.min(d.h-1,(z/depth+.5)*(d.h-1)));
  const i=Math.min(d.w-2,Math.floor(u)),j=Math.min(d.h-2,Math.floor(v)),k=i+j*d.w,s=u-i,t=v-j;
  return s+t<=1?d.z[k]*(1-s-t)+d.z[k+1]*s+d.z[k+d.w]*t:
   d.z[k+d.w+1]*(s+t-1)+d.z[k+1]*(1-t)+d.z[k+d.w]*(1-s)
 }
 const world=([lat,lon])=>{const [x,z]=xy([lon,lat]);return [x,altitude(x,z),z]};
 return {width,depth,lat,lng,xy,ll,world,altitude}
}
// Minimum-area enclosing rectangle, long-axis azimuth modulo 180°.
// A footprint alone does not identify an entrance or a facing direction.
function planMetrics(ring){
 let best=null;
 for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z);
  if(len<.01)continue;
  const c=(u-x)/len,s=(v-z)/len;
  let lo=Infinity,hi=-Infinity,b=Infinity,t=-Infinity;
  for(const [X,Z] of ring){
   const a=X*c+Z*s,k=Z*c-X*s;
   lo=Math.min(a,lo);hi=Math.max(a,hi);b=Math.min(k,b);t=Math.max(k,t)
  }
  const w=hi-lo,h=t-b;
  if(!best||w*h<best.area){
   const C=w>=h?c:-s,S=w>=h?s:c;
   best={cx:((lo+hi)*c-(t+b)*s)/2,cz:((lo+hi)*s+(t+b)*c)/2,c:C,s:S,
    wide:Math.max(w,h),deep:Math.min(w,h),area:w*h,bearing:(Math.atan2(C,-S)*180/Math.PI+180)%180}
  }
 }
 return best
}
const heightSources={
 'way/638473398':[29.5,'故宫博物院 · 保和殿','https://www.dpm.org.cn/explore/building/236434.html'],
 'way/638449347':[35.05,'故宫博物院 · 含台基','https://www.dpm.org.cn/explore/building/236465.html'],
 'way/114393168':[13,'香港古物古迹办事处 · 约数','https://www.amo.gov.hk/sc/heritage-trails/ping-shan-heritage-trail/tsui-sing-lau-pagoda/index.html']
};
const shapeLabels={hip:'庑殿顶',gable:'双坡顶',pyramid:'攒尖顶','hip-gable':'歇山顶',doubleHip:'重檐庑殿顶',doubleHipGable:'重檐歇山顶',tower:'层塔出檐',ring:'环形双坡顶',flat:'平顶',stepped:'阶梯式屋面',mansard:'折线坡顶',barrel:'拱形顶',courtyard:'院落坡屋面'};
const roofKeys={hipped:'hip',gabled:'gable',pyramidal:'pyramid',mansard:'mansard',flat:'flat'};
function shapeFor(row,n,m,holes,area,H){
 const record=window.MEASURED?.[row.id]||{},tag=window.ROOF_TAGS?.[row.id];
 const historic=[1,2,3,4,5,6,8,9,11,12,13].includes(n);
 const pitched=historic&&area/m.area>.90&&!holes.length&&m.deep>3&&m.wide<100&&H.h>3&&H.h<40;
 let type=record.roof||roofKeys[tag];
 let basis=record.roof?'文献定形 · 构造示意':tag?'地图屋顶标签':'类型推定';
 if(!type&&n===3&&holes.length===1)type='ring';
 if(!type&&row.id==='relation/6710338')type='courtyard';
 if(!type&&row.name?.includes('迪士尼站'))type='barrel';
 if(!type&&n===16&&row.name?.includes('滙豐總行'))type='stepped';
 if(n===9&&row.name?.includes('剧场'))type='flat';
 if(!type&&pitched)type=[1,2,13].includes(n)?'hip':'gable';
 if(!type){type='flat';basis='高度封顶示意'}
 if(!shapeLabels[type]){type='flat';basis='高度封顶示意'}
 if(holes.length&&type!=='flat'&&type!=='ring')type='courtyard';
 return {type,basis,record}
}
function massHeight(row,n,metric){
 const source=heightSources[row.id],record=window.MEASURED?.[row.id];
 if(row.id.startsWith('hk/')&&row.h>0&&row.top>row.base)return {h:row.h,basis:'地政总署 · 顶部减基底',url:hkDataLink,known:true};
 if(record?.height>0)return {h:record.height,basis:(record.derivedHeight?'分项加总 · ':'')+(record.source||'公开资料'),url:record.url,known:true};
 if(source)return {h:source[0],basis:source[1],url:source[2],known:true};
 if(row.h>0)return {h:row.h,basis:'地图标注高度',known:true};
 if(record?.platformHeight>0)return {h:record.platformHeight+8,basis:'方城 15.4 m ＋ 明楼约 8 m 示意',url:record.url};
 if(row.id==='way/329620573')return {h:22,basis:'文献记二十余米 · 示意值',url:record.url};
 if(row.id==='way/46595145'&&record?.levels===18)return {h:72.4,basis:'18 层 · 参照邻塔 181 m / 45 层估算',url:record.url};
 const levels=record?.levels||row.levels;
 if(levels>0)return {h:levels*3.2,basis:levels+' 层 × 3.2 m 估算'};
 const estimate=window.ESTIMATED_HEIGHTS?.[row.id];
 if(estimate>0)return {h:estimate,remote:true,basis:'3D-GloBFP · 2020 遥感估算',url:'https://doi.org/10.5281/zenodo.15487006'};
 if(record?.roof?.startsWith('double'))return {h:Math.round(Math.min(25,Math.max(8,metric.deep*.65))*10)/10,basis:'重檐比例示意 · 估算'};
 return {h:[0,7,8,9,6,7,7,6,7,5,6,6,6,7,12,6,13,8,8,8,8][n],basis:'缺少测高 · 类型示意'}
}
function geometryRecord(row,n,geo){
 // Fit the documented external span only where the evidence identifies this exact outline.
 const data=window.MEASURED?.[row.id]||{};
 const ring=row.ring.map(geo.xy),holes=(row.holes||[]).map(loop=>loop.map(geo.xy)),rings=[ring,...holes];
 let m=planMetrics(ring),adjustment='';
 if(!m||m.deep<.1)return null;
 const circle=row.id==='relation/6230230',square=row.id==='relation/6230226';
 if(circle||square||data.platformWidth){
  const w=circle?data.diameter||data.width:data.width||data.platformWidth,d=circle?w:data.depth||data.platformDepth;
  if(w>0&&d>0){
   const a=w/m.wide,b=circle?a:d/m.deep;
   for(const [i,loop] of rings.entries())for(const v of loop){
    const x=v[0]-m.cx,z=v[1]-m.cz,u=(x*m.c+z*m.s)*a,t=(-x*m.s+z*m.c)*b;
    v[0]=m.cx+u*m.c-t*m.s;v[1]=m.cz+u*m.s+t*m.c
   }
   adjustment=`按${data.platformWidth?'方城':'申遗'}资料校尺，原轮廓 ${m.wide.toFixed(1)} × ${m.deep.toFixed(1)} m，保留中心、轴线与院心比例。`;
   m=planMetrics(ring)
  }
 }
 const area=Math.abs(ring.reduce((sum,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return sum+x*v-z*u},0))/2;
 const H=massHeight(row,n,m);
 const {type,basis,record}=shapeFor(row,n,m,holes,area,H);
 const ground=geo.altitude(m.cx,m.cz),base=Number.isFinite(row.base)?row.base:ground;
 const top=Number.isFinite(row.top)&&row.top>base?row.top:base+H.h;
 return {row,m,ring,holes,rings,area,H,base,ground,top,adjustment,type,form:shapeLabels[type],roofBasis:basis,record}
}
function fusionGeometry(T,c,geo,rows){
 const {d,n}=c,{width,depth,altitude,xy}=geo;
 function makeGeo(pos,idx,uv,colors){
  const g=new T.BufferGeometry();
  g.setAttribute('position',pos instanceof Float32Array?new T.BufferAttribute(pos,3):new T.Float32BufferAttribute(pos,3));
  if(idx)g.setIndex(new T.BufferAttribute(idx,1));
  if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2));
  if(colors)g.setAttribute('color',colors instanceof Float32Array?new T.BufferAttribute(colors,3):new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();return g
 }
 const count=d.w*d.h,zGrid=d.z,pos=new Float32Array(count*3),uv=new Float32Array(count*2),colors=new Float32Array(count*3),skirt=[];
 const tri=new (count>65535?Uint32Array:Uint16Array)((d.w-1)*(d.h-1)*6);
 let index=0;
 const min=d.min-0.035*Math.max(width,depth);
 function edge(k,l){
  const [x,y,z]=pos.slice(3*k,3*k+3),[u,v,w]=pos.slice(3*l,3*l+3);
  skirt.push(x,y,z, x,min,z, u,v,w, u,v,w, x,min,z, u,min,w)
 }
 for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++){
  const k=j*d.w+i,u=i/(d.w-1),v=j/(d.h-1);
  pos[k*3]=(u-.5)*width;pos[k*3+1]=zGrid[k];pos[k*3+2]=(v-.5)*depth;uv[k*2]=u;uv[k*2+1]=1-v;
  const f=(zGrid[k]-d.min)/(d.max-d.min||1);
  colors[k*3]=.11+.41*f;colors[k*3+1]=.28+.24*f;colors[k*3+2]=.2+.12*f;
  if(i&&j){tri[index++]=k-d.w-1;tri[index++]=k-1;tri[index++]=k-d.w;tri[index++]=k-d.w;tri[index++]=k-1;tri[index++]=k}
  if(i&&(j===0||j===d.h-1))edge(k-1,k);
  if(j&&(i===0||i===d.w-1))edge(k-d.w,k)
 }
 const terrain=makeGeo(pos,tri,uv,colors),wall=makeGeo(skirt);
 const structures=[],p=[],rgb=[],lines=[];
 const palette={clay:new T.Color('#b2765f'),jade:new T.Color('#a7c8b4'),wall:new T.Color('#ecdfc6'),terrace:new T.Color('#d5c9ad'),roof:new T.Color('#536967'),
  ridge:new T.Color('#b8bdb0'),gold:new T.Color('#d5923a'),red:new T.Color('#a35545'),glass:new T.Color('#8fabac'),stone:new T.Color('#a1aba4')};
 function face(a,b,c,key){
  p.push(...a,...b,...c);
  const {r,g,b:blue}=palette[key];for(let i=0;i<3;i++)rgb.push(r,g,blue)
 }
 function quad(a,b,c,d,key){face(a,b,c,key);face(c,d,a,key)}
 function band(ring,y,top,mat,outline=false){
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
   quad([x,y,z],[x,top,z],[u,top,v],[u,y,v],mat);
   if(outline)lines.push(x,top,z,u,top,v)
  }
 }
 function cap(rings,y,mat){
  const rings2=rings.map(loop=>loop.map(([x,z])=>new T.Vector2(x,z)));
  const tris=T.ShapeUtils.triangulateShape(rings2[0],rings2.slice(1)),all=rings2.flat().map(v=>[v.x,y,v.y]);
  for(const [a,b,c]of tris)face(all[a],all[c],all[b],mat)
 }
 // Local architectural frames are rotated with the mapped footprint, never screen north.
 function plane(m){
  return (x,z,y)=>[m.cx+x*m.c-z*m.s,y,m.cz+x*m.s+z*m.c]
 }
 function scaleRing(r,m,k){
  return r.map(([x,z])=>[m.cx+(x-m.cx)*k,m.cz+(z-m.cz)*k])
 }
 function loop(r,y){
  for(let i=0;i<r.length;i++){
   const [x,z]=r[i],[u,w]=r[(i+1)%r.length];lines.push(x,y,z,u,y,w)
  }
 }
 function join(r,low,upper,high,mat){
  for(let i=0;i<r.length;i++){
   const j=(i+1)%r.length;
   quad([r[i][0],low,r[i][1]],[upper[i][0],high,upper[i][1]],[upper[j][0],high,upper[j][1]],[r[j][0],low,r[j][1]],mat)
  }
 }
 function pitchedRoof(m,low,high,shade,type,k){
  const pt=plane(m),w=m.wide*k/2,t=m.deep*k/2,h=high-low;
  const hip=type==='hip'||type==='doubleHip',gable=type==='gable',gableHip=type==='hip-gable'||type==='doubleHipGable';
  const span=type==='pyramid'?0:hip?Math.max(w-t,.12*w):gable?w:w-.32*t;
  const L=pt(-span,0,high),R=pt(span,0,high);
  const crease=gable?0:gableHip?.29:.52,up=h*crease,mid=gable?w:gableHip?span:w-(w-span)*.61;
  const a=pt(-w,-t,low),b=pt(w,-t,low),c=pt(w,t,low),d=pt(-w,t,low);
  const q=pt(-mid,-.51*t,low+up),r=pt(mid,-.51*t,low+up),s=pt(mid,.51*t,low+up),u=pt(-mid,.51*t,low+up);
  if(gable){
   quad(a,L,R,b,shade);quad(c,R,L,d,shade);face(a,d,L,'wall');face(b,R,c,'wall')
  }else{
   quad(a,q,r,b,shade);quad(b,r,s,c,shade);quad(c,s,u,d,shade);quad(d,u,q,a,shade);
   if(span>.01){quad(q,L,R,r,shade);quad(s,R,L,u,shade)}
   else {face(q,L,r,shade);face(s,L,u,shade)}
   face(q,u,L,gableHip?'red':shade);face(s,r,R,gableHip?'red':shade);
   lines.push(...a,...q,...q,...L,...b,...r,...r,...R,...c,...s,...s,...R,...d,...u,...u,...L)
  }
  if(span>.01)lines.push(...L,...R);
  lines.push(...a,...b,...b,...c,...c,...d,...d,...a)
 }
 // Drape a continuous ridge between outer and inner eaves. Resample both
 // boundaries by polar direction so different vertex counts retain the courtyard.
 function ringRoof(outer,inner,m,low,top){
  const angles=[...new Set([...outer,...inner].map(([x,z])=>Math.atan2(z-m.cz,x-m.cx)))].sort((a,b)=>a-b);
  function cross(ring,t){
   const c=Math.cos(t),s=Math.sin(t);
   let dist=Infinity;
   for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z;
    const den=c*dz-s*dx;if(Math.abs(den)<1e-9)continue;
    const a=((x-m.cx)*dz-(z-m.cz)*dx)/den,b=((x-m.cx)*s-(z-m.cz)*c)/den;
    if(b>=-1e-6&&b<=1.000001&&a>0)dist=Math.min(dist,a)
   }
   return [m.cx+dist*c,m.cz+dist*s]
  }
  const out=angles.map(t=>cross(outer,t)),inside=angles.map(t=>cross(inner,t));
  if(![...out,...inside].flat().every(Number.isFinite))return false;
  const ridge=out.map(([x,z],i)=>[(x+inside[i][0])/2,(z+inside[i][1])/2]);
  join(out,low,ridge,top,'roof');join(inside,low,ridge,top,'roof');loop(ridge,top);return true
 }
 function courtyardRoof(rings,low,top){
  const poly=rings.map(loop=>loop.map(([x,z])=>new T.Vector2(x,z)));
  const tris=T.ShapeUtils.triangulateShape(poly[0],poly.slice(1)),all=poly.flat();
  const distances=new Map();
  function pv(p){
   if(!distances.has(p)){
    let near=Infinity;
    for(const ring of poly)for(let i=0;i<ring.length;i++){
     const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.y-a.y;
     const t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dz)/(dx*dx+dz*dz||1)));
     near=Math.min(near,Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dz))
    }
    distances.set(p,[p.x,near,p.y])
   }
   return distances.get(p)
  }
  const sub=[];
  function split(a,b,c,level){
   if(!level){sub.push([pv(a),pv(b),pv(c)]);return}
   const d=a.clone().lerp(b,.5),e=b.clone().lerp(c,.5),f=c.clone().lerp(a,.5);
   split(a,d,f,level-1);split(d,b,e,level-1);split(f,e,c,level-1);split(d,e,f,level-1)
  }
  for(const [a,b,c]of tris)split(all[a],all[b],all[c],3);
  const max=Math.max(...[...distances.values()].map(p=>p[1]),.01);
  for(const pt of distances.values())pt[1]=low+(top-low)*pt[1]/max;
  for(const [a,b,c]of sub)face(a,b,c,'roof')
 }
 function shape(obj){
  const {m,ring,rings,holes,base,top,type,row,H,record}=obj,h=top-base;
  const historic=[1,2,3,4,5,6,8,9,11,12,13].includes(n);
  const court=[1,2,13].includes(n),tile=court&&row.name?'gold':n===8||n===11?'clay':'roof';
  const support=Number.isFinite(row.base);
  const bottom=support?base:Math.min(base,...rings.flat().map(([x,z])=>altitude(x,z)))-1;
  if(support)cap(rings,base,'terrace');
  if(type==='tower'){
   const count=record.tiers||record.levels||(n===7?3:5),spire=n===7?.07:.18;
   const segment=h*(1-spire)/count;
   for(let i=0;i<count;i++){
    const r=1-i*.048,y=base+segment*i,v=y+segment;
    const core=scaleRing(ring,m,r*.85),eave=scaleRing(ring,m,r),inset=scaleRing(ring,m,r*.74);
    band(core,i?y:bottom,v-segment*.19,'stone',true);cap([eave],v-segment*.19,'stone');
    join(eave,v-segment*.19,inset,v,'roof');loop(eave,v-segment*.19);cap([inset],v,'roof')
   }
   const apex=base+h*(1-spire),fin=scaleRing(ring,m,.12);
   join(scaleRing(ring,m,.59),apex,fin,apex+h*spire*.5,'roof');
   band(fin,apex+h*spire*.5,top,'stone',true);cap([fin],top,'stone');return
  }
  if(type==='ring'||type==='courtyard'){
   const low=top-Math.min(h*.2,2.5);
   for(const r of rings){band(r,bottom,low,'wall',true);if(h>9)loop(r,base+h*.54)}
   if(type!=='ring'||holes.length!==1||!ringRoof(ring,holes[0],m,low,top))courtyardRoof(rings,low,top);
   return
  }
  if(type==='barrel'){
   const low=top-h*.4,pt=plane(m),w=m.wide/2,t=m.deep/2;
   band(ring,bottom,low,'wall',true);cap(rings,low,'terrace');
   const arc=(x,i)=>pt(x,t*Math.cos(i*Math.PI/16),low+h*.4*Math.sin(i*Math.PI/16));
   for(let i=0;i<16;i++){quad(arc(-w,i),arc(w,i),arc(w,i+1),arc(-w,i+1),'glass');for(const x of [-w,w])face(pt(x,0,low),arc(x,i),arc(x,i+1),'glass')}
   return
  }
  if(type==='stepped'||type==='flat'||type==='mansard'){
   const glass=[14,16].includes(n)&&h>35;
   const wall=glass?'glass':row.block==='Podium'?'terrace':n===18&&h>20?'jade':'wall';
   const lower=type==='flat'?top:type==='mansard'?top-h*.08:top-h*.14;
   for(const r of rings)band(r,bottom,lower,wall,true);
   cap(rings,lower,historic&&m.wide<80?tile:'terrace');
   if(type==='stepped'){
    const r=scaleRing(ring,m,.82),s=scaleRing(ring,m,.6);
    band(r,lower,top-.065*h,wall,true);cap([r],top-.065*h,'terrace');
    band(s,top-.065*h,top,wall,true);cap([s],top,'stone')
   }
   if(type==='mansard'){const r=scaleRing(ring,m,.5);join(ring,lower,r,top,'glass');cap([r],top,'stone')}
   if(h>22&&ring.length<90){
    const count=Math.min(8,Math.max(2,Math.round(h/15)));
    for(let i=1;i<count;i++)loop(ring,base+i*(lower-base)/count)
   }
   return
  }
  const double=type==='doubleHip'||type==='doubleHipGable';
  const tiers=double?2:type==='pyramid'?(record.tiers||1):1;
  const low=top-Math.min(m.deep*.44,(h-(record.platformHeight||0))*(tiers>1?.48:.32));
  const podium=base+(record.baseHeight||record.platformHeight||0);
  if(podium>base){band(ring,bottom,podium,'terrace',true);cap(rings,podium,'terrace')}
  let body=ring;
  if(record.bays&&record.width&&record.depth&&record.width<=m.wide&&record.depth<=m.deep){
   const w=record.width/2,t=record.depth/2,f=plane(m);
   body=[[-w,-t],[w,-t],[w,t],[-w,t]].map(([a,b])=>{const [x,,z]=f(a,b,0);return [x,z]});
   for(const z of [-t,t])for(let i=0;i<=record.bays;i++){
    const a=f(w*(2*i/record.bays-1),z,podium);lines.push(...a,a[0],low,a[2])
   }
  }else if(tiers>1)body=scaleRing(ring,m,record.platformHeight?.58:.89);
  band(body,podium>base?podium:bottom,low,court?'red':'wall',true);cap([record.platformHeight?scaleRing(ring,m,.72):ring],low,tile);
  for(let i=0;i<tiers;i++){
   const y=low+(top-low)*i/tiers,v=low+(top-low)*(i+1)/tiers,k=(1-i*(tiers===2?.17:.16))*(record.platformHeight?.72:1);
   if(i)band(scaleRing(ring,m,k*.77),y-(v-y)*.66,y,court?'red':'wall',true);
   pitchedRoof(m,y,v,tile,i===tiers-1?type:'hip',k)
  }
 }
 // Keep height-documented triangles contiguous for a single draw-range filter.
 const objects=rows.map(r=>geometryRecord(r,n,geo)).filter(Boolean);
 const known=objects.filter(o=>o.H.known),others=objects.filter(o=>!o.H.known);
 let knownVertices=0,knownLines=0;
 for(const obj of known.concat(others)){
  obj.first=p.length/9;shape(obj);obj.last=p.length/9;
  if(obj.H.known){knownVertices=p.length/3;knownLines=lines.length/3}
  structures.push(obj)
 }
 const buildings=makeGeo(p,null,null,rgb),outlines=new T.BufferGeometry();
 outlines.setAttribute('position',new T.Float32BufferAttribute(lines,3));
 const order=new Map(rows.map((r,i)=>[r.id,i]));
 structures.sort((a,b)=>order.get(a.row.id)-order.get(b.row.id));
 return {terrain,wall,buildings,outlines,structures,knownVertices,knownLines}
}
