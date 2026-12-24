// Fuse structural gaps and swing symbols in image space before flood filling.
function refineGeometry({walls,openings,arcs,gray,W,H,threshold,small,T}){
 const {min,max,abs,round}=Math,short=min(W,H),long=max(W,H);
 const along=a=>a.x1===a.x2?1:0,len=a=>Math.hypot(a.x1-a.x2,a.y1-a.y2);
 const axes=(a,d)=>d?[a.x1,min(a.y1,a.y2),max(a.y1,a.y2)]:[a.y1,min(a.x1,a.x2),max(a.x1,a.x2)];
 const seg=(d,k,u,v,t)=>d?{x1:k,y1:u,x2:k,y2:v,t}:{x1:u,y1:k,x2:v,y2:k,t};
 if(arcs.length>32)return;
 const radius=arcs.map(len).sort((a,b)=>a-b)[Math.floor(arcs.length*.5)]||short*.11;
 const complete=walls.length>=10&&openings.length>=arcs.length&&walls.every(w=>len(w)>0)&&short>650&&walls.reduce((s,a)=>s+len(a),0)>long*3.8&&T>=short*.008;
 let add=[];
 if(!complete&&walls.length>=4){
  // Recover long solid junctions, and pairs of thin parallel lines near detected doors.
  for(let d of [0,1]){
   let U=d?H:W,V=d?W:H,get=(k,i)=>gray[d?i*W+k:k*W+i],strokes=[];
   const gap=max(2,round(short*.003)),dark=min(153,threshold+8);
   for(let v=0;v<V;v++){
    for(let i=0;i<U;){
     while(i<U&&get(v,i)>dark)i++;
     let start=i,last=i,ct=0;
     for(;i<U;i++)if(get(v,i)<=dark){last=i;ct++}else if(i-last>gap)break;
     if(last-start<.65*radius||ct<(last-start)*.81)continue;
     let a=strokes.slice(-18).find(o=>o.v===v-1&&min(last,o.b)-max(start,o.a)>.6*max(last-start,o.b-o.a));
     if(!a){a={u:v,v,a:start,b:last,aa:[],bb:[]};strokes.push(a)}
     a.v=v;a.aa.push(start);a.bb.push(last)
    }
   }
   for(let a of strokes){
    a.k=(a.u+a.v)/2;a.t=a.v-a.u+1;
    a.a=a.aa.sort((x,y)=>x-y)[Math.floor(a.t/2)];a.b=a.bb.sort((x,y)=>x-y)[Math.floor(a.t/2)]
   }
   for(let j=0;j<strokes.length;j++){
    let a=strokes[j],l=a.b-a.a;
    if(l<short*.08)continue;
    if(a.t>=max(3,T*.6,short*.009)&&a.t<short*.048&&l>3.7*a.t&&l>.98*radius)add.push(seg(d,a.k,a.a,a.b,a.t));
    if(a.t>max(3,T*.27)||!arcs.length)continue;
    for(let o of strokes.slice(j+1)){
     let t=o.k-a.k;if(t>min(radius*.30,short*.036))break;
     if(t<max(3,radius*.085)||o.t>max(3,T*.27))continue;
     let k=(o.k+a.k)/2,u=max(a.a,o.a),v=min(a.b,o.b);
     if(v-u<max(6*t,.78*radius))continue;
     let supports=arcs.some(q=>{
      let [k0,l0,h0]=axes(q,d);
      if(d===along(q))return abs(k0-k)<max(t,radius*.18)&&min(abs(u-h0),abs(v-l0))<radius*.36;
      return [q.x1,q.x2].some((x,i)=>abs((d?x:q['y'+(i+1)])-k)<radius*.22)&&q[d?'y1':'x1']>=u-radius*.24&&q[d?'y1':'x1']<=v+radius*.24
     });
     let extensions=walls.filter(q=>along(q)===d).map(q=>axes(q,d)).filter(([z,l,h])=>abs(z-k)<t*.7&&min(abs(l-v),abs(u-h))<radius*.25);
     let ends=walls.filter(q=>d!==along(q)).map(q=>axes(q,1-d)).filter(([z,l,h])=>min(abs(z-u),abs(z-v))<radius*.25&&k>=l-t&&k<=h+t);
     if(supports||extensions.length||ends.length>=2&&v-u>radius*1.5){
      add.push(seg(d,extensions[0]?.[0]??k,u,v,round(t)));break
     }
    }
   }
  }
  for(let e of add.sort((a,b)=>len(b)-len(a))){
   let d=along(e),[k,l,h]=axes(e,d);
   let existing=walls.filter(w=>d===along(w)&&abs(axes(w,d)[0]-k)<=max(e.t,w.t)*.67);
   if(existing.some(w=>{let [,u,v]=axes(w,d);return min(v,h)-max(u,l)>min(h-l,v-u)*.37}))continue;
   if(walls.length<115)walls.push({...e,infill:true})
  }
 }
 if(!complete){
  for(let j=walls.length-1;j>=0;j--){
   let w=walls[j],d=along(w),[k,l,h]=axes(w,d);
   let touches=(v)=>walls.some(o=>{if(w===o||along(o)===d||len(o)<radius*.54)return false;
    let [c,p,q]=axes(o,1-d);return abs(v-c)<max(3,o.t*.8)&&k>=p-w.t&&k<=q+w.t});
   if(!touches(l)&&!touches(h)&&len(w)<max(w.t*2.25,radius*.46)&&w.t<T*.8)walls.splice(j,1)
  }
 }
 if(!arcs.length)return;
 let merged=[];
 for(let q of arcs){
  let d=along(q),[k,u,v]=axes(q,d),L=v-u;
  let old=openings.find(o=>{let [k0,l,h]=axes(o,d);return d===along(o)&&abs(k-k0)<.23*L&&min(h,v)-max(l,u)>.62*min(L,h-l)&&h-l<L*1.43});
  // Prefer existing structural jambs over the leaf's graphical offset.
  let near=walls.filter(w=>d===along(w)).map(w=>axes(w,d)).filter(([t,l,r])=>abs(t-k)<L*.22&&min(abs(r-u),abs(l-v))<L*.22).sort((a,b)=>abs(a[0]-k)-abs(b[0]-k))[0];
  // At a return in an exterior wall the hinge symbol can start on the inside face.
  if(!old&&!near){
   const jambs=walls.filter(w=>along(w)!==d&&len(w)>L*.63&&w.t>=.11*L).map(w=>{
     const [t,p,h]=axes(w,1-d),c=Math.abs(k-p)<Math.abs(k-h)?p+w.t*.5:h-w.t*.5;
     return {c,r:Math.min(Math.abs(t-u),Math.abs(t-v)),t:w.t}
   }).filter(j=>j.r<L*.42&&Math.abs(k-j.c)<L*.175&&Math.abs(k-j.c)>L*.05).sort((a,b)=>a.r-b.r);
   if(jambs.length&&Math.min(k,(d?W:H)-k)<1.3*L)k=jambs[0].c
  }
  let a=old||seg(d,near?.[0]??k,u,v,q.t);Object.assign(a,{kind:'door',arc:true,confidence:q.confidence});merged.push(a);
 }
 let keep=openings.filter(a=>{
  if(merged.includes(a))return false;
  let d=along(a),[k,u,v]=axes(a,d);
  if(merged.some(b=>{let [t,l,h]=axes(b,d);return d===along(b)&&abs(k-t)<.25*radius&&min(v,h)-max(l,u)>0}))return false;
  if(a.kind==='window')return len(a)>.43*radius;
  if(complete)return true;
  return len(a)>1.58*radius&&a.confidence>=.7&&len(a)<3.3*radius
 });
 openings.splice(0,openings.length,...keep,...merged)
}
function pickExterior(openings,walls,gray,W,H){
 let doors=openings.filter(a=>a.arc);if(!doors.length)return null;
 const {abs,min,max,round}=Math;
 const L=a=>Math.hypot(a.x2-a.x1,a.y2-a.y1),ls=doors.map(L).sort((a,b)=>a-b),mid=ls[Math.floor(ls.length*.5)];
 let ranks=[];
 for(let a of doors){
  const x=(a.x1+a.x2)*.5,y=(a.y1+a.y2)*.5,HZ=a.x1!==a.x2,s=HZ?y:x,z=HZ?x:y,limit=HZ?H:W;
  let cost=Infinity;
  for(let dir of [-1,1]){
   let edge=dir===-1?s:limit-s,occupied=0,tested=0;
   for(let j=-3;j<=3;j++){
    let ray=round(z+L(a)*j*.1),sub=0;
    for(let t=round(s+dir*max(2,a.t*.85));t>=0&&t<limit;t+=dir){
     let i=HZ?t*W+ray:ray*W+t;tested++;if(gray[i]<150)sub++
    }
    occupied+=min(1,sub/max(2,L(a)*.08))
   }
   let c=Math.min(1.65,edge/mid*.31)+occupied/7*1.16;
   // A long empty exterior may contain a dimension line. Do not prefer an inside door just because it is near the page edge.
   if(edge>mid*1.7){
    let beyond=0;
    for(let j=-2;j<=2;j++){
     let ray=round(z+L(a)*j*.15);
     for(let t=round(s+dir*L(a)*1.22);t>=0&&t<limit;t+=dir)if(gray[HZ?t*W+ray:ray*W+t]<152)beyond++
    }
    if(beyond<=4&&edge>mid*2.3)c=min(c,.76)
   }
   if(edge/mid>1.8&&occupied===0)c*=.78;
   cost=min(cost,c)
  }
  let strength=1.1*min(1.28,L(a)/mid)-cost;
  ranks.push({a,strength,cost})
 }
 ranks.sort((a,b)=>b.strength-a.strength);
 if(ranks[0].cost>1.15||ranks[0].strength<.14||ranks.length>1&&ranks[0].strength-ranks[1].strength<.2)return null;
 return ranks[0].a
}
function checklist(){
 let items=plan.items,counts=keys=>items.filter(a=>keys.split(' ').includes(a.kind)).length;
 let summary=[['墙',counts('wall')],['入户',counts('entry')],['房门',counts('door')],['房间区',counts('room')],['床',counts('bed')],['灶具',counts('stove')]];
 let missing=[];
 if(!counts('entry'))missing.push('点选入口处的门线改为“入户门”，或按两端补画。');
 if(!counts('room'))missing.push('尚未形成房间区，按对角点框出卧室、厨房等并指定用途。');
 else if(!items.some(a=>a.use==='bedroom'))missing.push('主空间未确认。开间户型可在方位页选择客厅。');
 if(!counts('bed stove'))missing.push('没有床或灶具标记，请只补画原图或现场能够确认的设备。');
 let arcs=items.filter(a=>a.arc).length;
 return '<div class="group review"><div class="spread"><h3>图纸核对</h3>'+btn('list','清单','list','bare')+'</div><div class="row wrap">'+summary.map(([k,n])=>'<span class="chip '+(!n?'warn':'')+'">'+k+' '+n+'</span>').join('')+'</div>'+(arcs?'<p class="tiny gap6">'+arcs+' 处含门扇弧线。请核实门槛和实际入口。</p>':'')+(missing.length?'<p class="sub gap6">'+missing.map(esc).join('<br>')+'</p>':'')+'</div>'
}

// A heavy oblique run that cannot be explained by the horizontal/vertical model.
function diagonalCue(gray,W,H,threshold){
 const s=Math.min(W,H),rad=Math.max(1,Math.round(s*.003)),step=Math.max(1,Math.floor(s/300));
 const dark=Math.min(125,threshold),pts=[];
 for(let y=rad;y<H-rad;y+=step)for(let x=rad;x<W-rad;x+=step){
  let k=y*W+x;if(gray[k]>dark||gray[k-rad]>dark||gray[k+rad]>dark||gray[k-rad*W]>dark||gray[k+rad*W]>dark)continue;
  pts.push([x,y])
 }
 if(pts.length<60||pts.length>64000)return false;
 const span=.23*s,bucket=Math.max(2,Math.round(s*.0065));
 for(let t of [-65,-60,-55,-50,-45,-40,-35,-30,-25,25,30,35,40,45,50,55,60,65]){
  let co=Math.cos(t*Math.PI/180),sn=Math.sin(t*Math.PI/180),tracks=new Map();
  for(let [x,y] of pts){
   let i=Math.round((x*co-y*sn)/bucket),v=x*sn+y*co;
   let a=tracks.get(i);if(!a){a=[];tracks.set(i,a)}a.push(v)
  }
  for(let list of tracks.values()){
   if(list.length<span*.74/step)continue;
   list.sort((a,b)=>a-b);let start=list[0];
   for(let j=1;j<list.length;j++){
    if(list[j]-list[j-1]>2.8*step)start=list[j];
    if(list[j]-start>span)return true
   }
  }
 }
 return false
}

