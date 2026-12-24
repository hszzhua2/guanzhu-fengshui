// Quarter-circle swing symbols. Work in image coordinates, independent of scale and north.
window.detectDoorArcs=function(imgData){
 const {data,width:W,height:H}=imgData,N=W*H,S=Math.min(W,H);
 if(S<70||N>6000000)return [];
 const {min,max,round,abs}=Math;
 const y8=new Uint8Array(N),ink=new Uint8Array(N),blur=new Uint8Array(N);
 const shift=min(5,max(2,round(S*.003)));
 for(let n=0,j=0;n<N;n++,j+=4)y8[n]=(77*data[j]+150*data[j+1]+29*data[j+2])>>8;
 for(let n=shift*W;n<N-shift*W;n++){
  let c=y8[n];if(c>214)continue;
  if(max(y8[n-shift],y8[n+shift],y8[n-shift*W],y8[n+shift*W])<c+39)continue;
  ink[n]=1;
  for(let j=n-W;j<=n+W;j+=W)blur[j-1]=blur[j]=blur[j+1]=1
 }
 let low=max(20,round(S*.047)),high=min(260,round(S*.24)),pairs=[];
 const walk=[45,11,79,27,63,20,70,36,54,6,84,15,75,32,58,40,50,24,66].map(d=>[Math.cos(d*Math.PI/180),Math.sin(d*Math.PI/180)]);
 let step=max(1,round(S/700));
 for(let r=low;r<=high;r+=step){
  let center=round(r*Math.SQRT1_2),k=min(10,max(3,round(r*.073))),h=min(6,max(3,round(r*.057)));
  let coords=walk.map(([u,v])=>[round(r*u),round(r*v),round((r+h)*u),round((r+h)*v),round((r-h)*u),round((r-h)*v)]);
  pairs.push({r,center,k,h,coords})
 }
 const hits=[];
 let seeds=0;
 for(let y=5;y<H-5;y++)for(let x=5;x<W-5;x++){
  let n=x+y*W;if(!ink[n])continue;
  for(let sign of [-1,1]){
   let t=3*(W-sign),g=3*(W+sign);
   if(!blur[n-t]||!blur[n+t]||blur[n-g]||blur[n+g])continue;
   if(++seeds>18000)return [];
   for(let sx of [-1,1]){
    let sy=sign*sx;
    for(let {r,center,k,h,coords} of pairs){
     let ox=x-sx*center,oy=y-sy*center,op=ox+oy*W,jump=sy*W;
     if(min(ox,oy,ox+r*sx,oy+r*sy)<1||max(ox,ox+r*sx)>=W-1||max(oy,oy+r*sy)>=H-1)continue;
     let ok=0,exact=0,dirty=0;
     for(let i=1;i<coords.length;i++){
      let q=coords[i],j=op+q[0]*sx+q[1]*jump;
      ok+=blur[j];exact+=ink[j];
      if(i-ok>2)break;
      dirty+=blur[op+q[2]*sx+q[3]*jump]+blur[op+q[4]*sx+q[5]*jump];
      if(dirty>12)break
     }
     if(ok<16||dirty>12||exact<5)continue;
     let bestLeg=(along,across)=>{
      let best=0,off=0;
      for(let j=-k;j<=k;j++){
       let score=0;
       for(let i=1;i<=15;i++)score+=ink[op+j*across+round(r*i/16)*along];
       let v=score-.32*abs(j);if(v>best){best=v;off=j}
      }
      return best
     };
     let ax=bestLeg(sx,jump),ay=bestLeg(jump,sx);
     if(max(ax,ay)<10||min(ax,ay)>6)continue;
     let vertical=ax>ay;
     let X=vertical?0:r*sx,Y=vertical?r*sy:0;
     let fill=0;
     for(let i=2;i<=12;i++)for(let j=2;j<=12;j++){
      if(i*i+j*j>145)continue;
      fill+=ink[op+round(r*i/14)*sx+round(r*j/14)*jump]
     }
     if(fill>11)continue;

     let along=vertical?jump:sx,across=vertical?sx:jump;
     function jamb(direction){
       let peak=0;
       for(let j=-h;j<=h;j++){
        let m=0;
        for(let i=1;i<=9;i++)m+=ink[op+along*((direction===1?r:0)+direction*round(r*i/24))+across*j];
        peak=max(peak,m)
       }
       return peak
     }
     let support=jamb(-1)+jamb(1);
     let tip=0;for(let j=1;j<=8;j++)tip+=blur[op+across*(r+round(r*j*.044))];let score=-tip*.66+support*.5+ok+exact*.5+max(ax,ay)*.5-dirty*.3-fill*.28-min(ax,ay)*.45;
     if(!Number.isFinite(score)||score<32||support<5)continue;
     // A patterned floor or a label can contaminate part of a real arc.
     // Relax the clean-interior test only with two strongly supported jambs.
     if((dirty>9||fill>8)&&(score<35||support<14||ok<17))continue;
     hits.push({axis:[x,y],x1:ox,y1:oy,x2:ox+X,y2:oy+Y,t:max(3,round(r*.14)),kind:'door',confidence:Math.min(.92,Math.round(score/48*100)/100),r,score})
    }
   }
  }
 }
 const out=[];
 for(let a of hits.sort((a,b)=>b.score-a.score)){
  if(out.some(b=>Math.hypot(a.axis[0]-b.axis[0],a.axis[1]-b.axis[1])<max(a.r,b.r)*.3))continue; if(out.some(b=>Math.hypot(a.x1+a.x2-b.x1-b.x2,a.y1+a.y2-b.y1-b.y2)<max(a.r,b.r)*.92))continue;
  out.push(a)
 }

 return out.map(({score,r,axis,...a})=>a)
};
