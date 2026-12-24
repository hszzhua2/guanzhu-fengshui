// Match nearly rectilinear polygon sides to verified parallel wall axes.
// A free partition, arc, diagonal or unsupported notch is left intact.
function refineRooms8(d){
 if(d.engine!=='cn')return 0;
 const walls=d.items.filter(a=>!a.off&&['wall','door','window','entry'].includes(a.kind));
 const dp=Math.min(d.width,d.height)/96;
 let count=0;
 for(let r of d.items.filter(a=>a.auto&&!a.fixed&&a.kind==='room'&&a.fromNet&&a.poly)){
  const P=r.poly,Q=P.map(p=>({...p})),n=P.length;

  for(let i=0;i<n;i++){
   const j=(i+1)%n,p=P[i],q=P[j],vert=Math.abs(p.y-q.y)>Math.abs(p.x-q.x),[x,y]=vert?['y','x']:['x','y'];
   const L=Math.abs(p[x]-q[x]);
   if(L<4.5*dp||Math.abs(p[y]-q[y])>.14*L)continue;
   let best=null;
   for(let w of walls){
    if(Math.abs(w[y+'1']-w[y+'2'])>.15||w.t<dp*.51)continue;
    const touch=Math.min(Math.max(p[x],q[x]),Math.max(w[x+'1'],w[x+'2']))-Math.max(Math.min(p[x],q[x]),Math.min(w[x+'1'],w[x+'2']));
    const face=w[y+'1'];
    const err=Math.max(Math.abs(p[y]-face),Math.abs(q[y]-face));
    if(touch<.27*L||err>1.35*dp||Math.abs((p[y]+q[y])/2-face)>dp)continue;
    if(!best||touch-err>best.score)best={face,score:touch-err}
   }
   if(best)Q[i][y]=Q[j][y]=best.face
  }
  if(validRoomRing(Q)&&Q.some((q,i)=>distance(q,P[i])>.1)){
   const shape=roomShape(Q,r.tag);
   if(Math.abs(roomArea({...shape,kind:'room'})/roomArea(r)-1)<.13){Object.assign(r,shape);count++}
  }
 }
 return count
}
