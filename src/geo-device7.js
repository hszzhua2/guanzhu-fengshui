// Complement stroke components with white, enclosed regions. This finds
// fixtures connected to walls or filled through by lettering.
window.extraSigns7=function(raw,marks){
 const {width:W,height:H,data}=raw,N=W*H,L=Math.max(W,H),out=marks.slice();
 if(Math.min(W,H)<160||N>4e6)return out;
 const free=new Uint8Array(N),Q=new Int32Array(N),holes=[];
 for(let i=0;i<N;i++)free[i]=(data[4*i]+2*data[4*i+1]+data[4*i+2]>=908)?1:0;
 const small=Math.max(5,L*.004),large=Math.min(128,L*.112);
 for(let k=0;k<N;k++){
  if(!free[k])continue;
  free[k]=0;Q[0]=k;
  let n=1,x0=W,x1=0,y0=H,y1=0,dx=0,dy=0;
  for(let j=0;j<n;j++){
   let i=Q[j],x=i%W,y=i/W|0;
   if(x0>x)x0=x;if(x1<x)x1=x;if(y0>y)y0=y;if(y1<y)y1=y;dx+=x;dy+=y;
   if(x&&free[i-1]){free[i-1]=0;Q[n++]=i-1}
   if(x<W-1&&free[i+1]){free[i+1]=0;Q[n++]=i+1}
   if(free[i-W]){free[i-W]=0;Q[n++]=i-W}
   if(free[i+W]){free[i+W]=0;Q[n++]=i+W}
  }
  let w=x1-x0+1,h=y1-y0+1;
  if(w<small||h<small||w>large||h>large||x0<1||y0<1||x1>=W-1||y1>=H-1||n<w*h*.22)continue;
  let x=(x0+x1)/2,y=(y0+y1)/2;
  holes.push({x,y,w,h,fill:n/(w*h),u:dx/n-x,v:dy/n-y,ratio:Math.max(w,h)/Math.min(w,h)});
  if(holes.length>1050)return out
 }
 const draw=(x,y,w,h,code,text,source)=>{
  if(out.length>=78||out.length>=marks.length+20)return;
  if(out.some(a=>['ac','hob','basin','toilet'].includes(a.code)&&Math.abs(a.x-x)<.33*(w+a.w)&&Math.abs(a.y-y)<.33*(h+a.h)))return;
  out.push({id:uid(),x,y,w,h,code,text,source,confidence:.77,status:'pending'})
 };
 function ink(x,y){
  let k=(Math.round(y)*W+Math.round(x))*4;
  return data[k]+2*data[k+1]+data[k+2]<907
 }
 const size=(a,vert)=>vert?a.h:a.w;
 // A slash divides the white interior into two near-complementary triangles.
 const tri=holes.filter(a=>a.fill>=.34&&a.fill<=.645&&a.ratio>=1.90&&a.ratio<=3.4&&Math.min(a.w,a.h)>=8&&Math.abs(a.u)>.055*a.w&&Math.abs(a.v)>.06*a.h);
 for(let p of tri)for(let q of tri){
  if(q.x<=p.x||p.u*q.u>=0||p.v*q.v>=0||Math.abs(p.w-q.w)>p.w*.25||Math.abs(p.h-q.h)>p.h*.25)continue;
  let a=Math.abs(p.x-q.x)/p.w,b=Math.abs(p.y-q.y)/p.h;
  if(Math.min(a,b)<.075||Math.max(a,b)>.58)continue;
  let x=(p.x+q.x)/2,y=(p.y+q.y)/2,w=Math.max(p.w,q.w)+Math.abs(p.x-q.x)+2,h=Math.max(p.h,q.h)+Math.abs(p.y-q.y)+2;
  let vert=h>w,long=Math.max(w,h),short=Math.min(w,h);
  if(long/short<1.61||long/short>2.55)continue;
  const at=(i,j)=>ink(vert?x+j:x+i,vert?y+i:y+j);
  let cross=0,opposite=0,edges=0;
  for(let i=-10;i<=10;i++){
   let u=i*long/25,v=i*short/30;
   for(let sign of [-1,1]){
    let hit=false,top=false;
    for(let d=-1;d<=1;d++){
     hit=hit||at(u,v*sign+d);top=top||at(u,sign*((short-1)/2+d))
    }
    if(hit){if(sign<0)cross++;else opposite++}
    if(top)edges++
   }
  }
  if(Math.max(cross,opposite)<17||Math.min(cross,opposite)>13||edges<32)continue;
  // AC text creates a further void at one or both ends of the slash;
  // empty diagonal roof symbols on site plans must not pass as equipment.
  let letters=holes.filter(z=>{
   let u=Math.abs(vert?z.y-y:z.x-x),v=Math.abs(vert?z.x-x:z.y-y);
   return u>short*.53&&u<short*1.28&&v<.24*short&&size(z,vert)>=.27*short&&size(z,vert)<=.84*short&&size(z,!vert)>=short*.60&&size(z,!vert)<1.02*short&&z.fill>.555
  });
  if(!letters.length)continue;
  let total=long*1.19;
  draw(x,y,vert?short:total,vert?total:short,'ac','空调机位候选','斜线两侧封闭字形')
 }
 // Look for two equally sized circular islands contained in one appliance.
 const rings=holes.filter(a=>a.fill>.655&&a.fill<.895&&a.ratio<1.24&&Math.min(a.w,a.h)>=7);
 for(let r of holes){
  if(r.ratio<1.32||r.ratio>2.42||r.fill<.32||r.fill>.78||Math.min(r.w,r.h)<13)continue;
  let vert=r.h>r.w,m=size(r,vert),s=size(r,!vert);
  let pair=rings.filter(t=>Math.abs(t.x-r.x)+t.w/2<r.w/2&&Math.abs(t.y-r.y)+t.h/2<r.h/2&&
   Math.abs(vert?t.x-r.x:t.y-r.y)<s*.18&&Math.min(t.w,t.h)>.33*s&&Math.max(t.w,t.h)<.71*s);
  if(pair.length!==2)continue;
  let [p,q]=pair,gap=Math.hypot(p.x-q.x,p.y-q.y);
  if(gap<.34*m||gap>.71*m||Math.abs(p.w-q.w)>p.w*.20||Math.abs(p.h-q.h)>p.h*.20||
   Math.abs(p.x+q.x-2*r.x)>.20*r.w||Math.abs(p.y+q.y-2*r.y)>.20*r.h)continue;
  draw(r.x,r.y,r.w+2,r.h+2,'hob','双头灶候选','两个封闭炉圈与外框')
 }
 // WC cistern abuts the bowl. Distinguish both a hollow seat and a
 // simplified solid outline from rectangular basins and hatching.
 const tanks=holes.filter(a=>a.fill>.865&&a.ratio>1.84&&a.ratio<3.75&&Math.max(a.w,a.h)>=15);
 for(let r of tanks){
  let vert=r.w>r.h,m=size(r,!vert),s=size(r,vert);
  for(let a of holes){
   if(a===r||a.ratio>1.97)continue;
   const u=vert?a.y-r.y:a.x-r.x,v=vert?a.x-r.x:a.y-r.y,t=size(a,vert),w=size(a,!vert);
   if(Math.abs(v)>Math.max(1.7,m*.082)||t<.79*m||t>1.6*m||w<.58*m||w>1.16*m)continue;
   let gap=Math.abs(u)-(s+t)*.5;
   if(gap<-.25||gap>m*.26)continue;
   let ring=holes.find(b=>b!==a&&b.ratio<1.53&&b.fill>.686&&b.fill<.883&&size(b,!vert)>w*.52&&size(b,!vert)<w*.90&&Math.abs(b.x-a.x)+b.w*.5<=a.w/2&&Math.abs(b.y-a.y)+b.h*.5<=a.h/2);
   if(!ring&&(a.fill<.65||a.fill>.89||w>m*.94||t/w<1.06))continue;
   let rear=0,round=0,straight=0,cosine=Math.sign(u);
   const sample=(p,q)=>ink(vert?a.x+q:a.x+cosine*p,vert?a.y+cosine*p:a.y+q);
   for(let j=-8;j<=8;j++){
    let f=j/18,q=w*f;
    let edge=t*.5-w*(.5-Math.sqrt(.25-f*f));
    for(let kind of [0,1,2]){
     let hit=false;
     let p=kind===0?edge:kind===1?t*.5:-t*.5;
     for(let d=-1;d<=1;d++)hit=hit||sample(p+d,q);
     if(hit){if(kind===0)round++;else if(kind===1)straight++;else rear++}
    }
   }
   if(round<(ring?12:10)||straight>15||rear<(ring?13:5))continue;
   const len=t+s+gap,x=(a.x+r.x)*.5+(vert?0:cosine*(t-s)*.25),y=(a.y+r.y)*.5+(vert?cosine*(t-s)*.25:0);
   draw(x,y,vert?m+2:len+2,vert?len+2:m+2,'toilet','坐便器候选','弧形盆腔与贴邻水箱')
  }
 }
 return out
};
