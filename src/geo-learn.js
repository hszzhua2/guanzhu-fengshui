// Recognition correction journal. Canvas coordinates always refer to the displayed raster.
// The audit log retains individual operations. Only explicitly reviewed net changes are examples.
const feedback5=(()=>{
 const schema='cn.plan.feedback.5',records=new Map(),drafts=new Map();
 let current=null,db=null,enabled=true,net=null,stored=false,error='',serial=Promise.resolve();
 const clone5=x=>JSON.parse(JSON.stringify(x)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const uid5=()=>Date.now().toString(36)+'-'+uid();
 const get = (s,k)=>new Promise((ok,bad)=>{const q=k?s.get(k):s.getAll();q.onsuccess=()=>ok(q.result);q.onerror=()=>bad(q.error)});
 function tx(name,mutate){
  if(!db)return Promise.resolve(false);
  return new Promise((ok,bad)=>{
   let t=db.transaction(name,'readwrite');mutate(t.objectStore(name));
   t.oncomplete=()=>ok(true);t.onabort=t.onerror=()=>bad(t.error||Error('本地存储不可用'))
  })
 }
 const guard=e=>{error='本地持久化未完成，请先导出。'+(e?.message||'');stored=false};
 async function open(){
  try{
   db=await new Promise((ok,bad)=>{
    let q=indexedDB.open('floorplan-corrections-v5',1);
    q.onupgradeneeded=()=>{for(let k of ['approved','drafts','prefs'])q.result.createObjectStore(k,{keyPath:'id'})};
    q.onsuccess=()=>ok(q.result);q.onerror=()=>bad(q.error)
   });
   let t=db.transaction(['approved','drafts','prefs']);
   let [docs,pending,prefs]=await Promise.all([get(t.objectStore('approved')),get(t.objectStore('drafts')),get(t.objectStore('prefs'))]);
   docs.forEach(r=>records.set(r.id,r));pending.forEach(r=>drafts.set(r.id,r));
   for(let a of prefs){if(a.id==='enabled')enabled=a.value;if(a.id==='model')net=a.value}
   stored=true
  }catch(e){guard(e)}
 }
 const ready=open();
 function queued(f){serial=serial.then(()=>ready).then(f).catch(guard);return serial}
 function save(store,value){return queued(()=>tx(store,s=>s.put(value)))}
 function remove(store,id){return queued(()=>tx(store,s=>s.delete(id)))}
 function shape(a){
  if(linekind(a.kind))return {type:'line',points:[[a.x1,a.y1],[a.x2,a.y2]],thickness:a.t};
  return {type:a.kind==='room'?'polygon':'box',points:polygon(a).map(p=>[p.x,p.y]),bbox:[a.x,a.y,a.w,a.h]}
 }
 function snapshot(d){
  const map={};
  for(const a of d.items){
   const b={id:a.id,kind:a.kind,label:typ(a),auto:!!a.auto,geometry:shape(a)};
   for(const k of ['use','guess','rot','fixed','flip','height','off','arc','sliding'])if(a[k]!=null)b[k]=a[k];
   map['i-'+a.id]=b
  }
  annotationSnapshot6(d,map);
  map.frame={kind:'frame',id:'frame',label:'户界与标定',auto:!!d.boundaryAuto,geometry:{type:'polygon',points:d.boundary.map(p=>[p.x,p.y])},north:d.north??null,ppm:d.ppm??null,pivot:d.pivot||null,floorHeight:d.floorHeight??null};
  return map
 }
 function diff(a,b){
  let list=[];
  for(let k of new Set([...Object.keys(a),...Object.keys(b)])){
   const u=a[k]||null,v=b[k]||null;
   if(equal(u,v))continue;
   let op=!u?'add':!v?'delete':u.auto&&!v.auto&&equal({...u,auto:false},v)?'confirm':'edit';
   list.push({key:k,op,before:u,after:v})
  }
  return list
 }
 function begin(d){
  const base=snapshot(d);
  current={id:uid5(),at:Date.now(),title:String(d.name||'未命名').slice(0,90),width:d.width,height:d.height,base,last:base,events:[],netChanges:[]};
  badge()
 }
 function badge(){
  let b=$('learnCount');if(b){b.textContent=current?.netChanges.length||'';b.hidden=!b.textContent}
 }
 function record(reason='edit'){
  if(!current)return;
  const s=snapshot(plan),delta=diff(current.last,s);if(!delta.length)return;
  current.events.push({at:Date.now(),reason,delta});current.last=s;current.at=Date.now();current.netChanges=diff(current.base,s);badge();
  // Keep only geometry and metadata in auto drafts. Rasters are attached on review.
  const {id,title,at,width,height,events,netChanges}=current;
  const entry={id,title,at,width,height,events:clone5(events),samples:clone5(netChanges)};
  drafts.set(id,entry);save('drafts',entry)
 }
 function inkData(raw){
  let {width:w,height:h,data}=raw,S=new Float64Array((w+1)*(h+1));
  for(let y=0;y<h;y++)for(let x=0,k=0;x<w;x++){
   let i=4*(y*w+x);k+=255-(data[i]+2*data[i+1]+data[i+2])/4;
   S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+k
  }
  return {w,h,S}
 }
 function feature(ink,a){
  const g=a.geometry;
  let [x,y,w,h]=g.bbox||[];
  if(g.type==='line'){
   const [[x1,y1],[x2,y2]]=g.points,t=Math.max(8,Math.hypot(x2-x1,y2-y1)*.36);
   x=Math.min(x1,x2)-t;y=Math.min(y1,y2)-t;w=Math.abs(x1-x2)+2*t;h=Math.abs(y1-y2)+2*t
  }
  if(!(w>0&&h>0))return null;
  let right=Math.min(ink.w,x+w),bottom=Math.min(ink.h,y+h);
  x=Math.max(0,x);y=Math.max(0,y);w=right-x;h=bottom-y;
  if(Math.min(w,h)<12)return null;
  let vec=[];if(!descriptor(ink,x,y,w,h,vec))return null;
  return {aspect:w/h,vec:vec.map(n=>round(n,5)),w,h}
 }
 function trainSet(){
  // Latest review of a session supersedes its older version. Merge by original position on the same drawing.
  const bank=new Map();
  for(let r of [...records.values()].sort((a,b)=>a.at-b.at))for(let t of r.samples){
   const item=t.after||t.before;
   if(!t.feature||!item||item.kind==='frame'||item.off)continue;
   if(t.after&&item.auto)continue;
   if(t.after&&item.kind==='room'&&(!item.use||item.use==='other'))continue;
   let group=item.kind==='room'?'room':linekind(item.kind)?'line':furnishing(item.kind)?'object':'';
   if(!group)continue;
   bank.set(r.sourceId+':'+JSON.stringify((t.before||item).geometry),{group,kind:item.kind,use:item.use,label:item.label,rot:+item.rot||0,fixed:item.fixed,negative:!t.after,sourceId:r.sourceId,...t.feature})
  }
  return [...bank.values()]
 }
 function similarity(a,b){
  if(Math.abs(Math.log(a.aspect/b.aspect))>.25)return -2;
  let score=-1;
  for(let op of [0,1,2,3]){
   let s=0;
   for(let y=0;y<12;y++)for(let x=0;x<12;x++)s+=a.vec[y*12+x]*b.vec[(op&2?11-y:y)*12+(op&1?11-x:x)];
   score=Math.max(score,s)
  }
  return score
 }
 function apply(layout,raw){
  if(!enabled||!records.size)return 0;
  const bank=trainSet();if(!bank.length)return 0;
  const ink=inkData(raw);let hits=0;
  for(const a of layout.items){
   if(!a.auto)continue;
   let group=a.kind==='room'?'room':linekind(a.kind)?'line':furnishing(a.kind)?'object':'';
   if(!group)continue;
   const v=feature(ink,{geometry:shape(a)});if(!v)continue;
   let best=null,s=.89;
   for(let b of bank){
    if(b.group!==group||b.negative&&b.kind!==a.kind)continue;
    let z=similarity(v,b);if(z>s){best=b;s=z}
   }
   if(!best)continue;
   let score=Math.min(100,Math.round(s*100));
   if(best.negative){
    a.review5={score,negative:true}
   }else if(group==='room'&&a.use==='other'&&Object.hasOwn(USE,best.use)){
    a.review5={score,use:best.use};a.guess=best.use;a.vote=score;delete a.fromNet;delete a.fromSymbol;
   }else if(group!=='room'){
    a.review5={score,kind:best.kind,label:best.label,fixed:!!best.fixed}
   }else continue;
   hits++
  }
  return hits
 }
 function applyOne(a){
  const r=a?.review5;if(!r||r.negative)return;
  modify(()=>{
   if(r.use){a.use=r.use;a.label=USE[r.use];delete a.guess;delete a.vote}
   else {a.kind=r.kind;a.label=r.label;a.fixed=r.fixed}
   a.auto=false;delete a.review5
  })
 }
 async function sourceKey(image,d){
  if(!image||!crypto.subtle)return d.id;
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(image));
  return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
 }
 async function approve(keys,attach){
  await ready;
  const d=current,src=underlay,events=clone5(d.events);
  const samples=clone5(d.netChanges.filter(t=>keys.includes(t.key)));
  if(!samples.length)throw Error('请先选择已核对的图元。');
  let ink=null;
  if(src)try{ink=await sourceInk()}catch(e){if(attach)throw e}
  if(d!==current||d.events.length!==events.length)throw Error('图纸已改变，请重新打开核对。');
  for(let t of samples){
   if(ink)t.feature=feature(ink,t.after||t.before);
   t.reviewed=true
  }
  const rec={id:d.id,at:Date.now(),title:d.title,width:d.width,height:d.height,sourceId:await sourceKey(src,d),events,samples,coverage:'partial',image:attach?src||null:null};
  if(d!==current)throw Error('图纸已切换。');
  records.set(rec.id,rec);await save('approved',rec);
  enabled=true;await save('prefs',{id:'enabled',value:enabled});
  return rec
 }
 function exportFile(name,obj){
  const u=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));
  const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)
 }
 function data(withDrafts=false){
  return {schema,units:'pixel',origin:'top-left',coordinateSystem:'displayed raster, x right, y down',records:[...records.values()].map(r=>withDrafts?r:({...r,events:[]})),drafts:withDrafts?[...drafts.values()]:[]}
 }
 function checkSample(t){
  let a=t.after||t.before,v=t.feature;
  if(!t.reviewed||!a||!(a.kind==='frame'||a.kind==='annotation'||Object.hasOwn(NAMES,a.kind))||typeof a.label!=='string'||a.label.length>128||!Array.isArray(a.geometry?.points)||a.geometry.points.length>501||!a.geometry.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw Error('标注类型或几何无效。');
  if(a.kind==='room'&&a.use&&!Object.hasOwn(USE,a.use))throw Error('房间类型无效。');
  if(v&&(!(v.aspect>0)||!Number.isFinite(v.w)||!Number.isFinite(v.h)||v.w<12||v.h<12||v.w>20000||v.h>20000||v.vec?.length!==144||!v.vec.every(z=>Number.isFinite(z)&&Math.abs(z)<=1)))throw Error('图元特征无效。')
 }
 async function loadFile(f){
  if(!f||f.size>130000000)throw Error('请选择小于 130 MB 的本地标注或权重文件。');
  const x=JSON.parse(await f.text());await ready;
  if(x.schema==='cn.plan.net.5'){
   if(!Array.isArray(x.layers)||x.layers.length!==segWeights.layers.length||x.N!==96||!equal(x.uses,segWeights.uses))throw Error('网络结构不兼容。');
   x.layers.forEach((l,i)=>{
    let ref=segWeights.layers[i];
    if(l.i!==ref.i||l.o!==ref.o||l.k!==ref.k||!['w','b'].every(k=>l[k]?.length===ref[k].length&&l[k].every(z=>Number.isFinite(z)&&Math.abs(z)<500)))throw Error('权重维度或数值无效。')
   });
   net=x;enabled=true;await save('prefs',{id:'model',value:net});await save('prefs',{id:'enabled',value:true});
   return '已载入分区微调权重，下次识别生效。'
  }
  if(x.schema!==schema||!Array.isArray(x.records)||x.records.length>2000)throw Error('请选择 5.0 或 6.0 的审核标注包或分区权重。');
  for(let r of x.records){
   if(!/^[a-zA-Z0-9_-]{1,100}$/.test(r.id)||typeof r.title!=='string'||typeof r.sourceId!=='string'||!Number.isFinite(r.at)||!(r.width>0&&r.height>0)||!Array.isArray(r.samples)||r.samples.length>1201||r.image&&!/^data:image\/(jpeg|jpg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(r.image))throw Error('标注批次或图片格式有误。');
   r.samples.forEach(checkSample)
  }
  let n=0;
  for(let r of x.records){if(records.has(r.id))continue;records.set(r.id,r);await save('approved',r);n++}
  return '已合并 '+n+' 个审核批次。同编号批次不会重复加入。'
 }
 async function drop(id,group){
  if(group==='model'){net=null;await remove('prefs','model')}
  else{(group==='approved'?records:drafts).delete(id);await remove(group,id)}
 }
 async function toggle(){enabled=!enabled;await save('prefs',{id:'enabled',value:enabled})}
 return {begin,record,approve,data,exportFile,apply,applyOne,loadFile,drop,toggle,trainSet,ready,records,drafts,get prefs(){return {enabled,net,stored,error}},get model(){return enabled?net:null},get session(){return current}}
})();
function splitPoly5(poly,axis,v){
 const cuts=[];
 for(let side of [1,-1]){
  const out=[];
  const add=p=>{if(!out.length||distance(p,out.at(-1))>.001)out.push(p)};
  let crossings=0;
  for(let [a,b] of pairs(poly)){
   let inside=side*(a[axis]-v)>=0,other=side*(b[axis]-v)>=0;
   if(inside)add(pt(a.x,a.y));
   if(inside!==other){
    let t=(v-a[axis])/(b[axis]-a[axis]);
    add(pt(a.x+t*(b.x-a.x),a.y+t*(b.y-a.y)));crossings++
   }
  }
  if(out.length>1&&distance(out[0],out.at(-1))<.001)out.pop();
  if(crossings!==2||!validRoomRing(out)||!goodPoly(out)||centroid(out).area<centroid(poly).area*.035)return null;
  cuts.push(out)
 }
 return cuts
}
function manualSplit5(){
 const a=active();if(a?.kind!=='room')return;
 const poly=polygon(a),u=a.use!=='other'?a.use:a.guess||'other';
 show('沿隔墙拆分房间',`<p class="sub">移动分割线到隔墙中线，分别核对两个新空间的用途。拆分只修改房间轮廓，墙和开口保留原位。</p>
 <div class="row wrap gap"><select id="axis5"><option value="x">左右拆分</option><option value="y">上下拆分</option></select><input type="range" id="ratio5" style="flex:1" min="4" max="96" value="50" step=".1"><b id="coord5"></b></div>
 <svg id="splitScene" style="display:block;background:#faf9f4;width:100%;height:34vh;margin:16px 0" viewBox="${a.x-a.w*.04} ${a.y-a.h*.04} ${1.08*a.w} ${1.08*a.h}"></svg>
 <div class="fields"><label>第一区 · 左或上<select id="first5">${pickOpts(USE,u)}</select></label><label>第二区 · 右或下<select id="second5">${pickOpts(USE,u)}</select></label></div><p id="note5"></p><button class="primary wide" id="splitApply">拆成两个房间</button>`,690);
 let cuts;
 function draw(){
  const axis=$('axis5').value,f=+$('ratio5').value/100,x=axis==='x',v=x?a.x+a.w*f:a.y+a.h*f;
  $('coord5').textContent=axis.toUpperCase()+' '+round(v,1)+' px';
  cuts=splitPoly5(poly,axis,v);
  const size=Math.min(a.w,a.h)/160;
  $('splitScene').innerHTML=(underlay&&/^data:image\/(png|jpeg|jpg|webp);base64,/.test(underlay)?`<image href="${esc(underlay)}" width="${plan.width}" height="${plan.height}"/>`:'')+
   (cuts||[poly]).map((pp,i)=>`<polygon points="${pp.map(p=>p.x+','+p.y).join(' ')}" stroke="#276757" stroke-width="${size}" fill="${i?'#d6833f':'#34a38c'}" fill-opacity=".25"/>`).join('')+
   plan.items.filter(t=>t.kind==='wall').map(l=>`<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#17352e" stroke-width="${l.t}" opacity=".4"/>`).join('')+
   `<line x1="${x?v:a.x}" x2="${x?v:a.x+a.w}" y1="${x?a.y:v}" y2="${x?a.y+a.h:v}" stroke="#c23815" stroke-width="${size*1.5}" stroke-dasharray="${size*3} ${size*2}"/>`;
  $('note5').textContent=cuts?'拆分后面积　'+cuts.map(ps=>areaTxt(plan,centroid(ps).area)).join('　/　'):'当前切线会产生碎片或多个分区，请换位置或方向。';
  $('splitApply').disabled=!cuts
 }
 $('axis5').onchange=$('ratio5').oninput=draw;draw();
 $('splitApply').onclick=()=>{
  if(!cuts||plan.items.length>=600)return toast('当前无法拆分。');
  const b=cuts.map((ps,i)=>{let use=$(i?'second5':'first5').value;return {id:i?uid():a.id,kind:'room',...roomShape(ps),use,label:USE[use],auto:false,rot:0}});
  closeBox();modify(()=>plan.items.splice(plan.items.indexOf(a),1,...b));toast('已拆分房间，可在纠错中心核对两份标注。')
 }
}
