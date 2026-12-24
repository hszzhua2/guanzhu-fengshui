const getHit=()=>info.scores[ruleIdx]?.problems[hitIdx]||info.scores[ruleIdx]?.first;
function formed(kind,p,q){
 let a={id:uid(),kind},P=plan.ppm||Math.min(plan.width,plan.height)/12;
 if(linekind(kind))Object.assign(a,{x1:p.x,y1:p.y,x2:q.x,y2:q.y,t:Math.max(.6,P*({road:6,water:7,mirror:.045,wall:.15,beam:.22,screen:.08}[kind]||.11))});
 else Object.assign(a,{x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),w:Math.abs(q.x-p.x),h:Math.abs(q.y-p.y)});
 if(kind==='room')a.use='other';if(kind==='building')a.height=30;if(kind==='hill')a.height=12;
 return a
}
function validItem(a){return linekind(a.kind)?distance(...ends(a))>.45&&a.t>0:a.w>.45&&a.h>.45}
function shiftBy(a,x,y){
 if(linekind(a.kind)){a.x1+=x;a.x2+=x;a.y1+=y;a.y2+=y}
 else {a.x+=x;a.y+=y;if(a.tag)a.tag=plus(a.tag,pt(x,y));if(a.poly)a.poly=a.poly.map(p=>pt(p.x+x,p.y+y))}
 return a
}
function zoom(m,p=pt(cam.x,cam.y)){
 let z=clamp(cam.z*m,.38,16),f=cam.z/z;
 cam={...plus(p,minus(cam,p),f),z};render()
}
const rawPoint=e=>{let p=paper.getBoundingClientRect();return pt(cam.x+(e.clientX-p.x-p.width/2)/kScale,cam.y+(e.clientY-p.y-p.height/2)/kScale)};
function snapPoint(p,first,free){
 let q=pt(round(clamp(p.x,0,plan.width),2),round(clamp(p.y,0,plan.height),2));
 if(!vis.snap||free||['north','measure','scale','pivot'].includes(tool))return q;
 if(first){if(Math.abs(q.x-first.x)*kScale<6)q.x=first.x;if(Math.abs(q.y-first.y)*kScale<6)q.y=first.y}
 let best=7/kScale;
 for(let a of plan.items)if(a.id!==moving?.id&&linekind(a.kind)){
 for(let b of ends(a)){let r=distance(q,b);if(r<best){best=r;q=b}}
 }
 return q
}
function finishBounds(){
 let ps=points.slice();
 if(!goodPoly(ps))return toast('至少取三个不共线的顶点，边线不能自交。');
 tool='select';points=[];art='';modify(()=>{plan.boundary=ps;plan.scope=null;plan.pivot=null;plan.boundaryAuto=false});toast('已按面积重心立极')
}
function setScale(lengthPx){
 const val=Number($('distNum').value),v=lengthPx?lengthPx/val:val;
 if(!Number.isFinite(v)||val<=0||v<.005||v>100000)return alert('请检查标定值。');
 closeBox();modify(()=>{plan.ppm=v});toast('已按 '+round(v,3)+' 像素 / 米换算')
}
function place(p){
 if(tool==='pivot'){tool='select';modify(()=>{plan.scope=null;plan.pivot=p});return}
 if(tool==='bounds'){
 if(points.length>2&&distance(p,points[0])*kScale<9)return finishBounds();
 if(points.length>=500)return toast('最多 500 个户界顶点。');if(!points.length||distance(points.at(-1),p)*kScale>2)points.push(p);render();bars();return
 }
 if(!points.length){points=[p];mouse=p;art='';bars();render();return}
 let start=points[0],L=distance(start,p),k=tool;if(L*kScale<3)return;
 if(NAMES[k]){
 let a=formed(k,start,p);if(!validItem(a))return toast('请拉开两个点。');
 if(plan.items.length>=600)return toast('图元数量已达 600 个。');
 tool='select';points=[];selected=a.id;tab='edit';modify(()=>plan.items.push(a));$('panel').scrollTop=0;return
 }
 points=[];tool='select';bars();render();
 if(k==='north'){modify(()=>plan.north=ang(minus(p,start)));toast('已设置真北方向');return}
 if(k==='scale'){
 show('标记实际长度',`<p>两点相距 ${round(L,2)} 像素。请输入图纸注明的实际长度。</p><label class="field">实际长度（米）<input id="distNum" type="number" min=".001" step="any" value="${plan.ppm?round(L/plan.ppm,3):''}" placeholder="如 3600 mm 填 3.6"></label>${btn('applyScale','确定比例','check','primary gap')}`,420);
 $('distNum').focus();$('distNum').onkeydown=e=>{if(e.key==='Enter')setScale(L)};$('pop').querySelector('[data-act=applyScale]').onclick=()=>setScale(L);
 }else{
 let u=1/kScale,alpha=plan.north==null?'':' · '+dgr(ang(minus(p,start))-plan.north);
 art=arrow(start,p,'#195d74',u*2.45)+chipSvg(plus(start,minus(p,start),.5),lenTxt(plan,L)+alpha,12*u,'#195d74');render()
 }
}
let spaceHeld=false;
paper.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.00165),rawPoint(e))},{passive:false});
paper.onpointerdown=e=>{
 if(moving||e.button>1)return;
 let p=rawPoint(e),handle=e.target.closest('[data-handle]'),insert=e.target.closest('[data-insert]'),id=handle||insert?selected:e.target.closest('[data-id]')?.dataset.id;
 let pan=spaceHeld||e.button===1||e.altKey;
 if(!pan&&tool==='select'&&handle&&(e.ctrlKey||e.metaKey)&&active()?.poly){
  e.preventDefault();
  const r=active(),ps=r.poly.filter((p,i)=>i!==+handle.dataset.handle);
  if(!validRoomRing(ps))return toast('删去后边线会相交或不足三个有效顶点。');
  return modify(()=>Object.assign(r,roomShape(ps,r.tag),{auto:false}))
 }
 moving={id,handle:handle?+handle.dataset.handle:null,start:p,cursor:pt(e.clientX,e.clientY),camera:{...cam},pid:e.pointerId,type:pan?'pan':tool!=='select'?'place':id?'edit':'pan',pan,prior:clone(plan)};
 if(insert)moving.insert=+insert.dataset.insert;
 if(moving.type==='edit')selected=id;
 paper.setPointerCapture(e.pointerId);e.preventDefault()
};
paper.onpointermove=e=>{
 let p=rawPoint(e),f=plan.ppm||1;
 $('coor').textContent='X '+round(p.x/f,2)+'　Y '+round(p.y/f,2)+' '+(plan.ppm?'m':'px');
 let m=moving,anchor=m?.handle!=null?polygon(idOf(m.id))[(m.handle+(linekind(active().kind)||active().poly?1:2))%polygon(active()).length]:points.at(-1);
 mouse=snapPoint(p,anchor,e.shiftKey);
 if(!m){if(points.length)render();return}
 if(e.pointerId!==m.pid)return;
 let d=minus(pt(e.clientX,e.clientY),m.cursor);
 if(!m.dragged&&Math.hypot(d.x,d.y)<3.5)return;
 m.dragged=true;
 if(m.type==='pan'){Object.assign(cam,plus(m.camera,d,-1/kScale));render()}
 else if(m.type==='edit'){
 let prev=m.prior.items.find(a=>a.id===m.id),a=clone(prev);
 if(m.insert!=null){
  const ps=polygon(a).slice();
  ps.splice(m.insert+1,0,mouse);
  if(!validRoomRing(ps))return;
  Object.assign(a,roomShape(ps,prev.tag))
 }else if(m.handle===null){
 let ps=polygon(a),xx=ps.map(b=>b.x),yy=ps.map(b=>b.y);
 shiftBy(a,clamp(round(p.x-m.start.x,2),-Math.min(...xx),plan.width-Math.max(...xx)),clamp(round(p.y-m.start.y,2),-Math.min(...yy),plan.height-Math.max(...yy)))
 }else if(linekind(a.kind)){a['x'+(m.handle+1)]=mouse.x;a['y'+(m.handle+1)]=mouse.y}
 else if(a.poly){
  a.poly[m.handle]=mouse;
  if(!validRoomRing(a.poly))return;
  Object.assign(a,roomShape(a.poly,prev.tag))
 }
 else{let q=formed(a.kind,polygon(prev)[(m.handle+2)%4],mouse);Object.assign(a,{x:q.x,y:q.y,w:q.w,h:q.h});delete a.tag}
 if(validItem(a)){m.edited=true;Object.assign(active(),a);if(!a.tag)delete active().tag;trial=null;ruleIdx=-1;info=analyze(plan);render()}
 }else if(m.type==='place'&&points.length)render()
};
paper.onpointerup=e=>{
 let m=moving;if(!m||m.pid!==e.pointerId)return;
 let p=snapPoint(rawPoint(e),points.at(-1),e.shiftKey);moving=null;
 if(m.type==='edit'){
 if(m.edited){stamp(m.prior);if(active())active().auto=false;feedback5.record('drag')}
 pick(m.id,!m.dragged||!phone())
 }else if(m.type==='place'){
 if(m.dragged&&!points.length&&!['bounds','pivot'].includes(tool))points=[snapPoint(m.start,null,e.shiftKey)];
 place(p)
 }else if(!m.dragged&&!m.pan){if(tab==='edit')tab='eval';pick(null,false)}
};
paper.onpointercancel=()=>{if(moving){plan=moving.prior;moving=null;update()}};
$('model').addEventListener('planpick',e=>{if(e.detail&&idOf(e.detail.id))pick(e.detail.id)});
function focusIssue(i,next=false){
 if(!info.scores[i]?.first)return;
 hitIdx=next?(i===ruleIdx?hitIdx+1:1)%info.scores[i].problems.length:i===ruleIdx?hitIdx:0;
 ruleIdx=i;view='plan';selected=null;trial=null;tool='select';points=[];art='';vis.items=true;vis.lines=true;
 let h=getHit(),mid=plus(h.path[0],minus(h.path[1],h.path[0]),.5);
 if(cam.z>1.15)Object.assign(cam,mid);
 tab='eval';page();update()
}
function tryBed(){
 let h=getHit(),b=h&&idOf(h.b);
 if(!b||b.kind!=='bed')return;
 if(info.auto||plan.boundaryAuto)return toast('请先核对图元与户界，再试摆。');if(b.fixed)return toast('此床已锁定。请在图元属性中确认是否可移动。');
 let inside=plan.items.filter(r=>r.kind==='room'&&r.use==='bedroom'&&!r.auto&&roomFits(r,b)).sort((a,b)=>roomArea(a)-roomArea(b))[0];
 let region=inside?polygon(inside):[];
 if(!region.length)return toast('请先确认一间完整包含床架的卧室。');
 let dir=[pt(1,0),pt(-1,0),pt(0,1),pt(0,-1)],P=plan.ppm||Math.min(plan.width,plan.height)/12;
 let targets=plan.items.filter(a=>a!==b&&(furnishing(a.kind)||['wall','screen','door','entry','window'].includes(a.kind)));
 let failures=r=>r.scores.flatMap(s=>s.problems.filter(p=>p.b===b.id).map(p=>s.name+p.a)),old=failures(info);
 let best=null,step=Math.max(.05*P,Math.max(plan.width,plan.height)/350);
 for(let n=1;n<=80&&!best;n++)for(let v of dir){
 let a=shiftBy(clone(b),round(n*step*v.x,2),round(n*step*v.y,2)),box={...a,x:a.x-.025*P,y:a.y-.025*P,w:a.w+.05*P,h:a.h+.05*P};
 if(!polygon(box).every(p=>inPoly(p,region)))continue;
 // For axis-parallel translations the swept footprint is a rectangle.
 let x=Math.min(b.x,box.x),y=Math.min(b.y,box.y);
 box={...box,x,y,w:Math.max(b.x+b.w,box.x+box.w)-x,h:Math.max(b.y+b.h,box.y+box.h)-y};
 if(inside.poly&&!roomFits(inside,box))continue;
 if(plan.boundary.length&&(!polygon(box).every(p=>inPoly(p,plan.boundary))||pairs(plan.boundary).some(([l,r])=>beamHit({x1:l.x,x2:r.x,y1:l.y,y2:r.y,t:.01},box))))continue;
 if(targets.some(t=>linekind(t.kind)?beamHit(t,box):overlap([box.x,box.x+box.w],[t.x,t.x+t.w])>0&&overlap([box.y,box.y+box.h],[t.y,t.y+t.h])>0))continue;
 let r=analyze({...plan,items:plan.items.map(o=>o===b?a:o)}),probs=failures(r);
 if(probs.includes(info.scores[ruleIdx].name+h.a)||probs.some(k=>!old.includes(k))||best&&best.count<=probs.length)continue;
 best={a,count:probs.length,score:r.score,text:'图'+(v.x>0?'右':v.x<0?'左':v.y>0?'下':'上')+'移 '+lenTxt(plan,n*step)}
 }
 if(!best)return toast('当前范围内未找到合适的直移方案，可调整房界或手动试摆。');
 trial=best;view='plan';page();bars();render()
}

function loadGeoProject(raw){
 let x=JSON.parse(raw);
 function check(v){if(!v)throw Error('工程内容不完整，或超出本工作台可用范围。请选用导出的 JSON 工程。')}
 const num=(v,max=1000000)=>Number.isFinite(v)&&Math.abs(v)<=max,pair=a=>{check(num(a.x)&&num(a.y));return pt(a.x,a.y)},str=(v,l)=>String(v||'').slice(0,l);
 let read=d=>{
 check(d&&num(d.width,20000)&&num(d.height,20000)&&d.width>0&&d.height>0&&Array.isArray(d.items)&&d.items.length<=600&&Array.isArray(d.boundary)&&d.boundary.length<=500);
 let ids=new Set(),r={name:str(d.name,110),source:str(d.source,180),warning:str(d.warning,1000),width:d.width,height:d.height,boundary:d.boundary.map(pair),pivot:d.pivot?pair(d.pivot):null,north:d.north==null?null:norm(d.north),ppm:d.ppm??null,cut:!!d.cut};
 check((d.north==null||num(d.north))&&(d.ppm==null||num(d.ppm)&&d.ppm>0)&&(!d.boundary.length||goodPoly(r.boundary)));
 for(let k of ['floorHeight','obFloor','altitude','clearance'])if(d[k]!=null){check(num(d[k],10000)&&d[k]>0);r[k]=d[k]}
 for(let k of ['engine','sample','scope','mainId','mainUse','kitchenId','front','mainDoorId','kitchenDoorId'])if(d[k])r[k]=str(d[k],80);
 for(let k of ['mainAtCenter','cookStove','boundaryAuto','calibrated','fromWalls'])r[k]=!!d[k];
 if(d.audit6)r.audit6=auditRead6(d.audit6);if(d.param7)r.param7=readBuild7(d.param7);
 r.items=d.items.map(a=>{
 check(typeof a.id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(a.id)&&!ids.has(a.id)&&Object.hasOwn(NAMES,a.kind)&&typeof a.kind==='string');ids.add(a.id);
 let b={id:a.id,kind:a.kind};if(a.label)b.label=str(a.label,110);if(a.use&&Object.hasOwn(USE,a.use))b.use=a.use;
 if(a.kind==='room'&&a.poly!=null){
  check(Array.isArray(a.poly)&&a.poly.length>=3&&a.poly.length<=501);
  const ring=a.poly.map(pair);
  if(!distance(ring[0],ring.at(-1)))ring.pop();
  check(validRoomRing(ring));
  Object.assign(b,roomShape(ring,a.tag?pair(a.tag):null));
 }else for(let k of linekind(a.kind)?['x1','y1','x2','y2','t']:['x','y','w','h']){check(num(a[k]));b[k]=a[k]}
 check(validItem(b));
 if(a.build7&&['wall','door','entry','window'].includes(a.kind))b.build7=readBuild7(a.build7,true);
 if(a.netWall7&&['support','angle','agree'].every(k=>num(a.netWall7[k],180)))b.netWall7={support:clip(a.netWall7.support,0,1),angle:a.netWall7.angle,agree:clip(a.netWall7.agree,0,1)};
 if(a.source6==='wall7')b.source6='wall7';if(a.proposal7)b.proposal7=true;
 if(Object.hasOwn(USE,a.guess)&&num(a.vote,100)&&a.vote>=60){b.guess=a.guess;b.vote=a.vote}
 if(a.fromNet&&Object.hasOwn(USE,a.guess)&&num(a.vote,100)&&a.vote>=0){b.fromNet=true;b.guess=a.guess;b.vote=a.vote}if(a.fromSymbol&&Object.hasOwn(USE,a.guess)){b.fromSymbol=true;b.guess=a.guess}if(a.namedFace6)b.namedFace6=true;if(a.fromText6&&Object.hasOwn(USE,a.guess)){b.guess=a.guess;b.vote=a.vote;b.fromText6=true}if(a.reviewOnly)b.reviewOnly=true;if(a.fixed)b.fixed=true;if(a.auto)b.auto=true;if(typeof a.exterior==='boolean')b.exterior=a.exterior;if(a.arc)b.arc=true;if(a.sliding)b.sliding=true;if(num(a.confidence,1))b.confidence=a.confidence;if(a.tag&&!b.poly)b.tag=pair(a.tag);if(a.flip!=null)b.flip=!!a.flip;
 if(num(a.height)&&a.height>0)b.height=a.height;if(num(a.rot))b.rot=norm(a.rot);
 return b
 });
 return r
 };
 check(x.format==='geom1'&&(!x.image||typeof x.image==='string'&&/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/]+=*$/.test(x.image)));
 let d=read(x.plan),b=x.ref?read(x.ref):null;sourceFile=null;
 init(d,x.image||'',b);toast('已载入工程及原案')
}
window.loadGeoProject=loadGeoProject;
function geoList(){
 show('图元清单 · '+plan.items.length,`<div class="row wrap"><input class="flex" id="query" placeholder="搜索名称、用途或类型"><label class="sub"><input id="autoOnly" type="checkbox">仅看待核对</label></div>
 <p>选择一行在图上定位。属性中可以改名、调整几何尺寸、确认类型或删除误检。</p>
 ${info.auto?btn('acceptAll','已逐项核实，确认全部候选','check','edge wide'):''}
 <div id="results" class="gap"></div>`);
 const refresh=()=>{
 let text=$('query').value.trim().toLowerCase();
 let rows=plan.items.map((a,i)=>({a,i:i+1})).filter(({a})=>(!$('autoOnly').checked||a.auto)&&[typ(a),NAMES[a.kind],mapping(a),USE[a.use]].join(' ').toLowerCase().includes(text));
 $('results').innerHTML=rows.map(({a,i})=>`<button class="choice" data-select="${a.id}">${icon(a.kind)}<span class="flex"><b>${i}　${esc(typ(a))}</b><small>${NAMES[a.kind]} · ${mapping(a)}</small></span>${chip(a.auto?'待核对':'已标注',!!a.auto)}</button>`).join('')||'<div class="empty">没有匹配图元</div>'
 };$('query').oninput=$('autoOnly').onchange=refresh;refresh()
}
function config(k){
 let m=k==='scale';
 if(k==='bounds'){
 let g=domain({...plan,scope:null});
 return show('户界与立极',`<h3>沿主体轮廓描出闭合多边形</h3><p>先决定阳台、外廊等是否计入，再依次点击轮廓各转角。点回起点或按“闭合”。凹形可以保留。自动户界按闭合墙网推算，墙网不完整时使用外接框。</p>
 ${g?row('全户面积',areaTxt(plan,g.area))+row('立极点 X / Y',round(g.O.x)+' / '+round(g.O.y)+' px'):''}
 <div class="row wrap gap">${btn('draw-bounds','描绘户界','edit','primary')}${g?btn('draw-pivot','自选立极点','target','edge')+btn('resetPivot','恢复面积重心','','edge')+btn('scope','切换范围','','edge'):''}
 ${plan.boundaryAuto?btn('acceptBounds','确认当前边界','check','edge'):''}</div>${outlinesUI()}`)
 }
 show(m?'比例标定':'真北标定',`<h3>${m?'按已知尺寸换算':'从纸面上方向右顺时针读数'}</h3>
 <p>${m?'依次点选一条尺寸线的两个端点，再输入实际长度。也可直接填写图像比例。扫描和缩放可能改变原始比例。':'沿图纸的真北箭头从尾到头点两次。若真北朝上填 0°，朝右填 90°，向左偏 15° 填 345°。磁北或地理北未知时，请先核对图例。'}</p>
 ${btn('draw-'+k,m?'在图上选择两点':'在图上指定真北',m?'ruler':'compass','primary wide')}
 <div class="sep"></div><label class="field">${m?'每米像素数 px/m':'真北角度 °'}<input id="distNum" type="number" step="any" value="${m?(plan.ppm?round(plan.ppm,6):''):plan.north==null?'':round(plan.north,5)}"></label>
 <div class="row gap">${btn('apply-'+k,'保存','check','primary')}${btn('clear-'+k,'标为未知','','edge')}</div>`,456)
}
function scopeDialog(){
 let opt=plan.items.filter(a=>a.kind==='room');
 show('切换立极范围',`<p>全户和各房间分别计算中心。房间视图依然可以量取室外点的方向。形势检查始终按整张图进行。</p>
 ${btn('scope-all','全户 · '+(plan.pivot?'自选立极点':'面积重心'),'home','choice')}
 ${opt.map((r,i)=>btn('scope-item-'+r.id,'<span><b>'+esc(typ(r))+' · '+(i+1)+'</b><small>'+areaTxt(plan,roomArea(r))+'</small></span>','room','choice','按此房间立极')).join('')}`)
}
function layersDialog(){
 show('图层与辅助',Object.entries({foundation:'原始底图',items:'识别与绘制图元',labels:'文字标注',lines:'立极与分析辅助线',base:'紫色虚线叠加原案',snap:'绘制时吸附端点及水平垂直方向'}).filter(([k])=>k!=='foundation'||underlay).map(([k,v])=>`<label class="lineItem">${v}<input type="checkbox" data-vis="${k}" ${ck(vis[k])}></label>`).join('')+(underlay?`<div class="lineItem"><span>底图不透明度</span><input type="range" min="0" max="1" step=".05" data-vis="opacity" value="${vis.opacity}"></div>`:'')+'<p>图层选项适用于二维视图。按住 Shift 可暂时关闭吸附，按住空格拖动可平移。</p>',430)
}
function projects(){
 const choice=(id,t,d,i)=>btn(id,'<span><b>'+t+'</b><small>'+d+'</small></span>',i,'choice',t);
 show('图纸与教学样例',`${choice('atlas','住宅户型图库 · 1000 户','按标注检索，分别查看原图提取与参考模型。','grid')}${choice('lab','九户实测 · 从开间到四房','比较自动提取、对图标绘和修改建议。','compare')}${choice('new','导入自己的图纸','平面图图片、PDF、DXF 或已有工作台工程。','up')}
 ${choice('imgdemo','1202 室 · 原图识别练习','从纯图片开始。图上方标注线长 10 m，教学设定真北 345°，户界不计南侧阳台。','plan')}
 ${choice('proj-room','1202 室 · 已标注','按第四篇改绘，户界不含阳台。调整床位并复算。','bed')}
 ${choice('proj-site','滨河地块 · 外局','以 1 号楼为参照，检查来路、围合、水系转折与前楼遮挡。','building')}
 ${choice('proj-blank','空白画布','从手绘轮廓开始，自定义比例及北向。','edit')}
 <div class="warning">内容保存在当前页面。切换图纸或关闭前可先导出 JSON 工程。${btn('saveproj','保存工程','download','bare')}</div>`)
}
function guide(){
 show('从图纸到修改方案',`<h3>01　导入与定标</h3><p>导入清晰住宅平面图或从剪贴板粘贴，系统在当前浏览器本地处理。照片需拍到纸面或图纸，支持四角校正。单张室内实景无法恢复完整户型。多户总图请先聚焦一户。尽量使用墙线清晰、横平竖直的浅底原图。</p>
 <h3>02　核对户界和空间</h3><p>自动提取的墙线、门窗、家具与房间都需要核对。开敞空间可能合并，房间矩形只是近似。用清单查漏补缺，重描实际户界。选择房间可切换局部立极。</p>
 <h3>03　编辑并查看模型</h3><p>图上点选图元后拖动或输入尺寸。新增墙、窗和门时点两端，床和房间点两个对角。将开口沿墙轴线放置。三维按标注和假设层高生成，支持旋转、剖切和导出。门扇方向和家具细节仅示意。</p>
 <h3>04　查看几何证据</h3><p>点“图上定位”看门宽投影与遮挡。户外请手动画建筑高度、道路来向和相接水段。滨河样例可把观察楼层从 4 层改为 9 层，比较光线能否越过屋面。</p>
 <h3>05　对照传统术语</h3><p>点“方位取法”切换门、主、灶的参照点，九宫看分区，八方看方位角。立极和方位分段会随取点改变。方位读数需确认北向。</p>
 <h3>06　试摆与复算</h3><p>核对无误后“设为原案”。在 1202 室里点击“试移床位”，绿色虚线表示建议位置。应用后查看剩余问题。通过“对照原案”看变动轮廓，导出报告及工程。</p>
 <h3>07　拓扑与多方案比较</h3><p>在评价页打开空间拓扑，点房间看通路，切换视线查看遮挡。进入方案比较，可锁定家具、选择偏好与移距，查看每种候选平面及三维。应用后可撤销。图元库支持从原图学习同款家具和复用尺寸。</p><div class="tip">滚轮缩放，空格加拖动平移，V 选择，Esc 取消，Delete 删除，Ctrl+Z 撤销。导出的 JSON 工程含原图，请妥善保存。</div>
 <div class="row gap">${btn('projects','打开教学样例','box','edge')}${btn('method','查看原典和取法','file','primary')}</div>`)
}

function editAction(action){
 let a=active();if(!a)return;
 if(action==='roomScope'){
 modify(()=>plan.scope=a.id);selected=null;setView('nine');return
 }
 if(action==='clone'&&plan.items.length>=600)return toast('已到 600 个图元上限');
 modify(()=>{
 if(action==='delete'){plan.items=plan.items.filter(r=>r!==a);if(plan.scope===a.id)plan.scope=null;selected=null;tab='eval';return}
 if(action==='clone'){
 let b=shiftBy(clone(a),.03*plan.width,.03*plan.height);b.id=uid();b.auto=false;plan.items.push(b);selected=b.id;return
 }
 a.auto=false;
 if(action==='rotate'){
 let o=center(a),tag=a.tag;delete a.tag;
 if(linekind(a.kind)){
 let [p,q]=ends(a).map(v=>plus(o,normal(minus(v,o))));Object.assign(a,{x1:p.x,y1:p.y,x2:q.x,y2:q.y})
 }else if(a.poly){
  const turn=p=>plus(o,normal(minus(p,o)));
  Object.assign(a,roomShape(a.poly.map(turn),tag&&turn(tag)))
 }else{[a.w,a.h]=[a.h,a.w];a.x=o.x-a.w/2;a.y=o.y-a.h/2;a.rot=norm((a.rot||0)+90)}
 }
 if(action==='reverse'){[a.x1,a.x2]=[a.x2,a.x1];[a.y1,a.y2]=[a.y2,a.y1]}
 if(action==='flip'){
 if(a.flip==null&&info.g)a.flip=!(dot(normal(unit(minus(ends(a)[1],ends(a)[0]))),minus(center(a),info.g.O))<0);
 else a.flip=!a.flip
 }
 });
 if(action==='accept')toast('图元已确认')
}
function handleAction(t){
 if(t==='review8')return review8();
 if(t==='design7')return design7();if(t==='versions7')return design7(true);
 if(t==='studio6')return openStudio6();
 if(t==='proof6')return openStudio6('proof');
 if(t==='feedback5')return openFeedback5();
 if(t==='splitRoom5')return manualSplit5();
 if(t==='adopt5')return feedback5.applyOne(active());
 let [m,k]=t.split('-');
 if(m==='outline'){
 let poly=wallOutline(plan,k==='1');if(!poly)return;
 closeBox();modify(()=>{plan.boundary=poly;plan.pivot=null;plan.scope=null;plan.boundaryAuto=false;plan.fromWalls=true});toast('已重算户界、面积和立极点。');page();return
 }
 if(m==='rerun')return rerunCase(k);
 if(m==='case')return openCase(k,t.split('-')[2]);
 if(m==='case3')return openCase(k,'manual',true);
 if(t==='lab')return sampleLab();
 if(t==='space')return spaceDialog();
 if(t==='solve')return solveDialog();
 if(t==='symbols')return symbolDialog();
 if(t==='capture')return captureSymbol();
 if(t==='atlas')return openArchive();
 if(t==='useGuess'&&active()?.kind==='room'&&active().guess)return modify(()=>{
  const a=active();a.use=a.guess;a.label=USE[a.use];a.auto=true;delete a.guess;delete a.vote;delete a.fromSymbol
 });
 if(m==='view')return setView(k);
 if(m==='add'){vis.items=true;return setTool(k)}
 if(m==='cfg')return config(k);
 if(m==='draw'){closeBox();return setTool(k)}
 if(m==='focus'||m==='cycle')return focusIssue(+k,m==='cycle');
 if(m==='trial'){if(k)focusIssue(+k);return tryBed()}
 if(m==='scope'&&k){
 let id=k==='all'?null:t.slice('scope-item-'.length);closeBox();modify(()=>plan.scope=id);setView(view==='eight'?'eight':'nine');return
 }
 if(m==='proj'){
 if(dirty&&!confirm('将替换当前图纸和未导出的编辑。继续切换？'))return;
 let d=k==='room'?roomSample:k==='site'?siteSample:{name:'新建图纸',source:'手绘 · 1200 × 1200 px',width:1200,height:1200,items:[],boundary:[],ppm:null,north:null,floorHeight:2.9,cut:true};
 init(d);if(k==='blank')setTool('bounds');return
 }
 if(m==='clear'||m==='apply'){
 let v=m==='clear'?null:+$('distNum').value;
 if(m==='apply'&&(!$('distNum').value.trim()||!Number.isFinite(v)))return alert('请填写数值。');
 if(m==='apply'&&k==='scale')return setScale();
 closeBox();modify(()=>{if(k==='north')plan.north=v==null?null:norm(v);else plan.ppm=v});return
 }
 switch(t){
 case 'left':case 'mid':page(t);break;
 case 'resetPivot':closeBox();modify(()=>{plan.pivot=null;plan.scope=null});break;
 case 'acceptBounds':closeBox();modify(()=>plan.boundaryAuto=false);break;
 case 'acceptAll':closeBox();modify(()=>plan.items.forEach(a=>a.auto=false));toast('已确认所有候选图元，请另行核对户界。');break;
 case 'export':exportMenu();break;
 case 'report':previewReport();break;
 case 'glb':saveGLB();break;
 case 'saveproj':saveProject();break;
 case 'method':show('评价依据与原典',methodText,670);break;
 case 'settings':show('分析参数',settings()+'<div class="row gap">'+btn('close','完成','check','primary')+'</div>',450);break;
 case 'projects':projects();break;
 case 'scope':scopeDialog();break;
 case 'layers':layersDialog();break;
 case 'guide':guide();break;
 case 'list':geoList();break;
 case 'close':closeBox();break;
 case 'imgdemo':runExample();break;
 case 'new':$('file').click();break;
 case 'recheck':recheck();break;
 case 'background':vis.foundation=!vis.foundation;update();break;
 case 'see':vis.items=!vis.items;if(!vis.items){vis.foundation=true;selected=null;trial=null;vis.base=false;ruleIdx=-1}update();break;
 case 'measure':setTool('measure');break;
 case 'full':document.body.classList.toggle('full');page();break;
 case 'cut':plan.cut=!plan.cut;update();break;
 case 'reset3d':ensure3().reset();break;
 case 'choose':setTool('select');break;
 case 'finish':finishBounds();break;
 case 'undo':historyGo(true);break;
 case 'redo':historyGo(false);break;
 case 'plus':zoom(1.24);break;
 case 'minus':zoom(1/1.24);break;
 case 'fit':cam={x:plan.width/2,y:plan.height/2,z:1};render();break;
 case 'showPlan':setView('plan');break;
 case 'locate':if(getHit())pick(getHit().b);break;
 case 'baseline':
 if(dirty&&!confirm('用当前布局作为新的对照原案？此前的原案将被替换。'))return;
 ref=clone(plan);dirty=true;vis.base=false;update();toast('已记录当前方案。后续调整将与它比较。');break;
 case 'baselineView':
 vis.base=!vis.base;if(vis.base){view='plan';vis.items=true;toast('紫色虚线表示原案中发生变化的图元。')}update();break;
 case 'backbase':case 'resetDoc':
 selected=null;tool='select';points=[];art='';vis.base=false;modify(()=>{plan=clone(t==='backbase'?ref:initial)});page();break;
 case 'cancelTrial':trial=null;bars();render();break;
 case 'adopt':if(trial){let b=trial.a;modify(()=>Object.assign(idOf(b.id),b,{auto:false}));vis.base=true;tab='eval';update(false);toast('已应用床位。紫色虚线为原案，请复核剩余问题。')}break;
 case 'rotate':case 'reverse':case 'flip':case 'roomScope':case 'accept':case 'delete':case 'clone':editAction(t);break;
 }
}
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-act],[data-tab],[data-select],.rule[data-index]');if(!el)return;
 let d=el.dataset;
 if(d.act)return handleAction(d.act);
 if(d.tab){if(d.tab==='eval'&&view!=='plan'&&view!=='3d')setView('plan');return setTab(d.tab)}
 if(d.select){closeBox();document.body.classList.remove('full');vis.items=true;let item=idOf(d.select);if(item&&cam.z>1.1)Object.assign(cam,center(item));return pick(d.select)}
 if(d.index!=null)focusIssue(+d.index)
});
document.addEventListener('change',e=>{
 const input=e.target,k=input.dataset.field,l=input.dataset.vis;
 if(input.id==='device5'&&active()?.kind==='object'&&input.value){
   return modify(()=>{let a=active();a.label=input.value;a.fixed=!/椅/.test(a.label);a.auto=false;delete a.review5;delete a.reviewOnly})
 }
 if(l){vis[l]=input.type==='checkbox'?input.checked:+input.value;bars();render();return}
 if(!k)return;
 let v=input.type==='checkbox'?input.checked:input.type==='number'?+input.value:input.value;
 let bad=t=>{alert(t);if(box.open)handleAction('settings');update()};
 if(k==='uses')return modify(()=>{let def=['living','bedroom'].includes(v);plan.mainDoorId=null;plan.mainId=def?null:v;plan.mainUse=def?v:'bedroom'});
 if(k.startsWith('d.')){
 let f=k.slice(2);
 if(typeof v==='number'){
 let [lo,hi]=({floorHeight:[1.3,30],altitude:[.1,89.9],obFloor:[1,400],clearance:[.01,15]})[f]||[0,1e6];
 if(!Number.isFinite(v)||v<lo||v>hi||f==='obFloor'&&!Number.isInteger(v))return bad('请输入 '+lo+' 至 '+hi+' 的有效数值，楼层为整数。')
 }
 if(f==='floorHeight'&&plan.param7&&checkBuild7({...plan,floorHeight:v}))return bad('请在三维方案中一并调整层高、窗台和门窗顶高。');
 return modify(()=>{plan[f]=v})
 }
 let a=active();if(!a)return;
 let b=clone(a);
 if(typeof v==='number'){
 if(k!=='height')v*=plan.ppm||1;
 if(!Number.isFinite(v)||Math.abs(v)>1000000||!input.value&&k!=='height'||k==='height'&&v<0)return bad('请核实尺寸范围。');
 delete b.tag
 }
 if(k==='kind'&&v!==a.kind){
 if(b.label===NAMES[b.kind]||Object.values(USE).includes(b.label)||b.auto)b.label='';
 delete b.use;delete b.flip;delete b.height;delete b.poly;delete b.tag;
 if(v==='room')b.use='other';if(v==='building')b.height=30
 }
 if(k==='use'||k==='kind'){delete b.guess;delete b.vote;delete b.fromSymbol}
 if(k==='use'&&(!b.label||Object.values(USE).includes(b.label)||b.auto))b.label=USE[v];
 b[k]=v;b.auto=false;delete b.review5;delete b.reviewOnly;if(!validItem(b))return bad('长度、宽度或线段厚度须大于零。');
 if(b.poly&&['x','y','w','h'].includes(k)){
  const resize=p=>pt(b.x+(p.x-a.x)*b.w/a.w,b.y+(p.y-a.y)*b.h/a.h),ring=b.poly.map(resize);
  if(!validRoomRing(ring))return bad('调整后的房间边界过小或相交。');
  Object.assign(b,roomShape(ring,a.tag&&resize(a.tag)));
 }
 modify(()=>{plan.items[plan.items.indexOf(a)]=b;if(b.kind!=='room'&&b.id===plan.scope)plan.scope=null})
});
window.addEventListener('keydown',e=>{
 if(box.open||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();spaceHeld=true}
 if(moving)return;
 if(e.key==='Escape'){if(document.body.classList.contains('full'))document.body.classList.remove('full');else setTool('select');return}
 if(e.key==='Enter'&&tool==='bounds')return finishBounds();
 if(e.key==='Enter'&&e.target.matches('.rule[data-index]'))return focusIssue(+e.target.dataset.index);
 if(e.ctrlKey||e.metaKey){
 let z=e.key.toLowerCase();
 if(z==='z'||z==='y'){e.preventDefault();historyGo(z==='z'&&!e.shiftKey)}
 if(z==='s'){e.preventDefault();saveProject()}
 return
 }
 if(e.key.toLowerCase()==='v')setTool('select');
 if(e.key==='Delete'&&active())editAction('delete')
});
window.addEventListener('keyup',e=>{if(e.code==='Space')spaceHeld=false});
window.addEventListener('blur',()=>spaceHeld=false);
init(roomSample);
new ResizeObserver(()=>{if(plan)render()}).observe($('workspace'));goLab();archiveSetup();if(location.hash==='#proof6')openStudio6('proof');
if(/^#design7(-[DF])?$/.test(location.hash)){
 const k=location.hash.split('-')[1];if(k)init(clone(labData.cases[k].manual));
 design7(true)
}

