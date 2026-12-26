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
function massHeight(row,n){
 const source=heightSources[row.id];
 if(source)return {h:source[0],basis:source[1],url:source[2],known:true};
 if(row.h>0)return {h:row.h,basis:'地图标注高度',known:true};
 if(row.levels>0)return {h:row.levels*3.2,basis:row.levels+' 层 × 3.2 m 估算'};
 return {h:[0,7,8,9,6,7,7,6,7,5,6,6,6,7,12,6,13][n],basis:'缺少测高 · 类型示意'}
}
function fusionGeometry(T,c,geo,rows){
 const {d,n}=c,{width,depth,altitude,xy}=geo;
 function makeGeo(pos,idx,uv,colors){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(idx)g.setIndex(idx);
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();return g
 }
 const pos=[],tri=[],uv=[],colors=[],skirt=[];
 const min=d.min-0.035*Math.max(width,depth);
 function edge(k,l){
  const [x,y,z]=pos.slice(3*k,3*k+3),[u,v,w]=pos.slice(3*l,3*l+3);
  skirt.push(x,y,z, x,min,z, u,v,w, u,v,w, x,min,z, u,min,w)
 }
 for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++){
  const k=j*d.w+i,u=i/(d.w-1),v=j/(d.h-1);
  pos.push((u-.5)*width,d.z[k],(v-.5)*depth);uv.push(u,1-v);
  const f=(d.z[k]-d.min)/(d.max-d.min||1);
  colors.push(.11+.41*f,.28+.24*f,.2+.12*f);
  if(i&&j)tri.push(k-d.w-1,k-1,k-d.w,k-d.w,k-1,k);
  if(i&&(j===0||j===d.h-1))edge(k-1,k);
  if(j&&(i===0||i===d.w-1))edge(k-d.w,k)
 }
 const terrain=makeGeo(pos,tri,uv,colors),wall=makeGeo(skirt);
 const structures=[],p=[],rgb=[],lines=[];
 const palette={wall:new T.Color('#ecdfc6'),terrace:new T.Color('#d5c9ad'),roof:new T.Color('#7e9089'),
  ridge:new T.Color('#b8bdb0'),gold:new T.Color('#d5923a'),red:new T.Color('#c67a50'),glass:new T.Color('#8fabac'),stone:new T.Color('#a1aba4')};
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
 function roof(m,low,high,shade,k=1){
  const {cx,cz,c,s}=m,w=m.wide*.5*k,t=m.deep*.5*k;
  const pt=(a,b,h)=>[cx+a*c-b*s,h,cz+a*s+b*c];
  const l=pt(-w,-t,low),r=pt(w,-t,low),q=pt(w,t,low),v=pt(-w,t,low);
  const a=pt(-w*.71,0,high),b=pt(w*.71,0,high);
  quad(l,a,b,r,shade);quad(v,q,b,a,shade);face(l,v,a,shade);face(q,r,b,shade);
  lines.push(...a,...b)
 }
 // Keep height-documented triangles contiguous for a single draw-range filter.
 const known=rows.filter(r=>massHeight(r,n).known),others=rows.filter(r=>!massHeight(r,n).known);
 let knownVertices=0,knownLines=0;
 for(const row of known.concat(others)){
  const ring=row.ring.map(xy),holes=(row.holes||[]).map(loop=>loop.map(xy));
  const m=planMetrics(ring);if(!m||m.deep<.35||m.wide>Math.max(width,depth))continue;
  const rings=[ring,...holes],levels=rings.flat().map(([x,z])=>altitude(x,z));
  const bottom=Math.min(...levels)-2,base=altitude(m.cx,m.cz);
  const H=massHeight(row,n),top=base+H.h,first=p.length/9;
  // Extend walls below the ground mesh to avoid floating corners on slopes.
  const historic=[1,2,3,4,5,6,8,9,11,12,13].includes(n);
  const area=Math.abs(T.ShapeUtils.area(ring.map(([x,z])=>new T.Vector2(x,z))));
  const palace=row.id==='way/638449347',pagoda=row.id==='way/114393168';
  const pitched=historic&&area/m.area>.90&&!holes.length&&m.deep>3&&m.wide<100&&H.h>4&&H.h<40;
  const isGold=[1,2,13].includes(n)&&!row.name?.includes('墙');
  const tile=isGold&&row.name?'gold':isGold?'terrace':'roof';
  const roofBase=pitched?top-Math.min(m.deep*.25,H.h*.31):top;
  if(palace||row.id==='way/638473398'){
   const y=base+H.h*.60;
   band(ring,bottom,base+8.13,'terrace');band(ring,base+8.13,y,'red',true);
   roof(m,y,base+H.h*.83,'gold');roof(m,base+H.h*.71,top,'gold',.89);
  }else if(pagoda){
   band(ring,bottom,top,'stone',true);cap(rings,top,'roof');
   for(const h of [4,8,12]){
    const cornice=ring.map(([x,z])=>[m.cx+1.09*(x-m.cx),m.cz+1.09*(z-m.cz)]);
    band(cornice,base+h-.35,base+h,'roof',true);cap([cornice],base+h,'roof')
   }
  }else{
   for(const r of rings)band(r,bottom,roofBase,H.h>35?'glass':isGold&&pitched?'red':'wall',true);
   cap(rings,roofBase,historic?tile:'terrace');
   if(pitched)roof(m,roofBase,top,tile);
   if(H.h>35&&[14,16].includes(n)){
    for(let v=base+5;v<top;v+=row.id==='way/295407347'?21:11){
     for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,w]=ring[(i+1)%ring.length];lines.push(x,v,z,u,v,w)
     }
    }
   }
  }
  if(H.known){knownVertices=p.length/3;knownLines=lines.length/3}
  structures.push({row,m,ring,holes,H,first,last:p.length/9,top,base,area})
 }
 const buildings=makeGeo(p,null,null,rgb),outlines=new T.BufferGeometry();
 outlines.setAttribute('position',new T.Float32BufferAttribute(lines,3));
 const order=new Map(rows.map((r,i)=>[r.id,i]));
 structures.sort((a,b)=>order.get(a.row.id)-order.get(b.row.id));
 return {terrain,wall,buildings,outlines,structures,knownVertices,knownLines}
}
