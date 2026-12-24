/* Vector wall reconstruction for plans. No external dependencies.
   Source line coordinates stay in display pixels. The graph is rebuilt from
   current geometry, so edits to openings and wall paths take effect at once. */
(function(g){
 'use strict';
 const {abs,min,max,hypot,floor,ceil}=Math,clamp=(x,a,b)=>max(a,min(x,b)),fix=x=>Math.round(x*1000)/1000;
 const point=(x,y)=>({x:fix(x),y:fix(y)}),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
 const mid=vs=>vs.length?vs.slice().sort((x,y)=>x-y)[floor(vs.length*.5)]:0;
 const kinds=new Set(['wall','window','door','entry']);
 function line(t,i){
  const {x1,y1,x2,y2}=t,L=hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L;
  if(!Number.isFinite(L)||L<.01)return null;
  const width=Number.isFinite(t.t)&&t.t>0?t.t:1;
  return {item:t,id:t.id||'wall6_'+i,x1,y1,x2,y2,L,ux,uy,width,kind:t.kind,
   point:s=>point(x1+s*ux,y1+s*uy),
   dot:p=>(p.x-x1)*ux+(p.y-y1)*uy,
   off:p=>(p.y-y1)*ux-(p.x-x1)*uy}
 }
 const lines=d=>d.items.filter(t=>!t.off&&kinds.has(t.kind)).map(line).filter(Boolean);
 const cross=(a,b)=>a.ux*b.uy-a.uy*b.ux;
 function intersect(a,b){
  const den=cross(a,b);
  if(abs(den)<.08)return null;
  const dx=b.x1-a.x1,dy=b.y1-a.y1;
  return [(dx*b.uy-dy*b.ux)/den,(dx*a.uy-dy*a.ux)/den]
 }
 const quad=(l,a,b)=>{
  const x=l.point(a),y=l.point(b),u=l.width*l.uy/2,v=l.width*l.ux/2;
  return [point(x.x+u,x.y-v),point(y.x+u,y.y-v),point(y.x-u,y.y+v),point(x.x-u,x.y+v)]
 };
 function joinTol(a,b,scale){
  return clamp(.53*max(a.width,b.width)+.12*min(a.width,b.width),1.25,scale*.015+1)
 }
 function wallGraph6(d){
  const S=min(d.width,d.height)||500,all=lines(d),W=all.filter(l=>l.kind==='wall'),D=all.filter(l=>l.kind!=='wall');
  const nodes=[],walls=[],openings=[],issues=[],gaps=[],instances=[],edges=[],roots=[];
  let seq=0,conflicts=0;
  const issue=(code,id,p,message,more={})=>issues.push({code,id,x:fix(p.x),y:fix(p.y),message,...more});
  const idOf=i=>'n'+(i+1);
  function make(l,s){
   let t=clamp(s,0,l.L),found=l.cuts.find(c=>abs(c.t-t)<min(.65,l.L*.12));
   if(found)return found.i;
   let i=roots.length;roots.push({p:l.point(t),kind:l.kind,i});l.cuts.push({i,t});return i
  }
  function root(i){
   while(roots[i].i!==i){roots[i].i=roots[roots[i].i].i;i=roots[i].i}
   return i
  }
  const join=(i,j)=>{let a=root(i),b=root(j);if(a!==b)roots[b].i=a};
  for(let l of all){l.cuts=[];l.holes=[];l.adj=new Set();make(l,0);make(l,l.L)}
  for(let i=0;i<W.length;i++){
   const a=W[i];
   for(let j=i+1;j<W.length;j++){
    const b=W[j],tol=joinTol(a,b,S),hit=intersect(a,b);
    if(hit){
     const [s,t]=hit;if(s < -tol||s>a.L+tol||t < -tol||t>b.L+tol)continue;
     // A detected centreline can extend into the far half of the host
     // strip. Collapse that short terminal spur in the graph, not the plan.
     function cut(l,q,t){
      const tol=min(.16*l.L,.54*t);
      let end=q<tol?0:q>l.L-tol?l.L:null;
      if(end!==null&&((q>0&&q<l.L)||abs(end-q)<.001)){
       let k=make(l,end);
       if(abs(end-q)>.005){
        const p=l.point(q);
        roots[k].p=p;
        const c=l.cuts.find(t=>t.i===k);c.t=q
       }
       return k
      }
      return make(l,q)
     }
     join(cut(a,s,b.width),cut(b,t,a.width))
    }else{
     const r=a.dot(b.point(0)),u=a.dot(b.point(b.L)),span=min(a.L,max(r,u))-max(0,min(r,u));
     for(let t of [0,b.L]){
      let p=b.point(t),s=a.dot(p);
      if(abs(a.off(p))<=tol*.7&&s>=-tol&&s<=a.L+tol)join(make(a,s),make(b,t))
     }
     for(let t of [0,a.L]){
      let p=a.point(t),s=b.dot(p);
      if(abs(b.off(p))<=tol*.7&&s>=-tol&&s<=b.L+tol)join(make(a,t),make(b,s))
     }
     if(span>.28*min(a.L,b.L)&&abs(a.off(b.point(.5*b.L)))<tol*.75)
      issue('overlap',a.id,a.point(.5*(max(0,min(r,u))+min(a.L,max(r,u)))),'近共线墙段重叠，请核实是否重复。',{otherId:b.id})
    }
   }
  }
  for(let o of D){
   const host=new Set(),jambs=[];
   for(let end of [0,o.L]){
    let p=o.point(end),list=[];
    for(let a of W){
     const parallel=abs(cross(a,o))<.19,t=a.dot(p),q=a.point(clamp(t,0,a.L)),delta=dist(q,p);
     const tol=clamp(.6*a.width+.25*o.width,1.8,.016*S+2);
     if(delta>tol)continue;
     if(parallel){
      const r=a.dot(o.point(0)),u=a.dot(o.point(o.L)),lo=max(0,min(r,u)),hi=min(a.L,max(r,u));
      if(hi-lo>.42*o.L&&max(abs(a.off(o.point(0))),abs(a.off(o.point(o.L))))<tol){
       if(!a.holes.some(c=>c.id===o.id)){
        a.holes.push({lo,hi,id:o.id});host.add(a.id);a.adj.add(o.id);conflicts++;
        issue('obstructed',o.id,o.point(o.L*.5),'开口与墙轴重叠，导出时已在墙体实例上扣除洞口。',{otherId:a.id})
       }
      }
     }
     list.push({a,t,delta,score:delta/tol+(parallel?0:.32),parallel})
    }
    const best=list.sort((x,y)=>x.score-y.score)[0];
    if(best){
     join(make(o,end),make(best.a,best.t));best.a.adj.add(o.id);host.add(best.a.id);
     jambs.push({wallId:best.a.id,offset:fix(best.delta),parallel:best.parallel})
    }else jambs.push(null)
   }
   if(!host.size)issue('unhosted',o.id,o.point(o.L*.5),'开口两端均未匹配墙线，需检查门窗位置。');
   else if(jambs.includes(null))issue('one-sided',o.id,o.point(jambs[0]?o.L:0),'开口一端未接墙，需核实端点。');
   o.result={id:o.id,kind:o.kind,hostIds:[...host],nodeIds:[],jambs,confidence:!host.size?0:jambs.includes(null)?.45:jambs.every(j=>j.parallel)?.94:.78};
   openings.push(o.result)
  }
  const byRoot=new Map();
  for(const x of roots){
   let i=root(x.i);if(!byRoot.has(i))byRoot.set(i,[]);
   byRoot.get(i).push(x)
  }
  for(const [i,group] of byRoot){
   const active=group.some(x=>x.kind==='wall')?group.filter(x=>x.kind==='wall'):group;
   let p=point(...['x','y'].map(axis=>active.reduce((sum,q)=>sum+q.p[axis],0)/active.length));
   const node={id:idOf(nodes.length),...p,kind:'end',wallIds:[],openingIds:[],degree:0,arms:[]};
   nodes.push(node);roots[i].node=node
  }
  function ref(i){return roots[root(i)].node}
  const segments=[];
  for(let l of all){
   l.cuts.sort((x,y)=>x.t-y.t);
   const isWall=l.kind==='wall',nodeIds=[],parts=[];
   for(let c of l.cuts){
    const n=ref(c.i);
    if(!nodeIds.includes(n.id))nodeIds.push(n.id);
    const ids=isWall?n.wallIds:n.openingIds;
    if(!ids.includes(l.id))ids.push(l.id)
   }
   for(let k=1;k<l.cuts.length;k++){
    const a=l.cuts[k-1],b=l.cuts[k],s=ref(a.i),e=ref(b.i),m=(a.t+b.t)*.5;
    if(a.t+.001>=b.t||s===e||l.holes.some(h=>m>h.lo&&m<h.hi))continue;
    for(let [n,sign] of [[s,1],[e,-1]]){
     if(!n.arms.some(v=>v.x*l.ux*sign+v.y*l.uy*sign>.995))n.arms.push({x:l.ux*sign,y:l.uy*sign})
    }
    segments.push([a.i,b.i]);
    const part={id:'seg'+(++seq),parentId:l.id,kind:l.kind,nodeIds:[s.id,e.id],length:fix(b.t-a.t),a:l.point(a.t),b:l.point(b.t)};
    if(isWall){part.poly=quad(l,a.t,b.t);part.t=l.width;instances.push(part);parts.push(part)}
    edges.push(part)
   }
   if(!isWall){l.result.nodeIds=nodeIds;continue}
   walls.push({id:l.id,kind:'wall',poly:quad(l,0,l.L),x1:l.x1,y1:l.y1,x2:l.x2,y2:l.y2,t:l.width,
    length:fix(l.L),nodeIds,openingIds:[...l.adj],parts:parts.map(p=>p.id),holes:l.holes,
    source:l.item.source6||(l.item.auto?'detect':'plan'),confidence:l.item.confidence??null})
  }
  for(let [i,j] of segments)join(i,j);
  let components=new Set(segments.map(([i])=>root(i))).size;
  const dangling=[];
  for(let n of nodes){
   n.degree=n.arms.length;
   n.kind=n.degree>3?'cross':n.degree===3?'tee':n.degree===2?(abs(n.arms[0].x*n.arms[1].y-n.arms[1].x*n.arms[0].y)>.10?'corner':'joint'):'end';
   delete n.arms;
   if(n.degree===1&&n.wallIds.length&&!n.openingIds.length)dangling.push(n)
  }
  for(let [i,n] of dangling.entries()){
   let closest=null,delta=Infinity;
   for(let j=i+1;j<dangling.length;j++){
    let q=dangling[j];if(q.wallIds.some(id=>n.wallIds.includes(id)))continue;
    let ds=dist(n,q);if(ds<delta&&ds<max(5,S*.045)){closest=q;delta=ds}
   }
   if(closest)gaps.push({x:n.x,y:n.y,x2:closest.x,y2:closest.y,id:n.wallIds[0],otherId:closest.wallIds[0],distance:fix(delta)});
   issue('free-end',n.wallIds[0],n,'未接墙端点，可能是开放隔墙、门洞或漏线。')
  }
  return {walls,nodes,openings,instances,edges,gaps,issues,stats:{walls:walls.length,nodes:nodes.length,openings:D.length,
   hosted:openings.filter(o=>o.hostIds.length).length,dangling:dangling.length,gaps:gaps.length,components,conflicts,
   instances:instances.length,length:fix(instances.reduce((n,t)=>n+t.length,0))}}
 }
 g.wallGraph6=wallGraph6;

 // If the binary extractor found no network, a second pass may distinguish grey walls
 // from faint annotations. Keep the first result unless there is an actual 2D frame.
 function wallRetry6(res,raw){
  if(!res||res.walls?.length||!raw?.data||typeof g.detectPlan!=='function')return res;
  let {width:W,height:H,data:rgba}=raw,S=min(W,H);if(S<270||W*H>3500000)return res;
  let paper=0,black=0,tint=0,total=0;
  for(let i=0;i<rgba.length;i+=24){
   let l=(rgba[i]+2*rgba[i+1]+rgba[i+2])/4;
   if(l>237)paper++;if(l<120)black++;if(abs(rgba[i]-rgba[i+2])>40)tint++;total++
  }
  if(paper<.58*total||black<.0015*total||black>.23*total||tint>.11*total)return res;
  function stable(out){
   if(!out||out.walls.length<8||out.walls.length>95||out.quality<.39)return false;
   const anchors=out.walls.filter(a=>a.t>=max(3,S*.0055)&&hypot(a.x2-a.x1,a.y2-a.y1)>S*.063);
   return anchors.filter(a=>abs(a.x1-a.x2)<2).length>=2&&anchors.filter(a=>abs(a.y1-a.y2)<2).length>=2
  }
  const out=black>=.006*total?g.detectPlan(raw,{threshold:188}):null;
  if(stable(out)){
   out.warning='常规提取未形成墙网，已用灰度复核恢复候选。请检查内隔墙与开口。'+(out.warning||'');
   out.retry6=true;return out
  }
  const retry=pairRetry(raw);
  if(!stable(retry))return res;
  retry.threshold=res.threshold;
  retry.quality=min(.49,retry.quality);
  retry.retry6=true;
  retry.warning='常规识别未检出墙体，已按重复墙厚及双线恢复低置信候选。窗框可能封成墙，请核对开口、户界和房间。';
  for(let a of [...retry.walls,...retry.openings]){
   a.source6='paired-retry';
   a.confidence=min(a.confidence||.5,.5)
  }
  return retry
 }
 function pairRetry(raw){
  const {width:W,height:H,data:rgba}=raw,S=min(W,H),N=W*H;
  let list=detectProfiles(raw,[],S*.026,true);
  if(list.length<7||list.length>420)return;
  // First estimate a recurrent wall gauge from the longer strips in both directions.
  let T=0,best=0;
  for(let t=max(5,ceil(S*.008));t<S*.03;t++){
   let scores=[0,0];
   for(let a of list)if(a.L>max(.043*S,t*3)){
    const j=abs(t-a.t)/max(2.5,t*.22);
    if(j<1)scores[a.d]+=min(.3*S,a.L)*(1-j)*(a.source==='solid'?1.5:1)
   }
   const score=scores[0]+scores[1]+min(...scores);
   if(score>best){T=t;best=score}
  }
  if(!T||best<S*.92)return;
  // Sweep the estimated gauge again to find paired edges with dissimilar endpoints.
  const dark=new Uint8Array(N);
  for(let i=0,j=0;i<N;i++,j+=4)dark[i]=(rgba[j]+2*rgba[j+1]+rgba[j+2])<912;
  for(let d of [0,1]){
   const A=d?H:W,B=d?W:H,da=d?W:1,db=d?1:W;
   for(let t of [T,Math.round(T*.57)]){
    const tol=max(1,Math.round(.11*t));
    for(let v=0;v<B-t;v++){
     let a=-1,b=0,ct=0,free=0;
     for(let u=0,i=v*db;u<=A;u++,i+=da){
      let dist=t-1;
      if(u<A&&dark[i]&&(dark[i+dist*db]||dark[i+(dist-tol)*db]||dark[i+(dist+1)*db])){
       if(a<0)a=u;b=u+1;ct++;
       if(!dark[i+Math.round(dist*.29)*db]&&!dark[i+Math.round(dist*.71)*db])free++;
      }else if(a>=0&&(u===A||u-b>2)){
       if(b-a>max(S*.035,t*3)&&ct>.74*(b-a)&&free>.61*ct)
        list.push({a,b,d,k:v+t/2,t,L:b-a,source:'twin'});
       a=-1;ct=0;free=0
      }
     }
    }
   }
  }
  if(list.length>580)return;
  const solid=list.filter(a=>a.source==='solid'&&a.t>T*.68&&a.t<T*1.52&&a.L>T*2.1);
  let ls=[];
  for(let a of list.sort((a,b)=>b.L-a.L)){
   if(a.t<T*.48||a.t>T*1.28||a.L<max(2.3*T,.029*S))continue;
   let q=ls.find(l=>a.d===l.d&&abs(a.k-l.k)<T*.62&&overlap(a,l)>.65*min(l.L,a.L));
   if(q){
    if(a.L>q.L*.88&&abs(a.t-T)<abs(q.t-T)){Object.assign(q,a)}
    continue
   }
   ls.push({...a})
  }
  const stable=ls.filter(a=>a.L>S*.075&&abs(a.t-T)<T*.24);
  const match=(a,l)=>a.d===l.d?
   abs(a.k-l.k)<.38*T&&max(a.a-l.b,l.a-a.b)<T*1.8:
   offset(a.k,l.a,l.b)<T*1.2&&offset(l.k,a.a,a.b)<T*1.2;
  const seeds=stable.concat(solid);
  let good=ls.filter(a=>a.L>S*.12&&abs(a.t-T)<T*.19||seeds.some(l=>match(a,l)&&(a.d!==l.d||overlap(a,l)<.2*T))||a.source==='solid'&&a.L>3*T);
  good=good.concat(ls.filter(a=>!good.includes(a)&&a.L>.046*S&&good.some(l=>match(a,l))));
  good=good.filter(a=>a.source==='solid'||a.L>.086*S||abs(a.t-T)<T*.15||a.t<.72*T);
  if(good.length<6||good.length>130||good.filter(a=>a.d).length<2||good.filter(a=>!a.d).length<2)return;
  const data=new Uint8ClampedArray(4*N);
  // Follow a pair through local interruptions from furniture, columns and labels.
  // Both rails must be present. Never extrapolate from just one side.
  const tone=(i)=>{let j=i*4;return (rgba[j]+2*rgba[j+1]+rgba[j+2])>>2};
  for(let a of good){
   if(a.source!=='twin')continue;
   const A=a.d?H:W,B=a.d?W:H,da=a.d?W:1,db=a.d?1:W;
   let edge=(k,u)=>{
    for(let v=max(0,Math.round(k)-1);v<min(B,Math.round(k)+2);v++)if(tone(v*db+u*da)<222)return true;
    return false
   }
   let first=a.a,last=a.b,reach=max(2,floor(.4*T));
   for(let u=a.a-1;u>=0&&first-u<=reach;u--)
    if(edge(a.k-a.t*.5,u)&&edge(a.k+a.t*.5-1,u))first=u;
   for(let u=a.b;u<A&&u-last<reach;u++)
    if(edge(a.k-a.t*.5,u)&&edge(a.k+a.t*.5-1,u))last=u+1;
   a.a=first;a.b=last;a.L=last-first
  }
  good=good.filter(a=>{
   if(a.source==='solid')return true;
   if(a.t<.75*T&&a.L<.055*S)return false;
   return !good.some(l=>l!==a&&l.d===a.d&&abs(l.k-a.k)<1.15*T&&overlap(l,a)>.63*a.L&&
    (l.source==='solid'||abs(l.t-T)+.13*T<abs(a.t-T)))
  });
  if(solid.length<3){
   // Without solid walls, demand actual columns or filled joints. A table or
   // dimension grid may also offer many parallel lines and is not a plan.
   let anchors=[];
   for(let a of good){
    for(let end of [a.a,a.b]){
     let cx=a.d?a.k:end,cy=a.d?end:a.k;
     if(anchors.some(p=>hypot(p.x-cx,p.y-cy)<T*1.4))continue;
     let yes=false;
     for(let f of [-.4,0,.4]){
      let x=Math.round(cx+(a.d?0:f*T)),y=Math.round(cy+(a.d?f*T:0));
      let ct=0,r=max(1,floor(.25*T));
      for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++)if(i>=0&&j>=0&&i<W&&j<H&&tone(j*W+i)<142)ct++;
      if(ct>.72*(r*2+1)**2)yes=true
     }
     if(yes)anchors.push({x:cx,y:cy})
    }
   }
   if(anchors.length<3)return
  }
  for(let i=0;i<N;i++){
   const j=i*4,lum=(rgba[j]+2*rgba[j+1]+rgba[j+2])>>2;
   data[j]=data[j+1]=data[j+2]=lum<184&&solid.length>3?lum>>1:115+(lum*138>>8);data[j+3]=255
  }
  for(let a of good){
   const A=a.d?H:W,B=a.d?W:H,da=a.d?W:1,db=a.d?1:W;
   for(let v=max(0,Math.round(a.k-a.t*.5));v<min(B,Math.round(a.k+a.t*.5));v++)
   for(let u=max(0,ceil(a.a));u<min(A,floor(a.b));u++){
    const off=(v*db+u*da)*4;
    data[off]=data[off+1]=data[off+2]=32
   }
  }
  let out=g.detectPlan({data,width:W,height:H},{threshold:109,minLength:.029*S});
  return out
 }
 g.wallRetry6=wallRetry6;
 const axis=l=>abs(l.ux)<.015?1:abs(l.uy)<.015?0:-1;
 function fields(l){
  const d=axis(l),a=d?l.y1:l.x1,b=d?l.y2:l.x2,k=d?(l.x1+l.x2)/2:(l.y1+l.y2)/2;
  return {d,a:min(a,b),b:max(a,b),k,t:l.width,L:l.L,kind:l.kind,item:l.item,id:l.id}
 }
 const overlap=(a,b)=>min(a.b,b.b)-max(a.a,b.a);
 const offset=(u,lo,hi)=>max(lo-u,u-hi,0);
 const segment=(d,k,a,b,t)=>d?{x1:fix(k),y1:fix(a),x2:fix(k),y2:fix(b),t:fix(t)}:{x1:fix(a),y1:fix(k),x2:fix(b),y2:fix(k),t:fix(t)};
 function detectProfiles(raw,ls,thick,probe=false){
  const {width:W,height:H,data:rgb}=raw,S=min(W,H),n=W*H;
  const dark=new Uint8Array(n),light=new Uint8Array(n),base=max(3,Math.round(.0058*S));
  let ink=0,white=0,tint=0;
  const hist=new Int32Array(256);
  for(let i=0;i<rgb.length;i+=16){
   hist[(rgb[i]+2*rgb[i+1]+rgb[i+2])>>2]++;
   if(max(rgb[i],rgb[i+1],rgb[i+2])-min(rgb[i],rgb[i+1],rgb[i+2])>30)tint++
  }
  let low=0;for(let j=0;low<254&&(j+=hist[low])<n*.004;low++);
  const gate=clamp(low+52,116,192);
  if(!probe&&tint>n*.009)return [];
  for(let i=0,p=0;i<n;i++,p+=4){
   let lum=(rgb[p]+2*rgb[p+1]+rgb[p+2])/4;
   if(lum>=239)white++;
   if(lum<=(probe?178:gate)){dark[i]=1;ink++}
   if(lum<=(probe?225:216))light[i]=1
  }
  if(ink>.32*n||white<.52*n||!probe&&ink<.015*n)return [];
  let traces=[],twins=[];
  const thinMode=ls.filter(l=>l.kind==='wall'&&l.t<=base*.63).length>ls.length*.24;
  for(let d of [0,1]){
   const A=d?H:W,B=d?W:H,da=d?W:1,db=d?1:W;
   function scan(mask,len){
    const result=[];
    let prev=[];
    for(let y=0;y<B;y++){
     const current=[],start=y*db;
     for(let u=0;u<A;){
      while(u<A&&!mask[start+u*da])u++;
      if(u>=A)break;
      let a=u;
      while(u<A&&mask[start+u*da])u++;
      if(u-a<len)continue;
      let b=u,best=null,rank=.48;
      for(let t of prev){
       if(t.used)continue;
       const z=(min(b,t.b)-max(a,t.a))/max(b-a,t.b-t.a);
       if(z>rank){best=t;rank=z}
      }
      let r=best||{d,k0:y,starts:[],ends:[],died:0};
      r.a=a;r.b=b;r.starts.push(a);r.ends.push(b);r.used=1;current.push(r)
     }
     for(let r of prev)if(!r.used)result.push(r);
     current.forEach(r=>r.used=0);prev=current
    }
    result.push(...prev);
    return result.map(r=>{
     let a=mid(r.starts),b=mid(r.ends),t=r.starts.length;
     return {d,a,b,k:r.k0+t/2,L:b-a,t}
    })
   }
   let strong=scan(dark,probe?max(.012*S,base*2):max(.035*S,base*4));
   for(let r of strong){
    if(r.t<base||r.t>.048*S||r.L<(probe?1.6:3)*r.t||r.t<thick*.32)continue;
    traces.push({...r,source:'solid'})
   }
   if(!thinMode&&S<520)continue;
   const weak=scan(light,max(15,(probe?.026:.042)*S)).filter(r=>r.t<=max(2,base*.70));
   if(weak.length>340)continue;
   const minGap=max(base*.95,4),maxGap=min(.026*S,max(1.15*thick,base*2.5));
   for(let i=0;i<weak.length;i++){
    const x=weak[i];
    for(let y of weak.slice(i+1)){
     const gap=abs(y.k-x.k),a=max(x.a,y.a),b=min(x.b,y.b),k=(x.k+y.k)*.5,t=gap+(x.t+y.t)/2;
     if(gap<minGap||gap>maxGap||gap<2.3*max(x.t,y.t)||b-a<(probe?max(.026*S,gap*2.3):max(S*.053,gap*4,.6*min(x.L,y.L))))continue;
     let space=0,clean=0,count=0;
     for(let u=ceil(a+3);u<b-3;u+=2){
      let test=(j)=>light[db*clamp(floor(j),0,B-1)+da*u];
      if(probe?(!test(k+gap*.24)&&!test(k-gap*.24)):(!test(k)&&!test(k+gap*.17)&&!test(k-gap*.17)))space++;
      if(!test(min(x.k,y.k)-2.8)&&!test(max(x.k,y.k)+2.8))clean++;
      count++
     }
     if(space<count*(probe?.42:.73)||clean<count*(probe?.40:.63))continue;
     twins.push({d,a,b,k,t,L:b-a,source:'twin'})
    }
   }
  }
  if(probe)return [...traces,...twins];
  let picks=[];
  const support=[...ls,...traces];
  for(let r of [...traces,...twins].sort((a,b)=>b.L-a.L)){
   if(picks.some(y=>y.d===r.d&&abs(y.k-r.k)<=.6*max(y.t,r.t)&&overlap(y,r)>.55*min(r.L,y.L)))continue;
   const isTwin=r.source==='twin';
   if(ls.some(l=>l.d===r.d&&l.kind!=='wall'&&abs(r.k-l.k)<max(2,r.t*.82)&&overlap(l,r)>.22*min(r.L,l.L)))continue;
   let ends=0,anch=0;
   for(let p of [r.a,r.b]){
    let has=0;
    for(let l of support){
     if(l===r||l.d===-1)continue;
     const tol=max(r.t,l.t,base);
     if(l.d!==r.d){
      if(abs(l.k-p)<tol*1.20&&offset(r.k,l.a,l.b)<tol){
       has=max(has,l.t>=base*.7&&l.L>1.5*tol?2:1)
      }
     }else if(abs(r.k-l.k)<max(2.5,r.t*.6)&&min(abs(l.a-p),abs(l.b-p))<tol&&l.kind!=='wall')has=max(has,2)
    }
    if(has)ends++;if(has===2)anch++
   }
   const near=ls.filter(l=>l.d===r.d&&l.kind==='wall'&&abs(r.k-l.k)<r.t*.72&&overlap(l,r)>.32*min(l.L,r.L));
   if(isTwin){
    if(ends!==2||!anch&&!near.length||!near.length&&r.L<S*.117)continue;
    if(near.some(l=>l.t>=base&&l.L>r.L*.4))continue
   }else if(!ends||!anch&&r.L<S*.09||ends===1&&r.L<S*.074)continue;
   if(near.some(l=>l.t>=r.t*.68&&overlap(l,r)>=.72*r.L))continue;
   if(near.some(l=>!l.item.auto||l.item.fixed||l.item.oblique))continue;
   picks.push({...r,near})
  }
  return picks
 }
 function rescue(d,raw,stats){
  const ls=lines(d).map(fields),W=ls.filter(l=>l.kind==='wall'),S=min(d.width,d.height),thick=mid(W.map(l=>l.t));
  const candidates=detectProfiles(raw,ls,thick);
  if(candidates.length>80)return;
  const ids=new Set(d.items.map(x=>x.id));
  let seq=1;
  const next=()=>{while(ids.has('w6_'+seq))seq++;return 'w6_'+seq++};
  for(let c of candidates){
   if(d.items.length>=598||stats.added>=42)break;
   const active=c.near.filter(l=>d.items.includes(l.item));
   if(active.some(l=>l.t>=c.t*.65&&overlap(l,c)>.18*c.L||l.L>c.L*1.5||l.t>c.t*1.28))continue;
   if(active.length&&active.some(l=>overlap(l,c)<l.L*.76))continue;
   if(!active.length){
    // Require contact with pre-existing geometry at both ends. Graphic
    // fills from adjacent furniture must not be able to certify each other.
    let hits=0,strong=0;
    for(let p of [c.a,c.b]){
     let weight=0;
     for(let l of ls){
      if(l.d===-1)continue;
      const tol=max(c.t*.90,l.t*.85,1.65);
      if(l.d!==c.d&&abs(p-l.k)<tol&&offset(c.k,l.a,l.b)<tol){
       weight=max(weight,l.t>=max(3,thick*.45)&&l.L>thick*2.1?2:1)
      }
      if(l.d===c.d&&l.kind!=='wall'&&abs(c.k-l.k)<max(2,c.t*.47)&&min(abs(p-l.a),abs(p-l.b))<tol)weight=max(weight,2)
     }
     if(weight)hits++;if(weight===2)strong++
    }
    if(hits<2||!strong||c.L<max(S*.106,5*c.t))continue;
    if(c.source==='solid'&&c.t>max(1.8*thick,.026*S))continue;
    if(c.source==='solid'&&ls.some(l=>l.d===c.d&&abs(l.k-c.k)<1.6*max(c.t,l.t)&&overlap(l,c)>.47*c.L))continue;
   }
   const covered=d.items.some(a=>{
    if(!['bed','table','sofa','stove'].includes(a.kind))return false;
    let x=c.d?a.y:a.x,y=c.d?a.x:a.y,w=c.d?a.h:a.w,h=c.d?a.w:a.h;
    return c.k>y-1&&c.k<y+h+1&&(min(c.b,x+w)-max(c.a,x)>.55*c.L)
   });
   if(covered)continue;
   const obj={...segment(c.d,c.k,c.a,c.b,c.t),kind:'wall',auto:true,source6:c.source,confidence:c.source==='solid'?.79:.61};
   const old=active.shift();
   if(old){Object.assign(old.item,obj);stats.refit++}
   else {d.items.push({...obj,id:next()});stats.added++}
   for(let l of active){
    const i=d.items.indexOf(l.item);
    if(i>=0){d.items.splice(i,1);stats.merged++}
   }
  }
 }
 function unify(d,stats){
  const ls=lines(d).map(fields).filter(a=>a.d>=0&&a.kind==='wall'&&a.item.auto&&!a.item.fixed&&!a.item.oblique);
  for(let i=0;i<ls.length;i++){
   let a=ls[i];if(a.dropped)continue;
   for(let j=i+1;j<ls.length;j++){
    let b=ls[j];if(b.dropped||a.d!==b.d||abs(a.k-b.k)>.55||max(a.t,b.t)>1.85*min(a.t,b.t))continue;
    if(overlap(a,b)<.43*min(a.L,b.L))continue;
    b.dropped=true;
    a.a=min(a.a,b.a);a.b=max(a.b,b.b);a.L=a.b-a.a;
    Object.assign(a.item,segment(a.d,a.k,a.a,a.b,a.t),{source6:'merge'});
    d.items.splice(d.items.indexOf(b.item),1);stats.merged++
   }
  }
 }
 function connect(d,raw,stats){
  const ls=lines(d),W=ls.filter(l=>l.kind==='wall'),D=ls.filter(l=>l.kind!=='wall'),S=min(d.width,d.height);
  const {width:stride,height:H,data}=raw;
  const ink=p=>{
   let i=(clamp(floor(p.y),0,H-1)*stride+clamp(floor(p.x),0,stride-1))*4;
   return (data[i]+2*data[i+1]+data[i+2])<805
  };
  const changes=[];
  const portAt=(p,t)=>D.some(o=>abs(o.off(p))<max(t*.65,1.5)&&offset(o.dot(p),0,o.L)<max(1.75,t*.5));
  for(let l of W){
   if(!l.item.auto||l.item.fixed||l.L<3)continue;
   for(let n of [0,1]){
    const p=l.point(l.L*n);
    if(portAt(p,l.width))continue;
    let best=null,rank=Infinity,connected=false;
    for(let other of W){
     if(other===l)continue;
     const ab=intersect(l,other);
     if(!ab||abs(cross(l,other))<.35)continue;
     const [s,t]=ab;
     const dl=n?s-l.L:-s,dr=offset(t,0,other.L),gapTol=min(S*.018+1,.74*other.width+.4*l.width+1.4);
     if(abs(dl)<.24&&dr<1){connected=true;break}
     if(dl<.2||dl>gapTol||dr>min(S*.016+1,.73*l.width+.3*other.width))continue;
     const target=l.point(s);
     if(target.x<0||target.y<0||target.x>stride||target.y>H||portAt(target,l.width))continue;
     let fill=0;
     for(let j=0;j<7;j++){
      const a=n?l.L+dl*(j+.5)/7:-dl*(j+.5)/7;
      if(ink(l.point(a)))fill++
     }
     if(dl>.53*other.width+.6&&fill<4)continue;
     if(dr>.56*l.width+.55&&fill<5)continue;
     const merit=dl+dr+.2*(7-fill);
     if(merit<rank){best=target;rank=merit}
    }
    if(!connected&&best)changes.push({l,n,best})
   }
  }
  for(let {l,n,best} of changes){
   l.item['x'+(n+1)]=best.x;l.item['y'+(n+1)]=best.y;
   l.item.source6=l.item.source6||'join';stats.snapped++
  }
 }
 function wall6(d,raw,opts={}){
  const result={added:0,snapped:0,merged:0,refit:0};
  if(opts.china||opts.vectors||!raw?.data||!d?.items||d.width!==raw.width||d.height!==raw.height||d.width*d.height>3600000)return result;
  const W=d.items.filter(a=>a.kind==='wall'&&!a.off);
  if(W.length<4||W.length>215||W.some(l=>!l.auto||l.fixed))return result;
  if(opts.profiles!==false)rescue(d,raw,result);
  if(opts.merge!==false)unify(d,result);
  if(opts.joins!==false)connect(d,raw,result);
  d.rebuild6=result;return result
 }
 g.wall6=wall6
})(window);
