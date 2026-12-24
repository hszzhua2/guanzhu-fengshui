const policy7={balance:'综合调整',light:'少搬动',clear:'留出余量',private:'私密与靠墙'};
function design7(auto=false){
 let source=clone(plan),d=clone(plan),profile={floorHeight:source.floorHeight||2.9,...settings7(source)},local=Object.create(null);
 const links=source.items.filter(a=>!a.off&&['wall','entry','door','window'].includes(a.kind)),byId=id=>source.items.find(a=>a.id===id);
 let selected7='',cut=true,mode='model',result=null,index=0,generation=0,scene,err='',pending=false,view7='ax',now=source,activeTab=auto?'solve':'build';
 const actions=(id,label,c='')=>`<button id="v7${id}" class="${c}">${label}</button>`;
 const num=(key,t,val,min,max,step=.01)=>`<label>${t}<input type="number" data-prop7="${key}" id="v7${key}" min="${min}" max="${max}" step="${step}" value="${round(val,3)}"></label>`;
 const rooms=emptyRooms7(d),movable=d.items.filter(a=>!a.off&&canRelocate(a)),add=!movable.length&&rooms.length;
 const fields=[['floorHeight','层高',2,10],['slab','楼板厚',.04,.6],['door','门顶高',1,6],['sill','窗台高',0,5],['head','窗顶高',.2,8],['section','剖切高',.3,6]];
 show('参数化三维与方案　/　'+d.name,`<div id="hub7">
 <div class="v7line"><div class="v7switch">${actions('model','三维模型','active7')}${actions('plan','平面差异')}${actions('top','俯视')}${actions('ax','轴测')}${actions('cut','显示全高')}</div>
 <div class="v7switch"><a href="./建筑识图7.0-识别与方案实测.html" target="_blank" rel="noopener">7.0 实测 ↗</a>${actions('glb','导出 GLB')}${actions('export','构件与方案 JSON')}${actions('apply','应用当前预览','primary7')}</div></div>
 <div class="v7layout"><div class="v7main"><div class="v7stage"><div id="v7world"></div><div id="v7map" hidden></div><div id="v7chip"></div></div><div id="v7cards"></div></div>
 <div class="v7aside"><div class="v7tabs">${actions('build','模型参数')}${actions('solve','生成方案')}${actions('audit','构件清单')}</div>
 <div id="v7scroll">
 <section id="v7part-build">
 <div class="v7sub">整体参数　/　米</div><div class="v7fields">${fields.map(([k,label,min,max])=>num(k,label,profile[k],min,max)).join('')}</div>
 <div class="v7sub">单件参数</div><label>选择构件<select id="v7item"><option value="">全局 · 不选单件</option>${links.map((a,i)=>`<option value="${esc(a.id)}">${i+1}　${esc(typ(a))} · ${esc(a.id)}　${lenTxt(source,distance(...ends(a)))}</option>`).join('')}</select></label><div id="v7local"></div>
 <p>高度相对完成地面。构件高度和楼板厚度采用示意初值，请对照剖面核实。墙厚修改会同步平面图元。</p>
 <div class="v7pair">${actions('reset','恢复进入时参数')}${actions('next','试算方案','primary7')}</div></section>
 <section id="v7part-solve">
 <div class="v7fields"><label>调整方式<select id="v7type"><option value="move">已有家具移位</option><option value="add" ${add?'selected':''}>空房补配</option></select></label>
 <label>首选策略<select id="v7goal">${pickOpts(policy7,'balance')}</select></label>
 <label>通行试验直径<select id="v7dia"><option value=".5">0.50 m</option><option value=".65">0.65 m</option><option value=".8">0.80 m</option><option value=".9">0.90 m</option></select></label>
 <label id="v7lim">单件移动上限<select id="v7range"><option value="1.6">1.60 m</option><option value=".8">0.80 m</option><option value="2.4">2.40 m</option></select></label>
 <label id="v7size">拟增床宽<select id="v7bed"><option value="1.5">1.50 m</option><option value="1.2">1.20 m</option><option value="1.8">1.80 m</option></select></label></div>
 <div id="v7extra"><label>补配范围<select id="v7room"><option value="">自动选择可达空房</option>${rooms.map(r=>`<option value="${esc(r.id)}">${esc(typ(r))} · ${esc(r.id)}</option>`).join('')}</select></label><p>拟增家具为示意，单间最多一件，最多四间。床长 2 m，沙发 2.15 × 0.91 m，餐桌 1.4 × 0.82 m，书桌 1.2 × 0.6 m。到场搬入路线待核。</p></div>
 <div id="v7locks"><details><summary>锁定不移动的家具 · ${movable.length} 件</summary>${movable.map(a=>`<label class="v7check"><input type="checkbox" data-lock7="${esc(a.id)}">${esc(typ(a))} · ${esc(a.id)}</label>`).join('')}</details>
 <label class="v7check"><input type="checkbox" ${d.north==null?'disabled':''} id="v7zone">保留原九宫落位${d.north==null?' · 真北待核':''}</label></div>
 ${actions('run','生成并比较方案','primary7')}<div id="v7detail"></div>
 <details><summary>筛选依据与局限</summary><p>先保留原可达房间，并排除新增命中或加重的冲突、入户新增直视床灶。平移检查家具扫过的范围。再按所选偏好对复核项、隐私、靠墙、移距和余量排序，在候选中选取不同方案。余量取每件调整家具四向净空的第二大值，再取这些值的最小值，不代表最窄通道。床及沙发按背侧与实墙的投影判断靠墙。通行按平面圆盘估算，不模拟完整门扇开启、人员姿态或搬家过程。</p><p>门主灶与九宫作传统文化对读，星名不计入排序。尺寸和舒适偏好需现场复核。</p></details>
 <button data-act="solve">打开原有平移分析</button></section>
 <section id="v7part-audit"></section></div></div></div>
 <div id="v7msg" role="status"></div></div>`,1510);
 const el=k=>$('v7'+k),msg=t=>{if(el('msg'))el('msg').textContent=t},bind=(k,fn)=>el(k).onclick=fn,choose=()=>result?.variants?.[index-1];
 const model=studio3=window.plan3D(el('world'));
 function typeUpdate(){
  let adding=el('type').value==='add';
  for(let k of ['extra','size'])el(k).hidden=!adding;
  for(let k of ['locks','lim'])el(k).hidden=adding
 }
 function tab7(k){
  activeTab=k;
  for(let name of ['build','solve','audit']){el('part-'+name).hidden=k!==name;el(name).classList.toggle('active7',k===name)}
  el('scroll').scrollTop=0;if(k==='audit')inventory();draw7()
 }
 function inventory(){
  scene=assembly7(d);
  const row=(k,v)=>`<div class="v7metric"><span>${k}</span><strong>${esc(v)}</strong></div>`;
  el('part-audit').innerHTML=`<div class="v7sub">户界及构件　/　示意工程量</div>${row('户界投影',scene.area?scene.area+' m²':'待标定')+row('墙体实例',scene.segments.length+' 段')+row('扣除开口后墙轴长',scene.wallLength==null?'未定标':round(scene.wallLength,2)+' m')+row('开口已关联',scene.openings.filter(a=>a.hostIds.length).length+' / '+scene.openings.length)}
  <div class="v7sub">开口　/　宽 × 净高</div>${scene.openings.map(h=>`<button data-part7="${esc(h.id)}">${esc(typ(byId(h.id)))} · ${esc(h.id)}　${h.width==null?'—':round(h.width,2)} × ${h.height} m ${h.hostIds.length?'':' · 待配墙'}</button>`).join('')}
  <details><summary>墙段及厚度</summary>${scene.segments.map(t=>`<button data-part7="${esc(t.wallId)}">${esc(t.id)} · ${esc(t.wallId)}　${t.length?round(t.length,2)+' m / '+Math.round(t.thickness*1000)+' mm':'比例待定'}</button>`).join('')}</details>
  <p>${scene.warnings.length?'需核对 '+scene.warnings.length+' 项。'+esc([...new Set(scene.warnings)].slice(0,5).join(' · ')):'未发现墙网关联异常，仍需核对开口与标高。'}</p>`;
  el('part-audit').querySelectorAll('[data-part7]').forEach(b=>b.onclick=()=>{el('item').value=b.dataset.part7;localForm();tab7('build')})
 }
 function localForm(){
  selected7=el('item').value;
  let a=byId(selected7),r=el('local');if(!a){r.innerHTML='';return}
  let q=local[selected7]||a.build7||{},isWin=a.kind==='window',wall=a.kind==='wall';
  let top=q.top??(isWin?profile.head:wall?profile.floorHeight:profile.door);
  r.innerHTML=`<div class="v7fields">${num('partTop',wall?'墙顶高':'洞口顶高',top,.3,10)}${isWin?num('sill2','单窗台高',q.sill??profile.sill,0,5):wall&&d.ppm?num('thick','墙厚',q.t??a.t/d.ppm,.025,1.5,.005):''}</div>${actions('unlink','跟随整体参数')}`;
  bind('unlink',()=>{local[selected7]={reset:true};localForm();sync7()})
 }
 function checkField(t){
  const v=+t.value,ok=t.value!==''&&Number.isFinite(v)&&v>=+t.min&&v<=+t.max;
  t.setAttribute('aria-invalid',String(!ok));return ok
 }
 function sync7(e){
  if(!el('world'))return;generation++;result=null;index=0;pending=false;el('run').disabled=false;
  err='';let a=byId(selected7);
  for(const f of fields){let t=el(f[0]);if(!checkField(t))err=f[1]+' 应在 '+t.min+' 至 '+t.max+' m 之间';else profile[f[0]]=+t.value}
  if(e&&a&&el('local').contains(e.target)){
   let q={};
   for(const [key,name] of [['partTop','top'],['sill2','sill'],['thick','t']])if(el(key)){
    if(!checkField(el(key)))err='请检查单件参数的范围。';else q[name]=+el(key).value
   }
   if(!err)local[selected7]=q
  }
  if(!err){
   const next=applied7(source,profile,local);err=checkBuild7(next);
   if(!err&&next.items.some(a=>a.kind==='wall'&&(!Number.isFinite(a.t)||a.t<=0)))err='墙体厚度必须大于零。';
   if(!err){d=next;scene=assembly7(d);if(a&&e&&!el('local').contains(e.target))localForm()}
  }
  for(let key of ['run','apply','glb','export'])el(key).disabled=!!err;
  el('item').disabled=!!err;draw7()
 }
 function currentDoc(){return choose()?set7(d,choose().moves):d}
 function draw7(){
  let q=choose();now=currentDoc();
  let focus=activeTab==='build'&&selected7?selected7:null;
  el('map').hidden=mode==='model';el('world').hidden=mode!=='model';
  if(mode==='model'){model.draw({...now,cut,selected:focus});model.resize()}
  else {
   let extra='';
   for(let z of q?.moves||[]){
    let t=Math.max(d.width,d.height)/485;
    if(z.b){
     extra+=poly(polygon(z.b),'#77619119','#745594',1.1*t,'stroke-dasharray="'+4*t+' '+2*t+'"');
     let p=center(z.b);
     for(let u of z.path){let n=plus(p,u);extra+=arrow(p,n,'#ac4316',Math.min(t*2,distance(p,n)/5));p=n}
    }
    extra+=poly(polygon(z.item),'#15766833','#126452',1.5*t)
   }
   el('map').innerHTML=studioArt(now,extra)
  }
  for(let k of ['model','plan'])el(k).classList.toggle('active7',mode===k);
  el('cut').textContent=cut?'显示全高':'恢复剖切';
  el('chip').textContent=(q?'方案 '+String.fromCharCode(64+index)+' · '+policy7[q.goal]:'原布置')+'　/　'+(mode==='model'?(cut?'剖切 '+profile.section+' m':'层高 '+profile.floorHeight+' m'):'紫虚线为原位')+(d.ppm?'':'　示意比例');
  el('apply').textContent=q?'应用方案 '+String.fromCharCode(64+index):'应用模型参数';
  msg(err||(!d.ppm?'未校准平面比例，三维为示意。请先在标注台确认尺寸。':d.boundaryAuto||d.items.some(a=>a.auto)?'当前图纸含待核候选，可预览建模。生成方案前需确认户界及图元。':'拖动旋转 · 滚轮缩放 · 右键平移　｜　修改与方案均先预览，应用后可一步撤销。'));
  if(err)return;
  cards();detail()
 }
 function cards(){
  const list=result?.variants||[],r=result||{old:geoConflicts(analyze(d))};
  const ch=scene||assembly7(d);
  el('cards').classList.toggle('multi7',!!list.length);
  if(!list.length){
   el('cards').innerHTML=`<div class="v7overview">${[['墙体实例',ch.segments.length+' 段'],['门窗开口',ch.openings.length+' 处'],['户界投影',ch.area?round(ch.area,1)+' m²':'待定标'],['复核项',r.old.length+' 处']].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;return
  }
  el('cards').innerHTML=[null,...list].map((q,i)=>`<button data-case7="${i}" class="${i===index?'active7':''}"><b>${i?String.fromCharCode(64+i)+'　'+policy7[q.goal]:'原布置'}</b><span>${q?(q.extended?'拟增 '+q.extended+' 件':'搬 '+q.moves.length+' 件 / '+q.distance.toFixed(1)+' m'):'未调整'}　·　${q?q.hits.length:r.old.length} 项待核</span><small>可达 ${q?q.reach:r.start}/${r.rooms} 间${q?'　余量 '+q.free.toFixed(2)+' m':''}</small></button>`).join('');
  el('cards').querySelectorAll('button').forEach(b=>b.onclick=()=>{index=+b.dataset.case7;draw7()})
 }

 function detail(){
  if(pending){el('detail').innerHTML='<p>正在检验碰撞、入户视线和房间可达性…</p>';return}
  const q=choose(),proof=evidence6(now,wallGraph6(now)),hits=q?.hits||result?.old||geoConflicts(analyze(now));
  const tr=proof.points.map(t=>t.id+' '+(t.confirmed&&t.sector?t.sector+'卦':'待核')).join('　');
  el('detail').innerHTML=`${result?.reason?.length?'<div class="v7warn">'+esc(result.reason.join('。'))+' <button data-act="studio6">去标注台</button></div>':''}
  ${result?.stats?.probed?`<p>已试算 ${result.stats.probed} 套，${result.stats.traffic} 套复核通行，排除 ${result.stats.rejected} 套。</p>`:''}
  ${q?`<div class="v7sub">方案 ${String.fromCharCode(64+index)}　/　${policy7[q.goal]}</div>
  ${q.moves.map((m,i)=>`<div class="v7move"><b>${esc(typ(m.item))} · ${esc(typ(m.room))}</b><br>${m.b?esc(m.path.map(v=>deltaLabel(d,v)).join('，再')):`中心距图左 ${round(center(m.item).x/d.ppm,2)} m、距图顶 ${round(center(m.item).y/d.ppm,2)} m，转角 ${m.item.rot}°`}
  <small>${esc(m.b&&m.from!==m.to?m.from+' → '+m.to:m.to)}　${q.routes[i].every(Number.isFinite)?'入口路径 '+q.routes[i].map(z=>lenTxt(d,z)).join(' → '):''}</small></div>`).join('')}
  <p>减少 ${q.removed.length} 处${q.removed.length?' · '+esc([...new Set(q.removed.map(a=>a.name))].join('、')):''}。床或沙发背靠实墙 ${q.backed} 件。</p>`:''}
  <div class="v7note">${esc(tr)}<br>${d.north==null?'真北未定，暂不推断方位。':'按当前户界和取点对读，星名不参与评分。'}</div>
  <details ${hits.length&&hits.length<=3?'open':''}><summary>仍需核查 ${hits.length} 处</summary>${hits.map(h=>`<p><b>${esc(h.name)}</b>　${esc(h.desc)}<br>${esc(h.how)}</p>`).join('')||'<p>本次已查项目未发现触发，缺图元项目不作判断。</p>'}</details>`
 }
 function options(){
  return {goal:el('goal').value,diameter:+el('dia').value,radius:+el('range').value,add:el('type').value==='add',room:el('room').value,bedWidth:+el('bed').value,locked:[...el('locks').querySelectorAll('input[data-lock7]:checked')].map(t=>t.dataset.lock7),keepZone:el('type').value==='move'&&el('zone').checked}
 }
 async function run(){
  if(err)return;
  const g=++generation,settings=options(),cancel=()=>g!==generation||!box.open||model!==studio3;
  tab7('solve');pending=true;el('run').disabled=true;el('apply').disabled=true;el('export').disabled=true;
  result=null;index=0;draw7();await new Promise(r=>setTimeout(r,50));
  let res;
  try{
   if(cancel())return;
   res=await schemes7(d,{...settings,cancel})
  }catch(e){res={variants:[],old:geoConflicts(analyze(d)),reason:[e.message]}}
  if(cancel())return;
  result=res;index=result.variants.length?1:0;pending=false;
  el('apply').disabled=el('export').disabled=el('run').disabled=false;draw7()
 }
 bind('apply',()=>{
  if(err||pending)return;
  let next=clone(currentDoc());next.cut=cut;
  if(checkBuild7(next))return msg(checkBuild7(next));
  if(plan.items.length!==source.items.length||plan.name!==source.name)return msg('原图已变更，请重新打开三维方案。');
  closeBox();modify(()=>{plan=next});setView('3d');toast('预览已应用，可撤销。')
 });
 bind('export',()=>{
  const q=choose(),now=currentDoc();
  outLocal({schema:'cn.house.alternatives.7',name:d.name,assumptions:options(),assembly:assembly7(now),original:d,selected:index,chosenPlan:now,
   originalChecks:geoConflicts(analyze(d)),reasoning:evidence6(now,wallGraph6(now)),search:result?.stats,variants:result?.variants||[],warnings:result?.reason||[]},'json','参数化方案')
 });
 bind('glb',()=>{
  const now=currentDoc(),opts={...now,cut:false};
  model.draw(opts);geoDownload6(model.glb(),'model/gltf-binary','glb','全高模型-'+(index?'方案'+String.fromCharCode(64+index):'原布置'));draw7();msg('已导出当前布置的全高 GLB，包含构件标识和三维参数。')
 });
 for(let k of ['model','plan','ax','top'])bind(k,()=>{
  mode=k==='plan'?'plan':'model';draw7();if(['top','ax'].includes(k))model.pose(...(k==='ax'?[-31,52]:[0,89.9]))
 });
 bind('cut',()=>{cut=!cut;mode='model';draw7()});
 bind('reset',()=>{
  profile={floorHeight:source.floorHeight||2.9,...settings7(source)};local=Object.create(null);
  fields.forEach(([n])=>el(n).value=profile[n]);el('item').value='';localForm();sync7()
 });
 for(let k of ['solve','build','audit'])bind(k,()=>tab7(k));
 el('item').onchange=()=>{localForm();draw7()};
 el('part-build').onchange=e=>{if(e.target.hasAttribute('data-prop7'))sync7(e)};
 el('part-solve').onchange=()=>{generation++;pending=false;typeUpdate();el('run').disabled=el('apply').disabled=el('export').disabled=!!err;result=null;index=0;draw7()};
 bind('run',run);bind('next',run);typeUpdate();scene=assembly7(d);tab7(activeTab);
 if(auto)run()
}
