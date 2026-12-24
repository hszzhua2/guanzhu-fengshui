/* Shared, offline scene inspections. All previews are ephemeral, apply is
   a single undo step and preserves the user's original comparison baseline. */
let studio3=null,studioRun=0;
function freeStudio(){
 if(studio3){studio3.dispose();studio3=null}
}
box.addEventListener('close',()=>{if(!box.open){studioRun++;freeStudio()}});
function outLocal(obj,ext,tag,mime='application/json'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([typeof obj==='string'?obj:JSON.stringify(obj,null,2)],{type:mime}));
 a.href=url;a.download=(plan.name||'户型')+'_'+tag+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
const statsBox=(a)=>`<div class="metrics">${a.map(([k,v])=>`<div><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')}</div>`;
const studioDoc=(title,body)=>`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${document.querySelector('style').textContent}body{display:block;height:auto;overflow:auto;margin:25px auto;padding:0 4% 40px;max-width:1100px}article{margin:20px 0;border-top:2px solid var(--green);padding-top:16px;break-inside:avoid}article>svg{width:100%;height:460px;background:white}p{margin:7px 0}@media print{body{padding:0;font-size:10pt}article>svg{height:105mm}article{break-before:page}*{print-color-adjust:exact}}</style><h1>${esc(title)}</h1>${body}</html>`;
function studioArt(d,extra='',mode='plan',labels=true){
 const old=ruleIdx,prev=vis.labels,base=vis.base,iv=vis.items,f=vis.foundation,ol=vis.opacity,sel=selected,tr=trial,tmp=art,ps=points;
 try{
  ruleIdx=-1;vis.base=false;vis.labels=labels;vis.foundation=true;vis.opacity=.19;vis.items=true;selected=null;trial=null;art='';points=[];
  let u=Math.max(d.width,d.height)/655,s=artwork(d,analyze(d),mode,u);
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(d.name)}" viewBox="${[-10*u,-10*u,d.width+20*u,d.height+20*u].join(' ')}" width="100%" height="100%">${s}${extra}</svg>`
 } finally {ruleIdx=old;vis.labels=prev;vis.items=iv;vis.base=base;vis.foundation=f;vis.opacity=ol;selected=sel;trial=tr;art=tmp;points=ps}
}
function spaceDialog(focus='',sight=-1,diam=0){
 freeStudio();let sp=buildSpace(plan,{diameter:diam}),{nodes,edges,sights,stats}=sp;
 const find=id=>nodes.find(n=>n.id===id),name=id=>id==='@outside'?'室外':find(id)?.label||'未接通',pname=id=>idOf(id)?typ(idOf(id)):'待核对';
 let target=find(focus)||nodes.filter(n=>n.reachable&&!n.inferred).sort((a,b)=>b.distance-a.distance)[0]||nodes[0];
 const words={entry:'入户',door:'房门',window:'窗',open:'开敞'};
 let visible=sights.filter(s=>s.a===stats.entry),labels=[...nodes.map(n=>n.label)];
 const plot=(node,s)=>{
  let u=Math.max(plan.width,plan.height)/655,out='';
  for(let [i,n] of nodes.entries()){
   let c=n.reachable==null?'#8a8871':n.reachable?'#157960':'#bc6436';
   if(n.poly?.length>2)out+=poly(n.poly,c,c,n===node?u*2.6:u*.9,'fill-opacity="'+(node===n?.24:.055)+'" stroke-opacity=".65"');
   let tag=(i+1)+' '+n.label.slice(0,9);
   out+=`<g data-zone="${i}" style="cursor:pointer">${chipSvg(n,tag,11.8*u,n===node?c:'#fffef9',n===node?'white':c)}</g>`
  }
  for(let e of edges)if(!node||[e.a,e.b].includes(node.id))out+=circ(e,u*5,e.kind==='window'?'#3a7a98':e.pass?'#c47934':'#9e9a8d','#fff',1.4*u);
  if(s){
   const a=s.from,b=s.to,c=s.visible?'#a24427':'#5d6294';
   out+=line(a,b,'#fff',5*u)+line(a,b,c,2.8*u,'stroke-dasharray="'+7*u+' '+4*u+'"')+circ(a,5*u,c)+circ(b,5*u,c);
   let ob=idOf(s.blocker);if(ob)out+=poly(linekind(ob.kind)?panel(ob):polygon(ob),'#7a639268','#685090',u*2.6);
  }else if(node?.path?.length){
   let arr=node.path;
   out+=`<g pointer-events="none" stroke-linecap="round" stroke-linejoin="round" fill="none"><polyline points="${coords(arr)}" stroke="white" stroke-width="${7*u}"/><polyline points="${coords(arr)}" stroke="#087565" stroke-width="${3.5*u}"/></g>`+circ(arr[0],6*u,'#c45d36','white',u*2)+circ(arr.at(-1),5*u,'#107760','white',2*u)
  }
  return studioArt(plan,out,'plan',false)
 };
 let dest=target?.id;
 const contact=n=>edges.filter(e=>e.a===n.id||e.b===n.id);
 const warning=[...(info.auto||plan.boundaryAuto?['图纸仍有自动候选，以下关系仅供校对。']:[]),...sp.warnings];
 const stat=statsBox([['空间',nodes.length],['入户可达',stats.entry?stats.reachable:'待定'],['连接记录',edges.length],['入口可直视',stats.entry?visible.filter(a=>a.visible).length+' / '+visible.length:'待定']]);
 const title='空间拓扑 · '+plan.name;
 let running=sights[sight];
 const list=nodes.map((n,i)=>`<button class="zn ${n===target?'on':''}" data-zone="${i}"><span>${i+1}　${esc(n.suggest&&n.use==='other'&&!n.inferred?USE[n.suggest]+'？':n.label)}${n.inferred?' *':''}</span><small>${n.reachable==null?'入口待定':n.reachable?lenTxt(plan,n.distance):'未连通'}</small></button>`).join('');
 const route=n=>n.reachable?n.path?.length?`${esc((n.via||[]).map(name).join(' → '))}　·　约 ${lenTxt(plan,n.distance)}`:'已连通':n.reachable==null?'请先指定入户门。':'本次未连通，核对墙线、门洞、家具及门窗分类。';
 const detail=n=>`<h3>${esc(n.label)}　${chip(n.inferred?'推测分区':USE[n.use]||'未分类')}</h3>
  <p>${route(n)}</p>
  ${row('包含图元',n.items.map(id=>esc(pname(id))).join('、')||'无')}
  ${contact(n).map(e=>row(esc(words[e.kind]||'开口')+(e.pass?' · 可通行':' · 不作通路'),esc(name(n.id===e.a?e.b:e.a)))).join('')}
  <p>${esc(n.reason||'用途以当前标注为准。')}</p>`;
 const legend=running?`<b>${esc(pname(running.a))} → ${esc(pname(running.b))}</b>　${running.visible?'中心线未见遮挡':'被'+esc(pname(running.blocker))+'遮挡'}`:target?`<b>${esc(target.label)}</b>　${route(target)}`:'补画房间和入口，或先核对墙线。';
 const canAccept=target&&(target.inferred&&target.box?.w>.45&&target.box?.h>.45||target.suggest&&target.suggest!==target.use);
 show(title,`<div class="studio"><div><div class="spread wrap"><div class="row"><b>通行与视线</b>${btn('spacejson','导出关系','download','bare')}</div><label class="sub">通行试算 <select id="footSize">${pickOpts(plan.ppm?{0:'点通行','0.5':'直径 0.50 m','0.65':'直径 0.65 m','0.8':'直径 0.80 m'}:{0:'点通行'},diam)}</select></label></div>
  <div class="studioMap" id="topoMap">${plot(target,running)}</div><div class="tip gap6">${legend}</div><p class="tiny">点击房间看路径。绿色为可达，橙色为未连通，* 为推测区。路径终点靠近房间中心的可走点。窗与通道分开判读。</p></div>
  <div class="studyRail">${stat}
   ${warning.length?'<div class="warning gap">'+warning.slice(0,4).map(esc).join('<br>')+'</div>':''}
   <div class="zoneGrid gap">${list}</div>
   ${target?detail(target)+`<div class="row wrap">${!target.inferred?`<button data-select="${esc(dest)}" class="edge">校对房间</button>`:''}${canAccept?btn('adoptRoom',target.inferred?'添加为候选房间':'标为'+esc(USE[target.suggest]),'check','primary'):''}</div>`:''}
   <div class="sep"></div><b>视线检查</b>
   <p>门洞中心连到家具中心，另查墙与屏风。与门宽直投的检查口径不同。</p>
   <select class="wide" id="look"><option value="-1">返回通行路径</option>${sights.map((s,i)=>`<option value="${i}" ${sight===i?'selected':''}>${esc(pname(s.a))} → ${esc(pname(s.b))}　${s.visible?'可见':'有遮挡'}</option>`).join('')}</select>
   <details class="gap"><summary>查看全部连接 · ${edges.length}</summary>${edges.map(e=>row(words[e.kind]||e.kind,esc(name(e.a)+' ↔ '+name(e.b)))).join('')}</details>
   <p class="tiny">门按开启，通行以二维栅格估算。直径是试验参数，未模拟门扇开启、台阶或实测通行净宽。</p>
   ${btn('solve','比较调整方案','compare','edge wide')}
   </div></div>`,1130);
 $('footSize').onchange=e=>spaceDialog(dest,-1,+e.target.value);
 $('look').onchange=e=>spaceDialog(dest,+e.target.value,diam);
 $('pop').querySelector('.studio').onclick=e=>{
  let k=e.target.closest('[data-zone]')?.dataset.zone;
  if(k!=null)spaceDialog(nodes[+k].id,-1,diam)
 };
 $('pop').querySelector('[data-act=spacejson]').onclick=()=>outLocal({name:plan.name,ppm:plan.ppm,diameter:diam,...sp},'json','空间拓扑');
 if(canAccept)$('pop').querySelector('[data-act=adoptRoom]').onclick=()=>{
  let n=target,use=n.suggest||n.use||'other';
  if(n.inferred&&plan.items.length>=600)return toast('已到 600 个图元上限');
  closeBox();modify(()=>{
   let a=n.inferred?{...inferredRoomShape(n),id:uid(),kind:'room'}:idOf(n.id);
   Object.assign(a,{use,label:USE[use]||n.label,auto:true});delete a.guess;delete a.vote;delete a.fromSymbol;if(n.inferred)plan.items.push(a);selected=a.id;tab='edit'
  });page('right');toast('已写入矩形候选，请对照底图核实用途和边界。')
 }
}
function studioReport(d,table){
 if(!d.items.some(a=>a.kind==='room'||a.kind==='door'))return '';
 const s=buildSpace(d),byId=id=>s.nodes.find(n=>n.id===id)?.label||'未接通';
 return '<h2>空间关系与通行</h2><p>按点通行、门开启估算，路径长度从入户门到各区代表点。推测区另列，未连通可能来自漏画门、错分窗或家具遮挡。</p>'+
 table(['空间','动线','所含家具','用途依据'],s.nodes.map(n=>[n.label+(n.inferred?'（推测）':''),n.reachable==null?'入口待定':n.reachable?n.via.map(byId).join(' → ')+' · '+lenTxt(d,n.distance):'未连通',n.items.map(id=>d.items.find(a=>a.id===id)).filter(Boolean).map(typ).join('、')||'—',n.reason||USE[n.use]]))+
 s.warnings.map(x=>'<p>'+esc(x)+'</p>').join('')
}
function compareArt(d,q){
 let extra='',u=Math.max(d.width,d.height)/655;
 if(q)for(let m of q.moves){
  const a=m.b,p=m.item;
  extra+=poly(polygon(a),'#77619119','#755894',2.2*u,'stroke-dasharray="'+7*u+' '+4*u+'"');
  extra+=poly(polygon(p),'#145c4c24','#126452',2.6*u);
  let k=center(a);
  for(let step of m.path){let end=plus(k,step);extra+=arrow(k,end,'#a44426',Math.min(3*u,distance(k,end)/5));k=end}
 }
 return studioArt(q?moveDoc(d,q.moves):d,extra)
}
function moveDetails(d,q){
 return q.moves.map((m,i)=>{
  const n=q.route[i],changed=m.from!==m.to;
  return `<h3>${esc(typ(m.b))}　·　${esc(typ(m.room))}</h3>
  <p><b>${m.path.map(v=>deltaLabel(d,v)).join('，再')}</b>。${m.b.kind==='bed'?'请复核床侧起身空间、窗帘和柜门。':'请复核门扇开启、插座及操作空间。'}</p>
  ${row('入户至该区',n.every(Number.isFinite)?lenTxt(d,n[0])+' → '+lenTxt(d,n[1]):'待核对')}
  ${row('中心落位',esc(m.from)+(changed?' → '+esc(m.to):d.north!=null?' · 不变':''))}
  ${row('左 / 右 / 上 / 下余量',q.clear[i].map(v=>round(v/d.ppm,2)).join(' / ')+' m')}`
 }).join('')
}
function strategyNote(d,r){
 return `<p>${d.north==null?'真北未知，暂停方位对照。':'按全户立极和真北对照家具中心。'}家具平移时，门、主、灶的取点保持原设置。传统方位与几何匹配率分开列示。</p>
 <p>在同一房内按 0.10 m 步长搜索直移或两段折移，复核完整扫过的范围。复算现有规则，保留原先连通的已标房间。${r.diameter?'通行复核按直径 '+r.diameter.toFixed(2)+' m 的圆形足迹。':'通行复核按点通行。'}门视作开启，不模拟搬运转身或门扇扫掠。</p>
 <p>余量按图面方向量至房界或最近墙、窗、屏风及家具的投影。第二宽侧余量便于比较两侧空间。长度为各段移动之和。试摆参数仅用于比较，有限搜索不保证全局最优。</p>`
}
function solveDialog(){
 freeStudio();
 const d=clone(plan),choices=d.items.filter(canRelocate),base=analyze(d);
 let options={priority:'balance',diameter:.5,locked:[],radius:1.6};
 show('方案比较 · '+plan.name,`<div class="solveHead">
 <label>偏好<select id="pref">${pickOpts({balance:'优先减少冲突',cost:'优先少搬动',privacy:'优先卧室隐私',clear:'优先两侧余量'},'balance')}</select></label>
 <label>通行直径<select id="diam"><option value=".5">0.50 m</option><option value=".65">0.65 m</option><option value=".8">0.80 m</option><option value="0">点通行</option></select></label>
 <label>总移距上限 / 件<select id="radius"><option value="1.6">1.60 m</option><option value=".8">0.80 m</option><option value="2.4">2.40 m</option></select></label>
 ${plan.north!=null?'<label><input type="checkbox" id="lockz">保持九宫落位</label>':''}
 <button class="primary" id="runSolve">重新搜索</button>
 </div>
 ${choices.length?`<details class="gap"><summary>锁定不移动的家具 · 已固定的对象自动排除</summary><div class="row wrap sub gap6">${choices.map(a=>`<label><input type="checkbox" data-lock="${esc(a.id)}">${esc(typ(a))}</label>`).join('')}</div></details>`:''}
 <div id="solver"></div>`,1180);
 const wrap=$('solver'),run=$('runSolve');
 async function go(){
  let token=++studioRun;freeStudio();run.disabled=true;
  wrap.innerHTML='<p class="tip gap">检查房间边界、移动路径与门前留空，逐案复算中…</p>';
  options={priority:$('pref').value,diameter:+$('diam').value,radius:+$('radius').value,keepZone:!!$('lockz')?.checked,locked:$$('[data-lock]:checked').map(a=>a.dataset.lock)};
  await pause();
  let r;
  try{r=await layoutSearch(d,options)}catch(e){wrap.innerHTML='<p class="warning">'+esc(e.message)+'</p>';throw e}finally{run.disabled=false}
  if(token!==studioRun||!wrap.isConnected||!box.open)return;
  const {list,old}=r,nm=idx=>idx<0?'当前布局':'方案 '+'ABCD'[idx];
  const msg=`<div class="tip gap">${r.visited} 个位移通过房界初筛，${r.feasible} 个减少冲突。选取 ${r.checked} 个复核通行与入户视线，排除 ${r.blocked} 个。</div>`;
  const pending=l=>l.length?`<div class="warning gap"><b>仍需复核 · ${l.length} 处</b>${l.map(h=>`<p>${esc(h.desc)} ${esc(h.how)}</p>`).join('')}</div>`:'<p class="tip gap">已查项未见触发，请核实现场条件与待补项。</p>';
  let keys=base.points.map(x=>x.k+' '+(x.g?x.g+'卦'+(x.star?'·'+x.star:''):'待定')).join('　');
  const note=`<div class="tip gap6">${esc(keys)}<br>匹配率只统计可查类别。床位余量和通行试验单列，传统星名不参与计分。</div>`;
  const title=d.name+' · 布局比较';
  let report=()=>studioDoc(title,`<p>${esc($('pref').selectedOptions[0].text)}　单件上限 ${options.radius} m　${options.keepZone?'锁定九宫落位':'可改变九宫落位'}　${options.locked.length} 件另行锁定</p>`+msg+note+strategyNote(d,r)+[null,...list].map((q,i)=>`<article><h2>${nm(i-1)}　·　${(q?.r||base).score??'—'}%　${q?'消除 '+q.names.join('、'):''}</h2>${compareArt(d,q)}${q?moveDetails(d,q):''}${pending(q?.hits||old)}</article>`).join(''));
  let index=list.length?0:-1,mode='plan';
  function showPick(k){
   freeStudio();index=k;
   const q=list[k],now=q?moveDoc(d,q.moves):d;
   let intro=r.reason.length?'<div class="warning gap">'+r.reason.map(esc).join('。')+'</div>':'';
   const summaries=[null,...list].map((m,i)=>{
    let z=m?.r||base,h=m?.hits||old;
    return `<button class="solution ${i===k+1?'on':''}" data-pick="${i-1}"><div class="spread"><b>${nm(i-1)}</b><strong>${z.score==null?'—':z.score+'%'}</strong></div><span>${m?esc(m.moves.map(x=>typ(x.b)).join('、')):'原位置'} · ${m?lenTxt(d,m.len):'无移动'}</span><small>${h.length} 处复核${m?'　消除 '+m.removed.length+' 处':''}</small></button>`
   }).join('');
   wrap.innerHTML=`<div class="solGrid gap">${summaries}</div>
   <div class="studio gap"><div><div class="spread"><div class="switch"><button id="tryPlan" class="${mode==='plan'?'on':''}">平面叠图</button><button id="try3" class="${mode==='3d'?'on':''}">三维试摆</button></div>${list.length?'<button class="bare" id="saveVariants">'+icon('download')+'保存全部对比</button>':''}</div>
    <div class="studioMap testMap" id="newMap">${mode==='plan'?compareArt(d,q):''}</div><div class="tiny">${mode==='3d'?'拖动旋转，滚轮缩放。':q?'紫色虚线为原位置，绿色框为新位置，棕红箭头为移动方向。':'当前布局未改动。'}</div>
    </div><div class="studyRail">
    <div class="spread"><h2>${nm(k)}</h2>${q?'<button class="primary" id="takeLayout">应用此方案</button>':btn('space','看空间拓扑','plan','edge')}</div>
    ${q?`<div class="tip gap"><b>消除 ${q.names.join('、')}</b>　${q.before} → ${q.reach} 个已标房间可达<br>${q.removed.map(h=>'原状 · '+esc(h.desc)).join('<br>')}</div>${moveDetails(d,q)}`:intro+(!list.length?'<div class="row wrap gap6">'+(base.auto?btn('list','校对图元','list','edge'):'')+(!d.ppm?btn('cfg-scale','标比例','ruler','edge'):'')+(d.boundaryAuto?btn('cfg-bounds','核对户界','plan','edge'):'')+'</div>':'')}
    ${note}
    ${pending(q?.hits||old)}
    <details class="gap"><summary>搜索范围与依据</summary>${msg}${strategyNote(d,r)}${btn('method','对照原典','file','bare')}</details></div></div>`;
   if(mode==='3d'){studio3=window.plan3D($('newMap'));studio3.draw(now)}
   $('tryPlan').onclick=()=>{mode='plan';showPick(index)};
   $('try3').onclick=()=>{mode='3d';showPick(index)};
   if($('saveVariants'))$('saveVariants').onclick=()=>outLocal(report(),'html','多方案比较','text/html;charset=utf-8');
   $$('[data-pick]').forEach(b=>b.onclick=()=>showPick(+b.dataset.pick));
   if(q)$('takeLayout').onclick=()=>{
    if(JSON.stringify(plan)!==JSON.stringify(d))return solveDialog();
    freeStudio();closeBox();view=mode;tab='eval';selected=null;points=[];tool='select';art='';vis.items=true;vis.base=true;
    modify(()=>{plan=moveDoc(plan,clone(q.moves))});page();$('panel').scrollTop=0;toast('已应用'+nm(index)+'。可撤销，原案保留。')
   }
  }
  showPick(index)
 }
 $('pop').onchange=e=>{if(e.target.closest('.solveHead,[data-lock]'))go()};
 run.onclick=go;go()
}
