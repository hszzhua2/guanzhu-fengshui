// Compress the axes of orthogonal walls into cells. Traverse only across unblocked edges.
function wallOutline(d,omit=false){
 if(typeof angleOutline==='function'){const ring=angleOutline(d,omit);if(ring)return ring}
 const lines=d.items.filter(a=>['wall','window','door','entry'].includes(a.kind)),rooms=d.items.filter(a=>a.kind==='room');
 if(lines.length<4)return null;
 let tol=clamp(Math.min(d.width,d.height)*.0035,1.4,9),axes=[[],[]],parts=[];
 for(let a of lines){
 let v=Math.abs(a.x1-a.x2)<Math.abs(a.y1-a.y2),axis=v?0:1;
 let [x,y,u,w]=v?[a.x1,a.x2,a.y1,a.y2]:[a.y1,a.y2,a.x1,a.x2];
 if(Math.abs(x-y)>tol)continue;
 let k=(x+y)/2;
 parts.push({axis,k,lo:Math.min(u,w),hi:Math.max(u,w),f:Math.max(tol,(a.t||1)*.7),wall:a.kind==='wall'});
 if(a.kind==='wall')axes[axis].push(k)
 }
 const unique=arr=>{
 let items=[];for(let x of arr.sort((a,b)=>a-b))if(!items.length||x-items.at(-1)>tol)items.push(x);
 return [Math.min(-tol,items[0]-tol),...items,Math.max(d.width,d.height,items.at(-1))+tol]
 };
 if(axes.some(a=>a.length<2||a.length>200))return null;
 let [xs,ys]=axes.map(unique),W=xs.length-1,H=ys.length-1,wall=new Uint8Array(W*H),out=new Uint8Array(W*H);
 const Dir=[1,W,-1,-W];
 const runs=[];
 for(let a of parts.sort((a,b)=>a.lo-b.lo)){
 let prev=runs.find(r=>r.axis===a.axis&&Math.abs(r.k-a.k)<=Math.max(tol,a.f,r.f)+.5&&a.lo<=r.hi+Math.max(tol,a.f,r.f));
 if(prev){prev.hi=Math.max(prev.hi,a.hi);if(a.wall&&!prev.wall){prev.wall=true;prev.k=a.k}}
 else runs.push({...a})
 }
 for(let r of runs){
 let [c,t]=r.axis?[ys,xs]:[xs,ys],k=1;
 for(let j=2;j<c.length-1;j++)if(Math.abs(r.k-c[j])<Math.abs(r.k-c[k]))k=j;
 if(Math.abs(c[k]-r.k)>r.f+tol)continue;
 for(let j=1;j<t.length-2;j++){
 if(t[j]<r.lo-r.f||t[j+1]>r.hi+r.f)continue;
 let id=r.axis?k*W+j:j*W+k;
 if(r.axis){wall[id]|=8;wall[id-W]|=2}else{wall[id]|=4;wall[id-1]|=1}
 }
 }
 let queue=[0];out[0]=1;
 const locate=p=>{let x=xs.findIndex(z=>z>p.x)-1,y=ys.findIndex(z=>z>p.y)-1;return x<0||y<0?-1:y*W+x};
 const flood=()=>{while(queue.length){
 let id=queue.pop(),x=id%W,y=Math.floor(id/W);
 for(let j=0;j<4;j++){
 if(wall[id]&(1<<j)||[x>=W-1,y>=H-1,x<=0,y<=0][j])continue;
 let n=id+Dir[j];if(!out[n]){out[n]=1;queue.push(n)}
 }
 }};
 flood();
 if(omit){
 for(let a of rooms.filter(a=>a.use==='balcony')){
 let i=locate(a.tag||center(a));if(i>=0&&!out[i]){queue.push(i);out[i]=1}
 }
 flood()
 }
 if(rooms.some(a=>a.use!=='balcony'&&out[locate(a.tag||center(a))]))return null;
 const edges=new Map(),key=p=>p.x+'|'+p.y;
 let start=null,bad=false;
 for(let i=0;i<out.length;i++)if(!out[i]){
 let x=i%W,y=Math.floor(i/W),p=[pt(xs[x+1],ys[y]),pt(xs[x+1],ys[y+1]),pt(xs[x],ys[y+1]),pt(xs[x],ys[y])];
 for(let j=0;j<4;j++)if(out[i+Dir[j]]){
 if(edges.has(key(p[j])))bad=true;
 edges.set(key(p[j]),p[(j+1)%4]);start=p[j]
 }
 }
 if(!start||bad)return null;
 let path=[],p=start;
 while(edges.has(key(p))){path.push(p);let t=edges.get(key(p));edges.delete(key(p));p=t}
 if(edges.size||key(start)!==key(p))return null;
 let poly=path.filter((p,i,ps)=>cross(minus(p,ps[(i+ps.length-1)%ps.length]),minus(ps[(i+1)%ps.length],p))!==0);
 if(poly.length>500||!goodPoly(poly)||centroid(poly).area<d.width*d.height*.024)return null;
 return poly
}
function outlinesUI(){
 let shapes=[wallOutline(plan)],hasBalcony=plan.items.some(a=>a.use==='balcony'&&a.kind==='room');
 if(hasBalcony)shapes.push(wallOutline(plan,true));
 if(!shapes.some(Boolean))return '';
 let cards=shapes.map((ps,i)=>{
 if(!ps)return '';
 let z=centroid(ps),s=plan.width/100;
 if(i&&shapes[0]&&Math.abs(centroid(shapes[0]).area-z.area)<.5)return '';
 return `<button class="choice" data-act="outline-${i}"><svg viewBox="0 0 ${plan.width} ${plan.height}" style="width:68px;height:65px;flex:none">${plan.items.filter(a=>a.kind==='wall').map(a=>line(...ends(a),'#a3aca1',a.t||1)).join('')}${poly(ps,'#28756524','#14645b',s*2)}${circ(z.O,4*s,'#ad4926')}</svg><span><b>${i?'不计阳台':hasBalcony?'保留各闭合区域':'沿墙轴线取界'} · ${areaTxt(plan,z.area)}</b><small>${ps.length} 角　中心 (${round(z.O.x)}, ${round(z.O.y)}) px　点击采用</small></span></button>`
 }).join('');
 return '<div class="gap"><h3>根据墙网推算</h3><p>以墙轴线为界，用门窗补齐缺口。斜墙转角和断线需重点复核，凹角和开敞外廊请检查。面积只用于比较取法。</p>'+cards+'</div>'
}
