// Named-cell recovery for drawings with fragmented or missing wall runs.
// Guide traces live only in this temporary pass. They never become solid
// walls, doors, or evidence of obstruction or accessibility.
function namedFaces6(d,raw,names,scale){
 const walls=d.items.filter(t=>t.kind==='wall'&&!t.off),occupied=d.items.filter(t=>t.kind==='room'&&!t.off);
 const waiting=names.filter(a=>a.confidence>=.58&&!roomAt6(d,a));
 if(!waiting.length||walls.length<4||walls.length>300||names.length>85)return 0;
 const {width:W,height:H,data}=raw,span=Math.min(W,H);
 const meter=scale>span/55&&scale<span/4?scale:span/12;
 let runs=[];
 const guides=d.items.filter(t=>['wall','window','door','entry'].includes(t.kind)&&!t.off);
 const tone=new Uint8Array(W*H);
 for(let j=0;j<tone.length;j++)tone[j]=data[4*j]+2*data[4*j+1]+data[4*j+2]<780;
 const short=Math.max(15,meter*.56),eps=Math.max(1,Math.round(.026*meter));
 for(let flip of [false,true]){
  let m=flip?H:W,n=flip?W:H,prev=[];
  for(let y=0;y<n;y++){
   let x=0,now=[];
   while(x<m){
    let a=x,last=x-1;
    while(x<m&&x-last<=eps+1){
     if(tone[flip?x*W+y:y*W+x])last=x;
     x++
    }
    if(last-a<short)continue;
    let z=prev.find(v=>Math.abs(v.a-a)+Math.abs(v.b-last)<.10*meter);
    if(z)z.hi=y;
    else{z={a,b:last,lo:y,hi:y};runs.push(z)}
    now.push(z)
   }
   prev=now
  }
  function addRuns(){
   for(const a of runs){
    const y=(a.lo+a.hi+1)/2;
    if(a.hi-a.lo>.36*meter)continue;
    const q=flip?[y,a.a,y,a.b+1]:[a.a,y,a.b+1,y];
    guides.push({kind:'wall',x1:q[0],y1:q[1],x2:q[2],y2:q[3],t:a.hi-a.lo+1,id:'guide'+guides.length})
   }
  }
  addRuns();runs=[]
 }
 if(guides.length>780)return 0;
 const initial=occupied.length;
 const inside=(a,p)=>a.x<=p.x&&a.y<=p.y&&p.x<=a.x+a.w&&p.y<=a.y+a.h&&roomContains(a,p);
 const overlap=(a,b)=>{
  if(a.x>=b.x+b.w||b.x>=a.x+a.w||a.y>=b.y+b.h||b.y>=a.y+a.h)return false;
  if(inside(a,roomLabelPoint(b))||inside(b,roomLabelPoint(a)))return true;
  for(const [p,q] of pairs(a.poly))for(const [r,s] of pairs(polygon(b))){
   let z=hit(p,minus(q,p),r,minus(s,r));
   if(z&&z.s>1e-5&&z.t>1e-5&&z.s<.99999&&z.t<.99999)return true
  }
  return false
 };
 for(const gap of [.20,.59,1.12]){
  if(waiting.every(w=>occupied.some(a=>inside(a,w))))break;
  const space=buildSpace({width:W,height:H,items:guides,boundary:[],ppm:meter},{segments:true,bridge:true,axisGap6:gap*meter});
  for(const n of space.nodes){
   if(!n.poly||occupied.length>=128||d.items.length>=595)continue;
   const area=n.floorArea/(meter*meter);
   if(area<.78||area>65)continue;
   const contained=waiting.filter(w=>inPoly(w,n.poly));
   if(!contained.length||contained.length>3||contained.some(w=>occupied.some(a=>inside(a,w))))continue;
   // Never split an open living/dining area on an invented wall.
   if(contained.length>1&&!contained.every(w=>['dining','living','entry','corridor'].includes(w.use)))continue;
   const a=inferredRoomShape(n);
   if(!a.poly||!contained.every(p=>inPoly(p,a.poly))||wallInsideRoom(a,walls)||occupied.some(o=>overlap(a,o)))continue;
   if(Math.min(a.w,a.h)<meter*.64||a.w*a.h>2.6*n.floorArea)continue;
   const t={...a,id:uid(),kind:'room',auto:true,rot:0,label:'待核分区',tag:pt(contained[0].x,contained[0].y),use:'other',namedFace6:true,confidence:.43};
   occupied.push(t);d.items.push(t)
  }
 }
 return occupied.length-initial
}
