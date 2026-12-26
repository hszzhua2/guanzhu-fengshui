'use strict';
// Orthographic fallback. All meshes share the same projected depth buffer,
// including terrain cut faces, roof ridges and building edges.
function fusionSoftware(T,canvas,geom){
 const ctx=canvas.getContext('2d'),matrix=new T.Matrix4(),color=new T.Color();
 const cache=new WeakMap();
 let w=0,h=0,frame,depth,lastImage,localPixels;

 function resize(){
  const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
  const scale=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(1100000/(width*height)));
  const W=Math.max(1,Math.floor(width*scale)),H=Math.max(1,Math.floor(height*scale));
  if(W===w&&H===h&&frame)return;
  canvas.width=w=W;canvas.height=h=H;
  frame=ctx.createImageData(w,h);
  depth=new Float32Array(w*h)
 }

 // Local imagery is immutable. The live canvas can change in place as tiles
 // arrive, so read it afresh on each draw and keep no copy between frames.
 function texture(src,live){
  if(!src)return null;
  if(!live&&src===lastImage&&localPixels)return localPixels;
  try{
   const surface=live?src:document.createElement('canvas');
   if(!live){
    if(!src.naturalWidth||!src.naturalHeight)return null;
    surface.width=src.naturalWidth;surface.height=src.naturalHeight
   }
   const c=surface.getContext('2d');
   if(!live)c.drawImage(src,0,0);
   const pixels=c.getImageData(0,0,surface.width,surface.height);
   if(!live){lastImage=src;localPixels=pixels}
   return pixels
  }catch{return null}
 }

 function project(mesh){
  const a=mesh.attributes,p=a.position.array,m=matrix.elements;
  let entry=cache.get(mesh);
  if(!entry){
   const shade=new Float32Array(a.position.count),rgb=new Uint8ClampedArray(p.length);
   const n=a.normal?.array,colors=a.color?.array;
   for(let k=0;k<p.length;k+=3){
    if(n)shade[k/3]=-.43*n[k]+.82*n[k+1]+.38*n[k+2];
    if(colors){
     color.fromArray(colors,k).convertLinearToSRGB();
     rgb[k]=255*color.r;rgb[k+1]=255*color.g;rgb[k+2]=255*color.b
    }
   }
   entry={screen:new Float32Array(p.length),shade,rgb};cache.set(mesh,entry)
  }
  const q=entry.screen;
  for(let k=0;k<p.length;k+=3){
   const x=p[k],y=p[k+1],z=p[k+2];
   q[k]=(m[0]*x+m[4]*y+m[8]*z+m[12]+1)*w*.5-.5;
   q[k+1]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*h*.5-.5;
   q[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
  }
  return entry
 }

 function fill(mesh,base,live,uv,selection){
  const out=frame.data,{screen:q,shade,rgb}=project(mesh);
  const idx=mesh.index?.array,count=Math.min(mesh.drawRange.count,idx?idx.length:q.length/3);
  const terrain=mesh===geom.terrain,wall=mesh===geom.wall;
  const st=mesh.attributes.uv?.array;
  const pixels=base?.data,tw=base?.width,th=base?.height;
  const overlay=live?.data,lw=live?.width,lh=live?.height;
  for(let j=0;j<count;j+=3){
   const a=idx?idx[j]:j,b=idx?idx[j+1]:j+1,c=idx?idx[j+2]:j+2;
   const i=a*3,k=b*3,l=c*3;
   const ax=q[i],ay=q[i+1],bx=q[k],by=q[k+1],cx=q[l],cy=q[l+1];
   const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
   const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
   if(left>right||top>bottom)continue;
   const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-ex*dy;
   if(Math.abs(det)<1e-8)continue;
   // In orthographic projection depth, UVs and vertex colors are affine.
   const ds=ey/det,dt=-dy/det,z0=q[i+2],zs=q[k+2]-z0,zt=q[l+2]-z0;
   const hot=selection&&j>=selection.first*3&&j<selection.last*3;
   const light=.72+.34*Math.max(0,det<0?shade[a]:-shade[a]);
   const red=(hot?255:wall?113:rgb[i])*light;
   const green=(hot?158:wall?122:rgb[i+1])*light;
   const blue=(hot?54:wall?110:rgb[i+2])*light;
   for(let y=top;y<=bottom;y++){
    let s=((left-ax)*ey-(y-ay)*ex)/det,t=((y-ay)*dx-(left-ax)*dy)/det;
    for(let x=left;x<=right;x++,s+=ds,t+=dt){
     const r=1-s-t;
     if(s < -1e-7||t < -1e-7||r < -1e-7)continue;
     const d=y*w+x,z=z0+s*zs+t*zt;
     if(z < -1||z > 1||z>=depth[d])continue;
     depth[d]=z;
     const f=d*4;out[f+3]=255;
     if(!terrain){
      out[f]=red;out[f+1]=green;out[f+2]=blue;continue
     }
     const lighting=.72+.36*Math.max(0,shade[a]*r+shade[b]*s+shade[c]*t);
     if(live){
      const u=uv[2*a]*r+uv[2*b]*s+uv[2*c]*t,v=uv[2*a+1]*r+uv[2*b+1]*s+uv[2*c+1]*t;
      if(u>=0&&u<1&&v>0&&v<=1){
       const off=4*(Math.floor(u*lw)+lw*Math.floor((1-v)*lh));
       if(overlay[off+3]>250){
        out[f]=overlay[off]*lighting;out[f+1]=overlay[off+1]*lighting;out[f+2]=overlay[off+2]*lighting;continue
       }
      }
     }
     if(base){
      const u=st[2*a]*r+st[2*b]*s+st[2*c]*t,v=st[2*a+1]*r+st[2*b+1]*s+st[2*c+1]*t;
      const U=Math.max(0,Math.min(tw-1,u*tw-.5));
      const V=Math.max(0,Math.min(th-1,(1-v)*th-.5));
      const X=Math.floor(U),Y=Math.floor(V),xf=U-X,yf=V-Y;
      const p=(X+Y*tw)*4,rightPixel=X===tw-1?0:4;
      const below=Y===th-1?0:tw*4,data=pixels;
      for(let ch=0;ch<3;ch++){
       const m=p+ch,n=m+below;
       out[f+ch]=lighting*((data[m]*(1-xf)+data[m+rightPixel]*xf)*(1-yf)+(data[n]*(1-xf)+data[n+rightPixel]*xf)*yf)
      }
     }else{
      for(let ch=0;ch<3;ch++)out[f+ch]=lighting*(rgb[i+ch]*r+rgb[k+ch]*s+rgb[l+ch]*t)
     }
    }
   }
  }
 }

 function edges(camera){
  const out=frame.data,q=project(geom.outlines).screen;
  const bias=2*(camera.right-camera.left)/(camera.zoom*w*(camera.far-camera.near));
  for(let j=0;j<Math.min(q.length,geom.outlines.drawRange.count*3);j+=6){
   const x=q[j],y=q[j+1],z=q[j+2],dx=q[j+3]-x,dy=q[j+4]-y,dz=q[j+5]-z;
   if(Math.max(x,x+dx)<0||Math.min(x,x+dx)>=w||Math.max(y,y+dy)<0||Math.min(y,y+dy)>=h)continue;
   const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));
   if(steps<2)continue;
   for(let k=0;k<=steps;k++){
    const t=k/steps,X=Math.round(x+t*dx),Y=Math.round(y+t*dy);
    if(X<0||X>=w||Y<0||Y>=h)continue;
    const d=X+Y*w,f=d*4;
    if(!out[f+3]||z+t*dz>depth[d]+bias)continue;
    out[f]=.72*out[f]+12;out[f+1]=.72*out[f+1]+17;out[f+2]=.72*out[f+2]+16
   }
  }
 }

 function draw(camera,state,image,live,uv,selected){
  resize();frame.data.fill(0);depth.fill(Infinity);
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const base=state.satellite?texture(image,false):null;
  const tiles=state.satellite&&uv?texture(live,true):null;
  fill(geom.wall);
  fill(geom.terrain,base,tiles,uv);
  if(state.buildings){
   fill(geom.buildings,null,null,null,selected);
   edges(camera)
  }
  ctx.putImageData(frame,0,0)
 }
 return {draw,dispose(){frame=depth=lastImage=localPixels=null;ctx.clearRect(0,0,w,h)}}
}
