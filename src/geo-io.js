/* Local file import. Raster, point, and vector coordinates always share the current canvas. */
(function(){
'use strict';
const target=1450, fileInput=$('file');
function sheet(w,h){
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
 const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return c;
}
async function raster(url,resize=true){
 let img=new Image();img.src=url;
 try{await img.decode()}catch{throw Error('无法读取此图片。请使用 PNG、JPEG、WebP 或 BMP 图纸。')}
 const w=img.naturalWidth,h=img.naturalHeight;
 if(!w||!h||w*h>65000000||Math.max(w,h)>26000)throw Error('图片尺寸无效或过大，请裁切为单户平面图。');
 let s=resize?Math.min(1,target/Math.max(w,h)):1;
 let c=sheet(w*s,h*s),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,0,0,c.width,c.height);
 return {canvas:c,pages:1,pageIndex:1};
}
function rotate(state){
 const s=state.canvas,h=s.height,out=sheet(h,s.width),g=out.getContext('2d');
 g.translate(h,0);g.rotate(Math.PI/2);g.drawImage(s,0,0);
 return {...state,transformed:true,canvas:out,items:state.items?.map(a=>({...a,x1:h-a.y1,y1:a.x1,x2:h-a.y2,y2:a.x2})),texts:state.texts?.map(a=>({...a,x:h-a.y,y:a.x}))};
}
// Solve the projective map from the output unit square back into the four source points.
function straighten(src,q){
 let [A,B,C,F]=q,dist=(p,r)=>Math.hypot(p.x-r.x,p.y-r.y);
 for(let j=0;j<4;j++){
  let p=q[j],r=q[(j+1)%4],s=q[(j+2)%4];
  if(dist(p,r)<20||(r.x-p.x)*(s.y-r.y)-(r.y-p.y)*(s.x-r.x)<100)
   throw Error('四角应按左上、右上、右下、左下顺序围成凸四边形，请重选。');
 }
 let w=(dist(A,B)+dist(C,F))/2,h=(dist(A,F)+dist(B,C))/2,k=Math.min(1,target/Math.max(w,h));
 const out=sheet(w*k,h*k),dst=out.getContext('2d'),data=dst.createImageData(out.width,out.height),rgb=data.data;
 const W=src.width,H=src.height,raw=src.getContext('2d').getImageData(0,0,W,H).data;
 const X=B.x-C.x,Y=B.y-C.y,J=F.x-C.x,K=F.y-C.y,R=A.x-B.x+C.x-F.x,T=A.y-B.y+C.y-F.y;
 const det=X*K-J*Y,g=(R*K-J*T)/det,b=(X*T-R*Y)/det;
 const a0=B.x*(1+g)-A.x,a1=F.x*(1+b)-A.x,c0=B.y*(1+g)-A.y,c1=F.y*(1+b)-A.y;
 for(let j=0,m=0;j<out.height;j++){
  const v=(j+.5)/out.height;
  for(let i=0;i<out.width;i++,m+=4){
   const u=(i+.5)/out.width,d=g*u+b*v+1;
   const x=clamp((a0*u+a1*v+A.x)/d-.5,0,W-1.001),y=clamp((c0*u+c1*v+A.y)/d-.5,0,H-1.001);
   const px=x|0,py=y|0,ix=x-px,iy=y-py,n=(py*W+px)*4;
   for(let c=0;c<3;c++){
    const r=n+c,t=r+W*4;
    rgb[m+c]=(raw[r]*(1-ix)+raw[r+4]*ix)*(1-iy)+(raw[t]*(1-ix)+raw[t+4]*ix)*iy;
   }
   rgb[m+3]=255;
  }
 }
 dst.putImageData(data,0,0);return out;
}
const roomLabels={bedroom:'卧室 主卧 次卧 次卧室 主卧室 卧房 卧一 卧二 儿童房 老人房 主人房 客卧 客房',living:'客厅 客餐厅 起居室 起居厅',dining:'餐厅 餐区',wc:'卫生间 公卫 主卫 次卫 洗手间 卫浴 厕所 卫浴间',balcony:'阳台 生活阳台 景观阳台 露台',study:'书房',entry:'玄关 入户 门厅 入户花园',kitchen:'厨房 厨区 中厨 西厨',other:'储藏室 储物间 衣帽间'};
const vocabulary=new Map(Object.entries(roomLabels).flatMap(([use,list])=>list.split(' ').map(label=>[label,use])));
function readTags(arr){
 const tags=[];
 for(let t of arr||[]){
  const label=String(t.text).replace(/\s/g,'').replace(/[（(]?[A-D0-9一二三四][）)]?$/,'');
  const word=vocabulary.has(label)?label:String(t.text).trim();
  if(!vocabulary.has(word)||!Number.isFinite(t.x+t.y))continue;
  tags.push({x:t.x,y:t.y,label:word,use:vocabulary.get(word)});
  if(tags.length>=150)break;
 }
 return tags;
}
function classify(rooms,tags){
 // A connected living/dining area can contain several text labels. Divide only when
 // each resulting region still contains its label, preserving uncertain regions for review.
 const matched=rooms.map(()=>[]),contains=(a,t)=>t.x>=a.x&&t.x<=a.x+a.w&&t.y>=a.y&&t.y<=a.y+a.h;
 for(const t of tags){
  let candidate=-1,best=Infinity;
  rooms.forEach((r,i)=>{
   if(!contains(r.bounds||r,t))return;
   const score=(contains(r,t)?0:1e6)+Math.hypot(t.x-r.x-r.w/2,t.y-r.y-r.h/2);
   if(score<best){candidate=i;best=score}
  });
  if(candidate>=0&&!matched[candidate].some(a=>Math.hypot(a.x-t.x,a.y-t.y)<15))matched[candidate].push(t);
 }
 function split(rect,labs){
  const {x,y,w,h}=rect;
  if(labs.length>1&&labs.length<7&&labs.every(l=>contains(rect,l))){
   let gap=0,dim,sorted,mid;
   for(const axis of ['x','y']){
    let arr=[...labs].sort((a,b)=>a[axis]-b[axis]);
    for(let j=1;j<arr.length;j++){
     let d=(arr[j][axis]-arr[j-1][axis])/(axis==='x'?w:h);
     if(d>gap){gap=d;dim=axis;sorted=arr;mid=j}
    }
   }
   if(gap>.22){
    const cut=(sorted[mid-1][dim]+sorted[mid][dim])/2;
    const [left,right]=dim==='x'?[{x,y,w:cut-x,h},{x:cut,y,w:x+w-cut,h}]:[{x,y,w,h:cut-y},{x,y:cut,w,h:y+h-cut}];
    return [...split(left,sorted.slice(0,mid)),...split(right,sorted.slice(mid))];
   }
  }
  const tag=labs.length===1?labs[0]:null;
  return [{kind:'room',x,y,w,h,rot:0,use:tag?.use||'other',label:tag?.label||'未分类',tag:tag?{x:tag.x,y:tag.y}:null,confidence:tag ? .7 : .45}];
 }
 return rooms.flatMap((r,i)=>{
  const labs=matched[i];
  if(labs.length<2||!r.bounds)return split(r,labs);
  // An L-shaped connected area can have a smaller, rectangular inner proxy.
  // Recover labels on its extra arms using the space outside the other room proxies.
  const regions=[{box:r,labs:labs.filter(t=>contains(r,t))}];
  for(const t of labs.filter(t=>!contains(r,t))){
   const found=regions.find(a=>contains(a.box,t));
   if(found){found.labs.push(t);continue}
   let {x,y,w,h}=r.bounds,right=x+w,bottom=y+h;
   const obstacles=rooms.concat(regions.slice(1).map(a=>a.box));
   if(obstacles.some(a=>contains(a,t)))continue;
   for(const a of obstacles)if(t.x>=a.x&&t.x<=a.x+a.w){
    if(a.y>t.y)bottom=Math.min(bottom,a.y);
    else y=Math.max(y,a.y+a.h);
   }
   for(const a of obstacles)if(a.y<bottom&&a.y+a.h>y){
    if(a.x>t.x)right=Math.min(right,a.x);
    else if(a.x+a.w<t.x)x=Math.max(x,a.x+a.w);
   }
   if(right-x>15&&bottom-y>15)regions.push({box:{x,y,w:right-x,h:bottom-y},labs:[t]});
  }
  return regions.flatMap(a=>split(a.box,a.labs));
 });
}
function detect(state,threshold,filter=true){
 const {canvas:c,items:vectors=[]}=state,raw=c.getContext('2d').getImageData(0,0,c.width,c.height);
 let names6=[];
 function finalize(d){
  if(!state.prepared){
   let e={...d,width:c.width,height:c.height};
   if(d.engine!=='cn'||state.allCues||state.texts?.length){
    interpret6(e,raw,names6,state);d.audit6=e.audit6;
   }else d.audit6=defaultAudit6()
  }
   if(!state.noMemory&&!vectors.length){let n=feedback5.apply({...d,width:c.width,height:c.height},raw);if(n)d.warning+=' 本地标注匹配 '+n+' 处。'}
   if(!state.prepared&&!vectors.length&&state.correct8!==false){
    let full={...d,width:c.width,height:c.height};
    d.rebuild8=window.improve8(full,raw);d.items=full.items;if(d.rebuild8)d.rebuild8.refined=refineRooms8(full)
   }
   return d
 }
 if(!threshold&&!state.prepared){
  const r=paper5(raw,state,o=>detect(o,0,filter));
  if(r){if(state.allCues)names6=gather6(raw,state.texts,readTags(state.texts));return finalize(r)}
 }
 let res=window.detectPlan(raw,{threshold});
 if(!threshold&&!vectors.length&&!res.walls.length)res=wallRetry6(res,raw);
 const has=k=>vectors.some(a=>a.kind===k),walls=has('wall')?vectors.filter(a=>a.kind==='wall'):res.walls.map(a=>({...a,kind:'wall'}));
 const lines=[...walls,...vectors.filter(a=>a.kind!=='wall')];
 for(const o of res.openings){
  if(o.kind==='window'?has('window'):(has('door')||has('entry')&&o.entry))continue;
  lines.push({...o,kind:o.entry?'entry':o.kind});
 }
 if(!state.prepared)names6=gather6(raw,state.texts,readTags(state.texts));
 let tags=names6.filter(t=>t.confidence>=.58).map(t=>({...t,label:t.text}));
 if(!vectors.length&&walls.length>=4&&window.detectBedHints){
  for(let a of detectBedHints(raw)){
   let dupe=b=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))>.49*Math.min(a.w*a.h,b.w*b.h);
   if(res.objects.some(b=>b.kind!=='object'&&dupe(b)))continue;
   res.objects=res.objects.filter(b=>!dupe(b));res.objects.push(a)
  }
 }
 const rooms=classify(res.rooms,tags),items=[...rooms,...lines,...res.objects].map(a=>({...a,id:uid(),auto:true}));
 if(items.length>600)throw Error('提取结果超过 600 个图元。请用四点校正裁出单户后重新提取，或仅载入底图。');
 let detail='';
 const layout={width:c.width,height:c.height,items};
 if(!vectors.length&&filter&&walls.length>=4){
  const {items:selected,rejected,changed}=cleanPorts(layout,portModel);
  if(rejected||changed){
   detail='按开口特征过滤 '+rejected+' 个候选，重分 '+changed+' 个门窗。可取消“筛选门窗”重跑。';
   items.splice(0,items.length,...selected)
  }
 }
 const found=!vectors.length&&walls.length>=4?detectFurn4(layout,raw,{reviewFixtures:!!state.reviewFixtures}):[];
 const china=!vectors.length&&walls.length>=4&&chinaNet.run(layout,raw,state.branch,found,state.snap);
 if(china){
  if(typeof cnOpenings==='function'&&filter)cnOpenings(layout,raw);
  detail+=' 中国住宅语义分割，问号表示待确认用途。'
 }else{
  layout.rebuild6=wall6(layout,raw,{vectors:!!vectors.length});
  if(!vectors.length&&typeof window.wall7==='function')layout.rebuild6.wall7=window.wall7(layout,raw,{vectors:false,china:false});
  enhanceRooms(layout);
  annotateUses(layout,raw)
 }
 if(items.length>600)throw Error('候选图元较多，请裁到单户。');
 // A strong, local symbol beats a weak room prior. Both remain hypotheses.
 if(!china&&items.some(a=>a.kind==='room'&&a.use==='other')&&items.some(f=>['bed','stove','sofa'].includes(f.kind))){
  const space=buildSpace({...layout,boundary:[]},{quick:true});
  for(let a of items)if(a.kind==='room'&&a.use==='other'){
   let zone=space.nodes.find(n=>n.id===a.id);
   if(zone?.suggest&&zone.items.some(id=>items.some(z=>z.id===id&&['bed','sofa','stove'].includes(z.kind)))&&zone.suggest!==a.guess){
    a.guess=zone.suggest;delete a.vote;a.fromSymbol=true
   }
  }
 }
 let boundary=[];
 if(walls.length>=4&&(has('wall')||res.quality>=.4)){
  const xs=walls.flatMap(a=>[a.x1,a.x2]),ys=walls.flatMap(a=>[a.y1,a.y2]);
  const x=Math.min(...xs),y=Math.min(...ys),r=Math.max(...xs),b=Math.max(...ys);
  if(r-x>20&&b-y>20)boundary=[{x,y},{x:r,y},{x:r,y:b},{x,y:b}];
 }
 if(china&&layout.cnRing)boundary=layout.cnRing;
 let warning=res.warning||'';
 if(lines.some(a=>a.kind==='entry'))warning=warning.replace(/。?未定位明确的入户门，请手动指定/,'');
 return finalize({items,boundary,rebuild6:layout.rebuild6,engine:china?'cn':'general',warning:[warning,detail].filter(Boolean).join('。'),threshold:res.threshold,quality:res.quality});
}

let lastRead=null;
function preview(file,origin,again=false){
 const token=taskId;
 let state=origin,q=[],selecting=false,busyNow=false,flipped=0,warped=false;
 const name=again?plan.name:file.name.replace(/\.[^.]+$/,'').slice(0,80)||'本地图纸';
 const source=again?plan.source:/\.dxf$/i.test(file.name)?'DXF 图纸':/\.pdf$/i.test(file.name)?'PDF 图纸':'本地图片';
 const pages=origin.pages||1;
 show(again?'重新识别底图':'导入图纸',
 '<section id="photof"><div class="spread wrap"><b class="ell" style="max-width:65%">'+esc(name)+'</b>'+
 (pages>1?'<div class="row"><button class="edge" id="filePrev" aria-label="上一页">‹</button><label>第 <input id="filePage" type="number" min="1" max="'+pages+'" style="width:68px" value="'+state.pageIndex+'"> / '+pages+' 页</label><button class="edge" id="fileNext" aria-label="下一页">›</button></div>':'<span class="tiny" id="fileSize"></span>')+
 '</div><div class="gap" style="background:#eef1eb;border:1px solid var(--line);padding:5px;border-radius:7px"><canvas id="preview" style="height:auto;max-height:40dvh;width:auto"></canvas></div>'+
 '<div id="clipBar"><div id="clipHints"></div><div class="row gap"><button class="edge" id="clipBtn">框选单户</button><button class="primary" id="clipApply" hidden>按选框裁切</button><small>多户图纸请先分户</small></div></div>'+
 '<div class="row gap"><button class="edge" id="fileRotate" >顺时针 90°</button><button class="edge" id="fileQuad">四点校正</button><button class="primary" id="fileApply" hidden>应用校正</button><button class="bare" id="fileReset">复原</button>'+
 '<label class="row sub" title="按开口几何特征剔除高疑似误报，保留弧门与斜向开口。若漏检请取消重试。"><input type="checkbox" checked id="filterPorts">筛选门窗</label><label class="row" style="margin-left:auto;font-size:12px">提取阈值 <input type="range" id="fileLevel" min="35" max="235" step="1" value="35" style="width:104px;padding:0"><span id="fileValue">自动</span></label></div>'+
 '<label style="display:flex;align-items:center;gap:12px;font-size:13px;margin-top:8px">分区模式<select id="fileBranch" style="flex:1"><option value="auto">自动 · 匹配住宅图例后启用语义分割</option><option value="china">中国住宅清样图 · 强制尝试语义分割</option><option value="general">通用图纸 · 按墙体和门洞围合</option></select></label>'+
 '<label class="sub" style="display:block;margin-top:6px"><input type="checkbox" id="extra5"> 扩展厨卫候选（可能多报）</label><label class="sub" style="display:block;margin-top:4px"><input type="checkbox" id="fileSnap"> 将预测分区边缘吸附到附近墙线和门窗（标注错位时可试）</label>'+
 '<label class="sub" style="display:block;margin-top:4px"><input type="checkbox" checked id="correct8"> 校正分区和门窗几何</label><label class="sub" style="display:block;margin-top:4px"><input type="checkbox" id="allCues6"> 在标准化清样上也分析房名与尺寸（普通图纸默认启用）</label>'+
 '<div class="tip gap" id="fileHelp" role="status"></div><div class="warning gap" id="fileNote" hidden></div>'+
 '<div class="row gap" style="justify-content:flex-end"><button class="bare" data-act="close">取消</button><button class="edge" id="fileOnly">仅作底图</button><button class="primary" id="fileRun">识别并建模</button></div></section>',780);
 const c=$('preview'),help=$('fileHelp'),note=$('fileNote'),controls=$$('#photof button,#photof input');
 function alertText(t){note.hidden=!t;note.textContent=t||''}
 function lock(v){busyNow=v;controls.forEach(a=>a.disabled=v)}
 function valid(){return taskId===token&&box.open&&c.isConnected}
 const clipper=bindCrop({canvas:c,read:()=>state,set:f=>{state=f;warped=true;clear()},redraw:paint,lock,valid,file,source:again?'':source,alertText});
 function paint(){
  const base=state.canvas;c.width=base.width;c.height=base.height;
  const g=c.getContext('2d');g.drawImage(base,0,0);
  c.classList.toggle('quad',selecting);c.style.cursor=selecting?'crosshair':'default';
  const unit=c.width/(c.getBoundingClientRect().width||480);
  if(q.length){
   g.lineWidth=2*unit;g.strokeStyle='#b75527';g.fillStyle='#d866372f';
   g.beginPath();q.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));
   if(q.length===4){g.closePath();g.fill()}g.stroke();
   g.textAlign='center';g.textBaseline='middle';g.font='bold '+12*unit+'px sans-serif';
   q.forEach((p,i)=>{g.beginPath();g.arc(p.x,p.y,10*unit,0,Math.PI*2);g.fillStyle='#a04721';g.fill();g.fillStyle='white';g.fillText(String(i+1),p.x,p.y)});
  }
  if(pages>1){
   $('filePage').value=state.pageIndex;
   $('fileNext').disabled=state.pageIndex>=pages;$('filePrev').disabled=state.pageIndex<=1;
  }else $('fileSize').textContent=c.width+' × '+c.height+' px';
  $('fileQuad').textContent=selecting?'取消取点':'四点校正';
  $('fileApply').hidden=q.length!==4;
  $('fileRun').disabled=$('fileOnly').disabled=selecting;
  const hint=selecting?(q.length===4?'核对四角后应用校正。再次点击可重新选取。':'依次点选图纸的左上、右上、右下、左下角。下一点选'+['左上','右上','右下','左下'][q.length]+'角。')+
   ' 校正按对边均长估算宽高，原有比例与矢量信息会清除。':
   ((state.items?.length?'优先使用 DXF 图层中的 '+state.items.length+' 条线段。':'请尽量保留单户平面，扶正横竖墙线。')+' 阈值越大，纳入的浅色线条越多。真北需人工标定。');
  help.textContent=hint;clipper.refresh();$('clipBtn').disabled=selecting;
  alertText([state.warning,again?'重新识别会替换现有图元和原案。未旋转或校正时保留已有户界、比例及北向。':''].filter(Boolean).join(' '));
 }
 function clear(){q=[];selecting=false;paint()}
 c.onclick=e=>{
  if(!selecting||busyNow)return;
  if(q.length===4)q=[];
  const r=c.getBoundingClientRect();q.push({x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height});paint();
 };
 $('fileLevel').oninput=e=>$('fileValue').textContent=+e.target.value===35?'自动':e.target.value;
 $('fileRotate').onclick=()=>{state=rotate(state);flipped=(flipped+1)%4;clear()};
 $('fileQuad').onclick=()=>{clipper.cancel();selecting=!selecting;q=[];paint()};
 $('fileReset').onclick=()=>{state=origin;flipped=0;warped=false;clear()};
 $('fileApply').onclick=()=>{
  if(q.length!==4)return;
  try{state={transformed:true,canvas:straighten(state.canvas,q),pages,pageIndex:state.pageIndex,warning:'已按所选区域校正。请对照实际尺寸重新标注比例。'};warped=true;clear()}catch(e){q=[];paint();alertText(e.message)}
 };
 if(pages>1){
  async function turn(i){
   let page=clamp(Math.round(+i||state.pageIndex),1,pages);
   if(busyNow||page===state.pageIndex){$('filePage').value=state.pageIndex;return}
   lock(true);help.textContent='正在读取第 '+page+' 页…';
   let err='';
   try{let next=await window.readPlanFile(file,page,target);if(valid()){state=origin=next;flipped=0;warped=false}}
   catch(e){err=e.message}
   finally{if(valid()){lock(false);clear();if(err)alertText(err)}}
  }
  $('filePage').onchange=e=>turn(e.target.value);
  $('filePage').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};
  $('filePrev').onclick=()=>turn(state.pageIndex-1);$('fileNext').onclick=()=>turn(state.pageIndex+1);
 }
 async function finish(only){
  if(busyNow||selecting||!valid()||!only&&clipper.pending())return;
  if(dirty&&!confirm('当前修改尚未保存。继续将替换图纸和原案，是否继续？'))return;
  lock(true);help.textContent=only?'正在载入底图…':'正在提取墙线、门窗、空间与文字候选…';alertText('');
  try{
   const threshold=+$('fileLevel').value;
   await pause();if(!valid())return;
   await feedback5.ready;if(!valid())return;
   const res=only?{items:[],boundary:[]}:detect({...state,correct8:$('correct8').checked,allCues:$('allCues6').checked,reviewFixtures:$('extra5').checked,branch:$('fileBranch').value,snap:$('fileSnap').checked},threshold===35?0:threshold,$('filterPorts').checked);
   const same=again&&!warped&&!flipped,keep=same&&plan.boundary.length>2;
   const ppm=same?plan.ppm:state.ppm||null;
   const d={name,source:source+(!again&&pages>1?' · 第 '+state.pageIndex+' 页':''),width:c.width,height:c.height,
    items:res.items,rebuild8:res.rebuild8,engine:res.engine,audit6:res.audit6,boundary:keep?clone(plan.boundary):res.boundary,boundaryAuto:keep?!!plan.boundaryAuto:!!res.boundary.length,
    ppm,calibrated:!!ppm,north:same?plan.north:null,floorHeight:again?plan.floorHeight||2.9:2.9,cut:true,
    warning:[state.warning,res.warning].filter(Boolean).join(' '),threshold:res.threshold||0,quality:res.quality||0};
   if(same)for(const key of ['pivot','obFloor','altitude','clearance','mainUse'])if(plan[key]!=null)d[key]=clone(plan[key]);
   if(!keep&&d.boundary.length){
    const outline=wallOutline(d);
    if(outline){d.boundary=outline;d.fromWalls=true}
   }else if(keep)d.fromWalls=plan.fromWalls;
   const url=state.canvas.toDataURL('image/png');
   if(!valid())return;
   init(d,url);sourceFile=file;lastRead={url,state:{...state,pages:1,pageIndex:1}};
   if(only)toast('已载入底图。请先描绘户界并标注比例。');
   else if(!res.items.length)show('未识别出可用图元','<div class="warning">'+esc(d.warning||'线条不清晰，请调整提取阈值。')+'</div><p>已保留原图，可选择“重识别”重新调整，或在底图上手工标绘。</p><button class="primary wide" data-act="close">查看底图</button>');
   else if(d.items.some(a=>a.kind==='wall'||a.kind==='room'))review8();else toast('已提取 '+res.items.length+' 个候选。'+(d.boundaryAuto?'请核对户界取法。':d.warning||'请核对户界及图元。'));
  }catch(e){if(valid()){lock(false);paint();alertText('处理未完成。'+(e.message||'请尝试仅作底图。'))}}
 }
 $('fileRun').onclick=()=>finish(false);$('fileOnly').onclick=()=>finish(true);
 paint();
}

function failure(e){show('无法载入图纸','<div class="warning">'+esc(e?.message||'文件不可读，请检查格式及文件是否完整。')+'</div><button class="edge wide gap" data-act="close">关闭</button>')}
async function read(file){
 if(!file)return;
 const ticket=++taskId;
 closeBox();busy('正在本地读取图纸…');
 try{
  if(!file.size)throw Error('所选文件为空。');
  const name=file.name||'',json=/\.json$/i.test(name),drawing=/\.(pdf|dxf)$/i.test(name)||file.type==='application/pdf';
  const limit=json?48:drawing?110:40;
  if(file.size>limit*1024**2)throw Error('文件过大，请将文件缩小到 '+limit+' MB 以内。');
  if(json){
   const data=await file.text();if(ticket!==taskId)return;
   if(dirty&&!confirm('载入项目将替换当前未保存的修改，是否继续？'))return;
   await window.loadGeoProject(data);lastRead=null;return;
  }
  let state;
  if(drawing)state=await window.readPlanFile(file,1,target);
  else{
   const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer()),sig=Array.from(bytes).map(v=>v.toString(16).padStart(2,'0')).join('');
   if(!/^(89504e470d0a1a0a|ffd8ff|424d|52494646........57454250)/.test(sig))throw Error('支持 PNG、JPEG、WebP、BMP、PDF、ASCII DXF 或 JSON 项目。');
   const url=URL.createObjectURL(file);try{state=await raster(url)}finally{URL.revokeObjectURL(url)}
  }
  if(ticket===taskId)preview(file,state);
 }catch(e){if(ticket===taskId)failure(e)}
 finally{if(ticket===taskId)busy('')}
}
window.read8=read;window.planRasterDetect=detect;window.recheck=async function(){
 if(!underlay){toast('当前项目没有底图。');return}
 const ticket=++taskId;
 busy('正在读取底图…');
 try{
  const state=lastRead?.url===underlay?lastRead.state:await raster(underlay,false);
  if(ticket===taskId)preview(sourceFile,state,true);
 }catch(e){if(ticket===taskId)failure(e)}
 finally{if(ticket===taskId)busy('')}
};
fileInput.addEventListener('change',()=>{const f=fileInput.files[0];fileInput.value='';read(f)});
const dragging=e=>Array.from(e.dataTransfer?.types||[]).includes('Files');
let enters=0;
function clearDrag(){enters=0;$('drag').hidden=true}
window.addEventListener('dragenter',e=>{if(dragging(e)){e.preventDefault();enters++;$('drag').hidden=false}});
window.addEventListener('dragover',e=>{if(dragging(e)){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
window.addEventListener('dragleave',e=>{if(dragging(e)&&(--enters<=0||!e.relatedTarget))clearDrag()});
window.addEventListener('dragend',clearDrag);window.addEventListener('blur',clearDrag);
window.addEventListener('drop',e=>{clearDrag();const file=e.dataTransfer?.files?.[0];if(file){e.preventDefault();read(file)}});
window.addEventListener('paste',e=>{
 if(e.target?.isContentEditable||['INPUT','TEXTAREA'].includes(e.target?.tagName))return;
 const f=Array.from(e.clipboardData?.files||[]).find(a=>/^image\/|^application\/pdf/i.test(a.type)||/\.(dxf|json)$/i.test(a.name));
 if(f){e.preventDefault();read(f)}
});
})();
