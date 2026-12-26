'use strict';
// Local grid in metres. X points east, S points south, elevation is absolute.
function reliefGrid(d){
 const {size,w,h,z,west,east,north,south}=d,half=size/2;
 const local=([lat,lon])=>[(lon-west)/(east-west)*size-half,(north-lat)/(north-south)*size-half];
 const sample=(x,s)=>{
  const i=Math.min(w-1,Math.max(0,(x/size+.5)*(w-1))),j=Math.min(h-1,Math.max(0,(s/size+.5)*(h-1)));
  const l=Math.min(w-2,i|0),r=Math.min(h-2,j|0),k=r*w+l,u=i-l,v=j-r;
  return (1-v)*((1-u)*z[k]+u*z[k+1])+v*((1-u)*z[k+w]+u*z[k+w+1])
 };
 function section(at,bearing){
  const [x,s]=local(at),a=bearing*Math.PI/180,dx=Math.sin(a),ds=-Math.cos(a);
  function edge(sign){
   const limit=(q,b)=>Math.abs(b)<1e-7?Infinity:(Math.sign(b)*half-q)/b;
   return Math.min(limit(x,sign*dx),limit(s,sign*ds))
  }
  const before=edge(-1),length=before+edge(1);
  const intervals=Math.max(200,Math.ceil(length/d.resolution));
  const points=Array.from({length:intervals+1},(_,i)=>{
   const t=length*i/intervals-before,X=x+t*dx,S=s+t*ds;
   return [X,S,sample(X,S)]
  });
  return {points,before,length,origin:[x,s,sample(x,s)]}
 }
 return {d,local,sample,section}
}
// A software depth buffer keeps the mesh usable with WebGL disabled, including file://.
const reliefColors=[[37,101,96],[76,140,116],[144,176,127],[201,197,143],[211,174,119],[208,190,161],[249,239,214]];
const reliefPalette=Array.from({length:256},(_,n)=>{
 const a=n*(reliefColors.length-1)/255,i=Math.min(reliefColors.length-2,Math.floor(a));
 return reliefColors[i].map((x,j)=>x+(a-i)*(reliefColors[i+1][j]-x))
});
function topographyImage(d){
 const canvas=document.createElement('canvas');
 const {w,h,z,min,max,size}=d;canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,x=(z[i+1<w?k+1:k]-z[i?k-1:k])*(w-1)/size,y=(z[j+1<h?k+w:k]-z[j?k-w:k])*(h-1)/size;
  const shade=.76+.32*(.52*x+.48*y+.70)/Math.hypot(x,y,1);
  const color=reliefPalette[Math.round(255*(z[k]-min)/(max-min||1))];
  for(let c=0;c<3;c++)img.data[4*k+c]=color[c]*shade;
  img.data[4*k+3]=255
 }
 ctx.putImageData(img,0,0);return canvas.toDataURL()
}
function reliefView(canvas,grid,mini=false){
 grid=overviewGrid(grid,mini?95:175);
 const {d}=grid,{w,h,z,min,max,size}=d,span=Math.max(1,max-min),half=size*.5;
 const ctx=canvas.getContext('2d'),count=w*h,dx=size/(w-1),ds=size/(h-1);
 const ledge=-size*.047;
 const state={az:-24,tilt:39,zoom:1,exag:[1,2,4,8].find(k=>span*k/size>=.135)||8};
 const reset={...state};
 const xy=[],height=[],normals=[],faces=[];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let k=j*w+i;
  xy.push([i*dx-half,j*ds-half]);height.push(z[k]-min);
  const l=i?k-1:k,r=i+1<w?k+1:k,u=j?k-w:k,v=j+1<h?k+w:k;
  normals.push([(z[r]-z[l])/((r-l)*dx),(z[v]-z[u])*w/((v-u)*ds)]);
  if(i&&j)faces.push(k-1-w,k-w,k-1,k-1,k-w,k)
 }
 const top=faces.length;
 function skirt(i,j){
  let k=height.length;
  xy.push(xy[i],xy[j]);height.push(ledge,ledge);
  faces.push(i,k,j,j,k,k+1);
 }
 for(let i=1;i<w;i++){skirt(i-1,i);skirt(count-i,count-i-1)}
 for(let j=w;j<count;j+=w){skirt(j-w,j);skirt(j-1,j+w-1)}
 const N=xy.length,X=new Float32Array(N),Y=new Float32Array(N),D=new Float32Array(N),light=new Float32Array(N);
 const lut=reliefPalette;
 let depth,buffer,W,H,frame,dead=false,profile,cursor,drag;
 function draw(){
  frame=0;if(dead||!canvas.clientWidth||!canvas.clientHeight)return;
  const ratio=Math.min(devicePixelRatio||1,mini?1.6:1.5,Math.sqrt(1700000/(canvas.clientWidth*canvas.clientHeight)));
  let width=Math.round(canvas.clientWidth*ratio),ht=Math.round(canvas.clientHeight*ratio);
  if(W!==width||H!==ht){
   canvas.width=W=width;canvas.height=H=ht;
   depth=new Float32Array(W*H);buffer=ctx.createImageData(W,H)
  }
  depth.fill(-Infinity);const pixels=buffer.data;pixels.fill(0);
  const rad=Math.PI/180,ang=state.az*rad,theta=state.tilt*rad,ca=Math.cos(ang),sa=Math.sin(ang),ct=Math.cos(theta),st=Math.sin(theta),amp=state.exag;
  for(let i=0;i<N;i++){
   const [x,s]=xy[i],a=sa*x+ca*s,y=i<count?height[i]*amp:ledge;
   X[i]=ca*x-sa*s;Y[i]=st*a-ct*y;D[i]=ct*a+st*y;
   if(i<count){
    const nx=normals[i][0]*amp,ns=normals[i][1]*amp;
    light[i]=.66+.51*(.52*nx+.48*ns+.70)/Math.hypot(nx,ns,1);
   }
  }
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<N;i++){lo=Math.min(lo,Y[i]);hi=Math.max(hi,Y[i])}
  const wide=(Math.abs(sa)+Math.abs(ca))*size;
  const scale=Math.min(W*(mini?.95:.90)/wide,H*(mini?.87:.78)/(hi-lo))*state.zoom;
  const ox=W/2,oy=H*(mini?.52:.51)-scale*(hi+lo)/2;
  for(let i=0;i<N;i++){X[i]=X[i]*scale+ox;Y[i]=Y[i]*scale+oy}
  function project([x,s,v]){
   const a=sa*x+ca*s,y=(v-min)*amp;
   return [ox+(ca*x-sa*s)*scale,oy+(st*a-ct*y)*scale,ct*a+st*y]
  }
  // Interpolate elevation and diffuse light over each projected triangle.
  const contours=Math.pow(10,Math.floor(Math.log10(span/6)))*(span/Math.pow(10,Math.floor(Math.log10(span/6)))>28?5:2);
  for(let f=0;f<faces.length;f+=3){
   const a=faces[f],b=faces[f+1],c=faces[f+2],ax=X[a],ay=Y[a],bx=X[b],by=Y[b],cx=X[c],cy=Y[c];
   const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
   if(Math.abs(det)<1e-6)continue;
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)));
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
   const ux=(cy-ay)/det,uy=(ax-cx)/det,vx=(ay-by)/det,vy=(bx-ax)/det;
   const side=f>=top;
   const db=height[b]-height[a],dc=height[c]-height[a];
   const slope=Math.min(.16,Math.hypot(ux*db+vx*dc,uy*db+vy*dc)*ratio/contours);
   for(let row=y0;row<=y1;row++){
    let u=ux*(x0-ax)+uy*(row-ay),v=vx*(x0-ax)+vy*(row-ay);
    for(let x=x0,k=row*W+x0;x<=x1;x++,k++,u+=ux,v+=vx){
     let t=1-u-v;if(t<-.0001||u<-.0001||v<-.0001)continue;
     const distance=D[a]*t+D[b]*u+D[c]*v;
     if(distance<depth[k])continue;
     depth[k]=distance;
     const hh=height[a]*t+height[b]*u+height[c]*v,pos=k*4;
     if(side){
      const factor=(det>0?.83:1)*(.78+.26*Math.min(1,(hh-ledge)/-ledge));
      pixels[pos]=50*factor;pixels[pos+1]=84*factor;pixels[pos+2]=74*factor;
     }else{
      let shade=light[a]*t+light[b]*u+light[c]*v;
      if(!mini&&slope>.002){
       const interval=(hh+min)/contours;
       shade*=1-.22*Math.max(0,1-Math.abs(interval-Math.round(interval))/slope)
      }
      const rgb=lut[Math.max(0,Math.min(255,Math.round(hh*255/span)))];
      pixels[pos]=rgb[0]*shade;pixels[pos+1]=rgb[1]*shade;pixels[pos+2]=rgb[2]*shade;
     }
     pixels[pos+3]=255
    }
   }
  }
  ctx.putImageData(buffer,0,0);
  ctx.save();ctx.scale(ratio,ratio);
  const plot=p=>{let [x,y]=project(p);return [x/ratio,y/ratio]};
  function dot(p,r,fill,label){
   let [x,y]=plot(p);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=mini?1.4:2;ctx.strokeStyle='white';ctx.stroke();
   if(label){ctx.font='bold 12px system-ui';ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y)}
  }
  if(profile){
   if(!mini){
    ctx.beginPath();profile.points.forEach((p,i)=>i?ctx.lineTo(...plot(p)):ctx.moveTo(...plot(p)));
    ctx.lineWidth=4;ctx.strokeStyle='#fff7de';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#b33d16';ctx.stroke();
    dot(profile.points[0],10,'#224f46','A');dot(profile.points.at(-1),10,'#224f46','B');
   }
   dot(profile.origin,mini?4:7,'#bd4625');
   if(cursor!=null&&!mini)dot(profile.points[cursor],5,'#fbb92e');
  }
  if(!mini){
   ctx.translate(W/ratio-44,51);ctx.rotate(Math.atan2(sa,ca*st));ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(-6,11);ctx.lineTo(0,7);ctx.lineTo(6,11);ctx.fillStyle='#163e34';ctx.fill();ctx.fillStyle='#143e36';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('N',0,-26);
  }
  ctx.restore()
 }
 function refresh(){if(!dead&&!frame)frame=requestAnimationFrame(draw)}
 const resize=new ResizeObserver(refresh);resize.observe(canvas);
 if(!mini){
  const rotate=(a,t)=>{state.az+=a;state.tilt=Math.min(86,Math.max(14,state.tilt+t));refresh()};
  canvas.onpointerdown=e=>{if(e.isPrimary){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}};
  canvas.onpointermove=e=>{if(!drag||!e.isPrimary)return;rotate((e.clientX-drag[0])*.48,(e.clientY-drag[1])*.35);drag=[e.clientX,e.clientY]};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();rotate(e.key==='ArrowRight'?8:e.key==='ArrowLeft'?-8:0,e.key==='ArrowUp'?-5:e.key==='ArrowDown'?5:0)}
 }
 refresh();
 return {state,refresh,section(data){profile=data;cursor=null;refresh()},cursor(i){cursor=i;refresh()},
  zoom(delta){state.zoom=Math.min(2.8,Math.max(.6,state.zoom*delta));refresh()},
  reset(){Object.assign(state,reset);refresh()},
  dispose(){dead=true;cancelAnimationFrame(frame);resize.disconnect()}}
}
