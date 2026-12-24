let kScale=1,baseScale=1;
const xy=p=>p.x+','+p.y,coords=p=>p.map(xy).join(' '),poly=(p,fill,col='none',n=1,more='')=>`<polygon points="${coords(p)}" fill="${fill}" stroke="${col}" stroke-width="${n}" ${more}/>`;
const line=(a,b,c,t=1,more='')=>`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c}" stroke-width="${t}" ${more}/>`;
const circ=(p,r,fill,c='none',w=1)=>`<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
const rect=(x,y,w,h,fill,c='none',n=1,R=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${c}" stroke-width="${n}" rx="${R}"/>`;
const textSvg=(p,t,z,col='#29493e',w=500)=>`<text x="${p.x}" y="${p.y}" fill="${col}" font-size="${z}" text-anchor="middle" dominant-baseline="central" font-family="Microsoft YaHei, sans-serif" font-weight="${w}">${esc(t)}</text>`;
function chipSvg(p,txt,z,c='#15554c',f='white'){
 let w=z*([...(txt+'')].reduce((x,t)=>x+(t.charCodeAt(0)>127?1:.6),0)+1.17);
 return rect(p.x-w/2,p.y-.87*z,w,1.74*z,c,'#fff',z*.065,z*.38)+textSvg(p,txt,z,f,600)
}
function arrow(a,b,c,t=3,ds=false){
 let e=unit(minus(b,a)),v=normal(e),end=plus(b,e,-t*4);
 return line(a,b,'#fffdf6',t*1.75)+line(a,end,c,t,ds?'stroke-dasharray="'+t*3+' '+t*2+'"':'')+poly([b,plus(end,v,t*1.8),plus(end,v,-t*1.8)],c)
}
function artwork(d,R,mode,u,print=false){
 const dark='#374c47',rust='#ae4826',green='#10574e',tan='#b58052',blue='#236e8d',list=d.items,g=R.g;
 let s='',labels='',after='',bg=underlay,show=print||vis.items,notes=print||vis.labels,axis=print||vis.lines,frame=mode==='nine'||mode==='eight',site=d.items.some(a=>a.kind==='building');
 const nv='pointer-events="none"',circPt=(p,c)=>circ(p,4*u,c,'#fff',1.4*u);
 let out=`<defs><pattern id="tiles" width="49" height="49" patternUnits="userSpaceOnUse"><path d="M0 49V0H49" stroke="#cddbd5" stroke-width="1" fill="none"/></pattern><pattern id="grain" width="48" height="137" patternUnits="userSpaceOnUse"><path d="M0 137V0H48M0 62H24M24 0V137M24 106H48" stroke="#eadfcb" opacity=".65" stroke-width="1.1" fill="none"/></pattern></defs>`;
 if(g&&(!bg||!vis.foundation))s+=poly(g.poly,site?'#d9e2cc':'#fbf6eb','none',0,nv);
 if(bg&&(vis.foundation||print))s+=`<image x="0" y="0" href="${bg}" width="${d.width}" height="${d.height}" opacity="${show?vis.opacity:1}" ${nv}/>`;
 let order=a=>a.kind==='room'?0:['hill','water','road'].includes(a.kind)?1:a.kind==='wall'?3:linekind(a.kind)?4:2;
 for(let a of show?[...list].sort((a,b)=>order(a)-order(b)):[]){
 let {kind:k,x,y,w,h}=a,col=color[k]||'#948264',t=a.t||8,M=center(a),body='',attr='',alpha=a.auto&&bg?.75:1;
 if(k==='room'){
 let regionUse=a.use==='other'&&a.fromNet?a.guess:a.use,wet=['wc','kitchen','balcony'].includes(regionUse),fc=({bedroom:'#fae9d2',kitchen:'#e6efe8',living:'#f9eddc',balcony:'#e3ece3',wc:'#dbe9e7',dining:'#f9efdf'})[regionUse]||'#f7f3e8';
 const floor=(...args)=>a.poly?poly(a.poly,...args):rect(x,y,w,h,...args);
 body=floor(fc,'#d4d8ca',1.4)+floor(wet?'url(#tiles)':'url(#grain)');if(a.auto||bg)alpha=.46;
 if(!frame&&notes){
 let at=a.poly?roomLabelPoint(a):a.tag||M;
 if(!a.tag&&d.sample==='room'&&roomSample.items.some(r=>r.id===a.id&&r.x===a.x&&r.y===a.y&&r.w===a.w&&r.h===a.h)){
 let p=({living:[340,1007],bedroom:a.x>800?[972,310]:[920,978],kitchen:[410,295],dining:[297,449],entry:[191,315]})[a.use];if(p)at=pt(...p)
 }
 let label=(a.use==='other'&&a.guess&&a.auto)?USE[a.guess]+'？':typ(a),z=Math.min(13*u,Math.max(15,w/(label.length+1)));
 labels+=chipSvg(at,label,z,'#fffefaeb','#244c42')
 }
 }else if(linekind(k)){
 let [A,B]=ends(a),v=unit(minus(B,A)),n=normal(v),L=distance(A,B);
 let bar=(off,width,c,more='')=>line(plus(A,n,off),plus(B,n,off),c,width,more);
 if(k==='wall')body=bar(0,t,dark,'stroke-linecap="square"');
 if(k==='screen'||k==='beam'||k==='mirror')body=bar(0,Math.max(t,3*u),col)+bar(0,1.2*u,'#fffaed','stroke-dasharray="5 4"');
 if(k==='entry'||k==='window'||k==='door'){
 let ms=Math.min(1,Math.max(.25,Math.max(d.width,d.height)/1250));
 body=bar(0,Math.max(t+4*ms,17*ms),'#fffcf4');
 if(k==='window'||a.sliding||L>1.55*(d.ppm||Math.min(d.width,d.height)/12)&&k==='door'){
 body+=bar(-4*ms,2.6*ms,col)+bar(4*ms,2.6*ms,col)+bar(0,1.3*ms,col);
 for(let i=0;i<=3;i++)body+=line(plus(plus(A,v,L*i/3),n,7*ms),plus(plus(A,v,L*i/3),n,-7*ms),col,2*ms)
 }else{
 body+=bar(0,Math.max(1.5*u,2.3*ms),col,'stroke-dasharray="'+6*ms+' '+4*ms+'"');
 if(!bg){let coeff=k==='entry'||a.label==='卫生间门'?-1:1,F=plus(A,n,L*coeff);
 body+=line(A,F,tan,3)+`<path d="M${xy(B)} A${L} ${L} 0 0 ${coeff===1?1:0} ${xy(F)}" stroke="#b69672" fill="none" stroke-width="1.6"/>`}
 }
 if(k==='entry'&&!frame&&notes){
 let dir=bearing(d,a,g),e=dir!=null?vecAt(dir+d.north):(a.flip??(g&&dot(n,minus(M,g.O))<0))?plus(pt(0,0),n,-1):n;
 let reach=!print&&paper.clientWidth<540?24:53;
 labels+=arrow(plus(M,e,(reach-12)*u),plus(M,e,-8*u),rust,2.6*u)+chipSvg(plus(M,e,reach*u),site?'入口':'入户',reach<30?10.4*u:11.8*u,rust)
 }
 }
 if(k==='road'||k==='water'){body=bar(0,t,k==='road'?'#afb7ac':'#a5cfd1',k==='water'?'stroke-linecap="round"':'')+bar(0,2.2*u,'#fff','stroke-dasharray="16 12"')+arrow(plus(A,v,L*.35),plus(A,v,L*.69),col,2*u)}
 body+=bar(0,Math.max(12*u,t),'transparent','pointer-events="stroke"');
 if(selected===a.id&&!print&&axis&&['door','entry','window'].includes(k)){
 let alpha=bearing(d,a,g);if(alpha!=null)after+=arrow(M,plus(M,vecAt(alpha+d.north),48*u),green,2.1*u)
 }
 }else {
 const m=Math.min(w,h),r=Math.min(6,m*.1),f=({bed:'#f7f0df',table:'#dab98e',sofa:'#8daea0',stove:'#ede1ca',desk:'#dcbf95',building:'#ede6d3',hill:'#b0caa1'})[k]||'#ddccaf';
 body=rect(x,y,w,h,f,col,1.7,r);
 if(k==='bed'||k==='sofa'){
 let rot=a.rot||0,odd=rot%180!==0,W=odd?h:w,H=odd?w:h,X=M.x-W/2,Y=M.y-H/2;
 body+=`<g transform="rotate(${rot} ${xy(M)})">`;
 if(k==='bed'){
 body+=rect(X,Y,W,H*.082,'#946d49','none',0,r)+rect(X+W*.04,Y+H*.36,W*.92,H*.61,'#a3bdab','#668e7f',1.5,r)+rect(X+W*.04,Y+H*.76,W*.92,H*.1,'#46796e');
 let n=W/H>.7?2:1;for(let j=0;j<n;j++)body+=rect(X+W*(.06+j*.46),Y+H*.12,W*(n===2?.412:.88),H*.17,'#fffdf7','#c4ae93',1.8,r)
 }else{
 let v=W<H?1:0;for(let j=0;j<3;j++){body+=rect(X+W*(v?.06:.05+j*.3),Y+H*(v?.05+j*.30:.21),W*(v?.76:.294),H*(v?.292:.73),'#c3d5c4',green,1.4,r)}
 }
 body+='</g>'
 }
 if(k==='table'){
 if(w/h>1.6){for(let n of [-.25,.25])for(let b of [-1,1])body+=rect(M.x+n*w-h*.192,M.y+b*h*.713-h*.176,h*.384,h*.352,'#9abaac','#7a9285',1.4,r);body+=rect(M.x-w*.075,y,w*.15,h,'#eddebc')}
 else body+=circ(M,m*.19,'#f3ecdc',tan,2)
 }
 if(k==='stove'){for(let n of [-.215,.215])body+=circ(pt(M.x+(w>=h?w*n:0),M.y+(w<h?h*n:0)),m*.255,'#41524a','#bc9d77',1.5)}
 if(k==='desk')body+=rect(x+w*.29,y+h*.1,w*.42,h*.185,'#617770');
 if(k==='hill')for(let n=0;n<4;n++)body+=rect(x+w*n*.095,y+h*n*.105,w*(1-n*.19),h*(1-n*.21),'#a1c192','#729567',1.6,h*.27);
 if(['building','hill'].includes(k)&&notes)labels+=chipSvg(M,typ(a)+(a.height?' · '+a.height+' m':''),12*u,green)
 }
 s+=`<g data-id="${a.id}" opacity="${alpha}"><title>${esc(typ(a))}</title>${body}</g>`
 }
 s+=`<g pointer-events="none">`+labels;
 if(g&&frame&&d.north!=null){
 let {poly:ps,O,hx,hy,at}=g;let suffix=mode==='nine'?'n':'e';s+=`<clipPath id="scope${suffix}">${poly(ps,'#fff')}</clipPath><g clip-path="url(#scope${suffix})">`;
 let b='',tags='',ids9=[7,0,1,6,-1,2,5,4,3];
 for(let j=0;j<(mode==='nine'?9:8);j++){
 let i=mode==='nine'?ids9[j]:j;
 let pos,ps;
 if(mode==='nine'){let a=(j%3-1)*2*hx/3,k=(Math.floor(j/3)-1)*2*hy/3,xx=hx/3,yy=hy/3;ps=[at(a-xx,k-yy),at(a+xx,k-yy),at(a+xx,k+yy),at(a-xx,k+yy)];pos=at(a*(k?.77:.88),k*(a?.77:.88))}
 else {let f=(a,l)=>plus(O,vecAt(a+d.north),l);ps=[O,f(i*45-22.5,4*(hx+hy)),f(i*45+22.5,4*(hx+hy))];pos=f(i*45,Math.min(hx,hy)*.624)}
 let c=i<0?'#9f7629':['#2b7490','#866444','#368057','#719053','#b34d30','#8f6836','#86626a','#466e65'][i];
 b+=poly(ps,c,green,1.5*u,'fill-opacity=".18"');
 if(i<0)pos=plus(pos,pt(-1,1),14*u);if(i===7&&mode==='nine')pos=plus(pos,pt(0,1),19*u);if(notes)tags+=chipSvg(pos,i<0?'中五':sid[i]+' '+snum[i],11.5*u,c)
 }
 s+=b+'</g>'+poly(ps,'none',green,2*u)+tags;
 if(axis)for(let p of R.points){if(!p.item)continue;let to=center(p.item),v=unit(minus(to,O)),c=({门:rust,主:green,灶:'#845b16'})[p.k];s+=arrow(O,to,c,2.2*u)+chipSvg(plus(to,v,p.k==='主'?32*u:p.k==='门'&&u>2.9?-8*u:18*u),p.k+' '+dgr(p.a),11*u,c)}
 s+=circPt(O,green)
 }else if(g&&axis&&(!show?false:true)){
 s+=poly(g.poly,'none','#327660',d.sample&&!selected?.72*u:1.8*u,'stroke-dasharray="10 8"');
 if(notes&&!site)s+=circPt(g.O,green)+textSvg(plus(g.O,pt(0,1),-14*u),'O',11*u,green,700)
 }
 const outline=(a,c,wide=2.2)=>poly(linekind(a.kind)?panel({...a,t:Math.max(a.t||1,6*u)}):polygon(a),c,c,u*wide,'fill-opacity=".1" stroke-dasharray="'+5*u+' '+3*u+'"');
 if(vis.base&&!print)for(let a of ref.items){let b=idOf(a.id);if(!b||JSON.stringify(a)!==JSON.stringify(b))s+=outline(a,'#716398',1.8)}
 let q=R.scores[ruleIdx],h=q?.problems?.[hitIdx]||q?.first;
 if(h&&axis&&show){
 let item=d.items.find(x=>x.id===h.b),org=d.items.find(x=>x.id===h.a);if(item&&org){
 s+=outline(item,rust)+outline(org,rust);let [a,b]=h.path;
 s+=arrow(a,b,rust,u*2.55,true)+circPt(a,rust)+circPt(b,rust);
 let mid=plus(a,minus(b,a),.5),anchor=plus(mid,pt(mid.x>d.width*.6?-1:1,mid.y>d.height*.66?-.8:.65),65*u);
 let txt=q.name.split(' · ')[0];if(q.name.startsWith('门冲')&&h.amount)txt+=' '+lenTxt(d,h.amount);
 s+=line(mid,anchor,rust,1.2*u)+chipSvg(anchor,txt,12*u,rust)
 }}
 if(selected&&!print&&active()){
 let a=active();s+=outline(a,blue);
 const ring=polygon(a);
 if(a.kind==='room'&&ring.length<500)for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length];
  if(distance(p,q)<34*u)continue;
  const x=(p.x+q.x)/2,y=(p.y+q.y)/2;
  s+=`<rect class="handle" data-insert="${i}" pointer-events="all" x="${x-4*u}" y="${y-4*u}" width="${8*u}" height="${8*u}" transform="rotate(45 ${x} ${y})" fill="${blue}" stroke="white" stroke-width="${u}"><title>拖动菱形，插入一个转角</title></rect>`
 }
 for(let [i,p] of ring.entries())s+=`<circle class="handle" data-handle="${i}" pointer-events="all" cx="${p.x}" cy="${p.y}" r="${5.4*u}" fill="white" stroke="${blue}" stroke-width="${2*u}">${a.poly?'<title>拖动顶点，Ctrl 点击删除</title>':''}</circle>`
 }
 if(trial&&!print)s+=outline(trial.a,'#0c7762',3)+chipSvg(center(trial.a),'试摆',11*u,green);
 if(d.sample==='room'&&!frame&&notes&&!bg&&d.ppm){
 let p=pt(100,53),q=pt(1100,53);s+=line(p,q,'#678177',1.25*u)+chipSvg(pt(600,53),lenTxt(d,1000),11*u,'#eff3ec','#4b665b');
 for(let x of [100,1100])s+=line(pt(x,40),pt(x,83),'#6c857a',1.25*u)
 }
 if(!print&&points.length){
 let ps=points.slice();if(mouse)ps.push(mouse);
 if(tool==='bounds')s+=poly(ps,'#2066581c',green,2*u);
 else if(ps.length>1)s+=linekind(tool)||!NAMES[tool]?line(ps[0],ps[1],blue,2.6*u):poly(polygon(formed(tool,ps[0],ps[1])),'#fcf8e99e',blue,2*u);
 for(let p of ps)s+=circPt(p,blue)
 }
 return out+s+(print?'':art)+'</g>'
}
function ensure3(){if(!mode3D)mode3D=window.plan3D($('model'));return mode3D}
function render(){
 if(view==='3d'){
 let m=ensure3();m.resize();m.draw({...plan,selected});return
 }
 let W=paper.clientWidth,H=paper.clientHeight;if(!W||!H)return;
 baseScale=Math.min((W-34)/plan.width,(H-48)/plan.height);kScale=Math.max(.01,baseScale*cam.z);
 let u=1/kScale,bw=W*u,bh=H*u;
 paper.setAttribute('viewBox',[cam.x-bw/2,cam.y-bh/2,bw,bh].join(' '));
 paper.innerHTML=artwork(plan,info,view,u);
 if($('pct'))$('pct').textContent=Math.round(cam.z*100)+'%';
 $('north').innerHTML=plan.north==null?'<span class="chip warn">北向待定</span>':`<svg viewBox="-35 -35 70 70"><circle r="30" fill="#fffefaee" stroke="#c9d7ca"/><circle r="26" stroke="#799581" stroke-dasharray=".7 3.8" stroke-width="2" fill="none"/><g transform="rotate(${plan.north})"><path d="M0 -14l-5 15 5-2 5 2z" fill="#b4532c"/><path d="M0 15l-5-14 5 2 5-2z" fill="#1a6253"/><text y="-16" text-anchor="middle" font-size="10" font-weight="bold" fill="#a14626">北</text></g></svg>`;
 let l=[.05,.1,.2,.5,1,2,5,10,20,50,100,200,500,1000].filter(t=>t*(plan.ppm||1)*kScale<76).at(-1);
 $('scale').innerHTML=l?`<i style="width:${l*(plan.ppm||1)*kScale}px"></i>${l} ${plan.ppm?'m':'px'}`:'';
}

