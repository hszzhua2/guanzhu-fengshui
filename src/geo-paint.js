function cadArt(c,d){
c.fillStyle='#fff';c.fillRect(0,0,d.width,d.height);
let list=d.items;
function ln(a,b,e,f,k=1.6,color='#41433f'){c.beginPath();c.moveTo(a,b);c.lineTo(e,f);c.lineWidth=k;c.strokeStyle=color;c.stroke()}
function box(x,y,w,h,col='#f8f8f3'){c.lineWidth=2;c.strokeStyle='#41433f';c.fillStyle=col;c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h)}
function tag(t,x,y,s=20){c.font=s+'px Microsoft YaHei';c.textAlign='center';c.fillStyle='#50544d';c.fillText(t,x,y)}
for(let a of list){
let {kind:k,x1:x,y1:y,x2:X,y2:Y,x:b,y:p,w,h}=a;if(k==='wall')ln(x,y,X,Y,a.t,'#222622');
if(k==='window'||k==='door'&&X-x>150){
 let v=x==X;for(let s of [-5,0,5])ln(x+(v?s:0),y+(v?0:s),X+(v?s:0),Y+(v?0:s),1.4,'#606360');
 for(let t of [0,.5,1]){let u=x+(X-x)*t,z=y+(Y-y)*t;ln(u-(v?7:0),z-(v?0:7),u+(v?7:0),z+(v?0:7),2)}}
else if(k==='entry'||k==='door'){
 let r=Math.hypot(Y-y,X-x);c.strokeStyle='#7d796f';c.lineWidth=1.35;c.beginPath();let u=k==='entry'?1:0,z=a.label==='卫生间门'?-1:1;c.arc(x,y,r,z===1?0:-Math.PI/2,z===1?Math.PI/2:0);c.stroke();ln(x,y,x+(x===X?r:0),y+(x===X?0:z*r),3.1)
}
if(k==='bed'){box(b,p,w,h);let n=w>125?2:1;for(let t=0;t<n;t++)box(b+9+t*(w-16)/n,p+10,(w-20)/n-5,32,'#fff');ln(b,p+56,b+w,p+56);ln(b,p+65,b+w,p+65)}
if(k==='object'||k==='desk')box(b,p,w,h);
if(k==='stove'){box(b,p,w,h);for(let t of [.27,.73]){c.beginPath();c.arc(b+w/2,p+h*t,14,0,7);c.stroke()}}
if(k==='table'){box(b,p,w,h);if(a.label==='餐桌')for(let f of [.26,.74])for(let t of [-1,1]){let y=t===1?p+h+3:p-34;box(b+w*f-17,y,34,31)}}
if(k==='sofa'){box(b,p,w,h);for(let t=0;t<3;t++)box(b+3,p+13+(h-26)/3*t,w-24,(h-26)/3)}
}
for(let [q,x,y]of [['玄关',191,294],['客厅',287,1018],['主卧',1015,966],['次卧',1046,291],['厨房',427,305],['卫生间',742,299],['餐厅',259,468],['阳台',378,1202]])tag(q,x,y,21);
ln(100,54,1100,54);for(let i of [100,1100]){ln(i,40,i,79);ln(i-8,62,i+8,46,3)}tag('10000',600,44);
}
