;(function(){
'use strict';
// Local room-name spotting. Short horizontal words only. No network, OCR services or model weights.
const words=['卧室','主卧','次卧','次卧室','主卧室','卧房','卧一','卧二','客厅','客餐厅','起居室','厨房','厨区','卫生间','公卫','主卫','次卫','洗手间','卫浴','厕所','书房','阳台','餐厅','玄关','入户','门厅','入户门','储藏室','储物间','衣帽间','客房','儿童房','老人房','主人房','客卧'];
const reject=['主门','阳光','阳光房','卫生','卫浴门','次厅','卧具','卧床','主窗','储物柜','过厅','入口','入门','书桌','客室','起居','楼梯间','办公室','卧房门','厨房门','餐桌','衣柜','过道','门窗','南卧','玄武','主厅','主阳台','大门','门口'];
const types=[...new Set(words.map(x=>x.length))];
let cache;
function feature(gray,W,x,y,w,h,n){
 const H=14,B=H*n,a=new Float32Array(B*H),v=new Float32Array(a.length);
 // Project the stroke energy onto a normalized grid. Anti-aliased ink survives non-integer rescaling.
 let sx=B/w,sy=H/h;
 for(let j=0;j<h;j++){
  let y0=j*sy,y1=y0+sy;
  for(let i=0;i<w;i++){
   const z=gray[(y+j)*W+(x+i)];
   if(z<14)continue;
   let x0=i*sx,x1=x0+sx;
   for(let q=y0|0;q<Math.min(H,y1);q++){
    let t=(Math.min(y1,q+1)-Math.max(q,y0))*z;
    for(let f=x0|0;f<Math.min(B,x1);f++)a[q*B+f]+=t*(Math.min(x1,f+1)-Math.max(f,x0));
   }
  }
 }
 let sum=0;
 for(let j=0;j<H;j++)for(let i=0;i<B;i++){
  let k=j*B+i,t=a[k]*4+(i?a[k-1]:a[k])+(i+1<B?a[k+1]:a[k])+(j?a[k-B]:a[k])+(j+1<H?a[k+B]:a[k]);
  sum+=v[k]=t;
 }
 let mean=sum/v.length,r=0;
 for(let k=0;k<v.length;k++){v[k]-=mean;r+=v[k]*v[k]}
 r=1/Math.sqrt(r+.0001);for(let k=0;k<v.length;k++)v[k]*=r;
 return v;
}
function templates(){
 const f=document.createElement('canvas'),ctx=f.getContext('2d',{willReadFrequently:true});
 const all={2:[],3:[]};
 f.width=124;f.height=42;ctx.textBaseline='top';
 for(let name of ['Microsoft YaHei','SimSun','SimHei','KaiTi','FangSong'])for(let size of [14,18,21,26,32]){
  ctx.font=size+'px "'+name+'", sans-serif';
  for(let text of [...words,...reject]){
   ctx.fillStyle='white';ctx.fillRect(0,0,f.width,f.height);ctx.fillStyle='black';
   ctx.fillText(text,3,2);
   let s=Math.min(f.width,(text.length+0.3)*size+5|0),t=f.height,d=ctx.getImageData(0,0,s,t).data,gray=new Uint8Array(s*t);
   let x0=s,y0=t,x1=-1,y1=-1;
   for(let i=0;i<gray.length;i++){
    let z=gray[i]=255-d[4*i];if(z<72)continue;
    let x=i%s,y=i/s|0;
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   }
   if(y1-y0<6)continue;
   all[text.length].push([text,feature(gray,s,x0,y0,x1-x0+1,y1-y0+1,text.length)]);
  }
 }
 return all
}
function nearGlyph(gray,W,q){
 const r=Math.ceil(q.h*.75);
 for(let x0 of [q.x-r,q.x+q.w]){
  let ink=0,rows=0,cols=new Set();
  for(let j=q.y;j<q.y+q.h;j++){
   let on=0;
   for(let i=Math.max(0,x0);i<Math.min(W,x0+r);i++)if(gray[j*W+i]>87){ink++;cols.add(i);on=1}
   rows+=on;
  }
  if(cols.size>r*.45&&ink>r*q.h*.095&&rows>q.h*.52)return true;
 }
 return false
}
function compare(gray,W,q,n){
 if(!cache)cache=templates();
 let v=feature(gray,W,q.x,q.y,q.w,q.h,n);
 let top=0,runner=0,word='';
 for(let [name,ref] of cache[n]){
   let score=0;
   for(let k=0;k<v.length;k++)score+=v[k]*ref[k];
   if(score>top){
    if(name!==word)runner=top;
    top=score;word=name
   } else if(name!==word&&score>runner)runner=score;
 }
 return {text:word,score:top,margin:top-runner};
}
function groups(raw,W,H,level,low,store){
 const N=W*H,mask=new Uint8Array(N),queue=new Int32Array(Math.min(120000,N));
 for(let i=0;i<N;i++)if(raw[i]>=level&&raw[i]<=low)mask[i]=1;
 const bands=[],limit=Math.min(104,Math.max(58,H*.09));
 // Connected components reject wall skeletons first, then merge nearby text strokes.
 for(let i=0;i<N;i++)if(mask[i]){
  let x0=W,x1=0,y0=H,y1=0,n=1;queue[0]=i;mask[i]=0;
  for(let k=0;k<n;k++){
   let id=queue[k],x=id%W,y=id/W|0;
   if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   for(let u=Math.max(y-1,0);u<=Math.min(H-1,y+1);u++)for(let v=Math.max(x-1,0)+u*W;v<=Math.min(W-1,x+1)+u*W;v++)if(mask[v]&&n<queue.length){mask[v]=0;queue[n++]=v}
  }
  let w=x1-x0+1,h=y1-y0+1;
  if(h>limit||w>limit*3.1||n===queue.length||n<2||Math.max(h,w)>Math.min(w,h)*34)continue;
  bands.push({x0,y0,x1,y1,n});
  if(bands.length>5900)return;
 }
 // Width-wise sweeps merge glyph strokes at several scales without eroding narrow white gaps.
 bands.sort((a,b)=>a.x0-b.x0);
 let parent=Int32Array.from(bands,(_,j)=>j),count=0;
 function head(i){while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}return i}
 for(const gap of [0,1,2,3,4,6,9,13]){
  for(let i=0;i<bands.length;i++){
   let a=bands[i];
   for(let j=i+1;j<bands.length&&bands[j].x0<=a.x1+1+gap;j++){
    if(++count>750000)return;
    let b=bands[j];
    if(b.y1+gap+1<a.y0||b.y0>a.y1+gap+1)continue;
    let u=head(i),v=head(j);if(u!==v)parent[v]=u;
   }
  }
  const group=new Map();
  for(let i=0;i<bands.length;i++){
   let key=head(i),b=bands[i],e=group.get(key);
   if(!e)group.set(key,{...b});
   else{e.x0=Math.min(b.x0,e.x0);e.y0=Math.min(b.y0,e.y0);e.x1=Math.max(b.x1,e.x1);e.y1=Math.max(b.y1,e.y1);e.n+=b.n}
  }
  for(let e of group.values()){
   const {x0:x,y0:y}=e,w=e.x1-x+1,h=e.y1-y+1,r=w/h,d=e.n/(w*h);
   if(h<9||h>limit||w<18||r<1.58||r>3.77||d<.093||d>.82||gap>h*.48)continue;
   const key=x+','+y+','+w+','+h;
   if(store.size<380&&!store.has(key))store.set(key,{x,y,w,h,r,d});
  }
 }
}
window.planTags=function planTags(imgData){
 const {data,width:W,height:H}=imgData;
 if(!data||!W||W*H>13000000)return [];
 let gray=new Uint8Array(W*H);
 for(let i=0;i<gray.length;i++){
  let k=i*4;
  gray[i]=(255-(data[k]*77+data[k+1]*150+data[k+2]*29)/256)*data[k+3]/255;
 }
 let options=new Map();
 for(let [threshold,low] of [[63,255],[103,255],[42,255],[138,255],[128,255]])groups(gray,W,H,threshold,low,options);
 let good=[];
 for(let q of options.values()){
  if(nearGlyph(gray,W,q))continue;
  for(let n of types){
   if(q.r<n*.81||q.r>n*1.25)continue;
   const r=compare(gray,W,q,n);
   if(r.score>.751&&r.margin>.065&&words.includes(r.text)){
    good.push({...r,x:q.x+.5*q.w,y:q.y+.5*q.h,w:q.w,h:q.h});
   }
  }
 }
 good.sort((a,b)=>b.score-a.score);
 let out=[];
 for(const tag of good){
  if(!out.some(v=>Math.abs(v.x-tag.x)<(v.w+tag.w)*.32&&Math.abs(v.y-tag.y)<(v.h+tag.h)*.45))out.push(tag);
  if(out.length>=100)break
 }
 return out.map(({text,x,y})=>({text,x,y}))
}
})();
