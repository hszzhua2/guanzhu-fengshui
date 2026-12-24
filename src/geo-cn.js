// Small fully convolutional model, trained on grayscale floor plans only.
// HWC layout, fused convolution and batch norm. No requests leave the browser.
const chinaNet=(()=>{
 const {N,layers}=segWeights;
 let compiled=null,source=null;
 function forward({data,width:W,height:H}){
  const pack=feedback5.model||segWeights;
  if(!compiled||source!==pack){compiled=pack.layers.map(l=>({...l,w:Float32Array.from(l.w)}));source=pack}
  let f=new Float32Array(N*N*3),p=0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   let lo=1,hi=0,sum=0,n=0;
   for(let j=Math.floor(y*H/N);j<Math.floor((y+1)*H/N);j++)for(let i=Math.floor(x*W/N);i<Math.floor((x+1)*W/N);i++){
    let k=4*(j*W+i),v=1-(data[k]+data[k+1]+data[k+2])/765;
    lo=Math.min(lo,v);hi=Math.max(hi,v);sum+=v;n++;
   }
   f[p++]=sum/n;f[p++]=hi;f[p++]=lo
  }
  let enc=[],S=N,C=3;
  for(let l=0;l<compiled.length;l++){
   const {i:I,o:O,k:K,w,b}=compiled[l];
   if(l>=1&&l<=4){
    S/=2;let m=new Float32Array(S*S*C),p=0;
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
     let u=(y*S*4+x*2)*C,v=u+2*S*C;
     for(let c=0;c<C;c++,u++,v++)m[p++]=Math.max(f[u],f[v],f[u+C],f[v+C])
    }
    f=m
   }else if(l>=6&&l<=9){
    let skip=enc[9-l];S*=2;
    let m=new Float32Array(S*S*I),p=0,q=0;
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
     let u=((y>>1)*(S>>1)+(x>>1))*C;
     for(let c=0;c<C;c++)m[p++]=f[u++];
     for(let c=C;c<I;c++)m[p++]=skip[q++]
    }
    f=m
   }
   let stride=(S+K-1)*I,F=new Float32Array(S*S*O),pad=K===1?f:new Float32Array((S+2)*stride);
   if(K!==1)for(let y=0;y<S;y++)pad.set(f.subarray(y*S*I,(y+1)*S*I),(y+1)*stride+I);
   let q=0;
   for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    let pos=y*stride+x*I,t=0;
    for(let c=0;c<O;c++){
     let v=b[c];
     for(let r=0;r<K;r++){
      let start=pos+r*stride,stop=start+K*I;
      for(let h=start;h<stop;h++)v+=w[t++]*pad[h]
     }
     F[q++]=K===1?v:Math.max(0,v)
    }
   }
   C=O;f=F;if(l<=4)enc.push(f)
  }
  const mask=new Uint8Array(N*N),confidence=new Float32Array(N*N);
  for(let j=0;j<N*N;j++){
   let k=j*C,m=0,total=0;
   for(let a=1;a<C;a++)if(f[k+a]>f[k+m])m=a;
   for(let a=0;a<C;a++)total+=Math.exp(f[k+a]-f[k+m]);
   mask[j]=m;confidence[j]=1/total;
  }
  return {mask,confidence}
 }
 function trace(region,groups,code,W,H){
  const links=new Map(),D=N+1;
  function add(u,v){links.set(u,v)}
  for(let z of region){
   const x=z%N,y=(z/N)|0,t=y*D+x;
   if(groups[z-N]!==code)add(t,t+1);
   if(x===N-1||groups[z+1]!==code)add(t+1,t+D+1);
   if(groups[z+N]!==code)add(t+D+1,t+D);
   if(!x||groups[z-1]!==code)add(t+D,t);
  }
  let best=null,area=0;
  while(links.size){
   let u=links.keys().next().value,v=u,ps=[];
   while(links.has(v)){
    ps.push(pt(v%D,(v/D)|0));
    let t=links.get(v);links.delete(v);v=t;
   }
   if(v!==u||ps.length<4)continue;
   for(let s of [1.22,.66,.08]){
    let poly=simplifyRoomRing(ps,s);
    if(!validRoomRing(poly))continue;
    let a=centroid(poly).area;
    if(a>area){area=a;best=poly}break
   }
  }
  return best?.map(p=>pt(round(p.x*W/N,2),round(p.y*H/N,2)))
 }
 function regions(d,{mask,confidence}){
  const W=d.width,H=d.height,cells=N*N,grid=new Uint8Array(mask),wall=new Uint8Array(cells),groups=new Int32Array(cells),q=new Int32Array(cells);
  // Noise removal before instance splitting. Permit arbitrary concave rings.
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
   const z=y*N+x,count=new Uint8Array(8);
   for(let t=z-N;t<=z+N;t+=N)for(let i=t-1;i<=t+1;i++)count[mask[i]]++;
   for(let m=0;m<8;m++)if(count[m]>=5||count[mask[z]]<=2&&count[m]>=4)grid[z]=m
  }
  // Bits 1/2 store barriers between adjacent cell centres at structural walls.
  for(const a of d.items)if(a.kind==='wall'&&a.t>=3){
   let X=Math.round((a.x1+a.x2)*.5*N/W),Y=Math.round((a.y1+a.y2)*.5*N/H);
   if(Math.abs(a.x1-a.x2)<2&&X>0&&X<N){
    for(let j=Math.max(0,Math.floor(Math.min(a.y1,a.y2)*N/H)-2);j<Math.min(N,Math.ceil(Math.max(a.y1,a.y2)*N/H)+2);j++)wall[j*N+X]|=1
   }else if(Math.abs(a.y1-a.y2)<2&&Y>0&&Y<N){
    for(let j=Math.max(0,Math.floor(Math.min(a.x1,a.x2)*N/W)-2);j<Math.min(N,Math.ceil(Math.max(a.x1,a.x2)*N/W)+2);j++)wall[Y*N+j]|=2
   }
  }
  let codes=0,result=[];
  for(let start=0;start<cells;start++){
   const l=grid[start];if(!l||groups[start])continue;
   let pos=0,len=0,sum=0,code=++codes;
   function visit(z){if(!groups[z]&&grid[z]===l){q[len++]=z;groups[z]=code}}
   visit(start);
   while(pos<len){
    let z=q[pos++];sum+=confidence[z];
    if(z%N&&!(wall[z]&1))visit(z-1);
    if(z%N<N-1&&!(wall[z+1]&1))visit(z+1);
    if(!(wall[z]&2))visit(z-N);
    if(!(wall[z+N]&2))visit(z+N)
   }
   if(len<Math.max(26,[0,130,105,76,50,38,40,28][l]))continue;
   const poly=trace(q.subarray(0,len),groups,code,W,H);
   if(!poly||!validRoomRing(poly))continue;
   let vote=Math.round(sum*100/len);
   const shape=roomShape(poly);
   if(Math.min(shape.w/W,shape.h/H)<.042||roomArea(shape)<.6*len*W*H/cells)continue;
   result.push({...shape,kind:'room',id:uid(),auto:true,use:'other',label:'未分类',rot:0,guess:l===7?'corridor':segWeights.uses[l],vote,fromNet:true})
  }
  divideRoomInstances(d,result);
  return result
 }
 function fit(d,poly,range=2.9){
  if(!poly?.length)return poly;
  const t=Math.min(d.width,d.height)*range/N;
  let q=poly.map(p=>pt(p.x,p.y));
  for(let j=0;j<poly.length;j++){
   let k=(j+1)%poly.length,p=poly[j],r=poly[k],v=Math.abs(p.x-r.x)<Math.abs(p.y-r.y),a=v?'x':'y',b=v?'y':'x';
   let m=(p[a]+r[a])/2,start=Math.min(p[b],r[b]),end=Math.max(p[b],r[b]),span=end-start;
   if(Math.abs(p[a]-r[a])>Math.min(span*.34,t*1.6)||span<t*.7)continue;
   let best=Infinity,s;
   for(let l of d.items){
    if(!['wall','door','window','entry'].includes(l.kind)||l.off||l.kind==='wall'&&l.t<3)continue;
    const c=(l[a+1]+l[a+2])/2;
    if(Math.abs(c-m)>t||Math.abs(l[a+1]-l[a+2])>1)continue;
    const overlap=Math.min(end,Math.max(l[b+1],l[b+2]))-Math.max(start,Math.min(l[b+1],l[b+2]));
    if(overlap<Math.min(span*.20,12))continue;
    const cost=Math.abs(c-m)+.5*t*(1-overlap/span);
    if(cost<best){s=c;best=cost}
   }
   if(s!=null)q[k][a]=q[j][a]=round(s,2);
  }
  q=simplifyRoomRing(q,Math.max(.6,t*.22));
  const ratio=validRoomRing(q)?centroid(q).area/centroid(poly).area:0;
  return ratio>.70&&ratio<1.34&&goodPoly(q)?q:poly
 }
 function footprint(d,mask){
  const groups=Int32Array.from(mask,v=>v?1:0),ids=[];
  for(let i=0;i<groups.length;i++)if(groups[i])ids.push(i);
  let poly=trace(ids,groups,1,d.width,d.height);
  if(!poly||!goodPoly(poly)||centroid(poly).area<ids.length*.85*d.width*d.height/(N*N))return null;
  poly=fit(d,poly,3.4);
  return d.items.some(a=>a.kind==='room'&&!inPoly(roomLabelPoint(a),poly))?null:poly
 }
 function run(d,raw,mode,found,snap=false){
  const {width:W,height:H}=d;
  if(mode==='general'||Math.min(W,H)<96)return false;
  if(mode!=='china'&&(Math.abs(W-H)>.045*W||!found.some(a=>a.kind==='bed')||!found.some(a=>a.kind==='sofa')))return false;
  let out=forward(raw),rooms=regions(d,out);
  if(snap)for(let r of rooms)Object.assign(r,roomShape(fit(d,r.poly)));
  if(rooms.length<2||rooms.length>40)return false;
  const next=d.items.filter(a=>a.kind!=='room');
  if(rooms.length+next.length>600)return false;
  d.items.splice(0,d.items.length,...rooms,...next);d.cnRing=footprint(d,out.mask);return true
 }
 return {forward,regions,run,fit}
})();
