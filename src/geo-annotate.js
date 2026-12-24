// Annotation studio. Export and visualization share the same graph and evidence bindings.
function intro6(d){
 const a=d.audit6,words=a?.names?.filter(q=>q.status!=='rejected').length||0,dims=a?.dims?.filter(q=>q.status!=='rejected').length||0;
 return `<div class="intro6"><div class="spread"><b>图纸标注台</b><span>7.0</span></div><small>${a?words+' 个房名 · '+dims+' 条尺寸 · '+(a.marks?.length||0)+' 个图例':'核对房间、墙段与开口，追溯分析依据'}</small><div class="row gap6">${btn('studio6','分层校对','layers','edge flex')}${btn('proof6','推理依据','eye','edge flex')}</div></div>`
}
function export6(d,graph,pr,mode){
 let body='',type='application/json',ext='json';
 const scale=d.ppm?1000/d.ppm:1;
 if(mode==='dxf'){
  type='application/dxf';ext='dxf';
  const codes=(...a)=>a.join('\r\n')+'\r\n';
  body=codes(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,d.ppm?4:0,0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  const add=(layer,ps,close)=>{body+=codes(0,'LWPOLYLINE',100,'AcDbEntity',8,layer,100,'AcDbPolyline',90,ps.length,70,close?1:0)+ps.map(p=>codes(10,round(p.x*scale,4),20,round((d.height-p.y)*scale,4))).join('')};
  for(let a of graph.instances)add('WALL',a.poly,true);
  for(let a of d.items)if(!a.off&&a.kind!=='wall')add(a.kind==='room'?'ROOM_'+(a.use||'other').toUpperCase():a.kind.toUpperCase(),polygon(a),!linekind(a.kind));
  if(d.boundary.length)add('BOUNDARY',d.boundary,true);
  for(let a of d.audit6?.dims||[])if(a.status!=='rejected')add('DIM_GUIDE',ends(a),false);
  body+=codes(0,'ENDSEC',0,'EOF')
 }else if(mode==='svg'){
  type='image/svg+xml';ext='svg';
  let seg=(s,c,w)=>`<polygon points="${s.map(p=>p.x+','+p.y).join(' ')}" fill="${c}" stroke="#234d43" stroke-width="${w}"/>`;
  body=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.width} ${d.height}" width="${d.width}" height="${d.height}"><rect width="100%" height="100%" fill="white"/>
   ${d.items.filter(a=>a.kind==='room'&&!a.off).map(a=>seg(polygon(a),'#edf3eb',1)).join('')}
   ${graph.instances.map(a=>seg(a.poly,'#264d44',.45)).join('')}
   ${d.items.filter(a=>!a.off&&a.kind!=='wall'&&a.kind!=='room').map(a=>linekind(a.kind)?`<line x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}" stroke="${a.kind==='window'?'#298db7':'#b36635'}" stroke-width="2"/>`:seg(polygon(a),'#f1e0ca',1)).join('')}
   ${d.items.filter(a=>a.kind==='room'&&!a.off).map(a=>{let p=roomLabelPoint(a);return `<text text-anchor="middle" font-size="${Math.max(8,Math.min(18,d.width/53))}" x="${p.x}" y="${p.y}">${esc(USE[roomLabel6(a)]||a.label)}${a.auto?'？':''}</text>`}).join('')}</svg>`
 }else body=JSON.stringify({schema:'cn.architecture.6',units:'px',origin:'top-left',width:d.width,height:d.height,ppm:d.ppm,north:d.north,annotations:d.audit6||defaultAudit6(),boundary:d.boundary,items:d.items,wallGraph:graph,reasoning:pr},null,1);
 geoDownload6(body,type,ext,'建筑标注')
}
function openStudio6(start){
 const tool6={names:'房名',dims:'尺寸',marks:'图例',walls:'墙网',items:'门窗家具',proof:'推理'};
 let heat7='',hot7=false;
 const a0=plan.audit6,first=start||(a0?.names.length?'names':a0?.dims.length?'dims':'walls');
 let tab6=first,idx=0,current,graph,pr,jobs=[],focus6=null,sketch=null,pending=null,zoom=1,point=pt(plan.width/2,plan.height/2),pan=null,base=true,all=false,filter=false;
 const W=plan.width,H=plan.height,formatLayer={names:'拖框圈住房名',dims:'从一端拖到另一端',marks:'拖框圈住图例，指北针需从尾部拖向北端',walls:'拖出墙体中线',items:'从版面中选择门窗或家具'};
 const shape=(a)=>a.poly||polygon(a);
 const itemWord=a=>a.kind==='room'?USE[roomLabel6(a)]+(a.use==='other'?'？':''):typ(a);
 const title=a=>a.note||a.title||(a.mm!=null?round(a.mm,1)+' mm':a.text||itemWord(a));
 const state=a=>a.status==='rejected'?'退回':a.review?'待核':a.status==='pending'||a.auto?'候选':a.type?'对读':'已核';
 const box6=(a)=>({x:a.x-a.w/2,y:a.y-a.h/2,w:a.w,h:a.h});
 const xyl=(v)=>round(v,1),stats=()=>graph.stats;
 function recalc(){
  graph=wallGraph6(plan);pr=evidence6(plan,graph);
  current=plan.audit6||defaultAudit6();
  const a=plan.items.filter(i=>!i.off);
  let issue=graph.issues.map((t,i)=>({...t,id:'issue'+i,refId:t.id,note:t.message,review:true,issue:true}));
  return {names:current.names,dims:current.dims,marks:current.marks,
   walls:[...issue,...a.filter(i=>i.kind==='wall')],
   items:a.filter(i=>i.kind!=='wall'),proof:pr.evidence}
 }
 show('建筑标注台　/　'+plan.name,`<div id="studioBoard">
 <div class="s6bar"><div id="s6tabs"></div><div class="s6opts"><button id="s6undo">撤销</button><button id="s6redo">重做</button><button id="s6learn">纠错中心</button><select id="s6export" aria-label="导出标注"><option value="">保存 / 导出</option><option value="project">可编辑工程及底图</option><option value="json">JSON 标注及推理</option><option value="svg">SVG 矢量图</option><option value="masks">实例掩膜 JSON</option><option value="dxf">DXF 线框</option></select></div></div>
 <div id="s6content"><div class="s6center"><div id="s6stage"><svg id="s6svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="分层校对画布"></svg></div>
 <div class="s6footer"><button id="s6bg">底图</button><button id="s7heat" hidden>墙体概率</button><button id="s6all">叠加全图</button><button id="s6less">−</button><button id="s6zoom">100%</button><button id="s6more">＋</button><span id="s6note"></span></div></div>
 <aside id="s6inspect"><div id="s6summary"></div><div id="s7nets"></div><div id="s6form"></div>
 <div class="s6tools"><input id="s6filter" type="search" placeholder="搜索图元或房名"><button id="s6todo">只看待核</button><button id="s6add">＋ 补标</button></div><div id="s6list"></div></aside></div>
 <div id="s6bottom"><span>滚轮缩放 · 拖动画布平移 · 点击描边查看依据</span><a href="./建筑识图7.0-识别与方案实测.html" target="_blank" rel="noopener">查看 7.0 实测 ↗</a></div></div>`,1480);
 const el=$('s6svg'),status=s=>{if($('s6note'))$('s6note').textContent=s};
 function camera(){el.setAttribute('viewBox',[point.x-W/zoom/2,point.y-H/zoom/2,W/zoom,H/zoom].join(' '))}
 const safePlan=(p)=>p&&Number.isFinite(p.x+p.y);
 function draw(){
  const live=focus6||{},r=tab6==='proof',path=r?live.path:null;
  let ids=new Set([live.id,live.refId,...(live.rooms||[]),...(live.objects||[]),live.target]);
  if(r)for(const z of pr.links)if(ids.has(z.id))for(let key of z.wordIds)ids.add(key);
  let u=Math.max(W,H)/680,layer='',lin=(a,b,c,t=2,extra='')=>`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c}" stroke-width="${t*u}" stroke-linecap="round" ${extra}/>`;
  let active=(v,code)=>v?'#d85228':code;
  let tag=(p,text,fill,on)=>`<g pointer-events="none"><text x="${p.x}" y="${p.y}" text-anchor="middle" dominant-baseline="middle" font-size="${(on?13:10)*u}" font-weight="600" paint-order="stroke" stroke="#fff" stroke-width="${3*u}" fill="${fill}">${esc(text)}</text></g>`;
  let ring=(ps,c,alpha,t=1.2)=>`<polygon points="${ps.map(p=>p.x+','+p.y).join(' ')}" fill="${c}" fill-opacity="${alpha}" stroke="${c}" stroke-width="${t*u}"/>`;
  const group=(id,html)=>`<g data-g6="${esc(id)}"><title>${esc(id)}</title>${html}</g>`;
  const useColors={bedroom:'#a281aa',wc:'#2686a2',kitchen:'#c69832',dining:'#748b4e',living:'#cd7b47',balcony:'#658ca7',entry:'#735d4f'};
  if(underlay)layer+=`<image x="0" y="0" width="${W}" height="${H}" href="${esc(underlay)}" opacity="${base?(all||r||tab6==='walls'?.41:.86):0}"/>`;
  const showGeom=!underlay||all||r||tab6==='walls'||tab6==='items';
  for(let a of plan.items.filter(i=>i.kind==='room'&&!i.off)){
   const on=ids.has(a.id);
   if(!on&&!showGeom&&tab6!=='names')continue;
   const c=active(on,useColors[roomLabel6(a)]||'#46847c');
   layer+=group(a.id,ring(shape(a),c,on?.22:.087,on?2:1)+(tab6!=='names'&&showGeom?tag(roomLabelPoint(a),itemWord(a),c,on):''))
  }
  if(showGeom)for(let a of graph.instances){
   let on=ids.has(a.parentId);layer+=group(a.parentId,ring(a.poly,active(on,'#1e4843'),on?.95:.77,on?1.5:.35))
  }
  for(let a of plan.items.filter(i=>!['room','wall'].includes(i.kind)&&!i.off)){
   let on=ids.has(a.id);
   if(!showGeom&&!on)continue;
   let c=active(on,a.kind==='window'?'#177ca2':linekind(a.kind)?'#ac662f':'#287969');
   layer+=group(a.id,linekind(a.kind)?lin(...ends(a),c,on?5:2.4):ring(shape(a),c,on?.39:.15,on?2.6:1.1))
  }
  if(tab6==='walls'){
   if(hot7&&heat7)layer+='<image x="0" y="0" width="'+W+'" height="'+H+'" opacity="0.94" pointer-events="none" href="'+heat7+'"/>';
   for(let n of graph.nodes)layer+=`<circle cx="${n.x}" cy="${n.y}" r="${(n.kind==='end'?2.3:2.8)*u}" stroke="#fff" stroke-width="${.85*u}" fill="${n.kind==='end'?'#b77629':'#167e6c'}"/>`;
   for(let n of graph.gaps)layer+=lin(n,pt(n.x2,n.y2),'#d9552c',3.6);
   if(live.issue)layer+=`<circle cx="${live.x}" cy="${live.y}" r="${10*u}" stroke="#d24b27" stroke-width="${2*u}" fill="none"/>`
  }
  for(let key of ['marks','names','dims']){
   if(key!==tab6&&!all&&!pending&&!(r&&key==='names'))continue;
   for(let a of [...current[key],...(pending&&key===tab6?[pending]:[])]){
    if(r&&!all&&!ids.has(a.id))continue;let on=a===focus6||a===pending||r&&ids.has(a.id);if(a.status==='rejected'&&!on)continue;
    let c=active(on,a.status==='confirmed'?'#16724e':key==='dims'?'#2860a0':key==='names'?'#186654':'#805199');
    if(key==='dims'){
     const mid=center6(a),vx=a.x2-a.x1,vy=a.y2-a.y1,l=Math.hypot(vx,vy)||1,t=5*u;
     const tick=p=>lin(pt(p.x-vy/l*t,p.y+vx/l*t),pt(p.x+vy/l*t,p.y-vx/l*t),c,1.6);
     layer+=group(a.id,lin(...ends(a),c,on?3:1.55)+tick(ends(a)[0])+tick(ends(a)[1])+tag(mid,round(a.mm),c,on))
    }else{
     let bb=box6(a),rect=`<rect x="${bb.x-1.5*u}" y="${bb.y-1.5*u}" width="${bb.w+3*u}" height="${bb.h+3*u}" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-width="${(on?2.6:1.3)*u}"/>`;
     if(a.code==='north'&&Number.isFinite(a.bearing)){
      let v=pt(Math.sin(a.bearing*D),-Math.cos(a.bearing*D)),t=pt(-v.y,v.x),l=Math.max(a.w,a.h)*.54,end=plus(a,v,l);
      rect+=lin(plus(a,v,-l),end,c,1.9)+ring([end,plus(plus(end,v,-.43*l),t,l*.21),plus(plus(end,v,-.43*l),t,-l*.21)],c,.85)
     }
     layer+=group(a.id,rect+tag(pt(a.x,bb.y-u*8),title(a),c,on))
    }
   }
  }
  if(pending&&tab6==='walls')layer+=lin(...ends(pending),'#b64419',4);
  if(path?.length>1)layer+=`<polyline points="${path.filter(safePlan).map(p=>p.x+','+p.y).join(' ')}" stroke="#d44f29" stroke-dasharray="${6*u} ${3*u}" stroke-width="${3*u}" fill="none"/>`;
  if(r)for(let p of pr.points)if(p.position)layer+=tag(p.position,p.id+(p.confirmed&&p.sector?' · '+p.sector:'？'),'#783c2c',true);
  if(sketch?.end){let {from:p,end:q}=sketch;layer+=tab6==='names'||tab6==='marks'?ring([p,pt(p.x,q.y),q,pt(q.x,p.y)],'#d44f29',.08,2):lin(p,q,'#d44f29',2.6)}
  el.innerHTML=layer;camera();$('s6zoom').textContent=Math.round(zoom*100)+'%'
 }
 function center6(t){return pt((t.x1+t.x2)/2,(t.y1+t.y2)/2)}
 function renderList(){
  const q=$('s6filter').value.trim().toLowerCase();
  $('s6list').innerHTML=jobs.map((a,i)=>{
   let name=title(a);
   if(filter&&!['待核','候选'].includes(state(a))||q&&!(name+' '+a.id).toLowerCase().includes(q))return '';
   return `<button data-row6="${i}" class="${a===focus6?'s6on':''}"><i>${i+1}</i><span>${esc(name)}</span><small>${state(a)}</small></button>`
  }).join('')||'<div class="s6empty">没有符合条件的记录</div>';
  $('s6list').querySelectorAll('button').forEach(b=>b.onclick=()=>{idx=+b.dataset.row6;pending=null;choose()})
 }
 const input=(id,label,v,t='text',extra='')=>`<label>${label}<input id="${id}" type="${t}" value="${esc(v??'')}" ${extra}></label>`;
 const chooseField=(id,label,options,v)=>`<label>${label}<select id="${id}">${pickOpts(options,v)}</select></label>`;
 const button=(id,text,primary='')=>`<button id="${id}" class="${primary?'s6primary':''}">${esc(text)}</button>`;
 const row=(k,v)=>`<div class="s6pair"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
 function change(fn,msg,keep=true){
  modify(fn);const s=idx;pending=null;sketch=null;
  refresh(keep?s:0);status(msg)
 }
 function form(){
  const t=focus6,geo=['names','marks','dims'].includes(tab6),r=$('s6form');
  let html='';
  if(tab6==='proof'){
   const ps=pr.points;
   html=`<div class="s6meta">门、主、灶 · 传统取点</div><div class="s6points">${['门','主','灶'].map(k=>{
    let p=ps.find(q=>q.id===k),known=p?.confirmed&&p.sector;
    return `<button data-s6p="${k}" title="${esc(p?.title||'需先定户界')}"><b>${k}　${known?p.sector:'待核'}</b><br>${known?esc(p.star||p.element||'已定位'):p?.position?'核对方位':'缺取点'}</button>`
   }).join('')}</div><div class="s6muted">${plan.north==null?'真北未标定，暂停方位判断。':''}${!plan.ppm?'未定比例，距离以像素表达。':''}${esc(pr.gate||'')} 流派取法用于文化对读。</div>`;
   if(t)html+=`<h3>${esc(title(t))}</h3><p>${esc(t.reason||'')}</p><div class="s6advice">${esc(t.explain)} ${esc(t.how||'')}</div>
    <details><summary>图元与判断依据</summary><p>${esc(t.detail)}</p>${[...new Set([...t.rooms,...t.objects])].map(id=>{
     let a=idOf(id);if(!a)return '';
     let e=pr.links.find(q=>q.id===id);
     return `<button data-locate6="${esc(id)}">${esc(itemWord(a))} · ${esc(id)} ↗</button>${e?`<small>房名 ${esc(e.wordIds.map(w=>current.names.find(a=>a.id===w)?.text).join(' / ')||'未标注')} · 家具 ${e.objects.length} 件 · ${e.conflict?'有冲突':'未发现用途冲突'}</small>`:''}`
    }).join('')}</details>`;
   else html+='<div class="s6empty">当前无已触发的几何提示。缺少必要图元时，不作通过判断。</div>';
   html+=`<details><summary>尚缺 ${pr.missing.length} 类证据</summary>${pr.missing.map(x=>`<p>${esc(x.name)} · ${esc(x.need)}</p>`).join('')}</details>`;
  }else if(!t)html=`<div class="s6empty">本层暂无候选。${tab6==='items'?'在主画布的图元库中添加。':'点击「补标」，然后在图上'+formatLayer[tab6]+'。'}</div>`;
  else if(geo){
   let room=tab6==='names'&&(plan.items.find(r=>r.kind==='room'&&r.id===t.target&&!r.off)||(t.status!=='confirmed'&&roomAt6(plan,t)));
   const source=({ocr:'图像读数','red-ocr':'红色尺寸链',vector:'矢量文字'})[t.source]||t.source||'人工';
   html=`<div class="s6meta">${esc(source)} · ${pending?'新增':state(t)}${t.confidence&&t.source!=='人工'?'　支持度 '+Math.round(t.confidence*100)+'%':''}</div><div class="s6fields">`;
   if(tab6==='names'){
    html+=input('s6text','原图房名',t.text,'text','maxlength=40')+chooseField('s6use','空间用途',USE,t.use);
    let opts={'':'仅标文字，不绑定房间'};
    plan.items.filter(a=>a.kind==='room'&&!a.off).forEach((r,i)=>opts[r.id]=(i+1)+' · '+itemWord(r)+'　'+areaTxt(plan,roomArea(r)));
    html+='</div>'+chooseField('s6target','对应房间 · 保存后同步用途',opts,room?.id||'');
    if(room?.namedFace6)html+='<div class="s6warn">分区来自房名和临时封口线，需核对轮廓。封口线不作为实体墙。</div>';
    if(!room)html+='<div class="s6muted">中心点未落在房间内。可先标文字，再在主画布补画轮廓。</div>';
   }else if(tab6==='dims'){
    const px=distance(...ends(t)),ppm=1000*px/t.mm;
    html+=input('s6mm','尺寸读数 · mm',t.mm,'number','min="1" max="1000000" step="any"')+`<label>标注跨度<b>${xyl(px)} px</b></label></div>`;
    let ratio=current.ppm,err=ratio?Math.abs(ppm/ratio-1):0;
    html+=row('本条推算',(t.mm?round(ppm,2)+' px/m':'待输入'))+row('原图多条共识',ratio?round(ratio,2)+' px/m':'证据不足');
    if(t.mm&&err>.055)html+='<div class="s6warn">与共识偏差 '+round(100*err,1)+'%，请复核单位和两端界线。</div>';
    html+=`<div class="s6muted">保存读数只更新标注。校准后将按本条线段与输入的实际长度换算全图。</div>`;
   }else{
    html+=chooseField('s6code','图例类型',signNames6,t.code)+input('s6text','说明',t.text,'text','maxlength=40')+'</div>';
    if(t.code==='north'&&Number.isFinite(t.bearing))html+=input('bearing7','校正方位角 · 图面正上为 0°',round(t.bearing,2),'number','step="any" min="0" max="360"');
    else if(Number.isFinite(t.bearing))html+=row('相对图面上方顺时针',round(t.bearing,1)+'°')
   }
   html+=`<div class="s6act">${button('s6ok','确认标注',1)}${button('s6reject',pending?'取消补标':t.status==='rejected'?'恢复候选':'退回')}${button('s6redraw','重画范围')}${tab6==='dims'?button('s6scale','按此条校准'):tab6==='marks'&&Number.isFinite(t.bearing)?button('s6north','据此定北'):''}</div>`;
  if(tab6==='marks'&&['ac','hob','basin','toilet'].includes(t.code)){
    const b=idOf(t.target);
    html+=b?'<p>关联构件 · '+esc(typ(b))+' '+esc(b.id)+'</p>':'<p>确认范围后可加入三维。图例框用作设备外接框，可在主图修改。</p>';
    html+=b?button('find7','定位关联设备'):button('device7','核对并加入三维')
   }
  }else if(t.issue){
   html=`<h3>墙网检查</h3><div class="s6warn">${esc(t.message)}</div><p>检查缺口是否为真实门洞，先核对原图再补线。</p>${idOf(t.refId)?button('s6edit','定位原图元',1):''}`;
  }else{
   let node=graph.walls.find(w=>w.id===t.id),op=graph.openings.find(o=>o.id===t.id),e=pr.links.find(q=>q.id===t.id);
   html=`<div class="s6meta">${pending?'新增':state(t)}　${esc(t.id)}</div><h3>${esc(title(t))}</h3>`;
   if(linekind(t.kind)){
    html+=row('端点',[t.x1,t.y1,t.x2,t.y2].map(xyl).join(' · '))+row('跨度',lenTxt(plan,distance(...ends(t))));
    if(t.netWall7)html+=row(t.source6==='wall7'?'网络补墙 · 支持度':'墙带支持度',Math.round(t.netWall7.support*100)+'%')+row('方向一致度',Math.round(t.netWall7.agree*100)+'%');
    if(node)html+=row('关联开口',node.openingIds.length+' 个')+row('墙体实例',graph.instances.filter(n=>n.parentId===t.id).length+' 段');
    if(op)html+=row('宿主墙',op.hostIds.join('、')||'尚未匹配')+row('图例',t.arc?'开启弧线':t.sliding?'滑动开启':t.kind==='window'?'窗线':'开口线');
    if(t.auto&&t.confidence>0&&t.confidence<.5)html+='<div class="s6warn">低可信候选，请核对是否为窗框、设备边或尺寸线。</div>';
    if(t.kind==='wall')html+=input('s6thick','墙厚 · px',round(t.t,2),'number','min="0.5" step="any"');
   }else html+=row('外接框',[t.x,t.y,t.w,t.h].map(xyl).join(' · '));
   if(e){
    html+=chooseField('s6room','空间用途',USE,e.proposed)+row('文字 / 家具证据',e.wordIds.length+' 处 / '+e.objects.length+' 件');
    if(t.namedFace6)html+='<div class="s6muted">房名辅助分区 · 临时封口仅供推测，请先检查实体隔墙和室内净边。</div>';
    if(e.conflict)html+='<div class="s6warn">核对用途　'+esc(e.sources.map(k=>USE[k]).join(' / '))+'</div>'
   }
   html+=`<div class="s6act">${button('s6ok','确认图元',1)}${button('s6edit',pending?'取消':'去主画布编辑')}${pending?'':button('s6remove','删除误检')}</div>`
  }
  r.innerHTML=html;r.scrollTop=0;
  function on(k,fn){if($(k))$(k).onclick=fn}
  r.querySelectorAll('[data-locate6]').forEach(b=>b.onclick=()=>go(b.dataset.locate6));
  r.querySelectorAll('[data-s6p]').forEach(b=>b.onclick=()=>{
   let p=pr.points.find(x=>x.id===b.dataset.s6p);
   if(!p?.position)return status('请先确认户界、主门及房间用途。');
   point=p.position;zoom=2;draw();status(p.title+'　'+(p.confirmed?'已核对取点':'仍需核对'))
  });
  if(!t)return;
  on('s6edit',()=>{if(pending){pending=null;return refresh(idx)}closeBox();setView('plan');pick(t.refId||t.id)});
  on('s6redraw',()=>arm(t));
  on('s6remove',()=>change(()=>{plan.items=plan.items.filter(i=>i!==t);if(plan.scope===t.id)plan.scope=null},'误检已移除，可撤销'));
  on('s6reject',()=>{
   if(pending){pending=null;return refresh(idx)}
   change(()=>{
    t.status=t.status==='rejected'?'pending':'rejected';
    if(t.status==='rejected'&&tab6==='names'){
     const z=idOf(t.target);if(z?.fromText6&&z.auto&&z.guess===t.use){delete z.guess;delete z.vote;delete z.fromText6}
    }
   },'已更新标注状态。已确认的房间用途与全图比例需单独修改。')
  });
  function apply(how){
   if(geo){
    let priorTarget=t.target||current.names.find(n=>n.id===t.id)?.target,q={...t,status:'confirmed'},bind=$('s6target')?.value;
    if(tab6==='names'||tab6==='marks')q.text=$('s6text').value.trim();
    if(tab6==='names'){
     if(!q.text)return status('请填写房名。');
     if(bind&&idOf(bind)&&!roomContains(idOf(bind),t)&&!confirm('文字中心在所选房间以外。确认图纸引线或文字指向该房间？'))return;
     q.use=$('s6use').value;q.target=bind||null
    }
    if(tab6==='marks'){
     q.code=$('s6code').value;
     if(q.code!=='north')delete q.bearing;
     else if($('bearing7')){
      if(!$('bearing7').value||!$('bearing7').checkValidity())return status('请输入 0 到 360 度。');
      q.bearing=norm(+$('bearing7').value)
     }
     if(!q.text||q.code!==t.code&&q.text===t.text)q.text=signNames6[q.code]
    }
    if(tab6==='dims'){
     q.mm=+$('s6mm').value;
     if(!(q.mm>=1&&q.mm<=1000000))return status('请填写 1 到 1,000,000 之间的毫米读数。');
     q.ppm=distance(...ends(q))*1000/q.mm;q.text=String(q.mm)
    }
    let device=null;
    if(how==='device'){
     if(!['hob','basin','toilet','ac'].includes(q.code))return status('请选择灶台、洗手盆、坐便器或空调位。');
     const label=signNames6[q.code],kind=q.code==='hob'?'stove':'object';
     let old=plan.items.find(a=>!a.off&&furnishing(a.kind)&&Math.abs(a.x+a.w/2-q.x)<(q.w+a.w)*.31&&Math.abs(a.y+a.h/2-q.y)<(q.h+a.h)*.31);
     if(old)return status('该处已有 '+typ(old)+'，请先在门窗家具层核对重叠。');
     if(plan.items.length>=600||Math.min(q.w,q.h)<1||!confirm('已核对 '+label+' 的图例外框和位置？将创建固定构件，需复核实际尺寸与朝向。'))return;
     device={kind,id:uid(),x:q.x-q.w/2,y:q.y-q.h/2,w:q.w,h:q.h,rot:0,fixed:true,auto:false,label};
     q.target=device.id
    }
    if(how==='scale'&&!confirm('已用原图或实测核对两个端点及长度？按 '+round(q.ppm,2)+' px/m 更新全图比例。'))return;
    if(how==='north'&&q.code!=='north')return status('请先将类型设为指北针。');
    if(how==='north'&&!confirm('已核对箭头由尾部指向真北？将更新全图北向。'))return;
    change(()=>{
     if(device)plan.items.push(device);
     if(!plan.audit6)plan.audit6=current;
     const list=plan.audit6[tab6],i=list.findIndex(a=>a.id===q.id);
     if(i<0){list.push(q);idx=list.length-1}else list[i]=q;
     if(tab6==='names'&&priorTarget&&priorTarget!==bind){
      const z=idOf(priorTarget);
      if(z?.auto&&z.fromText6){delete z.fromText6;delete z.guess;delete z.vote}
     }
     if(bind){
      const room=idOf(bind);if(room?.kind==='room'){
       room.label=q.text;room.use=q.use;delete room.guess;delete room.vote;delete room.fromText6;delete room.fromNet;delete room.fromSymbol;
       if(roomContains(room,q))room.tag=pt(q.x,q.y)
      }
     }
     if(how==='scale'){plan.ppm=q.ppm;plan.calibrated=true}
     if(how==='north')plan.north=q.bearing
    },how==='scale'?'比例已更新':how==='north'?'真北已更新':device?'已生成设备，三维方案可查看':'已记录，未替代轮廓核对。')
   }else{
    if($('s6thick')&&!(+$('s6thick').value>=.5&&+$('s6thick').value<=1000))return status('请填写有效墙厚。');
    change(()=>{
     if(pending){delete t.status;plan.items.push(t)}
     if($('s6thick'))t.t=+$('s6thick').value;
     if($('s6room')){t.use=$('s6room').value;t.label=USE[t.use];delete t.guess;delete t.vote;delete t.fromText6;delete t.fromNet}
     t.auto=false;delete t.reviewOnly
    },'图元已核对，墙网与推理已重算。')
   }
  }
  on('device7',()=>apply('device'));on('find7',()=>go(t.target));
  on('s6ok',()=>apply('normal'));on('s6scale',()=>apply('scale'));on('s6north',()=>apply('north'))
 }
 function choose(){
  $('s6add').textContent='＋ 补标';
  sketch=null;focus6=pending||jobs[idx]||null;renderList();form();draw();
  const b=$('s6list').querySelector('.s6on');if(b){
   const l=$('s6list'),a=b.getBoundingClientRect(),bounds=l.getBoundingClientRect();
   if(a.top<bounds.top)l.scrollTop+=a.top-bounds.top;
   else if(a.bottom>bounds.bottom)l.scrollTop+=a.bottom-bounds.bottom
  }
 }
 function refresh(i=0){
  let layers=recalc();jobs=layers[tab6];idx=clip(i,0,Math.max(0,jobs.length-1));
  $('s6tabs').innerHTML=Object.entries(tool6).map(([key,name])=>`<button data-layer6="${key}" class="${tab6===key?'s6on':''}">${name}<i>${layers[key].length}</i></button>`).join('');
  $('s6tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>switch6(b.dataset.layer6));
  let s=stats(),wait=jobs.filter(a=>['待核','候选'].includes(state(a))).length;
  $('s6summary').textContent=({
   names:`${jobs.filter(a=>a.status!=='rejected'&&idOf(a.target)).length} 处关联房间 · ${wait} 处待核`,
   dims:plan.ppm?'现用比例 '+round(plan.ppm,2)+' px/m':current.ppm?'原图建议 '+round(current.ppm,2)+' px/m · 未校准':'未校准 · 可补画已知尺寸',
   marks:'图例核对 · '+(plan.north==null?'真北未定':'北向 '+dgr(plan.north)),
   walls:`${s.walls} 墙线 · ${s.instances} 实例 · ${s.hosted}/${s.openings} 开口关联`,
   items:`${pr.rooms} 房间 · ${wait} 图元待核`,proof:`${jobs.length} 条提示 · ${pr.links.filter(a=>a.conflict).length} 处用途冲突`})[tab6];
  $('s7heat').hidden=tab6!=='walls'||!underlay||!window.wallOverlay7;
  const n=current.nets7||{},v=n.wall,u=n.ocr,j=n.signs;
  $('s7nets').textContent=({walls:v?'神经网络核查 '+v.assessed+' 条 · 新增 '+v.added+' 条 · 低支持 '+v.low+' 条':'',marks:j?'新增设备候选 '+j.devices+' 处 · 指向候选 '+j.north+' 处':'',names:u?'房名词表 '+u.vocabulary+' 词 · 融合补读 '+u.addedNames+' 处':'',dims:u?'界线与读数复核 · 补读 '+((u.addedDims||0)+(u.redRecovered||0))+' 条':''})[tab6]||'';
  $('s6add').hidden=['proof','items'].includes(tab6);$('s6add').textContent='＋ 补标';
  $('s6undo').disabled=!stack.length;$('s6redo').disabled=!future.length;
  choose()
 }
 function switch6(key,i=0){
  tab6=key;pending=null;filter=false;$('s6filter').value='';$('s6todo').classList.remove('s6on');status('');refresh(i)
 }
 function go(id){
  let a=idOf(id),key=a?(a.kind==='wall'?'walls':'items'):['names','marks','dims'].find(k=>current[k].some(t=>t.id===id));
  if(!key)return;
  let ix=recalc()[key].findIndex(q=>q.id===id);
  if(ix<0)return;
  switch6(key,ix);
  if(zoom>1&&focus6){point=a?center(a):key==='dims'?center6(focus6):focus6;draw()}
 }
 function arm(prior){
  if(sketch){sketch=null;pending=null;status('');return refresh(idx)}
  sketch={prior};status(formatLayer[tab6]+'，完成后确认。');$('s6add').textContent='取消补标'
 }
 function coord(e,inside){
  const a=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse());
  return inside?pt(clip(a.x,0,W),clip(a.y,0,H)):pt(a.x,a.y)
 }
 el.onpointerdown=e=>{
  if(pan||e.button!==0)return;
  el.setPointerCapture(e.pointerId);
  pan={id:e.pointerId,p:coord(e),x:e.clientX,y:e.clientY,t:e.target.closest('[data-g6]')?.dataset.g6};
  if(sketch)sketch.from=coord(e,true)
 };
 el.onpointermove=e=>{
  if(!pan||pan.id!==e.pointerId)return;
  if(sketch){sketch.end=coord(e,true);draw()}
  else if(Math.hypot(e.clientX-pan.x,e.clientY-pan.y)>3){pan.moved=true;point=plus(point,minus(pan.p,coord(e)));camera()}
 };
 el.onpointercancel=()=>{pan=null;if(sketch)delete sketch.end;draw()};
 el.onpointerup=e=>{
  if(!pan||pan.id!==e.pointerId)return;
  const prev=pan;pan=null;
  if(!sketch){if(!prev.moved&&prev.t)go(prev.t);return}
  let {from:p,prior}=sketch,q=coord(e,true);
  if(distance(p,q)<3){status('跨度过短，请再拖一次。');return}
  const w=Math.abs(p.x-q.x),h=Math.abs(p.y-q.y);
  let a={id:prior?.id||uid(),...prior,source:'人工',confidence:1,status:'pending'};
  if(['dims','walls'].includes(tab6)){
   Object.assign(a,{x1:p.x,y1:p.y,x2:q.x,y2:q.y});
   if(tab6==='walls')Object.assign(a,{kind:'wall',t:Math.max(2,W/145),auto:false,label:'墙体'});
   else {a.mm=prior?.mm||0;a.length=distance(p,q);a.ppm=a.mm?1000*a.length/a.mm:null;delete a.textX;delete a.textY}
  }else{
   Object.assign(a,{x:(p.x+q.x)/2,y:(p.y+q.y)/2,w:Math.max(w,2),h:Math.max(h,2),text:prior?.text||''});
   if(tab6==='marks'){a.bearing=ang(minus(q,p));a.code=prior?.code||'other'}
   else{a.use=prior?.use||'other';a.vertical=h>w;delete a.target}
  }
  pending=a;choose();$('s6add').textContent='＋ 补标';status('待确认 · 可修改右侧字段')
 };
 function zoomAt(f,z){const pre=zoom;zoom=clip(zoom*f,1,15);point=zoom===1?pt(W/2,H/2):plus(point,minus(z||point,point),1-pre/zoom);draw()}
 el.onwheel=e=>{e.preventDefault();zoomAt(e.deltaY>0?.8:1.25,coord(e))};
 $('s6less').onclick=()=>zoomAt(.8);$('s6more').onclick=()=>zoomAt(1.25);$('s6zoom').onclick=()=>zoomAt(0);
 $('s6all').onclick=e=>{all=!all;e.currentTarget.classList.toggle('s6on',all);draw()};
 $('s7heat').onclick=async e=>{
  const button=e.currentTarget;
  if(!heat7){
   button.disabled=true;status('正在生成概率图…');
   try{
    if(W*H>5e6)throw Error('底图过大，请先裁到单户。');
    const im=new Image();im.src=underlay;await im.decode();
    if(!el.isConnected)return;
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(im,0,0,W,H);
    heat7=window.wallOverlay7(g.getImageData(0,0,W,H));
    if(!heat7)throw Error('无可用掩膜。')
   }catch(err){status(err.message);return}finally{button.disabled=false}
  }
  hot7=!hot7;button.classList.toggle('s6on',hot7);draw();status(hot7?'黄至红为墙体支持增强，需核对原图。':'')
 };
 $('s6bg').classList.add('s6on');$('s6bg').disabled=!underlay;
 $('s6bg').onclick=e=>{base=!base;e.currentTarget.classList.toggle('s6on',base);draw()};
 $('s6filter').oninput=renderList;
 $('s6todo').onclick=e=>{filter=!filter;e.currentTarget.classList.toggle('s6on',filter);renderList()};
 $('s6add').onclick=()=>arm();
 for(let name of ['undo','redo'])$('s6'+name).onclick=()=>{historyGo(name==='undo');pending=null;refresh(idx);status(name==='undo'?'已撤销':'已重做')};
 $('s6learn').onclick=()=>openFeedback5();
 $('s6export').onchange=e=>{let k=e.target.value;if(k==='project')saveProject();else if(k==='masks')wallLabels7(plan,graph);else if(k)export6(plan,graph,pr,k);e.target.value='';status(k==='dxf'?(plan.ppm?'DXF · 毫米':'DXF · 未校准，按像素导出'):'仅包含已保存的改动')};
 refresh()
}
