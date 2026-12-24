// Multimodal evidence in drawing pixels. Deliberately separate model proposals from calibrated geometry.
const signNames6={hob:'灶台',basin:'洗手盆 / 水槽',toilet:'坐便器',stair:'楼梯',level:'标高',north:'指北针',ac:'空调位',column:'柱',shaft:'管井 / 烟道',other:'其他符号'};
function defaultAudit6(){return {names:[],dims:[],marks:[],ppm:null,confidence:0,stats:{}}}
function roomAt6(d,p){
 const z=d.items.filter(a=>a.kind==='room'&&!a.off&&roomContains(a,p)).sort((a,b)=>roomArea(a)-roomArea(b));
 return z[0]||null
}
function roomLabel6(r){return r?.use&&r.use!=='other'?r.use:r?.guess||'other'}
function gather6(raw,embedded,classic){
 const names=[],pending=[];
 const code=s=>({餐厨:'kitchen',过道:'corridor',走道:'corridor',走廊:'corridor',大厅:'living',车库:'garage',储物间:'storage',储藏室:'storage',衣帽间:'storage',家政间:'utility',洗衣间:'utility'})[s];
 for(let t of embedded||[]){
  let text=String(t.text||'').replace(/\s/g,'').slice(0,45),key=text.replace(/[一二三四五六甲乙丙丁A-F\d]$/,'');
  let use=code(key)||Object.keys(USE).find(k=>USE[k]===key);
  if(use)pending.push({...t,use,text,confidence:1,source:'矢量文字'})
 }
 for(let t of classic)pending.push({...t,text:t.label,confidence:1,source:'矢量文字'});
 let result=window.han6?window.han6(raw):window.planTags(raw);
 for(let t of result)pending.push({...t,source:'图像文字'});
 for(let t of pending){
  if(!Number.isFinite(t.x+t.y)||!t.text)continue;
  const use=code(t.text)||t.use||'other',w=Math.max(6,t.w||t.text.length*14),h=Math.max(7,t.h||15);
  if(names.some(b=>Math.abs(t.x-b.x)<.3*(w+b.w)&&Math.abs(t.y-b.y)<.42*(h+b.h)))continue;
  names.push({id:uid(),text:String(t.text).slice(0,48),x:t.x,y:t.y,w,h,use:Object.hasOwn(USE,use)?use:'other',source:t.source,vertical:!!t.vertical,confidence:t.confidence??.75,status:'pending'})
 }
 return names.slice(0,150)
}
function interpret6(d,raw,names,state){
 const audit=defaultAudit6();audit.names=names;
 let z=window.dims6?window.dims6(raw,state.texts||[],true):{};
 if(window.ocr7){
  z=window.ocr7(raw,state.texts||[],names,z,state);
  audit.names=names=z.names;
  if(!z.dims?.length&&!z.ppm&&window.red7)z=window.red7(raw,z)
 }
 audit.dims=(z.dims||[]).filter(q=>Number.isFinite(q.x1+q.x2+q.y1+q.y2+q.mm)&&q.mm>0).slice(0,200).map(q=>({...q,id:uid(),status:'pending'}));
 audit.ppm=z.ppm>0?z.ppm:null;audit.confidence=z.confidence||0;
 audit.marks=drawingSigns6(raw,state.texts||[]);
 const signs7=window.sign7?window.sign7(raw,state.texts||[],audit.marks,d.items):null;
 if(signs7){
  audit.marks=signs7.marks;
  if(window.extraSigns7){
   const before=audit.marks.length;
   audit.marks=window.extraSigns7(raw,audit.marks);
   signs7.stats.devices+=audit.marks.length-before;
   signs7.stats.accepted+=audit.marks.length-before
  }
 }
 audit.nets7={ocr:z.stats||null,signs:signs7?.stats||null,wall:d.rebuild6?.wall7||null};
 const recovered=d.engine==='general'?namedFaces6(d,raw,names,audit.ppm):0;
 const rooms=d.items.filter(a=>a.kind==='room'),sources=new Map();
 for(let a of audit.names){
  const room=roomAt6(d,a);
  if(!room)continue;
  a.target=room.id;
  const arr=sources.get(room.id)||[];arr.push(a);sources.set(room.id,arr)
 }
 for(let r of rooms){
  if(!r.auto)continue;
  const evidence=(sources.get(r.id)||[]).filter(t=>t.use!=='other');
  if(evidence.length){
   const types=new Set(evidence.map(t=>t.use));
   const n=evidence[0],linked=types.size===1&&(n.source==='矢量文字'||n.confidence>=.58);
   if(r.use!=='other'){r.use='other';r.label='未分类'}
   if(linked){
    r.guess=n.use;r.vote=Math.min(100,Math.round(n.confidence*100));r.fromText6=true;delete r.fromSymbol;
    r.tag=pt(n.x,n.y)
   }
  }
 }
 d.audit6=audit;
 audit.stats={...(d.rebuild6||{}),recovered,texts:names.length,attached:names.filter(x=>x.target).length};
 return d
}
function auditRead6(a){
 if(!a||typeof a!=='object')return defaultAudit6();
 const out=defaultAudit6(),ids=new Set();
 for(const k of ['names','marks','dims']){
  if(!Array.isArray(a[k])||a[k].length>600)throw Error('标注层数据无效。');
  for(const q of a[k]){
   if(!q||typeof q.id!=='string'||!/^[\w-]{1,100}$/.test(q.id)||ids.has(q.id))throw Error('标注编号不合法或重复。');
   ids.add(q.id);
   let t={id:q.id,text:String(q.text||'').slice(0,64),source:String(q.source||'').slice(0,35),confidence:clip(+q.confidence||0,0,1),status:['confirmed','rejected'].includes(q.status)?q.status:'pending'};
   for(const f of k==='dims'?['x1','y1','x2','y2','mm']:['x','y','w','h']){
    if(!Number.isFinite(q[f])||Math.abs(q[f])>1e6)throw Error('标注坐标无效。');
    t[f]=q[f]
   }
   if(k==='dims'){
    if(!(t.mm>0&&distance(...ends(t))>.1))throw Error('尺寸线退化。');
    t.ppm=distance(...ends(t))*1000/t.mm
   }else if(t.w<=0||t.h<=0)throw Error('标注框退化。');
   if(k==='marks')t.code=Object.hasOwn(signNames6,q.code)?q.code:'other';
   if(k==='names'){t.use=Object.hasOwn(USE,q.use)?q.use:'other';t.vertical=!!q.vertical}
   if(typeof q.target==='string'&&/^[\w-]{1,80}$/.test(q.target))t.target=q.target;
   if(q.code==='north'&&Number.isFinite(q.bearing))t.bearing=norm(q.bearing);
   out[k].push(t)
  }
 }
 if(Number.isFinite(a.ppm)&&a.ppm>0&&a.ppm<=1e6)out.ppm=a.ppm;
 if(a.nets7){
  out.nets7={};
  for(let k of ['ocr','signs','wall'])if(a.nets7[k])out.nets7[k]=Object.fromEntries(Object.entries(a.nets7[k]).filter(([f,v])=>/^[\w-]{1,65}$/.test(f)&&(typeof v==='boolean'||typeof v==='string'&&v.length<120||Number.isFinite(v))).slice(0,64))
 }
 out.confidence=clip(+a.confidence||0,0,1);
 for(let k of ['added','snapped','merged','recovered','texts','attached'])if(Number.isFinite(a.stats?.[k]))out.stats[k]=a.stats[k];
 return out
}
function annotationSnapshot6(d,map){
 const audit=d.audit6;if(!audit)return;
 for(let layer of ['names','dims','marks'])for(let a of audit[layer]){
  let geometry=layer==='dims'?{type:'line',points:[[a.x1,a.y1],[a.x2,a.y2]],thickness:1}:{type:'box',points:[[a.x-a.w/2,a.y-a.h/2],[a.x+a.w/2,a.y-a.h/2],[a.x+a.w/2,a.y+a.h/2],[a.x-a.w/2,a.y+a.h/2]],bbox:[a.x-a.w/2,a.y-a.h/2,a.w,a.h]};
  map['ann-'+a.id]={kind:'annotation',layer,id:a.id,geometry,vertical:!!a.vertical,text:a.text||null,label:layer==='dims'?a.mm+' mm':a.text||signNames6[a.code],status:a.status,auto:a.status==='pending',off:a.status==='rejected',use:a.use||null,mm:a.mm||null,code:a.code||null,bearing:a.bearing??null,target:a.target||null}
 }
}
function semanticLinks6(d){
 const audit=d.audit6||defaultAudit6(),items=d.items.filter(a=>!a.off),rooms=items.filter(a=>a.kind==='room'),evidence=[];
 const locate=a=>roomAt6(d,linekind(a.kind)?center(a):a.kind==='room'?roomLabelPoint(a):center(a));
 const links=rooms.map(r=>{
  const words=audit.names.filter(t=>t.status!=='rejected'&&locateWord(t)===r);
  const objects=items.filter(t=>furnishing(t.kind)&&locate(t)===r);
  const signals=objects.map(a=>({id:a.id,use:a.kind==='bed'?'bedroom':a.kind==='stove'?'kitchen':a.kind==='sofa'?'living':/坐便器|浴缸/.test(a.label||'')?'wc':null})).filter(t=>t.use);
  const sources=[...new Set([...words.map(t=>t.use),...signals.map(t=>t.use),roomLabel6(r)].filter(k=>k&&k!=='other'))];
  const conflict=sources.length>1;
  return {id:r.id,use:r.use||'other',proposed:roomLabel6(r),wordIds:words.map(a=>a.id),objects:objects.map(t=>t.id),signals,sources,conflict}
 });
 function locateWord(a){return a.status==='confirmed'?rooms.find(r=>r.id===a.target):roomAt6(d,a)}
 return {links,items,rooms,locate,evidence}
}
function evidence6(d,graph){
 const {links,items,rooms,locate,evidence}=semanticLinks6(d);
 const result=analyze(d);
 for(let sc of result.scores)for(let p of sc.problems){
  const objects=[p.a,p.b].map(id=>items.find(a=>a.id===id)).filter(Boolean);
  let rs=[...new Set(objects.map(locate).filter(Boolean))],zoneIds=rs.map(r=>r.id),cues=links.filter(z=>zoneIds.includes(z.id));
  const review=!!result.gate||objects.some(a=>a.auto)||rs.some(r=>r.auto)||cues.some(z=>z.conflict)||!!d.boundaryAuto;
  let explain=sc.name.startsWith('门冲床')?'开门后能否直接看到床，取决于床和门之间是否有实体遮挡。':sc.name.startsWith('门冲灶')?'对照厨房和灶具位置，检查出入路线是否穿过操作区。':sc.name.startsWith('穿堂')?'对照入户门、外窗和中间墙体，检查视线是否贯穿室内。':'在原图与三维中核对目标位置、遮挡和尺度。';
  evidence.push({id:'rule'+evidence.length,type:'test',title:sc.name,detail:sc.detail,reason:p.desc,how:p.how,explain,path:p.path,objects:objects.map(t=>t.id),rooms:zoneIds,review})
 }
 for(let c of links.filter(c=>c.conflict)){
  const a=rooms.find(t=>t.id===c.id);
  evidence.unshift({id:'conflict'+c.id,type:'conflict',title:'空间用途证据不一致',reason:c.sources.map(k=>USE[k]).join(' / '),detail:'同一区域的文字、几何推测或家具给出不同用途，也可能是开放式复合空间。',explain:'核对房间分界及设备类别，暂缓将该房间用于门主灶取点。',how:'校正房名或编辑轮廓，必要时沿隔墙拆分。',path:[roomLabelPoint(a)],rooms:[c.id],objects:c.signals.map(z=>z.id),review:true})
 }
 const points=result.points.map(p=>{
  const obj=p.item,room=obj?locate(obj):null;
  return {id:p.k,title:p.title,objectId:obj?.id||null,roomId:room?.id||null,position:obj?(obj.kind==='room'?roomLabelPoint(obj):center(obj)):null,confirmed:!!obj&&!result.gate&&!obj.auto&&!d.boundaryAuto&&d.north!=null&&!room?.auto&&!links.find(r=>r.id===room?.id)?.conflict,sector:d.north==null||result.gate||p.i==null?null:sid[p.i],star:d.north==null||result.gate?null:p.star||null,element:d.north==null||result.gate?null:p.el||null}
 });
 return {links,evidence,points,gate:result.gate||'',missing:result.missing,rooms:rooms.length}
}
