// Supplement the orthogonal raster vectorizer. All thresholds derive from line weight,
// local contrast and the median door radius. No use of building-specific coordinates.
;(function(){
'use strict';
const {min,max,hypot,round,abs,floor,ceil,sin,cos,PI}=Math;
const length=l=>hypot(l.x1-l.x2,l.y1-l.y2);
const mid=vs=>vs.sort((a,b)=>a-b)[floor(vs.length/2)];
const fix=v=>round(v*10)/10;
const orient=a=>a.x1===a.x2?1:a.y1===a.y2?0:-1;
const unpack=(a,d=orient(a))=>d===1?[a.x1,min(a.y1,a.y2),max(a.y1,a.y2)]:[a.y1,min(a.x1,a.x2),max(a.x1,a.x2)];
const line=(d,k,u,v,t)=>d?{x1:k,x2:k,y1:u,y2:v,t}:{y1:k,y2:k,x1:u,x2:v,t};
const chain=(w,a,b,g=0)=>min(w[2],b)-max(w[1],a)>g;
function diagonals({gray,W,H,threshold,walls,openings,T,R}){
 const S=min(W,H),N=W*H,cut=min(154,threshold),gap=max(1,round(max(S*.002,T*.16))),step=max(1,floor(S/390));
 const pts=[];
 for(let y=gap;y<H-gap;y+=step)for(let x=gap;x<W-gap;x+=step){
  let i=x+y*W;
  if(gray[i]>cut||gray[i-gap]>cut||gray[i+gap]>cut||gray[i-gap*W]>cut||gray[i+gap*W]>cut)continue;
  pts.push(x,y)
 }
 if(pts.length<80||pts.length>120000)return [];
 const lim=max(14,S*.11,4*gap),bin=max(2,round(max(S*.004,T*.44))),offset=ceil(hypot(W,H)/bin)+1;
 const votes=new Uint16Array(2*offset+1),candidates=[];
 for(let deg=-78;deg<=78;deg+=2){
  if(abs(deg)<12)continue;
  let sx=cos(deg*PI/180),sy=sin(deg*PI/180);
  votes.fill(0);
  for(let i=0;i<pts.length;i+=2)votes[round((pts[i+1]*sx-pts[i]*sy)/bin)+offset]++;
  let best=[];
  for(let b=1;b<votes.length-1;b++){
   if(votes[b]<lim*bin/(step*step)*.49||votes[b-1]>votes[b]||votes[b+1]>=votes[b])continue;
   best.push({deg,p:(b-offset)*bin,v:votes[b]})
  }
  candidates.push(...best.sort((a,b)=>b.v-a.v).slice(0,10))
 }
 const hits=[];
 for(let {deg,p} of candidates.sort((a,b)=>b.v-a.v).slice(0,124)){
  let a=deg*PI/180,c=cos(a),s=sin(a);
  const floorT=max(3,T*.36,S*.006),capT=max(floorT+1,min(S*.058,2.1*T));
  const at=(u,h)=>{let x=round(u*c-(p+h)*s),y=round(u*s+(p+h)*c);return x>=0&&y>=0&&x<W&&y<H&&gray[y*W+x]<=cut};
  let arr=[];
  function emit(){
   if(arr.length<lim/step*.82)return;
   let centers=arr.map(([u,v,l])=>v),weights=arr.map(([u,v,l])=>l),t=mid(weights),d=mid(centers);
   let lo=arr[0][0],hi=arr.at(-1)[0],span=hi-lo;
   if(span<lim||span<t*3.1||span>step*arr.length*1.15||arr.filter(z=>abs(z[1]-d)<t*.27&&abs(z[2]-t)<=max(1,t*.3)).length<arr.length*.72)return;
   let U=0,V=0,UV=0,U2=0;for(let [u,v] of arr){U+=u;V+=v;UV+=u*v;U2+=u*u}
   let n=arr.length,k=(n*UV-U*V)/(n*U2-U*U),b=(V-U*k)/n+p;
   let pt=u=>[u*c-(k*u+b)*s+.5,u*s+(k*u+b)*c+.5];
   let [x1,y1]=pt(lo),[x2,y2]=pt(hi);
   if(min(abs(x1-x2),abs(y1-y2))<span*.14)return;
   hits.push({x1,y1,x2,y2,t,oblique:true,confidence:.77})
  }
  let L=s<0?floor(s*H):0,M=ceil(c*W+max(0,s*H));
  for(let u=L;u<=M;u+=step){
   if(!at(u,0))continue;
   let l=-1,r=1;while(-l<=capT&&at(u,l))l--;while(r<=capT&&at(u,r))r++;
   if(r-l-1<floorT||r-l-1>capT)continue;
   if(arr.length&&u-arr.at(-1)[0]>max(2.75*step,gap*2+1)){emit();arr=[]}
   arr.push([u,(r+l)/2,r-l-1])
  }
  emit()
 }
 const out=[];
 for(let a of hits.sort((x,y)=>length(y)-length(x))){
  if(out.some(b=>{
   let dx=(b.x2-b.x1)/length(b),dy=(b.y2-b.y1)/length(b);
   let du=dx*(a.x1-b.x1)+dy*(a.y1-b.y1);
   return du<length(b)+a.t&&du+length(a)>-a.t&&[1,2].every(i=>abs((a['x'+i]-b.x1)*dy-(a['y'+i]-b.y1)*dx)<1.05*max(a.t,b.t))
  }))continue;
  out.push(a);
  if(out.length>16)return []
 }
 // Search for a perpendicular return at the end of a long oblique stroke. A gap is
 // recorded as a possible opening only if a solid jamb reappears on the far side.
 for(let a of [...out]){
  const L=length(a),t=a.t;
  if(L<.2*S)continue;
  for(let i of [1,2])for(let dir of [1,-1]){
   let x=a['x'+i],y=a['y'+i],c=dir*(a.y1-a.y2)/L,s=dir*(a.x2-a.x1)/L;
   let point=(u,v=0)=>[x+c*u-s*v,y+s*u+c*v];
   const dark=(u,v)=>{let [X,Y]=point(u,v);return X>=0&&X<W&&Y>=0&&Y<H&&gray[floor(X)+floor(Y)*W]<=cut};
   let best=null;
   for(let v=-round(.65*t);v<=.65*t;v++){
    let spans=[],lo=-1;
    for(let j=0;j<3.7*R;j++){
     if(dark(j,v)&&dark(j,v-t*.21)&&dark(j,v+t*.21)){
      if(lo<0)lo=j
     }else if(lo>=0){
      if(j-lo>t*.82)spans.push([lo,j]);lo=-1
     }
    }
    if(spans.length<2||spans[0][0]>t*.95||spans[0][1]<t*1.75)continue;
    let [[u,b],[z,f]]=spans;
    if(z-b<max(t*2,.68*R)||z-b>1.8*R||f-z<t*.96)continue;
    let score=b-u+f-z-abs(v)*.5;
    if(!best||score>best.score)best={v,b,z,f,score}
   }
   if(!best)continue;
   let {v,b,z,f}=best;
   let seg=(l,h)=>{let [x1,y1]=point(l,v),[x2,y2]=point(h,v);return {x1,y1,x2,y2,t,oblique:true,confidence:.63}};
   let near=seg(0,b),far=seg(z,f),door=seg(b,z);
   if(out.some(g=>g!==a&&min(hypot(g.x1-near.x1,g.y1-near.y1),hypot(g.x2-near.x1,g.y2-near.y1))<t*1.8))continue;
   let edge=walls.find(g=>min(hypot(g.x1-far.x2,g.y1-far.y2),hypot(g.x2-far.x2,g.y2-far.y2))<max(4*t,R*1.08));
   if(!edge)continue;
   let clear=false;
   for(let side of [-1,1]){
    let ink=0,n=0;
    for(let j=1;j<=5;j++)for(let off=1.1*R;off<max(W,H);off+=2){let [X,Y]=point(b+(z-b)*j/6,v+side*off);if(X<0||Y<0||X>=W||Y>=H)break;n++;if(dark(b+(z-b)*j/6,v+side*off))ink++}
    if(n>=3&&ink<=n*.06)clear=true
   }
   out.push(near,far);
   openings.push({...door,kind:'door',exterior:clear,railGap:true});
  }
 }
 for(let a of [...out,...openings.filter(o=>o.oblique)]){
  for(let k of ['x1','x2','y1','y2'])a[k]=fix(max(0,min(k[0]==='x'?W:H,a[k])))
 }
 return out
}

// Trace constant-width runs normal to the stroke. Filled walls, hatched walls,
// paired CAD outlines and multi-rail windows must supply different evidence.
function profiles({gray,W,H,R,T}){
 const minT=max(2,round(min(T*.38,R*.062))),cap=max(minT+1,round(min(R*.34,T*1.65))),gap=max(2,round(R*.11));
 const out=[];
 for(let d of [0,1]){
  const A=d?H:W,B=d?W:H,U=d?W:1,V=d?1:W;
  let active=[],done=[];
  for(let u=0;u<A;u++){
   let slots=[],base=u*U;
   const at=v=>gray[base+v*V];
   // Local minima bounded by positive gradients on both sides.
   for(let v=1;v<B-1;){
    if(at(v)>193||at(v-1)-at(v)<18){v++;continue}
    let a=v++,low=at(a);
    while(v<B-1&&v<=a+cap&&at(v)-at(v-1)<18&&at(v)<201){low=min(low,at(v));v++}
    if(v-a>cap||at(v)-at(v-1)<12||min(at(v),at(a-1))<low+23)continue;
    slots.push({a,b:v,low})
   }
   let runs=[];
   for(let i=0;i<slots.length;i++){
    let {a,b,low}=slots[i];
    if(b-a>=minT)runs.push({a,b,f:1,rails:0,low});
    for(let j=i+1;j<slots.length&&slots[j].b-a<=cap&&j<=i+3;j++){
     let e=slots[j].b,t=e-a;
     if(t<max(minT,R*.066)||slots[j].a-b>R*.275)continue;
     let dark=0;for(let k=a;k<e;k++)if(at(k)<170)dark++;
     runs.push({a,b:e,f:dark/t,rails:j-i+1,low:max(low,slots[j].low)})
    }
   }
   for(let {a,b,f,rails,low} of runs){
    let k=(a+b)/2,t=b-a,cand=null,delta=Infinity;
    for(let e of active){
     if(e.hi===u||(!rails)!==(!e.rails))continue;
     let cost=max(abs(e.a-a),abs(e.b-b));
     if(cost<delta&&cost<=max(1,min(2.1,.19*t))){cand=e;delta=cost}
    }
    if(!cand){cand={d,k,t,a,b,lo:u,hi:u,n:0,F:0,rails,G:0,C:0};active.push(cand)}
    cand.hi=u;cand.n++;cand.F+=f;cand.G+=rails;cand.C+=low;
   }
   for(let j=active.length-1;j>=0;j--)if(u-active[j].hi>gap){done.push(active[j]);active.splice(j,1)}
  }
  for(let e of [...done,...active]){
   let {lo,hi,n,t,d,k,F,G,C}=e,l=hi-lo+1;
   if(l<max(R*.43,t*2.1)||n<l*.63)continue;
   out.push({d,k,lo,hi:hi+1,t,l,f:F/n,rails:G/n,gray:C/n,fill:n/l})
  }
 }
 return out.sort((a,b)=>b.l-a.l).slice(0,280)
}


// Weigh the image evidence against structural anchors before supplementing a wall.
// Leaf returns, cabinet edges and fine dimension lines cannot seed an entire wall grid.
function fuse(st){
 const {W,H,gray,R,T,walls,openings,arcs,solid}=st;
 const all=()=>[...walls,...openings];
 const r=R;
 const label=a=>a.kind==='door'&&a.arc;
 const confirmed=walls.length>=10&&openings.length>=arcs.length&&min(W,H)>650&&walls.reduce((s,a)=>s+length(a),0)>max(W,H)*3.8&&T>=min(W,H)*.008;
 if(confirmed||!solid||walls.length>80||arcs.length>25||r<10||T<3)return;
 const ps=profiles(st);
 if(ps.length>=280)return;
 const near=(a,b,t)=>abs(a-b)<t;
 const support=(p,source=all())=>{
  let {d,k,lo,hi,t}=p,ax=0,ends=0,cross=0,doors=0,primary=null,best=Infinity,hits=[];
  for(let e of source){
   if(e.oblique)continue;
   let [j,l,h]=unpack(e),same=d===orient(e);
   if(same){
    let ds=abs(j-k),end=min(abs(l-hi),abs(h-lo));
    if(ds>max(t,e.t)*.72||end>r*.34)continue;
    if(ds+end*.24<best){best=ds+end*.24;primary=e}
    if(label(e))doors++;
    if(e.t>T*.52||length(e)>1.6*r||label(e))ax++;
   }else if(k>=l-max(e.t,t)&&k<=h+max(e.t,t)&&min(abs(j-lo),abs(j-hi))<max(r*.21,e.t)){
    if(label(e))doors++;
    if(e.t>T*.52||length(e)>1.6*r||label(e)){cross++;hits.push(j)}
   }
  }
  return {ax,cross,doors,primary,hits}
 };
 // Pin the arc to the actual jamb; a printed leaf may be offset from the wall axis.
 for(let e of openings.filter(label)){
  let d=orient(e),[k,l,h]=unpack(e),L=h-l;
  let choices=ps.filter(p=>p.d===d&&abs(p.k-k)<.31*L&&p.l>.62*L&&p.t>=.081*L&&p.t<=.32*L&&p.rails<2.5&&min(abs(p.hi-l),abs(p.lo-h))<.22*L);
  let cost=p=>abs(p.k-k)+min(abs(p.hi-l),abs(p.lo-h))*.8+.25*abs(p.t-e.t);
  let p=choices.sort((a,b)=>cost(a)-cost(b))[0];
  if(p&&abs(p.k-k)>.085*L&&!walls.some(w=>orient(w)===d&&abs(unpack(w)[0]-k)<.057*L&&chain(unpack(w),l,h,-.24*L))){
   Object.assign(e,line(d,p.k,l,h,e.t));
  }
 }
 // Discard very short orthogonal islands and spurious gaps through unbroken wall ink.
 for(let j=walls.length-1;j>=0;j--){
  let a=walls[j],d=orient(a),[k,lo,hi]=unpack(a),l=hi-lo;
  if(a.t>T*.63||l>1.9*r)continue;
  let {ax,cross,doors}=support({k,lo,hi,d,t:a.t},all().filter(x=>x!==a));
  if(!doors&&(!ax&&cross<2&&l<1.35*r||a.t<=T*.4&&l<.52*r&&cross<1))walls.splice(j,1)
 }
 // Keep direct arc detections. Discard a speculative unmarked "door" across a room
 // when a door arc already supplies the symbol vocabulary on the sheet.
 for(let j=openings.length-1;j>=0;j--){
  let o=openings[j],d=orient(o),[k,a,b]=unpack(o);
  if(o.arc)continue;
  if(o.kind==='door'&&arcs.length&&length(o)>r*1.75&&o.confidence<=.75)openings.splice(j,1);
 }
 function blocked(p,t,src){
  let {d,k,lo,hi}=p;
  return src.find(a=>{
   if(orient(a)!==d)return false;
   let [j,l,h]=unpack(a);
   return abs(j-k)<max(a.t,t)*.82 && min(h,hi)-max(l,lo)>min(h-l,hi-lo)*.24
  })
 }
 function place(p,kind='wall'){
  let {d,k,lo,hi,t}=p;
  if(walls.length>=115||hi-lo<2)return;
  let avail=[[lo,hi]];
  for(let e of all()){
   if(orient(e)!==d)continue;
   let [q,a,b]=unpack(e);
   if(abs(q-k)>max(t,e.t)*.84)continue;
   let scraps=[];
   for(let [u,v] of avail){
    if(b<=u||a>=v)scraps.push([u,v]);
    else{
     if(a-u>max(.19*r,.68*t))scraps.push([u,a]);
     if(v-b>max(.19*r,.68*t))scraps.push([b,v]);
    }
   }
   avail=scraps
  }
  for(let [u,v] of avail){
   let e={...line(d,k,u,v,t),profile:true,confidence:.64};
   if(kind==='wall')walls.push(e);
   else openings.push({...e,kind,exterior:kind==='window'})
  }
 }
 // In an unlabelled tonal plan, align pale partition cores to their outlines.
 const tone=!arcs.length&&T>=8?plateaus(st):[];
 const filled=tone.filter(p=>p.z>55&&p.t>.3*T&&p.l>r*.51);
 let blocks=filled.length>5&&filled.some(p=>p.d)&&filled.some(p=>!p.d);
 if(blocks){
  let solid=bars(st);st.bars=solid;
  for(let p of solid){
   if(p.t<.45*T&&p.l<r*.75||p.t>1.3*T)continue;
   let {k,lo,hi,d,t,l}=p;
   if(!tone.some(q=>q.d===d&&abs(q.k-k)<T*.47&&min(hi,q.hi)-max(lo,q.lo)>.45*l))tone.push({...p,z:p.mx})
  }
  for(let p of tone){
   let {d,k,lo,hi,t,l}=p;
   let evidence=support(p);
   let strong=t>T*.69;
   if(!strong&&(t<T*.34||l<.47*r&&!evidence.ax||!evidence.ax&&!evidence.cross&&l<1.32*r))continue;
   if(p.z>130&&t<.5*T&&tone.some(v=>v.d===d&&v.t>.6*T&&abs(v.k-k)<T&&abs(v.k-k)>.5*T))continue;
   let f=ps.find(q=>q.d===d&&abs(q.k-k)<t*.4&&q.l>l*.62&&q.t<1.95*t&&min(q.hi,hi)-max(q.lo,lo)>min(q.l,l)*.85);
   if(f&&f.l<l*1.3){if(!strong){lo=max(lo,f.lo);hi=min(hi,f.hi)}t=max(f.t,t)}
   for(let j=openings.length-1;j>=0;j--){
    let o=openings[j];if(orient(o)!==d)continue;
    let [z,a,b]=unpack(o);if(abs(z-k)>.55*T||min(hi,b)<max(lo,a))continue;
    if(lo>a&&hi<b&&lo-a>T)continue;
    if(hi>=b)b=lo;else a=hi;
    if(b-a<r*.36)openings.splice(j,1);
    else Object.assign(o,line(d,z,a,b,o.t))
   }
   place({d,k,lo,hi,t})
  }
 }
 // Recover a weak run that continues beyond a detected structural anchor.
 function cover(d,k,a,b,t){
  let dark=0,all=0;
  for(let u=round(a);u<=b;u++){
   let n=0;
   for(let v=round(k-t*.38);v<=k+t*.38;v++){
    let z=gray[d?u*W+v:v*W+u],delta=max(2,round(.85*t));
    if(z<129||z<201&&max(gray[d?u*W+v-delta:(v-delta)*W+u],gray[d?u*W+v+delta:(v+delta)*W+u])>z+24)n++
   }
   if(n>=max(1,t*.28))dark++;all++
  }
  return dark/max(all,1)
 }
 for(let e of all()){
  let d=orient(e),[k,a,b]=unpack(e),t=e.t;
  if((!e.arc&&(length(e)<.7*r||e.kind==='window'))||t<T*.34)continue;
  for(let s of [-1,1]){
   let start=s===-1?a:b,end=start,miss=0;
   for(let u=start+s;abs(u-start)<r*3.5&&u>=1&&u<(d?H:W)-1;u+=s){
    if(cover(d,k,floor(u),ceil(u),t)>.5){end=u;miss=0}
    else if(++miss>max(.125*r,2))break
   }
   let lo=min(start,end),hi=max(start,end),l=hi-lo;
   if(l<.25*r||cover(d,k,lo,hi,t)<.77)continue;
   let p={d,k,lo,hi,t};
   if(l>1.45*r&&!e.arc)continue;
   let endTouch=walls.some(w=>{let [j,u,v]=unpack(w);return orient(w)!==d&&abs(end-j)<T*1.05&&k>=u-T&&k<=v+T});
   if((e.arc||endTouch||blocks&&l>r*.65)&&!blocked(p,t,openings)&&l>max(t*.82,.22*r))place(p)
  }
 }

 // Join parallel wall outlines only when the pair touches a significant junction
 // or continues a heavy wall along the same axis.
 for(let pass=0;pass<2;pass++){
  let source=all();
  for(let p of ps){
   let {d,k,lo,hi,t,l,f,rails}=p;
   if(t<max(2,.35*T)||l<max(t*2.1,.51*r)||rails>2.68)continue;
   if(blocks&&rails&&p.f<.52&&!support(p,source).ax&&!support(p,source).cross)continue;
   let {ax,cross,doors,primary}=support(p,source);
   let align=primary&&abs(unpack(primary)[0]-k)<t*.42;
   if(!rails){
    if(t<T*.45||l<.69*r&&(!ax&&!cross)||!ax&&!cross&&l<1.9*r)continue;
   }else{
    if(t<.41*T||p.gray>166||l<.6*r)continue;
    let robust=l>1.43*r&&(cross||align||ax)||l>2.5*r&&t>.8*T&&p.gray<110&&f>.65;
    if(!robust&&!(align&&doors)&&!(align&&cross)&&!(doors&&cross)&&!(f>.6&&cross===2)&&!(l>r*1.08&&ax&&align&&p.gray<110))continue;
    if(l>1.35*r&&rails>2.25&&!ax&&t<T*.58&&!cross)continue
   }
   if(primary&&align)k=unpack(primary)[0];
   // Avoid copying the leaf's long edge next to a known door.
   if(openings.some(a=>a.arc&&orient(a)!==d&&abs(l-length(a))<.28*r&&min(abs(unpack(a)[0]-lo),abs(unpack(a)[0]-hi))<.21*r&&min(abs(k-unpack(a)[1]),abs(k-unpack(a)[2]))<.16*r)&&!align)continue;
   place({...p,k})
  }
 }
 // Look for long pairs on the outside of a run interrupted by several bay windows.
 for(let p of ps){
  let {d,k,lo,hi,t,l,f}=p;
  if(l<r*1.72||t<T*.6||p.rails<1.9||p.rails>2.3||f>.3)continue;
  let parallel=ps.filter(q=>q.d===d&&abs(q.k-k)>T*1.25&&abs(q.k-k)<r*1.2&&q.rails>=2.8&&min(q.hi,hi)-max(q.lo,lo)>l*.83);
  if(parallel.length<2)continue;
  if(!walls.some(e=>orient(e)!==d&&min(abs(unpack(e)[0]-lo),abs(unpack(e)[0]-hi))<1.1*T&&min(abs(unpack(e)[1]-k),abs(unpack(e)[2]-k))<T))continue;
  let blocks=walls.filter(e=>orient(e)===d&&abs(unpack(e)[0]-k)<T*.62&&length(e)<l*.43);
  for(let e of blocks){
   let [,u,v]=unpack(e);if(abs(u-hi)<T*2.5)hi=u;if(abs(v-lo)<T*2.5)lo=v
  }
  p.bay=true;p.lo=lo;p.hi=hi;
 }
 // Detect rails that run between two stops on the exterior wall axis. When an
 // overfilled stroke covers these rails split that stroke into jambs first.
 let heavy=walls.filter(e=>e.t>=.49*T&&length(e)>.4*r&&!e.profile);
 function exterior(p){
  let {d,k,lo,hi}=p;
  return [-1,1].some(s=>!heavy.some(e=>{
   if(orient(e)!==d)return false;
   let [z,a,b]=unpack(e);
   return (z-k)*s>max(.45*r,T)&&min(b,hi)-max(a,lo)>.33*(hi-lo)
  }))
 }
 function rail(p){
  let {d,k,lo,hi,t,l}=p;
  if(blocked(p,t,openings))return;
  for(let j=walls.length-1;j>=0;j--){
   let e=walls[j];
   if(orient(e)!==d)continue;
   let [z,a,b]=unpack(e);
   if(abs(z-k)>max(t,e.t)*.76||!chain([z,a,b],lo,hi))continue;
   walls.splice(j,1);
   if(lo-a>t*.45)walls.push({...e,...line(d,z,a,lo,e.t)});
   if(b-hi>t*.45)walls.push({...e,...line(d,z,hi,b,e.t)})
  }
  place(p,'window')
 }
 let candidates=[];
 for(let p of ps){
  let {d,k,lo,hi,t,l,rails,f}=p;
  if(p.bay){candidates.push({...p,merit:-2});continue} if(rails<2.76||t<T*.57||l<r*.55||f>.67&&l<1.9*r||!exterior(p)||blocks)continue;
  let {ax,cross,doors,primary}=support(p);
  let anchors=[lo,hi].map(u=>heavy.some(e=>{
   let [z,a,b]=unpack(e);
   if(orient(e)===d)return abs(z-k)<T*.56&&min(abs(a-u),abs(b-u))<max(r*.25,T*.95);
   return abs(z-u)<max(r*.3,T*1.16)&&k>=a-T&&k<=b+T
  }));
  let onWall=heavy.find(e=>orient(e)===d&&abs(unpack(e)[0]-k)<max(e.t,t)*.58&&chain(unpack(e),lo,hi,(hi-lo)*.63));
  if(!anchors.every(Boolean)&&!(onWall&&(anchors.some(Boolean)||f<.48&&rails<3.5))&&!(l>1.76*r&&anchors.some(Boolean)&&f<.53))continue;
  if(openings.some(a=>a.arc&&orient(a)!==d&&min(abs(unpack(a)[1]-k),abs(unpack(a)[2]-k))<T*.57&&min(abs(lo-unpack(a)[0]),abs(hi-unpack(a)[0]))<T*.87))continue;
  let q=onWall?unpack(onWall)[0]:primary?unpack(primary)[0]:k;
  let edgeOffset=heavy.filter(e=>orient(e)!==d&&min(abs(unpack(e)[0]-lo),abs(unpack(e)[0]-hi))<1.5*T).map(e=>min(abs(unpack(e)[1]-k),abs(unpack(e)[2]-k))).sort((a,b)=>a-b)[0];
  let merit=(edgeOffset?min(2,edgeOffset/T)*.13:0)+abs(q-k)/T+abs(t/T-1)*.88+abs(rails-3)*.24-l/r*.1+f*.18;
  let similar=ps.filter(q=>q.d===d&&abs(q.k-k)<T*.43&&q.rails>2.8&&abs(q.lo-lo)+abs(q.hi-hi)<T*.36&&abs(t-q.t)<.3*T);
  let center=similar.length>1?similar.reduce((s,a)=>s+a.k,0)/similar.length:k;
  if(!onWall&&anchors.every(Boolean)&&!heavy.some(e=>orient(e)===d&&abs(unpack(e)[0]-k)<T*.56&&chain(unpack(e),lo,hi,-T))&&l<1.14*r&&t<.88*T)continue;
  candidates.push({...p,k:fix(center),merit})
 }
 for(let p of candidates.sort((a,b)=>a.merit-b.merit))rail(p);
 // Reconcile coincident gaps with newly found wall spans, and align free
 // endpoints to axis intersections. Never lengthen a wall across an opening.
 for(let j=openings.length-1;j>=0;j--){
  let o=openings[j],d=orient(o),[k,a,b]=unpack(o);
  if(o.arc)continue;
  if(o.kind==='window'&&arcs.length&&!o.exterior&&!exterior({d,k,lo:a,hi:b})&&b-a>r*1.75){openings.splice(j,1);continue}
  if(ps.some(p=>p.d===d&&abs(p.k-k)<max(o.t,p.t)*.55&&p.l>.64*r&&p.t>.59*T&&!p.rails&&(min(p.hi,b)-max(p.lo,a))>.45*(b-a))){
   openings.splice(j,1);
   let v=ps.find(p=>p.d===d&&abs(p.k-k)<max(o.t,p.t)*.55&&!p.rails&&max(p.lo,a)<min(p.hi,b));if(v)place(v);
  }
 }
 // Thin CAD pairs facing one another across a smaller sliding-door rail.
 for(let a of ps){
  if(a.rails!==2||a.t>.77*T||a.t<.36*T||a.l<r*.6)continue;
  let {d,k,t}=a;
  let b=ps.find(q=>q.d===d&&abs(k-q.k)<t*.26&&abs(q.t-t)<t*.18&&q.l>.6*r&&q.rails===2&&q.lo-a.hi>1.12*r&&q.lo-a.hi<2.3*r);
  if(!b||!support(a).cross||!support(b).cross)continue;
  let p={d,k,lo:a.hi,hi:b.lo,t};
  let ct=0;
  for(let u=p.lo;u<p.hi;u++){
   for(let v=round(k-t*.55);v<=k+t*.55;v++)if(gray[d?u*W+v:v*W+u]<151){ct++;break}
  }
  if(blocked(p,t,all())||ct/(p.hi-p.lo)<.8)continue;
  place(a);place(b);place(p,'door')
 }
 if(blocks){
  for(let e of openings){
   let [k,a,b]=unpack(e);
   if(length(e)>1.46*r&&exterior({d:orient(e),k,lo:a,hi:b})){e.kind='window';e.exterior=true;e.railGap=true}
  }
  // Match room-sized gaps between aligned wall ends. Split a long opening
  // at a terminating perpendicular wall, where the jamb is often omitted.
  for(let e of [...walls]){
   let d=orient(e),[k,a,b]=unpack(e),t=e.t;
   if(length(e)<.28*r||t<.33*T)continue;
   for(let s of [-1,1]){
    let start=s===-1?a:b;
    let candidates=[];
    for(let w of walls){
     if(w===e)continue;
     let [j,u,v]=unpack(w);
     if(orient(w)===d){
      if(abs(j-k)>.55*T)continue;
      let x=s===1?u:v;
      if((x-start)*s<=0)continue;
      candidates.push({x,ax:true})
     }else{
      if(k<u-T*.98||k>v+T*.98||(j-start)*s<r*.28)continue;
      if(min(abs(k-u),abs(k-v))>T*1.3&&(u<k-T&&v>k+T)&&length(w)<1.38*r)continue;
      if(w.infill&&orient(w)!==d&&w.t<T*.7&&min(abs(j-a),abs(j-b))<.85*r)continue;
      candidates.push({x:j,ax:false})
     }
    }
    let next=candidates.sort((p,q)=>abs(p.x-start)-abs(q.x-start))[0];
    if(!next)continue;
    let end=next.x,lo=min(start,end),hi=max(start,end),l=hi-lo;
    if(l<.54*r||l>2.46*r)continue;
    let p={d,k,lo,hi,t};
    if(blocked(p,t,all()))continue;
    if(!next.ax&&walls.some(w=>orient(w)!==d&&abs(unpack(w)[0]-start)<T*.35&&length(w)>.75*r))continue;
    if(e.profile&&!tone.some(p=>p.d===d&&abs(k-p.k)<T*.52&&min(p.hi,b)-max(p.lo,a)>.33*(b-a)))continue;
    let ink=cover(d,k,lo,hi,t);
    let core=walls.filter(e=>orient(e)===d&&e.t>.63*T&&length(e)>r*.6&&(!e.profile||tone.some(p=>p.d===d&&abs(p.k-unpack(e)[0])<T*.4)));
    let shell=core.some(e=>unpack(e)[0]<k-T*1.5)&&core.some(e=>unpack(e)[0]>k+T*1.5);
    if(!shell){
     if(!next.ax&&l<1.16*r&&t<.6*T)continue;
     let n=openings.length;place(p,'window');if(openings.length>n)openings.at(-1).railGap=true
    }else if(l<1.29*r&&l>.59*r&&ink<.44&&(next.ax||t<T*.78||l>.76*r))place(p,'door')
   }
  }
  // A single clear break between the two returns at the extreme edge is
  // only an entrance candidate; keep all equivalent breaks unclassified.
  for(let d of [0,1])for(let side of [-1,1]){
   let primary=walls.filter(e=>orient(e)===d&&length(e)>.95*r&&e.t>.53*T).sort((a,b)=>side*(unpack(b)[0]-unpack(a)[0]));
   if(!primary.length)continue;
   let k=unpack(primary[0])[0];
   let jambs=[];
   for(let p of [...tone,...st.bars]){
    if(p.d===d&&abs(p.k-k)<T*.56&&p.t>T*.54)jambs.push([p.lo,p.hi]);
    if(p.d!==d&&p.t>T*.54&&min(abs(k-p.lo),abs(k-p.hi))<T*.73)jambs.push([p.k-p.t*.5,p.k+p.t*.5])
   }
   jambs.sort((a,b)=>a[0]-b[0]);
   for(let j=1;j<jambs.length;j++){
    let lo=jambs[j-1][1],hi=jambs[j][0],l=hi-lo;
    if(l<r*.73||l>r*1.32)continue;
    let p={d,k,lo,hi,t:round(.66*T)};
    if(blocked(p,T,all())||cover(d,k,lo,hi,T)>.24)continue;
    let clear=0,n=0;
    for(let u=round(lo);u<hi;u+=2)for(let v=round(k+side*T);v>=0&&v<(d?W:H);v+=2*side){if(gray[d?u*W+v:v*W+u]>218)clear++;n++}
    if(n>0&&clear/n>.95){
     let before=openings.length;place(p,'door');
     if(openings.length>before){openings.at(-1).exterior=true;openings.at(-1).thresholdGap=true}
    }
   }
  }
 }

 for(let e of walls){
  let d=orient(e),[k,a,b]=unpack(e),tol=max(.16*r,.94*T);
  for(let i of [0,1]){
   let u=i?b:a,sg=i?1:-1,opts=[];
   for(let q of all()){
    if(q===e)continue;
    let [z,l,h]=unpack(q);
    if(orient(q)===d){
     if(abs(z-k)>max(e.t,q.t)*.7)continue;
     let v=i?l:h;if((v-u)*sg>0&&(v-u)*sg<=tol)opts.push(v)
    }else if(near(z,u,tol)&&k>=l-tol*.61&&k<=h+tol*.61&&(z-u)*sg>0)opts.push(z)
   }
   if(opts.length){
    let best=opts.sort((x,y)=>abs(x-u)-abs(y-u))[0];
    if(i)b=best;else a=best
   }
  }
  Object.assign(e,line(d,k,a,b,e.t))
 }
}




// Flat-fill partition tracing: use intervals across a wall, not individual
// scan lines along an edge. This also recovers short jamb returns in tonal plans.
function bars(st){
 const {gray,W,H,R,T}=st;
 const prev=[],out=[];
 for(let d of [0,1]){
  let A=d?H:W,B=d?W:H,U=d?W:1,V=d?1:W,pool=[];
  for(let u=0;u<A;u++){
   let at=v=>gray[u*U+v*V];
   for(let j=0;j<B;){
    while(j<B&&at(j)>174)j++;
    let a=j;
    while(j<B&&at(j)<=174)j++;
    let b=j,t=b-a,k=(a+b)/2;
    if(t<.39*T||t>1.7*T)continue;
    let mn=255,mx=0;
    for(let y=a+floor(.26*t);y<b-floor(.26*t);y++){let v=at(y);mn=min(mn,v);mx=max(mx,v)}
    if(mx-mn>37||mx>166)continue;
    let o=pool.find(e=>e.hi!==u&&abs(e.t-t)<=max(1,.25*t)&&abs(e.k-k)<=max(1,.16*t));
    if(!o){o={d,k,lo:u,hi:u,n:0,t,mn:0,mx:0};pool.push(o)}
    o.hi=u;o.n++;o.mn+=mn;o.mx+=mx;
   }
   for(let j=pool.length-1;j>=0;j--)if(u-pool[j].hi>.18*R){prev.push(pool[j]);pool.splice(j,1)}
  }
  prev.push(...pool)
 }
 for(let p of prev){
  let {lo,hi,t,mx,mn,n}=p,l=hi-lo+1;
  if(l<max(.35*R,1.6*t)||n<.58*l||mx/n>165||mx/n>85&&t<T*.46)continue;
  out.push({...p,l,hi:hi+1,mx:mx/n,mn:mn/n})
 }
 return out.sort((a,b)=>b.l-a.l)
}

// Project median-tone plateaus onto the two orthogonal axes. A support must
// have a uniform interior and a distinct edge on at least one side.
function plateaus({gray,W,H,R,T}){
 const groups=[];
 for(let d of [0,1]){
  let A=d?H:W,B=d?W:H,U=d?W:1,V=d?1:W,skip=max(1,round(T*.065)),g=max(2,round(.08*R));
  let spans=[];
  for(let v=skip;v<B-skip;v++){
   let off=v*V;
   for(let u=0;u<A;){
    let idx=off+u*U,z=gray[idx];
    if(z>164||abs(z-gray[idx-skip*V])>12||abs(z-gray[idx+skip*V])>12){u++;continue}
    let a=u,b=u,ct=0;
    for(;u<A;u++){
     let q=off+u*U;
     if(abs(gray[q]-z)<=12&&abs(gray[q+skip*V]-z)<=16&&abs(gray[q-skip*V]-z)<=16){b=u;ct++}
     else if(u-b>=g)break
    }
    if((b-a)<.28*R||ct<(b-a)*.7)continue;
    let prev=spans.slice(-20).find(o=>o.y===v-1&&abs(z-o.z)<14&&min(o.b,b)-max(o.a,a)>.57*max(o.b-o.a,b-a));
    if(prev){prev.y=v;prev.a=max(a,prev.a);prev.b=min(b,prev.b)}
    else spans.push({x:v,y:v,z,a,b})
   }
  }
  for(let o of spans){
   let {x,y,a,b,z}=o,t=y-x+1+2*skip,k=(x+y+1)/2;
   if(t<T*.25||t>T*1.35||b-a<1.25*t)continue;
   let m=0,n=0;
   for(let j=a;j<b;j++){
    let p=gray[(x-skip-3)*V+j*U],q=gray[(y+skip+3)*V+j*U];
    m+=+(abs(z-p)>15&&abs(z-q)>15);n++
   }
   if(m/n<.3)continue;
   groups.push({d,k,lo:a,hi:b+1,l:b-a+1,t,z})
  }
 }
 return groups.sort((a,b)=>b.l-a.l)
}

// Look for repeated dark burners or concentric rings inside the same casing.
// Sink basins, text and circular tables should not match an unsupported pair.
function burnerPairs({gray,W,H,R,arcs}){
 if(R<16||W*H>3000000||!arcs.length||arcs.length>24)return [];
 let radii=[],dots=[],radius=max(3,round(R*.08));
 for(let t=radius;t<=min(20,round(R*.157));t++){
  let rays=[];
  for(let i=0;i<20;i++){
   let a=PI*i/10;
   rays.push([0,-.81,.81,1.8,2.5].map(delta=>round(cos(a)*(t+delta))+round(sin(a)*(t+delta))*W))
  }
  radii.push({t,rays})
 }
 for(let {t,rays} of radii){
  for(let y=t+3;y<H-t-3;y++)for(let x=t+3;x<W-t-3;x++){
   let p=x+y*W;
   if(gray[p-t*W]>163||gray[p-(t+2)*W]-gray[p-t*W]<27)continue;
   if(min(gray[p+t-1],gray[p+t],gray[p+t+1])>155||min(gray[p-t-1],gray[p-t],gray[p-t+1])>155)continue;
   if(min(gray[p+(t-1)*W],gray[p+t*W],gray[p+(t+1)*W])>165)continue;
   let miss=0,exact=0,rim=0,contrast=0;
   for(let [a,b,c,d,e] of rays){
    let z=min(gray[p+a],gray[p+b],gray[p+c]),out=max(gray[p+d],gray[p+e]);
    if(z>164&&++miss>2)break;
    if(gray[p+a]<155)exact++;
    if(out-z>43)rim++;
    contrast+=out-z
   }
   if(miss>2||exact<7||rim<13||contrast<1190||exact+rim+contrast*.003-miss<35)continue;
   dots.push({x,y,t,score:exact+rim+contrast*.003-miss});
   if(dots.length>1300){dots.sort((a,b)=>b.score-a.score);dots.length=480}
  }
 }
 let group=[],out=[];
 for(let a of dots.sort((a,b)=>b.score-a.score)){
  if(group.length>=180)break;
  if(!group.some(c=>hypot(c.x-a.x,c.y-a.y)<max(c.t,a.t)*.9))group.push(a)
 }
 for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
  let a=group[i],b=group[j],d=abs(a.x-b.x)<abs(a.y-b.y)?1:0;
  let k=d?'x':'y',u=d?'y':'x',L=abs(a[u]-b[u]),t=(a.t+b.t)/2;
  if(abs(a.t-b.t)>.37*t||abs(a[k]-b[k])>max(2,t*.31)||L<max(2.58*t,.274*R)||L>min(5.72*t,.57*R))continue;
  let mid=(a[k]+b[k])/2,lo=min(a[u],b[u]),hi=max(a[u],b[u]),get=(v,h)=>gray[d?h*W+v:v*W+h];
  const A=d?H:W,B=d?W:H;
  function edge(side,base,across=false){
   let best=0,at=0;
   for(let delta=round(t*1.28);delta<t*3.22;delta++){
    let z=round(base+side*delta);if(z<0||z>=(across?A:B))continue;
    let count=0,total=0;
    for(let u=round(across?mid-t*1.42:lo-t*.82);u<=(across?mid+t*1.42:hi+t*.82);u++){
     let at=delta=>across?get(u,z+delta):get(z+delta,u),g=at(0),dist=max(1,round(t*.46));
     if(g<157&&max(at(-dist),at(dist))>g+32)count++;total++
    }
    let score=count/total-.05*abs(delta/t-2);
    if(score>best){best=score;at=z}
   }
   return {at,best}
  }
  let corners=[edge(-1,mid),edge(1,mid),edge(-1,lo,true),edge(1,hi,true)];
  if(corners.some(a=>a.best<.72)||corners.reduce((a,b)=>a+b.best,0)<3.45||abs(a[k]-b[k])>max(1,.14*t))continue;
  let [l,h,m,n]=corners.map(q=>q.at);
  if((n-m)/(h-l)<1.16||(n-m)/(h-l)>2.46||h-l<.3*R||n-m<.64*R)continue;
  let center=0,total=0;
  for(let u=round(lo+1.12*t);u<=hi-1.12*t;u++)for(let v=round(mid-t*.78);v<mid+t*.78;v++){if(get(v,u)<131)center++;total++}
  if(center>total*.24)continue;
  out.push({kind:'stove',x:d?l:m,y:d?m:l,w:d?h-l:n-m,h:d?n-m:h-l,rot:d?90:0,confidence:.69,symbol:'burner-pair'})
 }
 return out
}

// Long single and double bed templates. Use a rectangle, a pair of nearby
// transverse seams and pillow side evidence. Test all four head directions.
function framedBeds({gray,W,H,R,arcs}){
 if(R<18||R>135||!arcs.length||W*H>3000000)return [];
 let results=[],N=gray.length;
 const delta=max(1,round(.047*R));
 for(let d of [0,1]){
  let A=d?H:W,B=d?W:H,U=d?W:1,V=d?1:W;
  let narrow=new Uint8Array(N),end=new Uint8Array(N),inside=new Uint8Array(N);
  for(let j=W*delta;j<N-W*delta;j++){
   let a=max(gray[j-delta*V],gray[j+delta*V])-gray[j],b=max(gray[j-delta*U],gray[j+delta*U])-gray[j];
   if(a>28)narrow[j]=1;
   if(b>32)end[j]=1;
   if(max(a,b)>28)inside[j]=1;
  }
  let seeds=[];
  for(let k=2;k<B-2;k++){
   let mask=narrow,base=k*V;
   for(let u=0;u<A;){
    while(u<A&&!mask[base+u*U])u++;
    if(u>=A)break;
    let a=u,last=u,n=0;
    for(;u<A;u++){
     if(mask[base+u*U]){n++;last=u}
     else if(u-last>.14*R)break
    }
    let l=last-a;
    if(l<1.58*R||l>2.98*R||n/l<.74)continue;
    seeds.push({k,a,b:last,l})
   }
  }
  if(seeds.length>360)continue;
  for(let {k,a,b,l} of seeds)for(let side of [-1,1]){
   let pos=(u,v)=>U*u+V*(k+v*side);
   for(let w=round(l*.35);w<min(l*.9,2.07*R);w++){
    if(k+w*side<1||k+w*side>=B-1)continue;
    let other=0;
    for(let u=a;u<=b;u++)other+=narrow[pos(u,w)];
    if(other<l*.67)continue;
    function rail(u){
     let ct=0;for(let v=1;v<w;v++)ct+=end[pos(u,v)];
     return ct/w
    }
    function cap(u){
     let best=0,z=u;
     for(let v=max(1,u-round(.12*R));v<=min(A-2,u+round(.12*R));v++){
      let score=rail(v)-.04*abs(v-u);
      if(score>best){best=score;z=v}
     }
     return [z,best]
    }
    let [lo,p]=cap(a),[hi,q]=cap(b),len=hi-lo;
    if(min(p,q)<.42||p+q<1.19||len<1.6*R||len>2.88*R)continue;
    let short=len/w>1.6;
    for(let sign of [1,-1]){
     let origin=sign===1?lo:hi,at=(u,v)=>pos(origin+sign*u,v);
     let bands=[];
     for(let u=round(.13*len);u<round(.42*len);u++){
      let value=rail(origin+u*sign);
      if(value>.61)bands.push([value,u])
     }
     if(!bands.length)continue;
     let [coverage,depth]=bands.sort((a,b)=>b[0]-a[0])[0],pair=bands.some(([a,b])=>abs(b-depth)>=max(3,.043*len)&&abs(b-depth)<.173*len);
     let margin=max(2,round(w*.09)),blank=0,count=0,shade=0;
     for(let u=round(len*.44);u<round(len*.91);u++)for(let v=margin;v<w-margin;v++){
      blank+=inside[at(u,v)];shade+=gray[at(u,v)];count++
     }
     let density=blank/count;
     if(shade/count<121||density>(short?.105:.22))continue;
     let start=max(1,round(.048*len)),stop=depth-1;
     function edge(a,b){
      let peak=0;
      for(let v=max(2,round(w*a));v<=min(w-2,round(w*b));v++){
       let n=0;for(let u=start;u<stop;u++)n+=narrow[at(u,v)];
       peak=max(peak,n/max(1,stop-start))
      }
      return peak
     }
     let left=edge(.062,.196),right=edge(.804,.938),middle=edge(.45,.55);
     if(min(left,right)<.35||left+right<1.1||!short&&middle<.65||short&&!pair)continue;
     let x=d?min(k,k+w*side):lo,y=d?lo:min(k,k+w*side);
     let score=p+q+coverage+other/l+left+right+(short?.4:middle)-density*2+(pair?.32:0);
     results.push({x,y,w:d?w:len,h:d?len:w,rot:d?(sign===1?0:180):(sign===1?270:90),kind:'bed',symbol:'pillow-seams',confidence:.64,score})
    }
   }
  }
 }
 let out=[];
 for(let a of results.sort((a,b)=>b.score-a.score)){
  if(out.some(b=>max(0,min(a.x+a.w,b.x+b.w)-max(a.x,b.x))*max(0,min(a.y+a.h,b.y+b.h)-max(a.y,b.y))>.25*min(a.w*a.h,b.w*b.h)))continue;
  if(a.score<5.47)continue;
  delete a.score;out.push(a)
 }
 return out.slice(0,7)
}

window.planFurniture=function(st){
 const {objects,arcs,W,H}=st;
 let R=mid(arcs.map(length))||min(W,H)*.1;
 if(objects.length>28||arcs.length>24||objects.some(a=>a.kind==='stove'))return;
 let extra=[...burnerPairs({...st,R}),...framedBeds({...st,R})];
 for(let a of extra){
  let clash=b=>max(0,min(a.x+a.w,b.x+b.w)-max(a.x,b.x))*max(0,min(a.y+a.h,b.y+b.h)-max(a.y,b.y))>.48*min(a.w*a.h,b.w*b.h);
  if(objects.some(b=>b.kind!=='object'&&clash(b)))continue;
  for(let j=objects.length-1;j>=0;j--)if(clash(objects[j]))objects.splice(j,1);
  objects.push(a)
 }
};


// Bridge interrupted facade linework (e.g. thin balcony glazing ending on
// two return walls). Place a window only if ink traverses the entire span.
function facade(st){
 let {walls,W,H,openings,gray,R,T}=st;
 if(walls.length>95||openings.length>30||walls.length<4||T<3)return;
 for(let d of [0,1]){
  let A=d?H:W,B=d?W:H;
  let end=[];
  for(let e of walls){
   let axis=orient(e);
   if(axis===d||length(e)<.42*R)continue;
   for(let i of [1,2]){
    let k=d?e['x'+i]:e['y'+i],u=d?e['y'+i]:e['x'+i],sign=Math.sign(k-(d?e['x'+(3-i)]:e['y'+(3-i)]));
    end.push({k,u,e,axis,sign})
   }
  }
  let singles=walls.filter(e=>orient(e)===d).flatMap(e=>{
   let [k,l,h]=unpack(e);return [{k,u:l,e,axis:d,sign:-1},{k,u:h,e,axis:d,sign:1}]
  });
  for(let p of end)for(let q of [...end,...singles]){
   if(q===p||abs(p.k-q.k)>.7*T||q.axis===d&&p.axis!==-1||q.axis!==-1&&p.axis!==-1&&p.sign!==q.sign)continue;
   let lo=min(p.u,q.u),hi=max(p.u,q.u),l=hi-lo,k=q.axis===d?q.k:(p.k+q.k)/2;
   if(l<.56*R||l>3.3*R||q.axis===d&&(p.u-q.u)*q.sign<0)continue;
   if([...walls,...openings].some(e=>{
    if(orient(e)!==d)return false;
    let [j,a,b]=unpack(e);
    return abs(j-k)<max(T,e.t)*.96&&min(b,hi)-max(a,lo)>.2*min(l,b-a)
   }))continue;
   if(q.axis!==-1&&p.axis!==-1&&walls.some(e=>{
    if(orient(e)!==d)return false;
    let [z,a,b]=unpack(e);return (z-k)*p.sign>T&&min(hi,b)-max(lo,a)>.28*l
   }))continue;
   let best=0,hit=0,ink=0,c=0;
   for(let v=max(1,round(k-T*.5));v<min(B-1,k+T*.5);v++){
    let n=0,t=0;
    for(let u=ceil(lo+l*.08);u<hi-l*.08;u++){
     let i=d?u*W+v:v*W+u,step=d?1:W;
     if(gray[i]<223&&max(gray[i+step],gray[i-step],gray[i+2*step],gray[i-2*step])>gray[i]+15)n++;
     if(gray[i]<121)ink++;t++;c++
    }
    if(n/t>.57)hit++;
    best=max(best,n/t)
   }
   if(best<.72||!hit||ink/c>.48)continue;
   if(q.axis!==-1&&p.axis!==-1&&hit<2&&l<1.42*R)continue;
   openings.push({...line(d,k,lo,hi,max(3,round(.67*T))),kind:'window',confidence:.58,exterior:true,railGap:true})
  }
 }
}

window.enhancePlan=function(state){
 let {W,H,walls,openings,T,arcs}=state;
 let R=mid(arcs.map(length))||max(min(W,H)*.07,min(min(W,H)*.18,5*T));
 state.R=R;state.T=T=max(T,mid(walls.filter(a=>length(a)>.8*R).map(a=>a.t))||1); fuse(state);
 // Merge redundant parallel infill traces covering the same wall face.
 for(let j=walls.length-1;j>=0;j--){
  let e=walls[j];if(!e.infill)continue;
  let d=orient(e),[k,lo,hi]=unpack(e);
  if(openings.some(o=>orient(o)===d&&abs(k-unpack(o)[0])<o.t*.51&&chain(unpack(o),lo,hi,.81*(hi-lo)))){
   walls.splice(j,1);continue
  }
  for(let i=0;i<j;i++){
   let f=walls[i];if(orient(f)!==d||!f.infill)continue;
   let [z,a,b]=unpack(f);
   if(abs(k-z)>max(e.t,f.t)*1.09||min(b,hi)-max(a,lo)<.82*max(hi-lo,b-a))continue;
   let t=max(f.t,e.t,round(abs(z-k)+.5*(f.t+e.t)));
   Object.assign(f,line(d,fix((z*f.t+k*e.t)/(f.t+e.t)),min(a,lo),max(b,hi),t));walls.splice(j,1);break
  }
 }
 let extra=diagonals(state);
 walls.push(...extra);if(extra.length)facade(state)
};
})();
