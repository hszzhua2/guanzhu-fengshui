function equipment5(a){
 const types=['餐椅','椅子','水槽 / 盥洗盆','坐便器','浴缸','冰箱','洗衣机','柜体'];
 return `<label class="field gap">设备细分<select id="device5"><option value="">自定名称</option>${types.map(t=>`<option ${a.label===t?'selected':''}>${t}</option>`).join('')}</select></label>`
}
async function openFeedback5(section='audit',message=''){
 const f=feedback5;
 await f.ready;
 const d=f.session,prefs=f.prefs,docs=[...f.records.values()].reverse(),pending=[...f.drafts.values()].sort((a,b)=>b.at-a.at);
 const jobs=d.netChanges,memory=f.trainSet(),sum=docs.reduce((n,r)=>n+r.samples.length,0);
 const name=a=>a?(a.kind==='annotation'?(({names:'房名',marks:'图例',dims:'尺寸'})[a.layer]||'标注')+' · '+a.label+' · '+(a.status==='confirmed'?'已核':a.status==='rejected'?'退回':'待核')+(a.use?' / '+USE[a.use]:''):a.kind==='room'?(USE[a.use]&&a.use!=='other'?USE[a.use]:a.guess?USE[a.guess]+'？':a.label):a.label||NAMES[a.kind]):'—';
 const describe=a=>{if(!a)return '—';const g=a.geometry;return esc(name(a))+' · '+(g.bbox?g.bbox.map(v=>round(v)).join(', ')+(g.type==='polygon'?' / '+g.points.length+' 顶点':''):g.type==='line'?g.points.map(p=>p.map(n=>round(n)).join(',')).join(' → ')+' / 厚 '+round(g.thickness||0):g.points.length+' 个边界点')};
 const verb={edit:'修改',add:'新增',delete:'删除',confirm:'确认'};
 const stats=`<div class="learnStats"><div><b>${jobs.length}</b>当前净修改</div><div><b>${sum}</b>已审标注</div><div><b>${memory.length}</b>相似特征</div><div><b>${docs.length}</b>已审批次</div></div>`;
 const changes=jobs.map((r,i)=>`<label class="record5"><input type="checkbox" data-pos="${i}"><strong>${verb[r.op]}</strong><span>${describe(r.before)}</span><span>${describe(r.after)}</span></label>`).join('');
 const review=`<div class="spread"><b>${esc(d.title)}　·　${d.width} × ${d.height} px</b><button class="bare" id="all5">全选 / 取消</button></div>
 <div class="small5">只勾选与原图相符的修改。试摆方案和未核实建议请勿纳入。框坐标按左、上、宽、高排列。</div>
 <div class="scroll5">${changes?'<div class="record5 caption5"><i></i><b>操作</b><span>原识别 / 原标注</span><span>人工校对后</span></div>'+changes:'<div class="empty">还没有待审修改。点选平面上的房间改用途、拖动顶点或沿隔墙拆分，也可补画和删除门窗家具。每次操作会写入草稿，撤销后不再计入净修改。</div>'}</div>
 <div class="small5">${underlay?'审核后在本机提取灰度特征。若要微调分区网络，还需附上当前底图。':'当前没有底图，可记录和导出几何与语义，无法提取视觉特征。'} 同一编辑会话再次提交将以本次勾选项替换该会话原批次。</div>
 <div class="spread gap"><label><input type="checkbox" id="image5" ${underlay?'':'disabled'}> 本地保存并随标注导出底图</label><button id="approve5" class="primary" ${jobs.length?'':'disabled'}>审核并更新本地学习</button></div>`;
 const pretty=t=>new Date(t).toLocaleString('zh-CN',{hour12:false});
 const entry=(r,group)=>`<div class="recordLine"><div><b>${esc(r.title)}</b>　${r.samples.length} 条 · ${r.image?'含底图':group==='approved'?'不含底图':'草稿'}<div class="small5">${pretty(r.at)}　${r.width} × ${r.height} px　·　${r.events?.length||0} 次操作</div></div><button class="edge" data-detail5="${group}/${esc(r.id)}">明细</button><button class="bare" data-remove5="${group}/${esc(r.id)}">移除</button></div>`;
 const datasets=`<div class="row wrap"><button class="primary" id="export5" ${docs.length?'':'disabled'}>导出已审训练包</button><button class="edge" id="audit5">导出标注及操作历史</button><button class="edge" id="import5">导入标注或权重</button><input id="bundle5" type="file" hidden accept=".json"></div>
 <p class="small5">JSON 包保留每个审核对象的前后几何、类别、用途及删除信息。房名、尺寸与图例需确认后再审核，独立导出为多模态样本，不参与浏览器近邻学习。训练包省略未审操作，历史包保留操作明细。导出前请检查名称、坐标和底图是否宜于分享。</p>
 <h3>已审批次</h3><div class="scroll5">${docs.map(a=>entry(a,'approved')).join('')||'<div class="empty">尚未审核任何标注</div>'}</div><h3>操作草稿</h3><p class="small5">自动保存在本机浏览器，不含底图。移除草稿不影响已审标注。离开图纸前请完成审核。</p><div class="scroll5">${pending.map(a=>entry(a,'drafts')).join('')||'没有历史草稿'}</div>`;
 const learned=memory.filter(t=>t.group==='object'&&!t.negative);
 const tips=plan.items.filter(a=>a.review5||a.reviewOnly);
 const learn=`<div class="learn5block"><div class="spread"><b>相似标注与分区微调 · ${prefs.enabled?'已启用':'已暂停'}</b><button id="toggleLearning" class="edge">${prefs.enabled?'暂停应用':'恢复应用'}</button></div>
 <p>已审且确认的几何图元可更新本地近邻分类器。房名、尺寸和图例可导出供后续训练。下次识别时，对图案相似的候选给出用途或类型建议。与历史误检相似的图元只提示复核，不自动删除。</p>
 <p class="small5">当前分区网络　${prefs.net?'个人微调版本':'内置基础版本'}　${prefs.net?'<button id="rollback5" class="bare">恢复内置权重</button>':''}<br>审核修改不会直接改写神经网络。选择附带底图，导出训练包后，可用所附的 train_feedback.py 进行局部监督训练。将输出的 JSON 权重从“标注库”导回即可。暂停时只使用内置模型。</p></div>
 ${learned.length&&underlay?`<h3>从底图寻找漏检</h3><div class="row wrap"><select id="learnTemplate" style="max-width:65%">${learned.map((t,i)=>`<option value="${i}">${esc(t.label)}　${round(t.w)} × ${round(t.h)} px</option>`).join('')}</select><button id="searchLearn" class="edge">查找同款与镜像</button></div><div class="small5">使用已审核的图元特征，在当前底图上搜索尺寸接近的同款图案。只添加勾选的结果。</div>`:''}
 <h3>本图待复核　${tips.length}</h3><div class="scroll5">${tips.map(a=>`<button data-select="${esc(a.id)}" class="edge wide gap6">${esc(typ(a))}　·　${a.review5?.negative?'与已删误检相似':a.review5?'本地建议 '+esc(USE[a.review5.use]||a.review5.label)+'　'+a.review5.score+'%':'扩展厨卫候选'}</button>`).join('')||'<div class="empty">当前没有匹配提示。可在导入时开启扩展厨卫候选。</div>'}</div>
 <a href="./建筑图纸5.0-跨图式实测.html" target="_blank" rel="noopener">阅读分区微调步骤 ↗</a>　<a href="./建筑识图6.0-实测与标注.html" target="_blank" rel="noopener">6.0 标注与实测 ↗</a>`;
 show('纠错中心 · 6.0',`<div class="learn5">${stats}<div class="tabs5">${[['audit','本图校对'],['sets','标注库'],['learn','学习与复核']].map(([k,t])=>`<button class="${section===k?'on':''}" data-switch5="${k}">${t}</button>`).join('')}</div>
 <div class="small5" style="color:#995628" id="learnStatus">${esc(message||prefs.error)}</div>
 ${section==='audit'?review:section==='sets'?datasets:learn}
 <div class="small5 foot5">${prefs.stored?'存储位置为本机浏览器，页面不会上传图纸。建议定期导出，清理网站数据可能移除记录。':'当前仅能保证本次会话，建议立即导出。'}</div></div>`,830);
 const status=t=>{if($('learnStatus'))$('learnStatus').textContent=t};
 $$('[data-switch5]').forEach(b=>b.onclick=()=>openFeedback5(b.dataset.switch5));
 if(section==='audit'){
  $('all5').onclick=()=>{let all=$$('[data-pos]'),v=all.some(e=>!e.checked);all.forEach(e=>e.checked=v)};
  $('approve5').onclick=async()=>{
   const selected=$$('[data-pos]:checked').map(b=>jobs[+b.dataset.pos].key);
   if(!selected.length)return status('请选择已与原图核对的修改。');
   if(f.records.has(d.id)&&!confirm('重新提交将替换本次编辑的旧审核批次，只保留当前勾选项。继续吗？'))return;
   $('approve5').disabled=true;
   try{let rec=await f.approve(selected,$('image5').checked);openFeedback5('sets',rec.samples.length+' 条已审标注已加入。'+(f.prefs.error||'请定期导出标注包。'))}
   catch(e){status(e.message);if($('approve5'))$('approve5').disabled=false}
  }
 }
 if(section==='sets'){
  $('export5').onclick=()=>f.exportFile('住宅已审标注-6.0.json',f.data());
  $('audit5').onclick=()=>f.exportFile('住宅纠错历史-6.0.json',f.data(true));
  $('import5').onclick=()=>$('bundle5').click();
  $('bundle5').onchange=async e=>{try{let text=await f.loadFile(e.target.files[0]);openFeedback5('sets',text)}catch(e){status(e.message)}};
  $$('[data-remove5]').forEach(b=>b.onclick=async()=>{
   if(!confirm('移除此记录？移除审核批次后，其近邻特征会一起移除。'))return;
   const [group,id]=b.dataset.remove5.split('/');await f.drop(id,group);openFeedback5('sets')
  });
  $$('[data-detail5]').forEach(b=>b.onclick=()=>{
   let [g,id]=b.dataset.detail5.split('/'),r=(g==='approved'?f.records:f.drafts).get(id);
   show('标注明细',`<p>${esc(r.title)}　·　${esc(pretty(r.at))}</p><div class="scroll5">${r.samples.map(t=>`<div class="recordLine"><b>${verb[t.op]||'校对'}</b><span>${describe(t.before)}　→　${describe(t.after)}</span></div>`).join('')}</div><button class="edge wide gap" id="back5">返回标注库</button>`,730);$('back5').onclick=()=>openFeedback5('sets')
  })
 }
 if(section==='learn'){
  $('toggleLearning').onclick=async()=>{await f.toggle();openFeedback5('learn','下次识别时生效。')};
  if($('searchLearn'))$('searchLearn').onclick=()=>{const t=learned[+$('learnTemplate').value];similar({...t,name:t.label,reflect:true})};
  if($('rollback5'))$('rollback5').onclick=async()=>{if(confirm('移除个人微调权重，恢复内置分区网络？')){await f.drop('model','model');openFeedback5('learn','下次识别时生效。')}}
 }
}
