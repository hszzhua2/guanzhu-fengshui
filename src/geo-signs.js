// Detect repeated tread runs and V-shaped level marks independently of room labels.
// A geometric candidate is never used as elevation, level connection or true north.
function drawingSigns6(raw,texts=[]){
 const {width:W,height:H,data}=raw,S=Math.min(W,H),marks=[];
 if(S<160||W*H>4e6)return marks;
 const b=new Uint8Array(W*H);
 for(let i=0;i<b.length;i++)b[i]=data[i*4]+data[i*4+1]*2+data[i*4+2]<690?1:0;
 function add(x,y,w,h,code,text,confidence,source='几何图例'){
  if(marks.length>=60||marks.some(a=>a.code===code&&Math.abs(a.x-x)<.37*(a.w+w)&&Math.abs(a.y-y)<.37*(a.h+h)))return;
  marks.push({id:uid(),x,y,w,h,code,text,confidence,source,status:'pending'})
 }
 for(let t of texts){
  const str=String(t.text||'').trim();if(!Number.isFinite(t.x+t.y))continue;
  let c=/^(?:[±+\-]|\+\/-)\s*\d{1,3}\.\d{2,3}$/.test(str)?'level':/^(?:AC|A\/C|空调机位)$/i.test(str)?'ac':/^(?:楼梯|梯间|楼梯间)$/.test(str)?'stair':'';
  if(c)add(t.x,t.y,t.w||44,t.h||16,c,str,.98,'矢量文字')
 }
 const ink=(x,y)=>x>=0&&y>=0&&x<W&&y<H?b[y*W+x]:0;
 const dot=(x,y)=>ink(x,y)||ink(x-1,y)||ink(x+1,y)||ink(x,y-1)||ink(x,y+1);
 for(let turn of [0,1]){
  const w=turn?H:W,h=turn?W:H,min=Math.max(16,S*.025),max=Math.min(260,S*.26);
  let rows=[];
  for(let j=1;j<h-1;j++){
   let a=-1,last=-1;
   for(let i=0;i<=w+1;i++){
    if(i<w&&b[turn?i*W+j:j*W+i]){if(a<0)a=i;last=i;continue}
    if(a<0||i-last<2)continue;
    const len=last-a+1;
    if(len>=min&&len<=max){
     let dark=0;
     for(let t=1;t<10;t++){let z=a+Math.floor(t*len/10);dark+=turn?ink(j-2,z)+ink(j+2,z):ink(z,j-2)+ink(z,j+2)}
     if(dark<=7){
      let prev=rows.slice(-8).find(r=>j-r.j<=2&&Math.abs(r.a-a)<3&&Math.abs(r.end-last)<3);
      if(!prev)rows.push({j,a,end:last,len})
     }
    }
    a=-1
   }
  }
  if(rows.length>3500)continue;
  for(let i=0;i<rows.length;i++){
   let u=rows[i];if(u.taken)continue;
   let seq=[u],step=0;
   for(let t=i+1;t<rows.length;t++){
    let r=rows[t],delta=r.j-seq.at(-1).j;
    if(delta>Math.min(u.len*.53,S*.052,48))break;
    if(delta<Math.max(4,u.len*.084)||Math.abs(r.a-u.a)>Math.max(2,.068*u.len)||Math.abs(r.end-u.end)>Math.max(2,.068*u.len)||r.taken)continue;
    if(step&&Math.abs(delta-step)>Math.max(1.6,step*.18))continue;
    seq.push(r);step=(r.j-u.j)/(seq.length-1)
   }
   if(seq.length<3||seq.length>26)continue;
   const depth=seq.at(-1).j-u.j;
   if(depth<u.len*(seq.length<5?.35:.58))continue;
   let rails=0,mid=0;
   for(let y=u.j+1;y<u.j+depth;y++)for(let [a,k] of [[u.a,0],[u.end,0],[Math.round((u.end+u.a)/2),1]]){
    const h=turn?dot(y,a):dot(a,y);
    if(k)mid+=h;else rails+=h
   }
   if(rails<.78*depth&&mid<.65*depth)continue;
   if(seq.length<5&&(mid<.84*depth||rails<1.25*depth||step<u.len*.165))continue;
   if(seq.length<5){let core=0,total=0;for(let p=u.j+2;p<u.j+depth-1;p++)for(let k=u.a+2;k<=u.end-2;k++){core+=turn?ink(p,k):ink(k,p);total++}if(core>total*.23)continue;}
   seq.forEach(r=>r.taken=true);
   const x=(u.a+u.end)/2,y=u.j+depth/2;
   add(turn?y:x,turn?x:y,turn?depth:u.len,turn?u.len:depth,'stair','楼梯候选 · '+seq.length+' 条踏步线',Math.min(.94,.55+seq.length*.036))
  }
  if(turn)continue;
  for(let r of rows){
   let {a,j,end,len}=r;
   // Plan elevations use the long horizontal leader as the TOP edge of an inverted triangle.
   if(len<20||len>Math.min(180,S*.3))continue;
   for(let sign of [1,-1]){
    const x=sign>0?a:end;
    let found=false;
    for(let radius=Math.max(8,Math.floor(len/7));radius<=Math.min(30,len*.295)&&!found;radius++){
     const m=x+sign*radius;
     if(j+radius>=H||m<=0||m>=W)continue;
     let left=0,right=0,solid=0;
     for(let k=2;k<=radius;k++){
      left+=dot(m-radius+k,j+k);right+=dot(m+radius-k,j+k);
      if(k<radius-1)solid+=ink(m,j+k);
      solid+=ink(m+radius,j+k)+ink(m-radius,j+k);
     }
     if(Math.min(left,right)<(radius-1)*.70||left+right<(radius-1)*1.57||solid>Math.max(1,radius*.45))continue;
     // Reject hatching and arrows without text above the leader.
     let above=0;
     for(let i=a;i<=end;i+=2){
      for(let k=2;k<=Math.ceil(radius*1.25);k++)if(ink(i,j-k)){above++;break}
     }
     if(above<len*.12||above>len*.47)continue;
     let noise=0;
     for(let k=2;k<radius-1;k++)for(let t=1;t<radius*2;t++)if(Math.abs(t-k)>2&&Math.abs(2*radius-t-k)>2)noise+=ink(x+sign*t,j+k);
     if(noise>radius*.68)continue;
     add(m,j+radius*.5,2*radius,radius,'level','标高符号候选',.76);
     found=true
    }
   }
  }
 }
 // Reject one-off triangles in fixtures and hatches. This intentionally misses single elevation marks.
 for(let i=marks.length-1;i>=0;i--){
  const a=marks[i];
  if(a.code==='level'&&a.source==='几何图例'&&!marks.some(t=>t!==a&&t.code==='level'&&Math.abs(t.h-a.h)<=a.h*.22))marks.splice(i,1)
 }
 // Find an isolated circular outline containing a solid tapered pointer.
 // Its angle is provisional and only a manual confirmation can set north.
 const g=new Uint8Array(W*H),queue=new Int32Array(W*H);
 for(let i=0;i<g.length;i++)g[i]=data[i*4]+data[i*4+1]*2+data[i*4+2]<916?1:0;
 for(let i=0;i<g.length;i++){
  if(g[i]!==1)continue;
  let x0=W,x1=0,y0=H,y1=0,n=1;
  g[i]=2;queue[0]=i;
  for(let j=0;j<n;j++){
   let z=queue[j],x=z%W,y=z/W|0;
   if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    let p=z+dy*W+dx;
    if(g[p]===1&&x+dx>=0&&x+dx<W){g[p]=2;queue[n++]=p}
   }
  }
  let w=x1-x0+1,h=y1-y0+1,r=(w+h-2)/4,cx=(x0+x1)/2,cy=(y0+y1)/2;
  if(r<13||r>85||Math.abs(w-h)>Math.max(2,r*.08)||n<r*4.5)continue;
  let ring=0;
  for(let k=0;k<72;k++){
   const a=k*Math.PI/36,c=Math.cos(a),s=Math.sin(a);
   for(let m=-1;m<=1;m++)if(g[Math.round(cy+s*(r+m))*W+Math.round(cx+c*(r+m))]){ring++;break}
  }
  if(ring<68)continue;
  let sum=0,sx=0,sy=0,xx=0,yy=0,xy=0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   let p=x-cx,q=y-cy;
   if(p*p+q*q>r*r*.75||!b[y*W+x])continue;
   sum++;sx+=p;sy+=q;xx+=p*p;yy+=q*q;xy+=p*q
  }
  if(sum<r*r*.18||sum>r*r*.83||Math.hypot(sx,sy)<sum*r*.11||Math.hypot(xx-yy,2*xy)<(xx+yy)*.62)continue;
  let angle=Math.atan2(2*xy,xx-yy)/2;
  if(Math.cos(angle)*sx+Math.sin(angle)*sy>0)angle+=Math.PI;
  let c=Math.cos(angle),s=Math.sin(angle),tip=0,tail=0,hits=0;
  for(let k=-.75;k<=.78;k+=.05)hits+=dot(Math.round(cx+k*r*c),Math.round(cy+k*r*s));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   let p=x-cx,q=y-cy;
   if(p*p+q*q>r*r*.75||!b[y*W+x])continue;
   if(p*c+q*s>.34*r)tip++;
   if(p*c+q*s<-.34*r)tail++
  }
  if(hits<28||tip<sum*.03||tip>tail*.56)continue;
  const count=marks.length;
  add(cx,cy,w,h,'north','圆框指北针候选',.78);
  if(marks.length>count)marks.at(-1).bearing=(angle*180/Math.PI+450)%360
 }


 return marks
}
