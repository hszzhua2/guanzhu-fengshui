// Specialised branch for clean plan/ JPGs only. All coordinates correspond
// to the original ImageData. A swing cue does not identify the main entrance.
function cnOpenings(d,raw){
 const {width:W,height:H,data}=raw,N=W*H,S=Math.min(W,H);
 if(!d?.items||S<180||N>4000000||!data||data.length!==4*N)return d;
 const items=d.items,ink=new Uint8Array(N),near=new Uint8Array(N);
 const walls=items.filter(a=>a.kind==='wall'),port=o=>['window','door','entry'].includes(o.kind);
 if(walls.length<4)return d;
 const len=a=>Math.hypot(a.x2-a.x1,a.y2-a.y1),vertical=a=>Math.abs(a.y2-a.y1)>Math.abs(a.x2-a.x1);
 const mid=(a,v)=>v?(a.x1+a.x2)/2:(a.y1+a.y2)/2;
 const low=(a,v)=>v?Math.min(a.y1,a.y2):Math.min(a.x1,a.x2),high=(a,v)=>v?Math.max(a.y1,a.y2):Math.max(a.x1,a.x2);
 const med=values=>values.sort((a,b)=>a-b)[values.length>>1];
 const t=med(walls.map(a=>a.t).filter(t=>t>0&&t<S*.05))||S*.014;
 const r0=med(items.filter(a=>a.arc&&port(a)&&len(a)<S*.19&&len(a)>S*.024).map(len))||Math.min(t*4.7,S*.095);
 const lo=Math.max(12,Math.floor(r0*.67)),hi=Math.min(Math.floor(S*.18),Math.ceil(r0*1.45),128);
 const round=Math.round;
 for(let i=0,j=0;i<N;i++,j+=4)ink[i]=data[j]+data[j+1]+data[j+2]<540&&data[j+3]>120?1:0;
 for(let n=W+1;n<N-W-1;n++)if(ink[n])for(let i=n-W;i<=n+W;i+=W)near[i-1]=near[i]=near[i+1]=1;
 const angles=[45,30,60,37,53,22,68,15,75,42,48,10,80,26,64,34,56,18,72].map(a=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)]);
 const arcs=[];
 // Anchor at the free tip of a thin leaf. A triple-rail sash or thick door
 // jamb may coincide with the baseline; only the leaf and curved arc must
 // be clear. The two legs are checked independently to disambiguate them.
 for(const v of [false,true]){
  const A=v?H:W,B=v?W:H,dx=v?W:1,dy=v?1:W;
  for(let x=2;x<A-2;x++)for(let y=2;y<B-2;y++){
   const k=x*dx+y*dy;
   if(!ink[k])continue;
   for(const sign of [-1,1]){
    const dir=dy*sign;
    if(ink[k-dir]||!ink[k+3*dir]||!ink[k+7*dir]||!ink[k+10*dir])continue;
    let arm=0,weight=0;
    for(let j=3;j<lo;j++){arm+=ink[k+j*dir];weight+=ink[k+j*dir+2*dx]+ink[k+j*dir-2*dx]}
    if(arm<(lo-3)*.82||weight>lo*.3)continue;
    for(const side of [-1,1]){
     const along=side*dx;
     if(!near[k+along*4]||!near[k+along*8+dir])continue;
     for(let R=lo;R<=hi;R++){
      const h=y+sign*R,end=x+R*side;
      if(h<1||h>=B-1||end<1||end>=A-1)continue;
      const center=k+dir*R;
      let support=0,exact=0,inner=0;
      for(const [u,w] of angles){
       const a=center+along*round(u*R)-dir*round(w*R);
       exact+=ink[a];support+=near[a];
       inner+=ink[center+along*round(u*(R-4))-dir*round(w*(R-4))];
       if(support===0||inner>3)break
      }
      if(support<17||exact<6||inner>3)continue;
      let leaf=0,baseline=0,fill=0;
      for(let j=2;j<15;j++){
       leaf+=ink[center-dir*round(R*j/16)];
       baseline+=ink[center+along*round(R*j/16)];
       for(let q=2;q<10;q+=2)if(q*q+j*j<180)fill+=ink[center+along*round(R*q/16)-dir*round(R*j/16)]
      }
      if(leaf<11||fill>8)continue;
      const a=Math.min(x,end),b=Math.max(x,end);
      const anchor=walls.some(w=>vertical(w)===v&&Math.abs(mid(w,v)-h)<R*.2&&low(w,v)<=b+.23*R&&high(w,v)>=a-.23*R);
      if(!anchor)continue;
      const score=support+exact*.7+leaf*.6-inner-fill*.7-baseline*.16-Math.abs(R-r0)*.15;
      arcs.push({v,a,b,h,x,y,R,score})
     }
    }
   }
  }
 }
 const seen=[],ids=new Set(items.map(a=>a.id));let count=0;
 function add(o){
  if(items.length>=600)return;
  do{o.id='cn4_port_'+(++count)}while(ids.has(o.id));ids.add(o.id);items.push(o)
 }
 const line=(v,a,b,h)=>v?{x1:h,y1:a,x2:h,y2:b}:{x1:a,y1:h,x2:b,y2:h};
 // A short double stroke at the end of an outside wall can be a threshold.
 // The open leaf coincides with a perpendicular wall, so no isolated tip
 // exists. Require a clear quarter circle, an unfilled sweep and a full leaf.
 for(const p of items)if(p.kind==='window'&&p.auto&&!p.fixed&&len(p)<r0*.96){
  const v=vertical(p),dx=v?W:1,dy=v?1:W,h=round(mid(p,v));
  let best;
  for(const sign of [-1,1])for(const side of [-1,1])for(let off=-5;off<=5;off++){
   const x=round(side>0?low(p,v):high(p,v))+off;
   for(let R=Math.max(lo,Math.ceil(len(p)));R<=hi;R++){
    const y=h+R*sign,end=x+R*side,a=Math.min(x,end),b=Math.max(x,end);
    if(a<1||b>=(v?H:W)-1||y<1||y>=(v?W:H)-1)continue;
    if(a>low(p,v)+.18*R||b<high(p,v)-.18*R)continue;
    let center=x*dx+h*dy,leaf=0,arc=0,exact=0,fill=0;
    for(let j=3;j<=14;j++)leaf+=near[center+round(j*R/15)*dy*sign];
    if(leaf<11)continue;
    for(const [u,z] of angles){
     const k=center+round(u*R)*dx*side+round(z*R)*dy*sign;
     arc+=near[k];exact+=ink[k];
     if(!arc)break
    }
    if(arc<18||exact<9)continue;
    for(let j=4;j<11;j++)for(let m=4;m<11;m++)fill+=ink[center+round(j*R/16)*dx*side+round(m*R/16)*dy*sign];
    if(fill>5)continue;
    const score=arc+exact*.7+leaf*.6-fill-Math.abs(R-r0)*.2;
    if(!best||score>best.score)best={v,a,b,h,x,y,R,score}
   }
  }
  if(best)arcs.push(best)
 }
 for(const s of arcs.sort((a,b)=>b.score-a.score)){
  const {v,a,b,h,R,x,y}=s;
  if(seen.some(u=>Math.hypot(u.x-x,u.y-y)<R*.48))continue;
  seen.push(s);
  const overlap=p=>Math.min(b,high(p,v))-Math.max(a,low(p,v));
  const parallel=p=>vertical(p)===v&&Math.abs(mid(p,v)-h)<R*.2;
  const coincide=p=>parallel(p)&&overlap(p)>.48*Math.min(len(p),R);
  // Keep hand-marked openings and accepted door swings.
  if(items.some(p=>port(p)&&coincide(p)&&(p.kind!=='window'||!p.auto||p.fixed)))continue;
  const target=items.find(p=>p.kind==='window'&&p.auto&&!p.fixed&&coincide(p)&&overlap(p)>.65*len(p));
  const confused=items.find(p=>p.kind==='door'&&p.arc&&p.auto&&!p.fixed&&vertical(p)!==v&&
    Math.abs(mid(p,!v)-x)<R*.21&&Math.min(Math.max(y,h),high(p,!v))-Math.max(Math.min(y,h),low(p,!v))>.55*R);
  const o=target||confused;
  // Trim only the shared part of a neighbouring window. A doorway and
  // adjacent sash are often returned as one long glazed panel.
  for(const p of items)if(p!==o&&p.kind==='window'&&p.auto&&!p.fixed&&parallel(p)&&overlap(p)>0){
   const l=low(p,v),u=high(p,v);
   if(l<a&&a-l>R*.65&&u<=b)Object.assign(p,line(v,l,a,mid(p,v)));
   if(u>b&&u-b>R*.65&&l>=a)Object.assign(p,line(v,b,u,mid(p,v)))
  }
  const patch={...line(v,a,b,h),t:Math.max(3,round(.19*R)),kind:'door',arc:true,auto:true,confidence:.78};
  if(o)Object.assign(o,patch);else add(patch)
 }
 // Recover missed windows only between two aligned wall stubs. Demand at
 // least three dark rails separated by white spaces along most of the gap.
 for(const v of [false,true]){
  const col=walls.filter(w=>vertical(w)===v&&Math.abs(v?w.x1-w.x2:w.y1-w.y2)<2);
  for(const l of col)for(const r of col){
   const a=high(l,v),b=low(r,v),h=(mid(l,v)+mid(r,v))/2;
   if(b-a<1.08*r0||b-a>r0*6||Math.abs(mid(l,v)-mid(r,v))>.34*t)continue;
   if(items.some(p=>vertical(p)===v&&(p.kind==='wall'||port(p))&&Math.abs(mid(p,v)-h)<t&&Math.min(high(p,v),b)-Math.max(low(p,v),a)>t*.4))continue;
   const span=Math.ceil(Math.max(l.t,r.t,t)*.72);
   let pass=0;
   for(let j=1;j<16;j++){
    let last=0,rails=0,first=null,tail=null;
    const along=round(a+j*(b-a)/16);
    for(let i=-span;i<=span;i++){
     const k=round(h)+i,x=v?k:along,y=v?along:k;
     const c=x>=0&&x<W&&y>=0&&y<H?ink[x+y*W]:0;
     if(c&&!last){first??=i;tail=i;rails++}
     last=c
    }
    if(rails>=3&&rails<=5&&tail-first>=.6*t)pass++
   }
   if(pass>12)add({...line(v,a,b,h),kind:'window',auto:true,t:round((l.t+r.t)/2)||t,confidence:.76})
  }
 }
 return d
}
