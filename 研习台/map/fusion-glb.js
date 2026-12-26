'use strict';
// Build directly from local geometry and the bundled EOX JPEG. The online
// renderer, its textures, DOM canvases and tile caches never enter this path.
window.fusionGLB=async function fusionGLB(c,geo,geom,image,notes){
 const {n,d}=c,{west,south,east,north}=d;
 const name=c.ref.name,prefix='data:image/jpeg;base64,';
 if(typeof image!=='string'||!image.startsWith(prefix)||
    typeof FUSION_TEXTURES==='undefined'||image!==FUSION_TEXTURES[n]){
  throw Error('未取得该区域的本地开放影像，无法导出。')
 }
 const raw=atob(image.slice(prefix.length)),jpeg=Uint8Array.from(raw,ch=>ch.charCodeAt(0));
 const cc='https://creativecommons.org/licenses/by/4.0/';
 const docs='https://github.com/hszzhua2/guanzhu-fengshui/blob/site/研习台/map/';
 const dem={credit:d.attribution||'Mapzen Terrain Tiles · SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey.',
  url:d.url||'https://registry.opendata.aws/terrain-tiles/',verticalDatum:d.datum,licenseUrl:d.license,archive:d.archive,archiveLicense:d.archiveLicense,documentation:docs+(hkSource(n)?'DTM.md':'DEM.md'),tiles:d.tiles,
  changes:'重采样为经纬度网格，并在局部水平坐标系内构建三角网。'};
 const photo={credit:'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)',
  publisher:'https://eox.at/',license:'CC BY 4.0',licenseUrl:cc,documentation:docs+'imagery/README.md',
  layer:'s2cloudless',edition:2016,changes:'按案例地形边界裁切并重采样为 512 × 512 像素，作为地形纹理。'};
 const osm={credit:'© OpenStreetMap contributors',url:'https://www.openstreetmap.org/copyright',
  license:'ODbL 1.0',licenseUrl:'https://opendatacommons.org/licenses/odbl/1-0/',
  data:docs+'footprints.js',documentation:docs+'FOOTPRINTS.md',changes:'选取局部轮廓并构建示意体量。观察点亦参考开放地图。'};
 const eastAsia={credit:'Qian Shi, Jiajun Zhu, Zhengyu Liu, Haonan Guo, Mengxi Liu, Zihong Liu, Xiaoping Liu (2023). A first high-quality vector data of buildings in East Asian countries based on a comprehensive large-scale mapping framework. Zenodo.',
  url:'https://doi.org/10.5281/zenodo.8174931',license:'CC BY 4.0',licenseUrl:cc,
  data:docs+'footprints-east.js',documentation:docs+'FOOTPRINTS.md',changes:'转换坐标、选区、筛选并精简顶点，按示意高度建立体量。'};
 const isEast=b=>b.row.id.startsWith('east/');
 const hk={credit:hkCredits,documentation:docs+'DTM.md',url:hkDataLink,data:docs+'hk-buildings.js',licenseUrl:'https://data.gov.hk/en/terms-and-conditions'};
 const sources={dem,photo,osm};
 if(hkSource(n))sources.hk=hk;
 if(geom.structures.some(o=>o.H.remote))sources.globfp={credit:'Yangzi Che et al. 3D-GloBFP 2020, estimated building height',license:'CC BY 4.0',licenseUrl:cc,url:'https://doi.org/10.5281/zenodo.15487006',documentation:docs+'DTM.md'};
 if(geom.structures.some(isEast))sources.eastAsia=eastAsia;
 const attribution=Object.values(sources).map(s=>[s.credit,s.license,s.licenseUrl].filter(Boolean).join(' ')).join(' · ');
 const extras={caseId:c.key,region:n,title:c.q.name,scope:c.scope,sources,survey:SURVEY[n],
  crs:'WGS84 (EPSG:4326) horizontal bounds in degrees',bounds:{west,south,east,north},
  origin:{longitude:geo.lng,latitude:geo.lat,elevation:0},axes:{x:'east',y:'source elevation',z:'south'},
  units:'metres',verticalExaggeration:1,widthMetres:geo.width,depthMetres:geo.depth,
  columns:d.w,rows:d.h,sourcePixelSpacingMetres:d.resolution,
  note:'区域研习用。影像为历史合成，建筑为部分轮廓生成的示意体量，屋顶、层高和锚点均需现场核实。'};
 const gltf={asset:{version:'2.0',generator:'观筑 · 规划案例',copyright:attribution},
  scene:0,scenes:[{name,nodes:[],extras}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
 const chunks=[];
 let size=0;
 function view(data,target){
  const spec={buffer:0,byteOffset:size,byteLength:data.byteLength,target};
  chunks.push(data);size+=data.byteLength;
  const padding=(4-size%4)%4;
  if(padding){chunks.push(new Uint8Array(padding));size+=padding}
  return gltf.bufferViews.push(spec)-1
 }
 function attr(array,components,position=false){
  const index=components===1;
  const accessor={bufferView:view(array,index?34963:34962),type:index?'SCALAR':'VEC'+components,
   count:array.length/components,componentType:index?(array instanceof Uint16Array?5123:5125):5126};
  if(position){
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(let j=0;j<array.length;j++){
    const k=j%3;min[k]=Math.min(min[k],array[j]);max[k]=Math.max(max[k],array[j])
   }
   if(!min.every(Number.isFinite)||!max.every(Number.isFinite))throw Error('场景中有无效坐标。');
   Object.assign(accessor,{min,max})
  }
  return gltf.accessors.push(accessor)-1
 }
 function material(name,rgb,texture=false){
  const pbr={metallicFactor:0,roughnessFactor:1,baseColorFactor:[...rgb,1]};
  if(texture)pbr.baseColorTexture={index:0};
  return gltf.materials.push({name,doubleSided:true,pbrMetallicRoughness:pbr})-1
 }
 function node(name,primitive,extras,translation){
  const mesh=gltf.meshes.push({name,primitives:[primitive]})-1;
  const id=gltf.nodes.push({name,mesh,extras,translation})-1;
  gltf.scenes[0].nodes.push(id)
 }
 gltf.images=[{name:'EOxCloudless 2016 · '+name,bufferView:view(jpeg),mimeType:'image/jpeg',extras:photo}];
 gltf.samplers=[{wrapS:33071,wrapT:33071}];
 gltf.textures=[{source:0,sampler:0}];
 const terrain=geom.terrain.attributes;
 // glTF's texture origin is top left. The source UVs use Three.js bottom left.
 const tex=terrain.uv.array.slice();
 for(let i=1;i<tex.length;i+=2)tex[i]=1-tex[i];
 node('地形 · '+name,{attributes:{POSITION:attr(terrain.position.array,3,true),
  NORMAL:attr(terrain.normal.array,3),TEXCOORD_0:attr(tex,2)},
  indices:attr(geom.terrain.index.array,1),material:material('历史卫星影像',[1,1,1],true)},dem);
 node('地形侧面',{attributes:{POSITION:attr(geom.wall.attributes.position.array,3,true)},
  material:material('剖面',[.036,.08,.061])},{description:'便于辨认地形切面的示意边缘。'});

 // Keep the two footprint sources distinct. Ranges refer to local triangle
 // numbers in each exported mesh so a viewer can recover a picked building.
 for(const east of [false,true]){
  const list=geom.structures.filter(b=>isEast(b)===east);
  if(!list.length)continue;
  const attributes=geom.buildings.attributes;
  const count=list.reduce((sum,b)=>sum+b.last-b.first,0);
  const positions=new Float32Array(9*count),colors=new Float32Array(9*count),objects=[];
  let first=0;
  for(const b of list){
   const last=first+b.last-b.first;
   positions.set(attributes.position.array.subarray(b.first*9,b.last*9),first*9);
   colors.set(attributes.color.array.subarray(b.first*9,b.last*9),first*9);
   objects.push({id:b.row.id,name:b.row.name,firstTriangle:first,triangleCount:last-first,
    groundMetres:b.base,topMetres:b.top,roof:b.form,roofBasis:b.roofBasis,documented:!!b.H.known,adjustment:b.adjustment,reference:b.record,axisDegrees:b.m.wide/b.m.deep>=1.1?b.m.bearing:null,
    sourceBase:b.row.base,sourceTop:b.row.top,sourceLevels:b.row.levels,heightMetres:b.H.h,heightBasis:b.H.basis,source:b.H.url});
   first=last
  }
  node(hkSource(n)?'建筑 · 香港地政总署':east?'建筑 · 东亚建筑数据':'建筑 · OpenStreetMap',{
   attributes:{POSITION:attr(positions,3,true),COLOR_0:attr(colors,3)},material:material(east?'东亚建筑体量':'开放地图建筑体量',[1,1,1])
  },{source:hkSource(n)?hk:east?eastAsia:osm,objects})
 }
 const lines=geom.outlines.attributes.position.array;
 if(lines.length)node('建筑轮廓',{attributes:{POSITION:attr(lines,3,true)},mode:1,
  material:material('檐线',[.016,.048,.041])},{sources:hkSource(n)?['hk']:sources.eastAsia?['osm','eastAsia']:['osm']});

 // The bottom of each pin is at the DEM sample, including pins over roofs.
 // Raise only the indicator, leaving the node's local origin at the anchor.
 const palette={龙:[.07,.64,.4],穴:[1,.24,.065],砂:[.88,.5,.085],水:[.06,.45,.91],明堂:[.94,.78,.26]};
 for(const [word,rgb] of Object.entries(palette)){
  const {at,name,text,quote,source,url}=notes[word],[lat,lng]=at;
  const pt=geo.world(at),[x,y,z]=pt,r=geo.width*.004;
  let h=4*r;
  for(const {m,top} of geom.structures){
   const u=x-m.cx,v=z-m.cz;
   if(Math.abs(m.c*u+m.s*v)<=m.wide/2+r&&Math.abs(m.c*v-m.s*u)<=m.deep/2+r)h=Math.max(h,top-y+2*r)
  }
  const vertices=[],ring=[[r,h,0],[0,h,r],[-r,h,0],[0,h,-r]];
  for(let i=0;i<4;i++){
   const a=ring[i],b=ring[(i+1)%4];
   vertices.push(0,0,0,...a,...b,0,h+1.4*r,0,...b,...a)
  }
  node(word+' · '+name,{attributes:{POSITION:attr(new Float32Array(vertices),3,true)},material:material(word,rgb)},
   {term:word,name,latitude:lat,longitude:lng,elevationMetres:y,text,quote,source,url},pt)
 }
 gltf.buffers=[{byteLength:size}];
 const json=new TextEncoder().encode(JSON.stringify(gltf));
 const padded=Math.ceil(json.byteLength/4)*4,spaces=new Uint8Array(padded-json.byteLength).fill(32);
 const header=new Uint32Array([0x46546c67,2,28+padded+size,padded,0x4e4f534a]);
 const bin=new Uint32Array([size,0x004e4942]);
 return new Blob([header,json,spaces,bin,...chunks],{type:'model/gltf-binary'})
};
