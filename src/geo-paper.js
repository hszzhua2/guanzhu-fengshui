// Only transform an analysis copy, then return every point in original drawing pixels.
function paper5(raw,state,detect){
 const {width:W,height:H,data:rgb}=raw;
 if(state.prepared||state.items?.length||state.branch==='general'||Math.min(W,H)<290||Math.max(W,H)>2000)return;
 const luma=k=>(rgb[k]+2*rgb[k+1]+rgb[k+2])>>2;
 const bins=new Uint32Array(256);
 let color=0;
 for(let k=0;k<rgb.length;k+=4){bins[luma(k)]++;if(Math.abs(rgb[k]-rgb[k+2])>22||Math.abs(rgb[k]-rgb[k+1])>20)color++}
 if(color>.006*W*H)return;
 function pct(f){let c=0;for(let i=0;i<256;i++)if((c+=bins[i])>=W*H*f)return i;return 255}
 const black=pct(.019),white=pct(.88);
 if(white-black<55||white<192)return;
 const cut=.40*white+.60*black;
 let L=W,R=0,T=H,B=0,count=0;
 for(let j=0,u=0;j<H;j++)for(let i=0;i<W;i++,u+=4)if(luma(u)<cut){
  L=Math.min(L,i);R=Math.max(R,i);T=Math.min(T,j);B=Math.max(B,j);count++
 }
 const ext=Math.max(R-L+1,B-T+1),side=Math.min(Math.min(W,H),ext+4);
 if(count<side*side*.025||count>side*side*.225||side<285||ext>side*1.035)return;
 if(Math.abs(W-H)<.04*W&&white>244&&white-black>=160)return;
 let dx=Math.max(0,Math.min(W-side,Math.round((L+R+1-side)/2))),dy=Math.max(0,Math.min(H-side,Math.round((T+B+1-side)/2)));
 const c=document.createElement('canvas');c.width=c.height=side;
 let g=c.getContext('2d',{willReadFrequently:true}),copy=g.createImageData(side,side),out=copy.data;
 for(let j=0,v=0;j<side;j++)for(let i=0;i<side;i++,v+=4){
  out[v]=out[v+1]=out[v+2]=(luma(((j+dy)*W+i+dx)*4)-black)*255/(white-black);out[v+3]=255
 }
 g.putImageData(copy,0,0);
 // Reject a false crop unless both drawing-family symbols are present.
 const probes=detectFurn4({width:side,height:side,items:[]},copy,{raw:true,fast:true});
 if(!probes.some(a=>a.kind==='sofa')||!probes.some(a=>a.kind==='bed'))return;
 let r=detect({...state,canvas:c,prepared:true,noMemory:true,branch:'auto',texts:[]});
 if(r.engine!=='cn')return;
 const shift=p=>({x:p.x+dx,y:p.y+dy});
 for(let a of r.items){
  if(linekind(a.kind)){a.x1+=dx;a.x2+=dx;a.y1+=dy;a.y2+=dy}
  else{a.x+=dx;a.y+=dy}
  if(a.tag)a.tag=shift(a.tag);
  if(a.poly)a.poly=a.poly.map(shift)
 }
 r.boundary=r.boundary.map(shift);r.adapt={dx,dy,side,black,white};
 r.warning='已校正纸色和图面留白，图元已换回原图坐标。'+(r.warning||'');
 return r
}
