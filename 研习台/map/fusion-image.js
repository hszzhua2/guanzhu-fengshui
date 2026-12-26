'use strict';
// A live Esri Leaflet map is draped over the visible part of the scene. Never
// store this layer in downloads. The local open imagery remains underneath.
function liveDrape(geo,terrain,invalidate){
 const holder=$('liveLayer'),credit=$('liveCredit');
 const m=L.map(holder,{zoomControl:false,attributionControl:false,scrollWheelZoom:false,dragging:false,keyboard:false,boxZoom:false,doubleClickZoom:false,zoomAnimation:false,fadeAnimation:false,trackResize:false});
 L.control.attribution({prefix:false}).addTo(m);
 const layer=L.esri.basemapLayer('Imagery',{crossOrigin:'anonymous',maxNativeZoom:18,keepBuffer:0});
 layer.setUrl('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',true);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1280;
 const context=canvas.getContext('2d'),uv=new Float32Array(terrain.attributes.position.count*2);
 let timer,frame,disposed=false,enabled=false,loaded=false;
 function composite(){
  frame=0;if(disposed||!enabled||!m.hasLayer(layer))return;
  const a=holder.getBoundingClientRect();
  const pieces=[...holder.querySelectorAll('.leaflet-tile-loaded')].filter(img=>img.naturalWidth&&img.isConnected);
  if(!pieces.length||pieces.length!==holder.querySelectorAll('img.leaflet-tile').length){if(loaded){loaded=false;invalidate(null)}return}
  context.clearRect(0,0,1280,1280);context.save();context.beginPath();context.rect(2,2,1276,1276);context.clip();
  for(const img of pieces){
   const b=img.getBoundingClientRect();
   context.drawImage(img,Math.round(b.left-a.left),Math.round(b.top-a.top),Math.round(b.width),Math.round(b.height))
  }
  context.restore();
  try{context.getImageData(12,12,1,1)}catch{disable();return}
  const positions=terrain.attributes.position;
  const zoom=m.getZoom(),offset=m.layerPointToContainerPoint([0,0]);
  // The DEM is a regular longitude/latitude grid. Project one row and one
  // column only. Web Mercator's easting does not depend on the latitude.
  const origin=m.getPixelOrigin();
  let columns=1;
  while(columns<positions.count&&positions.getZ(columns)===positions.getZ(0))columns++;
  for(let i=0;i<columns;i++){
   const p=m.project(geo.ll(positions.getX(i),0),zoom);
   uv[2*i]=(p.x-origin.x+offset.x)/1280
  }
  for(let start=0;start<positions.count;start+=columns){
   const p=m.project(geo.ll(0,positions.getZ(start)),zoom),v=1-(p.y-origin.y+offset.y)/1280;
   for(let j=0;j<columns;j++){uv[2*(start+j)]=uv[2*j];uv[2*(start+j)+1]=v}
  }
  loaded=true;invalidate(canvas,uv)
 }
 function schedule(){
  if(disposed||!enabled||frame)return;
  frame=requestAnimationFrame(composite)
 }
 const attr=holder.querySelector('.leaflet-control-attribution');
 function copy(){
  credit.replaceChildren();
  if(!enabled)return;
  for(const child of attr.childNodes)credit.append(child.cloneNode(true));
  credit.querySelectorAll('a').forEach(link=>{link.target='_blank';link.rel='noopener'})
 }
 const changes=new MutationObserver(copy);changes.observe(attr,{attributes:true,childList:true,subtree:true,characterData:true});
 layer.on('load',schedule);
 function disable(){
  enabled=false;clearTimeout(timer);
  if(m.hasLayer(layer))m.removeLayer(layer);
  copy();loaded=false;invalidate(null)
 }
 function update(state){
  clearTimeout(timer);
  if(!state.live||!state.satellite){if(enabled)disable();return}
  timer=setTimeout(()=>{
   if(disposed)return;
   const span=Math.min(Math.max(geo.width,geo.depth),state.foot||state.span),zoom=Math.max(12,Math.min(18,Math.floor(Math.log2(156543.034*Math.cos(geo.lat*Math.PI/180)*1260/span))));
   const target=geo.ll(state.x,state.z);
   if(enabled&&zoom===m.getZoom()&&m.latLngToContainerPoint(target).distanceTo([640,640])<132)return;
   enabled=true;m.setView(target,zoom,{animate:false});
   if(!m.hasLayer(layer))layer.addTo(m);copy();if(!layer.isLoading())schedule()
  },360)
 }
 return {update,dispose(){disposed=true;clearTimeout(timer);cancelAnimationFrame(frame);changes.disconnect();disposeMap(m)}}
}
