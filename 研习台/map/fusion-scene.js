'use strict';
function sceneRenderer(T,canvas,geom,geo){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})||canvas.getContext('webgl',{antialias:true,alpha:true});
 const fallback=gl?null:fusionSoftware(T,canvas,geom);
 const scene=new T.Scene(),meshes=[];
 const renderer=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):null;
 const add=(g,m,edges=false)=>{
  const obj=edges?new T.LineSegments(g,m):new T.Mesh(g,m);
  scene.add(obj);meshes.push(obj);return obj
 };
 const double=T.DoubleSide;
 const ground=add(geom.terrain,new T.MeshLambertMaterial({side:double,vertexColors:true}));
 const edge=add(geom.wall,new T.MeshLambertMaterial({side:double,color:'#355046'}));
 const block=add(geom.buildings,new T.MeshLambertMaterial({side:double,vertexColors:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
 const edges=add(geom.outlines,new T.LineBasicMaterial({color:'#233e39',transparent:true,opacity:.57}),true);
 const active=add(new T.BufferGeometry(),new T.MeshLambertMaterial({color:'#ce6451',transparent:true,opacity:.37,depthWrite:false,side:double,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 active.geometry.setAttribute('position',geom.buildings.attributes.position);
 active.geometry.setAttribute('normal',geom.buildings.attributes.normal);
 const layerGeo=new T.BufferGeometry();
 layerGeo.setIndex(geom.terrain.index);
 for(const k of ['normal','position'])layerGeo.setAttribute(k,geom.terrain.attributes[k]);
 layerGeo.setAttribute('uv',geom.terrain.attributes.uv.clone());
 const layer=add(layerGeo,new T.MeshLambertMaterial({transparent:false,side:double,alphaTest:.85,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const sun=new T.DirectionalLight(0xfff6e6,2.0);
 sun.position.set(-.52,.85,.38);scene.add(sun);
 let shadows='';
 if(renderer){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  // Fixed illustrative lighting. Rebuild the shadow map only when the set of buildings changes.
  geom.buildings.computeBoundingSphere();
  const sphere=geom.buildings.boundingSphere,r=Math.max(100,sphere.radius*1.06);
  sun.target.position.copy(sphere.center);scene.add(sun.target);
  sun.position.normalize().multiplyScalar(r*3).add(sphere.center);
  sun.castShadow=true;sun.shadow.bias=-.00028;sun.shadow.normalBias=.14;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:r,far:5*r});
  sun.shadow.camera.updateProjectionMatrix();
  block.castShadow=ground.receiveShadow=layer.receiveShadow=true
 }
 scene.add(new T.HemisphereLight(0xfffdf9,0xe2e6ee,1.56));
 let webMap=null,map=null,source=null,overlay=null,overUV=null,width,height;
 function texture(img){
  const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
  tex.anisotropy=renderer?Math.min(4,renderer.capabilities.getMaxAnisotropy()):1;return tex
 }
 function image(img){
  source=img;map?.dispose();map=texture(img)
 }
 function online(canvas,uv){
  overlay=canvas;overUV=uv;
  if(!canvas)return;
  if(!webMap){webMap=texture(canvas);layer.material.map=webMap;layer.material.needsUpdate=true}
  webMap.needsUpdate=true;
  layerGeo.attributes.uv.array.set(uv);layerGeo.attributes.uv.needsUpdate=true
 }
 function draw(camera,state,selected){
  geom.buildings.setDrawRange(0,state.known?geom.knownVertices:Infinity);
  geom.outlines.setDrawRange(0,state.known?geom.knownLines:Infinity);
  if(fallback){fallback.draw(camera,state,source,state.live?overlay:null,overUV,selected);return}
  if(width!==canvas.clientWidth||height!==canvas.clientHeight){
   width=canvas.clientWidth;height=canvas.clientHeight;
   renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,Math.sqrt(2800000/(width*height))));renderer.setSize(width,height,false)
  }
  const mat=ground.material,tex=state.satellite?map:null;
  if(mat.map!==tex){mat.map=tex;mat.vertexColors=!tex;mat.needsUpdate=true}
  layer.visible=!!(state.live&&state.satellite&&overlay);
  block.visible=edges.visible=state.buildings;
  active.visible=!!(selected&&state.buildings);
  if(active.visible)active.geometry.setDrawRange(selected.first*3,(selected.last-selected.first)*3);
  const key=String(state.known)+String(state.buildings);
  if(shadows!==key){shadows=key;renderer.shadowMap.needsUpdate=true}
  renderer.render(scene,camera)
 }
 const caster=new T.Raycaster();
 function pick(camera,x,y,buildings){
  caster.setFromCamera(new T.Vector2(x,y),camera);
  const hits=caster.intersectObjects(buildings?[block,ground]:[ground],false);
  if(!hits.length)return null;
  const h=hits[0];
  return {point:h.point,info:h.object===block?geom.structures.find(b=>h.faceIndex>=b.first&&h.faceIndex<b.last):null}
 }
 function dispose(){
  sun.shadow.dispose();map?.dispose();webMap?.dispose();meshes.forEach(o=>{o.geometry.dispose();o.material.dispose()});
  fallback?.dispose();renderer?.dispose();renderer?.forceContextLoss()
 }
 return {image,online,draw,pick,dispose}
}
function geoOrbit(T,canvas,geo,geom,c,render){
 const cam=new T.OrthographicCamera(-1,1,1,-1,1,38000),rad=Math.PI/180;
 const dimensions=[0,890,1100,550,515,630,735,310,540,445,440,380,710,680,840,650,690,890,870,990,940];
 const initial=geo.world(FUSION_TEXT.sites[c.n].穴.at);
 const state={known:false,x:initial[0],z:initial[2],az:-18,tilt:44,span:dimensions[c.n],satellite:true,buildings:true,labels:true,live:navigator.onLine};
 const limit=Math.max(geo.width,geo.depth)*2.6;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 let H=1,W=1,scale=1,frame=0,move=0,dead=false;
 const vector=(x,y,z)=>new T.Vector3(x,y,z);
 function fit(){
  W=canvas.clientWidth;H=canvas.clientHeight;if(!W||!H)return;
  state.x=clamp(state.x,-geo.width*.49,geo.width*.49);state.z=clamp(state.z,-geo.depth*.49,geo.depth*.49);
  state.span=clamp(state.span,45,limit);
  state.tilt=clamp(state.tilt,12,89.98);
  scale=W/state.span;
  const a=state.az*rad,t=state.tilt*rad,r=14500,h=geo.altitude(state.x,state.z);
  const target=vector(state.x,h,state.z);
  const cs=Math.abs(Math.cos(a)),sn=Math.abs(Math.sin(a)),ratio=H/W/Math.sin(t);
  state.foot=state.span*Math.max(cs+ratio*sn,sn+ratio*cs);
  cam.left=-W/scale/2;cam.right=-cam.left;cam.top=H/scale/2;cam.bottom=-cam.top;
  cam.position.set(Math.sin(a)*Math.cos(t)*r,Math.sin(t)*r,Math.cos(a)*Math.cos(t)*r).add(target);
  cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function project(pt){
  const v=vector(...pt).project(cam);return [(v.x+1)*W/2,(1-v.y)*H/2]
 }
 function draw(){
  frame=0;if(dead||!canvas.clientWidth||!canvas.clientHeight)return;
  fit();render(cam,state,project,scale,W,H)
 }
 function queue(){if(!dead&&!frame)frame=requestAnimationFrame(draw)}
 function go(x,z,span,az=state.az,tilt=state.tilt,instant=false){
  cancelAnimationFrame(move);
  const old={...state},duration=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?0:390;
  const start=performance.now();
  function run(now){
   if(dead)return;
   const ratio=duration?Math.min(1,Math.max(0,(now-start)/duration)):1,t=ratio*ratio*(3-2*ratio);
   for(const [k,v]of Object.entries({x,z,span,az,tilt}))state[k]=old[k]+(v-old[k])*t;
   queue();if(ratio<1)move=requestAnimationFrame(run)
  }
  run(start)
 }
 const aspect=()=>canvas.clientWidth/(canvas.clientHeight||1);
 function home(instant=false){
  const span=dimensions[c.n]*Math.max(.83,aspect()*.72);
  go(initial[0],initial[2],span,c.n===16?162:-18,c.n===16?52:44,instant)
 }
 function extent(points){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[2]),ys=points.map(p=>p[1]);
  const range=a=>Math.max(...a)-Math.min(...a),center=a=>(Math.max(...a)+Math.min(...a))/2;
  const w=range(xs),h=range(zs)*.81+range(ys)*.7;
  go(center(xs),center(zs),Math.max(w*1.31,h*1.44*aspect(),dimensions[c.n]*.8),0,52)
 }
 function region(){
  go(0,0,Math.max(geo.width*1.41,(geo.depth*.9+(c.d.max-c.d.min)*.66)*aspect()*1.34),-18,42)
 }
 const zoom=f=>{cancelAnimationFrame(move);state.span*=f;queue()};
 function pan(dx,dy){
  const a=state.az*rad,V=dy/Math.sin(state.tilt*rad);
  state.x-=(dx*Math.cos(a)+V*Math.sin(a))/scale;state.z-=(V*Math.cos(a)-dx*Math.sin(a))/scale
 }
 const pointers=new Map();let dragged=false,start=null;
 const box=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
 const spacing=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
  cancelAnimationFrame(move);canvas.setPointerCapture(e.pointerId);start=box(e);pointers.set(e.pointerId,start);
  dragged=pointers.size>1
 };
 canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const p=box(e),dx=p[0]-prev[0],dy=p[1]-prev[1],two=pointers.size>1;
  const before=two?spacing():0;pointers.set(e.pointerId,p);
  if(Math.hypot(start[0]-p[0],start[1]-p[1])>4)dragged=true;
  if(!dragged)return;
  if(two){if(before>1)zoom(before/Math.max(1,spacing()));pan(dx*.5,dy*.5)}
  else if(e.buttons===2||e.shiftKey||state.pan)pan(dx,dy);
  else{state.az-=dx*.36;state.tilt+=dy*.32}
  queue()
 };
 const api={state,cam,queue,project,home,extent,region,go,zoom,
  dispose(){dead=true;cancelAnimationFrame(move);cancelAnimationFrame(frame);ro.disconnect()}};
 canvas.onpointerup=e=>{
  const [x,y]=box(e);
  if(!dragged&&pointers.size===1&&e.button===0)api.tap?.(2*x/W-1,1-2*y/H);
  pointers.delete(e.pointerId)
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-230,230)*.0013))};
 canvas.onkeydown=e=>{
  const actions={ArrowLeft:()=>state.az-=7,ArrowRight:()=>state.az+=7,ArrowUp:()=>state.tilt+=5,ArrowDown:()=>state.tilt-=5,'+':()=>zoom(.82),'-':()=>zoom(1.22),Home:()=>home()};
  if(actions[e.key]){e.preventDefault();actions[e.key]();queue()}
 };
 const ro=new ResizeObserver(queue);ro.observe(canvas);home(true);
 return api
}
