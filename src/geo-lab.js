let currentCase=null;
function openCase(key,stage='manual',three=false){
 const c=labData.cases[key];
 if(!c||!['manual','v1','v2','v3','move'].includes(stage))return;
 if(dirty&&!confirm('切换样本将替换当前编辑。需要保留时请先导出工程。继续？'))return;
 currentCase={key,stage};let doc=clone(c[stage]||c.manual);
 if(stage==='move'&&key==='D'){
  doc.items.find(x=>x.id==='id54').y-=5;
  doc.warning+='本页已将电视柜沿原墙向图上移动约 0.19 m。';
  init(doc,realImages[key],c.manual);vis.base=true;update()
 }else init(doc,realImages[key]);vis.opacity=.36;
 currentCase={key,stage}; if(stage==='move'){selected='id54';ruleIdx=-1;art='';} if(three)setView('3d');
 update();
}
function caseStrip(){
 const {key,stage}=currentCase,c=labData.cases[key],trial=stage==='move';
 let hint=stage==='v1'||stage==='v2'||stage==='v3'?'这里是图元快照，评价使用当前规则。要查看完整户型，请切换到对图标绘。':trial?'原案约 0.76 m，试摆约 0.95 m。紫色虚线是原位置，门床与门灶等问题仍需复核。':c.advice;
 return `<div class="group" id="case-note"><div class="spread"><h3>${key}　${c.tag}</h3><a href="${c.url}" target="_blank" rel="noopener" class="bare">原页 ↗</a></div><div class="row wrap gap6">${['v1','v2','v3','manual',...(key==='D'?['move']:[])].map(k=>btn('case-'+key+'-'+k,({v1:'1.0',v2:'2.0',v3:'3.0',manual:'对图标绘',move:'移柜'})[k],'',stage===k?'on bare':'edge bare')).join('')}</div><p class="sub gap6">${hint}</p></div>`
}
function sampleLab(){
 let key=currentCase?.key||'D';
 show('九户实测 · 旧版快照与 6.0 重跑',`<div class="labTabs">${Object.values(labData.cases).map(c=>`<button data-lab="${c.id}"><b>${c.id}</b> ${c.title.split(' · ')[0]}</button>`).join('')}</div><div id="labBody"></div>`,938);
 const draw=k=>{
 let c=labData.cases[k],b=c.v2m.doors,n=c.v3m.doors;
 $$('.labTabs [data-lab]').forEach(a=>a.classList.toggle('on',a.dataset.lab===k));
 const img=(stage,t)=>{
 let d=c[stage],sz=Math.max(d.width,d.height),list=d.items,fig=[];
 for(let item of list){
 let o=item.kind;
 if(o==='room')fig.push(rect(item.x,item.y,item.w,item.h,'#ebe6d7'));
 if(o==='bed')fig.push(rect(item.x,item.y,item.w,item.h,'#8db5a7','#4b7164',sz/230));
 }
 for(let a of list.filter(x=>linekind(x.kind)).sort((a,b)=>(b.kind==='wall')-(a.kind==='wall'))){
 let c=({entry:'#c04b21',door:'#db8243',window:'#488ca0',wall:'#294c48'})[a.kind]||'#aaa';
 fig.push(line(...ends(a),c,Math.max(sz/(a.kind==='wall'?230:72),a.t||1)))
 }
 return `<div class="labDraw"><div class="spread"><b>${t}</b><small>${list.filter(a=>a.kind==='room').length} 个区</small></div><svg viewBox="-4 -4 ${d.width+8} ${d.height+8}">${fig.join('')||textSvg(center({x:0,y:0,w:d.width,h:d.height}),'未检出',sz/15)}</svg>${btn('case-'+k+'-'+stage,stage==='manual'?'打开复核方案':'查看候选图元','','edge wide')}</div>`
 };
 $('labBody').innerHTML=`<div class="spread gap"><div><h2>${c.title}　·　${c.city}</h2><small>${c.tag}　/　建筑面积 ${c.area}</small></div><a href="${c.url}" target="_blank" rel="noopener" class="bare">来源第 ${c.page} 页 ↗</a></div>
 <div class="labGrid gap">${img('v2','2.0 识别')}${img('v3','3.0 识别')}${img('manual','对图标绘')}</div>
 <div class="tip gap">门线命中 ${b.tp} → ${n.tp} / ${n.ref}　·　误报 ${b.fp} → ${n.fp}　·　3.0 窗线 ${c.v3m.windows.tp} / ${c.v3m.windows.ref}　·　床位 ${c.v3m.beds.tp} / ${c.v3m.beds.ref}。深色为墙，橙色为门，蓝色为窗，绿色为床。未画床时不计床位命中率。</div>
 <p>${c.problem}</p><p><b>复核建议　</b>${c.advice}</p>
 <div class="row wrap">${btn('rerun-'+k,'6.0 原图重跑','reset','edge')}${btn('case3-'+k,'看复核三维','box','primary')}${k==='D'?btn('case-D-move','对比移柜','compare','edge'):''}${btn('case-'+k+'-manual','分析与报告','file','edge')}</div>
 <div class="tiny gap">单户测试采用提取或框选的图面。对图标绘是从公开图纸逐项核对后另建的近似模型。版本按钮载入各自的提取快照，评价统一按现行规则复算。图纸未给出真北或比例时不推断实测值。</div>`
 };$('pop').querySelector('.labTabs').onclick=e=>{let a=e.target.closest('[data-lab]');if(a)draw(a.dataset.lab)};draw(key)
}
window.addEventListener('hashchange',()=>goLab());
function goLab(){
 let m=location.hash.match(/^#case-([A-I])(?:-(v1|v2|v3|manual|move|3d))?$/);
 if(m)openCase(m[1],m[2]==='3d'?'manual':m[2]||'manual',m[2]==='3d');
 else if(location.hash==='#review')sampleLab()
 else if(location.hash==='#compare')solveDialog()
 else if(location.hash==='#topology')spaceDialog()
}


function rerunCase(k){
 const c=labData.cases[k],url=realImages[k];if(!url)return;
 const [meta,b64]=url.split(','),data=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
 const type=meta.slice(5,meta.indexOf(';')),ext=type==='image/png'?'.png':'.jpg';
 const files=new DataTransfer();files.items.add(new File([data],k+' '+c.title+ext,{type}));
 $('file').files=files.files;$('file').dispatchEvent(new Event('change'))
}
