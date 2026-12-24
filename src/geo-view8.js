function review8(mode='compare',focus=''){
 const d=plan,t=topology8(d),s=t.stats,walk=t.walk,rooms=d.items.filter(a=>a.kind==='room'&&!a.off);
 const options=t.candidates,changes=d.rebuild8?.changes||[],entry=walk.entry,first=entry||t.suggested||options[0]?.id;
 if(!idOf(focus))focus=first||rooms[0]?.id||'';
 const roomName=a=>USE[a.use==='other'&&a.guess?a.guess:a.use]||'未分类';
 const name=a=>!a?'未匹配':a.kind==='room'?roomName(a)+(a.auto?' ?':''):NAMES[a.kind];
 const label=e=>e==='@outside'?'户外':name(idOf(e));
 const f=id=>esc(String(id||''));
 const button=(k,n,c='')=>`<button type="button" class="${c}" data-eight="${k}">${n}</button>`;
 const S=Math.min(d.width,d.height),rad=S*.021;
 const marked=a=>a.id===focus?'#cc602d':a.id===entry?'#a83920':a.kind==='window'?'#14749a':'#126b61';
 const areas=rooms.map((a,j)=>{
  const pts=a.poly||polygon(a),p=roomLabelPoint(a),c=marked(a);
  return `<g data-r8="${a.id}"><polygon points="${pts.map(p=>p.x+','+p.y).join(' ')}" fill="${c}" fill-opacity="${a.id===focus?.34:.065}" stroke="${c}" stroke-opacity=".52" stroke-width="${rad*.11}"/><circle cx="${p.x}" cy="${p.y}" r="${rad}" fill="${c}"/><text x="${p.x}" y="${p.y+rad*.38}" fill="white" font-size="${rad*1.14}" text-anchor="middle">${j+1}</text></g>`
 }).join('');
 const ports=d.items.filter(a=>!a.off&&['entry','door','window','wall'].includes(a.kind)).map(a=>`<line data-r8="${a.id}" x1="${a.x1}" x2="${a.x2}" y1="${a.y1}" y2="${a.y2}" stroke="${a.id===focus?marked(a):a.kind==='wall'?'#253633':marked(a)}" opacity="${a.kind==='wall'&&underlay?.4:.95}" stroke-linecap="round" stroke-width="${a.id===focus?rad:Math.max(a.t,rad*.34)}"/>`).join('');
 const target=idOf(focus),ring=target&&linekind(target.kind)?`<circle cx="${(target.x1+target.x2)/2}" cy="${(target.y1+target.y2)/2}" r="${rad*2.4}" stroke="#cf5924" stroke-width="${rad*.24}" fill="none" pointer-events="none"/>`:'';
 const zoom=`<svg viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="原图、房间与门窗叠合">${underlay?`<image href="${esc(underlay)}" width="${d.width}" height="${d.height}"/>`:''}${areas+ports+ring}</svg>`;
 const entryLink=t.links.find(a=>a.id===entry&&a.kind==='entry');
 const warnEntry=entry&&(!entryLink||entryLink.a!=='@outside'||!entryLink.b||walk.unknown===walk.rooms);
 const entryUI=entry?`<b>已指定入户门</b>${warnEntry?'<p class="warning">还不能辨明内外侧，请在平面中核对门的方向与户界。</p>':''}<p>${walk.reachable} / ${walk.rooms} 个分区有路径，${walk.unreachable} 个未连通，${walk.unknown||0} 个未定。按当前墙、门和家具计算，未校验通行净宽。</p>${button('routes','查看通行路径')}`:
 `<b>${t.suggested?'核对入户门候选':'指定入户门'}</b><p>${!options.length?'未识别出门，请在平面编辑中补画。':t.suggested===focus?'橙圈标记疑似外门。对照原图后确认，系统将复算通行。':'尚无唯一可信外门。请在图上点选门线，或逐一检查列表。'}</p>
 ${options.length?`<select id="doors8" aria-label="选择门"><option value="">选择图上门线</option>${options.map((e,j)=>`<option value="${e.id}" ${e.id===focus?'selected':''}>门 ${j+1} · ${e.external?'临外侧':'内侧或待核'} · ${label(e.other)}${e.paired?'':' · 未接墙'}</option>`).join('')}</select>${options.some(e=>e.id===focus)?button('entry','确认为入户门','primary'):''}`:''}`;
 const rows=rooms.map((a,j)=>`<div class="v8line ${a.id===focus?'v8on':''}"><button data-r8="${a.id}">${j+1}　${esc(roomName(a))}${a.auto?' ?':''}</button><select aria-label="房间 ${j+1} 用途" data-use8="${a.id}">${Object.entries(USE).map(([k,v])=>`<option value="${k}" ${k===(a.use||'other')?'selected':''}>${k==='other'?'待确认':v}</option>`).join('')}</select></div>`).join('');
 const detail=`<div class="v8list"><section>${entryUI}</section>
 <section><b>几何检查 · ${t.issues.length} 项待核</b><p>${s.paired} / ${s.openings} 处门窗两端接墙。${d.rebuild8?.refined?'初次重建将 '+d.rebuild8.refined+' 个分区的边线与墙轴对齐。':''}${changes.length?'初次重建自动调整 '+changes.length+' 处。':''}${s.conflicts?'模型扣除了 '+s.conflicts+' 处重叠洞口。':''}${!t.issues.length?'仍需对照原图核实漏识别。':''}</p>
 ${t.issues.map((x,j)=>`<button class="v8issue ${focus===x.id?'v8on':''}" data-r8="${f(x.id)}">${j+1} · ${esc(x.message)}</button>`).join('')}
 ${changes.length?`<details><summary>查看自动调整</summary>${changes.map((x,j)=>`<button class="v8issue" data-r8="${x.type==='edge'?x.host:x.id}">${j+1} · ${x.type==='edge'?'合并同一墙体的细边线':'门窗端点沿轴接墙'}</button>`).join('')}</details>`:''}</section>
 <section><b>房间用途 · ${rooms.length}</b><p>问号表示候选。点编号定位，选择用途即写入工程，可撤销。</p>${rows}</section>
 <section><b>比例与方向</b><p>${d.ppm?'已设置比例':'未校准比例，三维尺寸仅作示意'} · ${d.north==null?'真北待核':'真北 '+d.north+'°'}</p>${button('scale','设置比例')} ${button('north','设置真北')}</section></div>`;
 show('重建检查　/　'+d.name,`<div id="review8"><div class="v8tools"><div>${[['compare','图模对照'],['flat','分区图'],['world','三维模型']].map(([k,v])=>button(k,v,k===mode?'primary':'')).join('')}</div><span>${s.walls} 段墙　${s.openings} 个门窗　${rooms.length} 个房间</span></div>
 <div class="v8grid"><div class="v8stage ${mode}">${mode!=='world'?`<div class="v8flat">${zoom}<em>${underlay?'原图叠合':'平面分区'} · 点选图元</em></div>`:''}${mode!=='flat'?`<div id="world8"></div>`:''}</div>${detail}</div>
 <div class="v8tools"><span>${button('edit',target?'编辑所选 · '+esc(name(target)):'平面编辑','primary')}${button('undo','撤销')}${button('redo','重做')}</span><span>${button('evaluate','布局分析')}${button('save','保存工程')}${button('glb','导出全高 GLB')}${button('scheme','参数与方案')}</span></div></div>`,1430);
 const root=$('review8'),list=root.querySelector('.v8list');
 if($('world8')){studio3=window.plan3D($('world8'));studio3.draw({...plan,cut:true,selected:focus});studio3.pose(-28,56)}
 const refresh=(id=focus,m=mode,reset=false)=>{let pos=list.scrollTop;review8(m,id);if(!reset)$('review8').querySelector('.v8list').scrollTop=pos};
 function choose(id){if(id&&idOf(id))refresh(id)}
 root.querySelector('[data-eight="undo"]').disabled=!stack.length;
 root.querySelector('[data-eight="redo"]').disabled=!future.length;
 root.onchange=e=>{
  if(e.target.id==='doors8')return choose(e.target.value);
  const id=e.target.dataset.use8,a=idOf(id);
  if(id&&a&&Object.hasOwn(USE,e.target.value)){
   modify(()=>{a.use=e.target.value;a.label=USE[a.use];if(a.use!=='other')a.auto=false;else a.auto=!!a.guess});
   refresh(id)
  }
 };
 root.onclick=e=>{
  let item=e.target.closest('[data-r8]');if(item)return choose(item.dataset.r8);
  let k=e.target.closest('[data-eight]')?.dataset.eight;if(!k)return;
  if(['world','flat','compare'].includes(k))return refresh(focus,k);
  if(k==='entry'&&target?.kind==='door'){
   modify(()=>{target.kind='entry';target.label='入户门';target.auto=false;plan.front=target.id});refresh(focus,mode,true)
  }
  if(k==='edit'){closeBox();vis.base=!!underlay;vis.opacity=.46;setView('plan');if(target)pick(focus)}
  if(k==='undo'||k==='redo'){historyGo(k==='undo');refresh()}
  if(k==='routes')spaceDialog();
  if(k==='evaluate'){closeBox();selected=null;tab='eval';setView('plan');update();$('panel').scrollTop=0}
  if(k==='scale'||k==='north')config(k);
  if(k==='save')saveProject();
  if(k==='scheme')design7();
  if(k==='glb'){
   let m=studio3||ensure3();m.draw({...plan,cut:false,selected:null});
   geoDownload6(m.glb(),'model/gltf-binary','glb',plan.ppm?'全高模型':'全高示意模型-比例未标定');
   if(studio3)m.draw({...plan,cut:true,selected:focus});else render()
  }
 }
}
function route8(){
 const k=location.hash.slice(1);
 if(k==='demo8'){
  let image=new Image();image.onload=async()=>{
   const c=document.createElement('canvas');c.width=image.width;c.height=image.height;c.getContext('2d').drawImage(image,0,0);
   const res=window.planRasterDetect({canvas:c,noMemory:true},0);
   const d={...res,name:'四居示例 · d433',source:'Mendeley Data · c49bkshg2w.1 · d433',width:c.width,height:c.height,boundaryAuto:!!res.boundary.length,ppm:null,north:null,calibrated:false,cut:true,floorHeight:2.9};
   const ring=wallOutline(d);if(ring){d.boundary=ring;d.fromWalls=true}
   init(d,c.toDataURL('image/png'));review8()
  };image.src='data:image/jpeg;base64,'+demoImage8;
 }
 if(k==='site8'){init(clone(siteSample));setView('3d')}
 if(k==='room8')review8();
 if(k==='label8')openStudio6();
 if(k==='learn8')openFeedback5();
 if(k==='space8')spaceDialog();
 if(k==='receive8'&&parent!==window){
  const receive=e=>{if(e.source!==parent||e.data?.type!=='local-plan-8'||!(e.data.file instanceof File))return;
   window.removeEventListener('message',receive);window.read8(e.data.file)
  };
  window.addEventListener('message',receive);parent.postMessage({type:'ready-plan-8'},'*')
 }
}
window.addEventListener('load',route8,{once:true});
