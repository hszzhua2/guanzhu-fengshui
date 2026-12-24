// Conservative orthogonal bed-symbol candidates: frame, quilt division and pillow marks.
window.detectBedHints=function({data,width:W,height:H}){
 const {round,min,max,abs}=Math,N=W*H,D=min(W,H),g=new Uint8Array(N);
 if(D<170||N>4000000)return [];
 for(let p=0;p<N;p++)g[p]=(data[p*4]*77+data[p*4+1]*150+data[p*4+2]*29)>>8;
 const minDim=max(26,round(.068*D)),maxDim=round(.55*D);
 
 // Separate strong bed-frame edges from fainter pillow and blanket strokes.
 const h=new Uint8Array(N),v=new Uint8Array(N),light=new Uint8Array(N);
 for(let i=2*W;i<N-2*W;i++){
   let a=max(g[i-2*W],g[i+2*W])-g[i],b=max(g[i-2],g[i+2])-g[i];
   if(max(a,b)>=11)light[i]=1;
   if(a>=35)h[i]=1;if(b>=35)v[i]=1
 }
 const candidates=[];let scans=0;
 function find(horizontal){
  const [A,B,along,across,mask,side]=horizontal?[W,H,1,W,h,v]:[H,W,W,1,v,h];
  const lists=[],stride=max(1,round(.002*D));
  for(let j=2;j<B-2;j++){
   let p=j*across,last=-1e4,count=0,start=0;
   for(let i=2;i<=A+4;i++){
    if(i<A-2&&mask[p+i*along]){
     if(!count)start=i;
     count++;last=i
    }else if(count&&i-last>stride+2){
     let len=last-start+1;
     if(len>minDim*1.07&&len<maxDim*1.15&&count/len>.73)lists.push({j,start,end:last,len});
     count=0
    }
   }
  }
  if(lists.length>1600)return;
  for(let i=0;i<lists.length;i++){
   const a=lists[i];
   for(let l=i+1;l<lists.length;l++){
    const b=lists[l],w=b.j-a.j;
    if(w>maxDim||w>a.len*1.4)break;
    if(w<minDim||w<a.len*.38||abs(b.start-a.start)+abs(b.end-a.end)>w*.37||min(abs(b.start-a.start),abs(b.end-a.end))>w*.085)continue;
    const lo=min(a.start,b.start),hi=max(a.end,b.end),L=hi-lo;
    if(L<max(.115*D,49)||L>maxDim||L/w>2.08)continue;
    if(++scans>5000)return;
    const at=(x,t)=>along*x+(t+a.j)*across;
    function edge(x){
     let best=0,off=0;
     for(let j=-round(.07*w);j<=round(.07*w);j++){
      if(x+j<1||x+j>=A-1)continue;
      let ct=0;
      for(let t=0;t<w;t++)if(side[at(x+j,t)])ct++;
      if(ct>best){best=ct;off=j}
     }
     return [best/w,x+off]
    }
    let [s1,e1]=edge(lo),[s2,e2]=edge(hi);
    if(min(s1,s2)<.78||e2-e1<w*.99)continue;
    for(let sign of [1,-1]){
     const start=sign>0?e1:e2,len=e2-e1,idx=(x,y)=>at(start+sign*x,y);
     let cuts=0,depth=0;
     for(let x=round(len*.16);x<=round(len*.39);x++){
      let value=0;
      for(let y=0;y<w;y++)if(light[idx(x,y)])value++;
      if(value>cuts){cuts=value;depth=x}
     }
     if(cuts/w<.69)continue;
     let seam=(lo,hi)=>{
      let best=0;
      for(let y=round(w*lo);y<=round(w*hi);y++){
       let ct=0;
       for(let x=round(.05*len);x<depth;x++)ct+=light[idx(x,y)];
       best=max(best,ct/(depth-round(.05*len)))
      }
      return best
     }
     let c=seam(.44,.56),p=seam(.027,.16),q=seam(.84,.973);
     let body=0,total=0;
     for(let x=round(len*.43);x<round(len*.9);x++)for(let y=round(w*.05);y<round(w*.95);y++){body+=light[idx(x,y)];total++}
     let hit={x:horizontal?e1:a.j,y:horizontal?a.j:e1,w:horizontal?len:w,h:horizontal?w:len,rot:horizontal?(sign===1?270:90):(sign===1?0:180)};
     let density=body/total;
     if(density>.205||min(p,q)<.18)continue;
     // Distinguish paired pillows, faint symmetric outlines, and a single long bed.
     let pair=c>.60&&len/w<=1.65&&p+q>.44;
     let faint=density<.08&&c>.36&&min(p,q)>.54&&cuts/w>.87;
     let single=len/w>1.52&&density<.075&&min(p,q)>.6&&cuts/w>.9;
     if(!pair&&!faint&&!single)continue;
     let score=s1+s2+cuts/w+min(p,q)+c-density*3;
     candidates.push({...hit,score});
    }
   }
  }
 }
 find(true);find(false);
 const found=[];
 for(let a of candidates.sort((a,b)=>b.score-a.score)){
  if(found.some(b=>max(0,min(a.x+a.w,b.x+b.w)-max(a.x,b.x))*max(0,min(a.y+a.h,b.y+b.h)-max(a.y,b.y))>.45*min(a.w*a.h,b.w*b.h)))continue;
  let {score,...bounds}=a;
  found.push({...bounds,kind:'bed',confidence:min(.85,round(100*(.35+.1*score))/100)});
  if(found.length>=14)break;
 }
 return found
};
