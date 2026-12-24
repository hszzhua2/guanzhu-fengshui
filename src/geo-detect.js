/* Raster vectorizer for orthogonal plans with optional oblique wall recovery. All coordinates are source pixels.
   Does not classify room use or infer compass north or real-world dimensions. */
(function(){
'use strict';
window.detectPlan=function detectPlan(imgData,options={}){
 const W=imgData.width|0,H=imgData.height|0,N=W*H,rgba=imgData.data;
 const min=Math.min,max=Math.max,abs=Math.abs,round=Math.round;
 const cap=(v,a,b)=>max(a,min(b,v)),r=v=>round(10*v)/10;
 const m=min(W,H),M=max(W,H);
 let threshold=+options.threshold||0, inverted=false;
 const fail=(warning='未找到稳定的横竖墙网。请裁去图框、扶正平面图，或切换手动标绘。')=>({
  walls:[],openings:[],rooms:[],objects:[],bounds:{x:0,y:0,w:W,h:H},quality:0,warning,threshold,inverted
 });
 if(m<36||M>5000||!rgba||rgba.length<N*4)return fail('请使用具有可辨认线条的平面图，长边控制在 5000 像素内。');
 const gray=new Uint8Array(N),hist=new Float64Array(256);
 for(let p=0,j=0;p<N;p++,j+=4){
  const a=rgba[j+3],lum=(77*rgba[j]+150*rgba[j+1]+29*rgba[j+2]+128)>>8;
  const g=a===255?lum:round(255+(lum-255)*a/255);gray[p]=g;hist[g]++
 }
 function q(f){let total=f*N;for(let k=0;k<256;k++)if((total-=hist[k])<=0)return k;return 255}
 if(q(.5)<114&&q(.32)<88){inverted=true;hist.reverse();for(let p=0;p<N;p++)gray[p]=255-gray[p]}
 let lo=q(.004),hi=q(.962);
 if(!threshold){
  let sum=0;for(let k=0;k<256;k++)sum+=k*hist[k];
  let a=0,b=0,best=-1,t=120;
  for(let k=0;k<256;k++){
   a+=hist[k];b+=k*hist[k];if(!a||a>=N)continue;
   let between=(N*b-a*sum)**2/(a*(N-a));
   if(between>best){best=between;t=k}
  }
  threshold=round(cap(min(hi-16,max(lo+(hi-lo)*.38,t+5)),38,225))
 }
 // Try lower ink levels on coloured plans whose floor finish dominates the histogram.
 if(!options.threshold&&threshold>172&&lo<122){
  let best=null;
  for(const cut of [...new Set([Math.min(150,threshold-28),Math.min(128,threshold-54),92])]){
   let alt=window.detectPlan(imgData,{threshold:cut});
   if(!alt.walls.length||alt.walls.length>85)continue;
   let rank=alt.quality+Math.min(alt.walls.length,28)/100- Math.max(0,alt.walls.length-46)/64;
   if(!best||rank>best.rank)best={rank,alt}
  }
  if(best){best.alt.warning='深色墙线模式，请复核浅色隔墙和门窗。'+best.alt.warning;return best.alt}
 }
 if(hi-lo<24&&q(.999)-q(.0003)<36)return fail('图面反差很小，无法稳定区分墙线与背景。请裁切或提高对比度。');
 const ink=new Uint8Array(N);let inkN=0;
 for(let p=0;p<N;p++)inkN+=(ink[p]=gray[p]<=threshold?1:0);
 if(inkN<N*.0008||inkN>N*.44)return fail('图面过暗或几乎空白。请换用线条清晰、正对图面的平面图，或调整阈值。');
 const L=cap(+options.minLength||round(m*.036),max(6,m*.013),M*.25),probe=max(6,round(L*.51)),bridge=m>=650?2:1;
 let lines=[],activeInk=ink;
 // Locate runs in both directions, maintaining components of contiguous parallel scan lines.
 function extract(d){
  const A=d?H:W,B=d?W:H,da=d?W:1,db=d?1:W;
  let prev=[];
  const finish=o=>{
   const t=o.h,len=o.len/t;
   if(t>max(7,m*.051)||len<probe||len/t<1.42||o.n>len*1.72)return;
   let a=o.a/t,b=o.b/t;
   if(t>3&&(o.maxA-o.minA>max(len*.34,10)||o.maxB-o.minB>max(len*.34,10))){
    a=o.maxA;b=o.minB;
    if(b-a<probe*.72)return
   }
   const k=o.y+t/2;
   lines.push({d,k,a,b,t,len:b-a});
  };
  for(let y=0;y<B;y++){
   let cur=[],i0=0,base=y*db;
   for(let u=0;u<A;){
    while(u<A&&!activeInk[base+u*da])u++;
    if(u>=A)break;
    let a=u,last=u,ct=0;
    for(;u<A;u++){if(activeInk[base+u*da]){last=u;ct++}else if(u-last>bridge)break}
    let b=last+1,len=b-a;
    if(len<probe||ct<len*.862)continue;
    let x0=a-2;
    while(i0<prev.length&&prev[i0].lastB<x0)i0++;
    let cand=null,score=0;
    for(let j=i0;j<prev.length;j++){
     let o=prev[j];if(o.lastA>b)break;if(o.used)continue;
     let match=(min(b,o.lastB)-max(a,o.lastA))/max(len,o.lastB-o.lastA);
     if(match>.49&&match>score){score=match;cand=o}
    }
    const c=cand||{h:0,y,len:0,a:0,b:0,minA:a,maxA:a,minB:b,maxB:b,n:0};
    c.used=1;c.h++;c.a+=a;c.b+=b;c.lastA=a;c.lastB=b;c.len+=len;c.maxA=max(c.maxA,a);c.maxB=max(c.maxB,b);c.minA=min(c.minA,a);c.minB=min(c.minB,b);c.n=max(c.n,len);cur.push(c)
   }
   for(let o of prev)if(!o.used)finish(o);
   prev=cur;for(let o of prev)o.used=0;
  }
  for(let o of prev)finish(o)
 }
 extract(0);extract(1);
 if(lines.length<4)return fail();
 const score=l=>l.len*Math.sqrt(l.t);
 const allLines=lines;
 const floorT=max(3,round(m*.0042));
 // Keep pixels on both a horizontal and a vertical run of sufficient width.
 // This strips rail lines across windows before grouping the heavier structural strokes.
 const filtered=new Uint8Array(N),vertical=new Uint8Array(N);
 for(let x=0;x<W;x++)for(let y=0;y<H;){
  while(y<H&&!ink[y*W+x])y++;
  let a=y;while(y<H&&ink[y*W+x])y++;
  if(y-a>=floorT)for(let j=a;j<y;j++)vertical[j*W+x]=1;
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;){
  let p=y*W;
  while(x<W&&!ink[p+x])x++;
  let a=x;while(x<W&&ink[p+x])x++;
  if(x-a>=floorT)for(let j=a;j<x;j++)filtered[p+j]=vertical[p+j];
 }
 activeInk=filtered;lines=[];extract(0);extract(1);activeInk=ink;
 let thick=lines.filter(l=>l.t>=max(3,m*.0036)&&l.len>=max(1.5*L,l.t*3.5));
 const cover=list=>list.reduce((v,l)=>v+l.len*l.t,0);
 function median(ss){
  let sorted=ss.slice().sort((a,b)=>a.t-b.t),total=sorted.reduce((z,l)=>z+score(l),0)/2;
  for(let l of sorted)if((total-=score(l))<=0)return l.t;
  return max(1,m*.005)
 }
 // Choose a thickness family. When no robust heavy strokes exist, keep single-line CAD walls.
 const solid=thick.length>=3&&thick.reduce((v,l)=>v+l.len,0)>M*1.07&&cover(thick)>.105*inkN;
 if(!solid)lines=allLines;
 let shel=solid?thick:lines.filter(l=>l.len>1.6*L);
 const T=median(shel),t0=solid?max(2,round(T*.32)):1;
 const maxGap=cap(m*.151,2*L,.22*M),jump=max(3,T*.8),Amax=max(W,H);
 let pool=lines.filter(l=>l.t>=t0&&l.len>=min(L,max(probe,1.5*l.t))&&l.len>l.t*1.6);
 if(pool.length>480)pool=pool.sort((a,b)=>score(b)-score(a)).slice(0,480);
 const across=(l,h)=>h.k>=l.a-h.t/2-jump&&h.k<=l.b+h.t/2+jump&&l.k>=h.a-l.t/2-jump&&l.k<=h.b+l.t/2+jump;
 const aligned=(l,h)=>abs(l.k-h.k)<=max(m*.0028,.49*max(l.t,h.t));
 const gap=(l,h)=>max(l.a-h.b,h.a-l.b,0);
 // Pair frequently repeated parallel strokes before graph fitting. Thin CAD outlines
 // often have caps, or offset outer strokes that would not meet at a centre line.
 if(T<=max(5,m*.0056)&&pool.length>=8){
  const links=[];
  for(let j=0;j<pool.length;j++)for(let i=0;i<j;i++){
   let p=pool[i],q=pool[j];if(p.d!==q.d)continue;
   let dist=abs(p.k-q.k);
   if(dist<max(3,T*1.4)||dist>m*.027||min(p.len,q.len)<max(L*.74,dist*2.1))continue;
   if(max(abs(p.a-q.a),abs(p.b-q.b))>max(m*.006,dist*.96)||(min(p.b,q.b)-max(p.a,q.a))<max(p.len,q.len)*.72)continue;
   links.push({p,q,dist})
  }
  if(links.length>=3){
   let joined=[],skip=new Set(),measure=0;
   const repeated=new Map();
   for(let {dist} of links){let p=round(dist);repeated.set(p,(repeated.get(p)||0)+1)}
   for(let {p,q,dist} of links.sort((u,v)=>u.dist-v.dist)){
    if(skip.has(p)||skip.has(q))continue;
    const level=round(dist);
    if((repeated.get(level)||0)+(repeated.get(level-1)||0)+(repeated.get(level+1)||0)<3)continue;
    let a=(p.a+q.a)/2,b=(p.b+q.b)/2;measure+=b-a;
    joined.push({a,b,k:(p.k+q.k)/2,d:p.d,t:round(dist+(p.t+q.t)/2),len:b-a});
    skip.add(p);skip.add(q)
   }
   if(joined.length>=3&&measure>1.25*M&&joined.some(h=>h.d)&&joined.some(h=>!h.d)){
    pool=pool.filter(u=>!skip.has(u)&&!joined.some(j=>j.d!==u.d&&u.len<=j.t*1.5&&min(abs(u.k-j.a),abs(u.k-j.b))<j.t&&abs((u.a+u.b)*.5-j.k)<j.t*.46));
    pool.push(...joined)
   }
  }
 }
 if(!solid&&pool.length>=8){
  const frame=pool.filter(l=>l.t<=max(2,m*.0035)&&l.len>(l.d?H:W)*.89&&min(l.k,(l.d?W:H)-l.k)<m*.055);
  const ticks=new Set(frame.length>=3?frame:[]);
  for(let l of pool)if(l.t<max(3,m*.004)&&l.len>.28*M){
   let cuts=pool.filter(h=>h.d!==l.d&&across(l,h));
   if(cuts.length>=2&&cuts.every(h=>h.len<m*.088)&&cuts.some(h=>abs(h.k-l.a)<m*.04)&&cuts.some(h=>abs(h.k-l.b)<m*.04)){
    ticks.add(l);for(let h of cuts)ticks.add(h)
   }
  }
  if(pool.length-ticks.size>=4)pool=pool.filter(l=>!ticks.has(l))
 }
 function network(source){
  const tracks=source.map(l=>({l,adj:[],v:0,hit:0}));
  for(let j=0;j<tracks.length;j++)for(let i=0;i<j;i++){
   let m1=tracks[i],m2=tracks[j],a=m1.l,b=m2.l;
   if(a.d!==b.d){
    if(!across(a,b))continue;
    m1.hit++;m2.hit++
   }else if(!aligned(a,b)||gap(a,b)>maxGap*2.6)continue;
   m1.adj.push(m2);m2.adj.push(m1)
  }
  let groups=[];
  for(let n of tracks){
   if(n.v)continue;n.v=1;let tail=[n];
   for(let h=0;h<tail.length;h++)for(let q of tail[h].adj)if(!q.v){q.v=1;tail.push(q)}
   let list=tail.map(s=>s.l),weight=tail.reduce((v,s)=>v+score(s.l)*(s.hit?1.35:1),0);
   groups.push({list,weight,hits:tail.reduce((z,n)=>z+n.hit,0)/2})
  }
  groups.sort((x,y)=>y.weight-x.weight);
  const first=groups[0];return first?groups.filter(g=>g===first||(g.weight>first.weight*.16&&g.hits>0&&g.list.length>=2&&g.list.some(l=>l.len>Amax*.18))).flatMap(g=>g.list):[]
 }
 let structural=network(pool);
 if(structural.length<4||!structural.some(l=>l.d)||!structural.some(l=>!l.d))return fail();
 const segments=[];
 // Group aligned spans and close tiny breaks. For thin CAD drawings, pair nearby wall edges.
 for(let d of [0,1]){
  let same=structural.filter(l=>l.d===d).sort((a,b)=>b.len-a.len),bands=[];
  for(let l of same){
   let band=bands.find(o=>aligned(o,l));
   if(!band&&!solid)band=bands.find(o=>abs(o.k-l.k)<max(2,m*.016)&&o.spans.some(z=>(min(z.b,l.b)-max(z.a,l.a))>max(z.len,l.len)*.77));
   if(!band){band={k:l.k,t:l.t,weight:l.len,spans:[]};bands.push(band)}
   else{
    band.t=round(max(l.t,band.t,abs(band.k-l.k)+(l.t+band.t)*.5));
    band.k=(band.k*band.weight+l.k*l.len)/(band.weight+l.len);band.weight+=l.len
   }
   band.spans.push(l)
  }
  for(let {k,t,spans} of bands){
   let a=-1,b=-1,len=0,ts=1;
   const emit=()=>{if(a>=0){let v=solid?ts:t;segments.push({d,k,a,b,t:v,len:b-a})}};
   for(let l of spans.sort((a,b)=>a.a-b.a)){
    if(a<0||l.a-b>max(T*.92,m*.009,3)){emit();a=l.a;b=l.b;ts=l.t;len=l.len}
    else {b=max(b,l.b);if(l.len>len){ts=l.t;len=l.len}}
   }
   emit()
  }
 }
 const edgeTol=max(m*.006,T*.9);
 function extents(list){
  let a=W,b=H,c=0,d=0;
  for(let l of list){
   a=min(a,l.d?l.k-l.t/2:l.a);c=max(c,l.d?l.k+l.t/2:l.b);
   b=min(b,l.d?l.a:l.k-l.t/2);d=max(d,l.d?l.b:l.k+l.t/2)
  }
  a=max(0,a);b=max(0,b);c=min(W,c);d=min(H,d);
  return {x:r(a),y:r(b),w:r(c-a),h:r(d-b)}
 }
 // Strip inline drafting ticks and short text runs without structural neighbours.
 let ss=segments.filter(l=>l.len>=L||segments.some(h=>h!==l&&(l.d===h.d?aligned(l,h)&&h.len>3*L:across(l,h))));
 let bounds=extents(ss),span=max(bounds.w,bounds.h),small=min(bounds.w,bounds.h);
 const hitN=ss.filter(l=>ss.some(h=>l.d!==h.d&&across(l,h))).length;
 const inkFit=min(1,cover(structural)/inkN),degree=hitN/max(ss.length,1);
 if(ss.length<4||hitN<3||small<m*.16||span<M*.23||degree<.24||inkFit<.095||ss.length>180)return fail();
 const walls=[],openings=[];
 const asSeg=(d,a,b,k)=>d?{x1:r(k),y1:r(a),x2:r(k),y2:r(b)}:{x1:r(a),y1:r(k),x2:r(b),y2:r(k)};
 const validWidth=max(4,small*.027,1.05*T),maxWidth=span*.47;
 function probeLine(d,a,b,k,range){
  const A=d?H:W,B=d?W:H;let n=0,count=0,longest=0,rail=0;
  const lo=max(0,Math.ceil(a)),hi=min(A,Math.floor(b));if(hi<=lo)return {fill:0,rail:0};
  for(let v=max(0,round(k-range));v<=min(B-1,round(k+range));v++){
   let row=0,run=0;
   for(let u=lo;u<hi;u++){
    let p=d?u*W+v:v*W+u;
    if(ink[p]||gray[p]<=min(230,threshold+48)){row++;run++;longest=max(longest,run)}else run=0;
    n++
   }
   rail=max(rail,row);count+=row
  }
  return {fill:count/max(n,1),rail:(longest*.33+rail*.67)/(hi-lo)}
 }
 function makeGap(d,a,b,k,t,terminal=false){
  let w=b-a;
  if(w<validWidth||w>maxWidth)return;
  let c=d?bounds.x:bounds.y,delta=d?bounds.w:bounds.h;
  let exterior=min(abs(k-c),abs(k-c-delta))<max(1.5*t,span*.016);
  let f=probeLine(d,a+w*.08,b-w*.08,k,max(3,t*.7));
  if(terminal&&w>span*.152&&f.rail<.64)return;
  if(f.fill>.83&&f.rail>.91){walls.push({...asSeg(d,a,b,k),t});return}
  // Swing traces are weak evidence, openings without a drawn symbol are kept as hypotheses.
  let swing=0;
  for(let side of [-1,1]){
   let left=probeLine(1-d,min(k,k+side*w)+w*.12,max(k,k+side*w)-w*.12,a+w*.05,max(1,w*.06));
   let right=probeLine(1-d,min(k,k+side*w)+w*.12,max(k,k+side*w)-w*.12,b-w*.05,max(1,w*.06));
   swing=max(swing,left.rail,right.rail)
  }
  let windowRail=f.rail>.68;
  let kind=windowRail||exterior&&w>span*.165&&swing<.62?'window':'door';
  let confidence=windowRail?.82:swing>.81?.72:.51;
  openings.push({...asSeg(d,a,b,k),t,kind,exterior,confidence:r(max(.25,confidence-(terminal?.13:0)))})
 }


 for(let l of ss){
  // Snap intersections to their axes without changing free opening edges.
  for(let h of ss)if(h.d!==l.d&&across(l,h)){
   let tol=max(1.5*h.t,edgeTol);
   if(abs(l.a-h.k)<=tol&&abs(l.a-h.k)<l.len*.36)l.a=h.k;
   if(abs(l.b-h.k)<=tol&&abs(l.b-h.k)<l.len*.36)l.b=h.k;
  }
  walls.push({...asSeg(l.d,l.a,l.b,l.k),t:l.t})
 }
 const done=new Set();
 for(let l of ss){
  let key=l.d+':'+l.k;if(done.has(key))continue;done.add(key);
  let same=ss.filter(h=>h.d===l.d&&h.k===l.k).sort((a,b)=>a.a-b.a);
  let junctions=ss.filter(h=>l.d!==h.d&&l.k>=h.a-jump&&l.k<=h.b+jump).map(h=>h.k).sort((a,b)=>a-b);
  const t=round(same.reduce((v,e)=>v+e.t,0)/same.length),first=same[0].a,last=same[same.length-1].b;
  for(let i=1;i<same.length;i++){
   let a=same[i-1].b,b=same[i].a;
   let cuts=junctions.filter(u=>u>a+edgeTol&&u<b-edgeTol);
   let jambs=[a,b].filter(u=>junctions.some(v=>abs(u-v)<edgeTol));
   if(!cuts.length&&jambs.length===2&&b-a>.102*small&&probeLine(l.d,a,b,l.k,t*.56).rail<.55)continue;
   for(let c of [...cuts,b]){makeGap(l.d,a,c,l.k,t,cuts.length>0);a=c}
  }
  if(!junctions.some(v=>abs(v-first)<=edgeTol)){
   const a=junctions.filter(v=>v<first).pop();
   if(a!=null&&first-a<small*.145)makeGap(l.d,a,first,l.k,t,true)
  }
  if(!junctions.some(v=>abs(v-last)<=edgeTol)){
   const b=junctions.find(v=>v>last);
   if(b!=null&&b-last<small*.145)makeGap(l.d,last,b,l.k,t,true)
  }
 }
 const arcs=typeof detectDoorArcs==='function'?detectDoorArcs(imgData):[];
 if(typeof refineGeometry==='function')refineGeometry({walls,openings,arcs,gray,W,H,threshold,small,T});
 if(typeof window.enhancePlan==='function')window.enhancePlan({walls,openings,arcs,gray,W,H,threshold,small,T,solid,ink,allLines});
 // Flood enclosed voids on a coarser grid. Edges are thickened by one cell to seal T joints.
 const S=max(1,Math.ceil(M/620)),X=Math.ceil(W/S)+2,Y=Math.ceil(H/S)+2,nn=X*Y;
 const grid=new Int32Array(nn),queue=new Int32Array(nn);
 const ix=x=>1+Math.floor(x/S);
 for(let e of [...walls,...openings]){
  if(e.x1!==e.x2&&e.y1!==e.y2){
   const n=Math.ceil(Math.hypot(e.x2-e.x1,e.y2-e.y1)*2/S),r=Math.max(.67*S,e.t*.45);
   for(let i=0;i<=n;i++){
    const x=e.x1+(e.x2-e.x1)*i/n,y=e.y1+(e.y2-e.y1)*i/n,l=max(1,ix(x-r)),u=min(X-2,ix(x+r));
    for(let j=max(1,ix(y-r));j<=min(Y-2,ix(y+r));j++)grid.fill(-1,j*X+l,j*X+u+1)
   }
   continue
  }
  let delta=max(.51*S,e.t/2),left=max(1,ix(e.x1-delta)),right=min(X-2,ix(e.x2+delta)),top=max(1,ix(e.y1-delta)),btm=min(Y-2,ix(e.y2+delta));
  for(let y=top;y<=btm;y++)grid.fill(-1,y*X+left,y*X+right+1)
 }
 let zones=0,areaSum=0;
 // A connected open plan may have a strongly concave footprint. Use the largest
 // contained rectangle as the editable proxy, keeping actual floor area separately.
 function interiorRect(z,x0,y0,x1,y1){
  let hh=new Int32Array(X+1),stack=new Int32Array(X+1),best=0,out=null;
  for(let y=y0;y<=y1;y++){
   let n=0;
   for(let x=x0;x<=x1+1;x++){
    hh[x]=x<=x1&&grid[y*X+x]===z?hh[x]+1:0;
    while(n&&hh[stack[n-1]]>hh[x]){
     let h=hh[stack[--n]],left=n?stack[n-1]+1:x0,area=h*(x-left);
     if(area>best){best=area;out={x:(left-1)*S,y:(y-h)*S,w:(x-left)*S,h:h*S}}
    }
    stack[n++]=x
   }
  }
  return out
 }
 const rooms=[];
 for(let p=0;p<nn;p++){
  if(grid[p])continue;
  let n=1,idx=0,x0=X,x1=0,y0=Y,y1=0,sx=0,sy=0;
  queue[0]=p;zones++;grid[p]=zones;
  function discover(q){if(!grid[q]){grid[q]=zones;queue[n++]=q}}
  while(idx<n){
   let i=queue[idx++],x=i%X,y=(i/X)|0;
   x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y);
   if(x)discover(i-1);if(x<X-1)discover(i+1);if(y)discover(i-X);if(y<Y-1)discover(i+X);
   sx+=x;sy+=y
  }
  let area=n*S*S,w=S*(x1+1-x0),h=S*(y1+1-y0);
  if(zones===1||area<bounds.w*bounds.h*.005||min(w,h)<small*.047||n<9)continue;
  areaSum+=area;
  let cx=sx/n,cy=sy/n;
  if(grid[round(cy)*X+round(cx)]!==zones){
   let best=Infinity;
   for(let z=0;z<n;z++){
    let j=queue[z],x=j%X,y=(j/X)|0,dist=(x-cx)**2+(y-cy)**2;
    if(dist<best&&[j-4,j+4,j-4*X,j+4*X].every(k=>grid[k]===zones)){sx=x*n;sy=y*n;best=dist}
   }
  }
  const box={x:(x0-1)*S,y:(y0-1)*S,w,h};
  const proxy=area<w*h*.96?interiorRect(zones,x0,y0,x1,y1):box;
  rooms.push({...proxy,area,fill:r(area/(w*h)),bounds:box,center:{x:r((sx/n-.5)*S),y:r((sy/n-.5)*S)}})
 }
 rooms.sort((a,b)=>b.area-a.area);
 let candidate=null,entryScore=-1;
 for(let o of openings){
  if(o.oblique)continue;
  const vertical=o.x1===o.x2,x=(o.x1+o.x2)*.5,y=(o.y1+o.y2)*.5;
  const cell=(side)=>{const d=side*(o.t*.62+2.25*S);return grid[ix(y+(vertical?0:d))*X+ix(x+(vertical?d:0))]};
  const a=cell(-1),b=cell(1),len=abs(o.x2-o.x1)+abs(o.y2-o.y1);
  if(a>0&&b>0&&a!==b)o.exterior=a===1||b===1;
  if(!o.railGap&&(!arcs.length||rooms.length>=4&&areaSum>.59*bounds.w*bounds.h)&&o.kind==='window'&&!o.exterior&&len<small*.36&&len>small*.155){
   o.kind='door';o.confidence=.6;o.sliding=true
  }
  const merit=o.confidence-Math.abs(len/small-.1)*1.4;
  if(o.exterior&&o.kind==='door'&&merit>entryScore&&len<small*.24){candidate=o;entryScore=merit}
 }
 if(arcs.length)candidate=pickExterior(openings,walls,gray,W,H);
 else if(openings.some(o=>o.profile&&o.kind==='door')){
  let gates=openings.filter(o=>o.thresholdGap);
  if(gates.length===1)candidate=gates[0];else if(candidate?.profile)candidate=null
 }
 let oblique=diagonalCue(gray,W,H,threshold);
 if(candidate&&oblique){
  let x=(candidate.x1+candidate.x2)/2,y=(candidate.y1+candidate.y2)/2;
  if(Math.min(x-bounds.x,bounds.x+bounds.w-x,y-bounds.y,bounds.y+bounds.h-y)>.13*small)candidate=null
 }
 const diagDoors=openings.filter(o=>o.oblique&&o.exterior&&o.kind==='door');
 if(!candidate&&diagDoors.length===1)candidate=diagDoors[0];
 if(candidate){candidate.entry=true;candidate.exterior=true}
 // Detect enclosed rectangular furniture contours. Semantics require internal symbols, not colour.
 const objects=[];
 function detectObjects(){
  const provisional=[],crossLen=small*.031;
  let medium=allLines.filter(l=>l.len>=max(12,crossLen*.8)&&l.len<small*.39&&l.t<min(7,solid?t0+1:7)&&l.len>=5*l.t&&
   !ss.some(w=>w.d===l.d&&abs(w.k-l.k)<max(w.t/2,2)&&gap(l,w)<edgeTol));
  if(medium.length>600)return;
  let hor=medium.filter(l=>!l.d),vert=medium.filter(l=>l.d),tol=max(3,small*.0055);
  for(let a of hor){
   const left=vert.filter(l=>abs(l.k-a.a)<tol&&abs(l.a-a.k)<tol),right=vert.filter(l=>abs(l.k-a.b)<tol&&abs(l.a-a.k)<tol);
   for(let l of left)for(let z of right){
    if(abs(l.b-z.b)>tol)continue;
    let b=hor.find(h=>abs(h.k-l.b)<tol&&abs(h.a-l.k)<tol&&abs(h.b-z.k)<tol);if(!b)continue;
    const x=l.k,y=a.k,w=z.k-x,h=b.k-y;
    if(x<bounds.x||x+w>bounds.x+bounds.w||y<bounds.y||y+h>bounds.y+bounds.h||min(w,h)<crossLen*.66)continue;
    const inside=grid[ix(y+h*.5)*X+ix(x+w*.5)];
    if(inside===-1||inside===1&&rooms.length>0)continue;
    if(provisional.some(o=>abs(o.x-x)<tol&&abs(o.y-y)<tol&&abs(o.h-h)<tol&&abs(o.w-w)<tol))continue;
    provisional.push({x,y,w,h})
   }
  }
  provisional.sort((a,b)=>b.w*b.h-a.w*a.h);
  for(let o of provisional){
   let {x,y,w,h}=o,s=min(w,h),b=max(w,h),ratio=b/s;
   if(s<small*.036||b<small*.061||ratio>6.3||objects.length>=36)continue;
   if(objects.some(p=>x>=p.x-tol&&y>=p.y-tol&&x+w<=p.x+p.w+tol&&y+h<=p.y+p.h+tol))continue;
   let inside=provisional.filter(p=>p!==o&&p.x>=x-1&&p.y>=y-1&&p.x+p.w<=x+w+1&&p.y+p.h<=y+h+1);
   const pupils=inside.filter(p=>(p.w>w*.22&&p.w<w*.95&&p.h<h*.31&&p.h>h*.075&&min(p.y-y,y+h-p.y-p.h)<h*.18)||(p.h>h*.22&&p.h<h*.95&&p.w<w*.31&&p.w>w*.075&&min(p.x-x,x+w-p.x-p.w)<w*.18));
   const chairs=provisional.filter(p=>{
    let u=p.x+p.w*.5,v=p.y+p.h*.5;
    return p!==o&&p.w/p.h>.58&&p.w/p.h<1.7&&max(p.w,p.h)<b*.45&&(
      u>=x&&u<=x+w&&min(abs(v-y),abs(v-y-h))<p.h*1.32&&(v<y||v>y+h)||
      v>=y&&v<=y+h&&min(abs(u-x),abs(u-x-w))<p.w*1.32&&(u<x||u>x+w))
   });
   let kind='object',confidence=.39;
   function twinRings(){
    if(s<18||b>small*.177||ratio<1.25||ratio>2.25)return false;
    const occupied=(cx,cy,rad,dr)=>{
     let ct=0;
     for(let p=0;p<24;p++){
      let a=p*Math.PI/12;
      for(let j=-dr;j<=dr;j++)if(ink[Math.floor(cy+(rad+j)*Math.sin(a))*W+Math.floor(cx+(rad+j)*Math.cos(a))]){ct++;break}
     }
     return ct
    };
    for(let end of [0,1]){
     let found=false;
     for(let offset of [.25,.27,.235,.29,.305]){
      let where=end?1-offset:offset,px=x+w*(w>h?where:.5),py=y+h*(h>w?where:.5);
      for(let rr of [.28,.25,.32,.22,.36]){
       let rad=rr*s;
       if(occupied(px,py,rad,max(1,round(s*.035)))>=20&&occupied(px,py,rad*.55,0)<7){found=true;break}
      }
      if(found)break
     }
     if(!found)return false
    }
    return true
   }
   if(twinRings()){kind='stove';confidence=.73}
   else if(pupils.length>0&&ratio<2.18&&b>small*.106){kind='bed';confidence=.76}
   else if(chairs.length>=2){kind='table';confidence=.76}
   else if(inside.some(p=>p.w*p.h>=w*h*.5&&p.w*p.h<w*h*.93)&&ratio>=1.75&&ratio<=3.9&&b>small*.135){kind='sofa';confidence=.58}
   objects.push({x:r(x),y:r(y),w:r(w),h:r(h),kind,confidence})
  }
 }
 detectObjects();
 if(typeof window.planFurniture==='function')window.planFurniture({objects,arcs,gray,W,H,walls});
 const areaRatio=areaSum/(bounds.w*bounds.h);
 let quality=cap(.1+.23*min(1,inkFit*1.38)+.23*degree+.27*min(1,areaRatio/.73)+.11*min(1,ss.length/10)+.05*(solid?1:0),.05,.96);
 if(!rooms.length)quality=min(quality,.42);
 if(inkFit<.235)quality=min(quality,.49);
 if(!rooms.length&&inkFit<.26||areaRatio<.14&&inkN>N*.203||rooms.length>47||ss.length>68&&areaRatio<.19&&inkFit<.32)return fail();
 if(!solid)quality=min(quality,.76);
 if(!openings.length&&ss.length<=4)quality=min(quality,.51);
 let msg=[];
 if(walls.some(a=>a.oblique))msg.push('已提取斜墙候选，斜向缺口和户界需复核');
 else if(oblique)msg.push('存在未确认的斜线，请手工补斜墙、斜门并重描户界');
 if(small<540)msg.push('图纸主体较小，门窗与家具标记可能遗漏');
 if(!rooms.length||areaRatio<.32)msg.push('墙网未充分闭合，请补墙并核对户界');
 if(!solid)msg.push('细线图可能将家具或尺寸线识别为墙');
 if(inkFit<.235||ss.length>85)msg.push('线条复杂，建议先裁切并校正旋转');
 if(!candidate)msg.push('未定位明确的入户门，请手动指定');
 return {walls,openings,objects,rooms,bounds,threshold,inverted,quality:round(quality*100)/100,warning:msg.join('。')};
};
})();
