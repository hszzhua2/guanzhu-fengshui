'use strict';
const refs8={site:6,direction:13,river:4,bearing:9};
const referencePrompts={
 site:[
  '沿唐模溪边街巷找出贴水的房屋和过溪点。回到住区总平面，试着让步行路线连续，同时给防洪和检修留出通道。',
  '溪流在这里转向村东。比较弯道内外的开敞面，推演时再调整楼栋朝向。实际退界需要查当地防洪和规划条件。',
  '村界附近的水口把水道、园林和出入口联系起来。想一想住区的车行入口和滨水步道能否分开。'
 ],
 direction:[
  '沿太和殿前后的院落读中轴方向。换到住区，先选定总图的北向，再分别标出地块主入口和楼栋主要界面。',
  '对照城墙与水带辨认边界。住区有多个门时，逐一记录门外行进方向，避免以一个门向代替所有楼栋的朝向。',
  '从太和殿向北看景山，核对轴线与真北的差别。进入推演后再比较小区、楼栋、单元门和入户门四个尺度。'
 ],
 river:[
  '以村屋屋顶为起点，观察水面之前还有几排建筑。在住宅推演中，换楼层比较前排对视野的影响。',
  '村后连片树冠改变了视线的通透度。回到住宅场景，分别考虑沿街绿化和前排建筑的遮挡。',
  '这里以海岸作开敞面参照。村屋与水面之间还有林地、滩涂，讨论滨河住宅时也要看岸线距离、树高和前排楼高。'
 ],
 bearing:[
  '先用北向朝上的街道图确认主巷走势，再在推演中旋转图纸，观察纸面上方与真实北向的关系。',
  '沿横向胡同找到与主巷的交口。分别看街巷方向和临街面的法线，院门朝向还需核对门位。',
  '以院心和四周屋面为参照。转动图纸时连同指北针一起转，核对同一间房相对真北的方位是否改变。'
 ]
};
const caseKey=q=>refs8[q.id]?q.id:+q.id.slice(4);
const caseRecord=key=>lookup(refs8[key]?key:'case'+key);
const planningCases=()=>list('cases').filter(q=>q.id!=='archive');
function caseContext(q){
 const key=caseKey(q),n=refs8[key]||key,ref=caseRecord(n),data=sites[n],d=DEM8[n];
 const area=ref.keys.split(' ')[0]+' · '+data.scope;
 const a=refs8[key]?{...data,points:data.points.map((p,i)=>({...p,body:referencePrompts[key][i]}))}:data;
 const scope=refs8[key]?'假设地块，借用'+ref.name+'作参照，非项目地址':area;
 return {key,n,d,q,ref,scope,a,tip:terrainNotes[key],grid:reliefGrid(d)}
}
const terrainCredit='<a target="_blank" rel="noopener" href="研习台/map/DEM.md">Mapzen · USGS SRTM / GMTED2010 ↗</a>';
const km=m=>Number((m/1000).toFixed(2))+' km';
let releaseDetail=()=>{},casePane='',sectionAngle=null,sectionWord=null;
function updateCaseHeader(q,pane){
 $('crumb').textContent='规划案例　/　'+q.name;
 document.title=q.name+' · 观筑';
 $('viewerSave').dataset.star=q.id;$('viewerSave').classList.toggle('on',fav.has(q.id));
 $('newtab').href='#view/'+q.id+(pane==='fusion'?'':'/'+pane);
 const seq=planningCases();
 $('caseNav').innerHTML=`<div class="switchCase"><button id="casePrev" aria-label="上一个案例">${icon('left',17)}</button>
 <select id="chooseCase" aria-label="选择规划案例">${seq.map((r,i)=>`<option value="${r.id}" ${q.id===r.id?'selected':''}>${String(i+1).padStart(2,'0')}　${esc(r.name)}</option>`).join('')}</select>
 <button id="caseNext" aria-label="下一个案例">${icon('right',17)}</button></div>
 <div class="caseTabs">${[['fusion','model','三维实景'],['map','plans','实景地图'],['terrain','cases','地形剖面'],['model','orbit',refs8[q.id]?'方案推演':'建筑示意']].map(([key,ic,name])=>`<button data-pane="${key}" aria-pressed="${pane===key}">${icon(ic,17)}${name}</button>`).join('')}</div>`;
 $('chooseCase').onchange=e=>switchPane(e.target.value,pane);
 const seek=step=>switchPane(seq[(seq.indexOf(q)+step+seq.length)%seq.length].id,pane);
 $('casePrev').onclick=()=>seek(-1);$('caseNext').onclick=()=>seek(1)
}
function switchPane(id,pane){
 if(opened?.unsaved&&!confirm('当前工程有未保存的修改。确认离开工作台？')){$('chooseCase').value=opened.id;return}
 if(opened?.id===id&&casePane===pane)return;
 history.replaceState(null,'','#view/'+id+(pane==='fusion'?'':'/'+pane));navigate()
}
document.addEventListener('click',e=>{
 const p=e.target.closest('[data-pane]'),t=e.target.closest('[data-terrain]'),model=e.target.closest('[data-model]');
 if(p&&opened)switchPane(opened.id,p.dataset.pane);
 if(t)route('view/'+t.dataset.terrain+'/terrain');
 if(model)route('view/'+model.dataset.model+'/model')
});
function mountCaseDetail(q,pane,changed){
 const c=caseContext(q),{a,key,grid,tip}=c;
 if(changed){
  idx=tip.point-1;sectionAngle=tip.bearing;sectionWord=null;showInk=true;layerMode='sat'
 }
 geoId=key;casePane=pane;
 const surface=$('surface');
 surface.innerHTML='<div id="caseNav"></div><div id="caseBody"></div>';
 updateCaseHeader(q,pane);
 const body=$('caseBody');
 $('loading').hidden=true;
 if(pane==='fusion'){mountFusion(c,body);return}
 if(pane==='model'){
  const el=document.createElement('iframe');el.title=q.name;el.allow='fullscreen';el.src=matches8(q)?q.path.replace('#scene-','?v=dem1#scene-'):q.path;
  body.append(el);return
 }
 if(pane==='terrain'){mountRelief(c,body);return}
 body.innerHTML=atlasMarkup(c);
 const small=reliefView($('miniDEM'),grid,true);
 $('miniScale').textContent=small.state.exag+'×';
 function sync(i){
  const at=a.points[i].at,profile=grid.section(at,sectionAngle);
  small.section(profile);
  $('spotHeight').textContent='约 '+Math.round(profile.origin[2])+' m'
 }
 initAtlas(c,sync);
 releaseDetail=()=>{small.dispose();releaseDetail=()=>{}}
}
function previewPanel(c){
 const {d}=c;
 return `<button class="previewDEM" data-pane="terrain" aria-label="展开三维地形与剖面"><canvas id="miniDEM"></canvas>
 <span><strong>三维地形 ${icon('arrow',16)}</strong><small>${km(d.size)} 见方 · 竖向 <b id="miniScale"></b></small><small>选点高程 <b id="spotHeight"></b></small></span></button>`
}
function mountRelief(c,body){
 const {q,d,a,tip,scope,grid,ref}=c;
 const spatial=FUSION_TEXT.sites[c.n];
 const cuts=a.points.concat(fusionWords.map(word=>({title:word+' · '+spatial[word].name,at:spatial[word].at,body:spatial[word].text})));
 body.innerHTML=`<div class="reliefBody">
 <section class="demStage">
 <canvas tabindex="0" id="mainDEM" aria-label="区域地形。拖动或用方向键旋转"></canvas>
 <div class="demStamp"><b>${esc(ref.name)}</b><span>${km(d.size)} × ${km(d.size)}　·　竖向 <strong id="factor"></strong></span></div>
 <div class="demActions"><button id="decrease" aria-label="缩小地形">−</button><button id="increase" aria-label="放大地形">＋</button><button id="demReset">复位</button></div>
 <div class="demLegend"><span>${d.min} m</span><i></i><span>${d.max} m</span></div>
 <div class="demHelp">拖动旋转 · 红点为观察点 · A → B 为剖面方向</div>
 </section>
 <aside class="demInfo">
 <div class="geoTop"><span>地形研读</span><span>${d.w} × ${d.h} 网格</span></div>
 <h2 id="terrainTitle">${tip.label}</h2><div class="geoTiny">${scope}</div>
 <p id="terrainGuide">${tip.hint}</p>
 <label class="field8">观察点<select id="sectionOrigin">${cuts.map((p,i)=>`<option value="${i}">${i+1}　${esc(p.title)}</option>`).join('')}</select></label>
 <label class="field8">剖面方位<input id="heading8" type="range" min="0" max="360" step=".1"><output id="bearingValue"></output></label>
 <div class="profile"><div><strong>A → B　高程剖面</strong><span id="distance"></span></div>
 <svg id="profile8" viewBox="0 0 324 132" role="img" aria-label="沿剖面从 A 到 B 的高程曲线"></svg>
 <div><span id="elevation8"></span><button id="defaultCut">恢复推荐剖面</button></div></div>
 <div class="field8">竖向倍率<div class="demScale">${[1,2,4,8].map(n=>`<button data-amp="${n}">${n}×</button>`).join('')}</div></div>
 <button class="primary" id="downloadDEM">${icon('download',17)}下载原比例地形 · GLB</button>
 <div class="demMeta">源像素间距约 ${d.resolution} 米。建筑、林冠与岸线会影响高程，仅供区域地貌研习。剖面纵轴按高差缩放，导出保留米制原高程。<br>${terrainCredit}</div>
 </aside></div>`;
 const view=reliefView($('mainDEM'),grid);
 const amps=[...body.querySelectorAll('[data-amp]')];
 function setAmp(n){
  view.state.exag=n;view.refresh();$('factor').textContent=n+'×';
  amps.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.amp===n))
 }
 amps.forEach(b=>b.onclick=()=>setAmp(+b.dataset.amp));
 $('increase').onclick=()=>view.zoom(1.18);$('decrease').onclick=()=>view.zoom(1/1.18);
 $('demReset').onclick=()=>{view.reset();setAmp(view.state.exag)};
 $('sectionOrigin').onchange=e=>{
  const j=+e.target.value;sectionWord=j<3?null:fusionWords[j-3];if(!sectionWord)idx=j;cut()
 };
 $('heading8').oninput=e=>{sectionAngle=+e.target.value;cut()};
 $('defaultCut').onclick=()=>{sectionWord=null;idx=tip.point-1;sectionAngle=tip.bearing;cut()};
 function cut(){
  $('heading8').value=sectionAngle;$('bearingValue').value=sectionAngle.toFixed(1)+'°';
  const at=sectionWord?3+fusionWords.indexOf(sectionWord):idx,point=cuts[at];
  $('sectionOrigin').value=at;
  const recommended=!sectionWord&&idx===tip.point-1&&sectionAngle===tip.bearing;
  $('terrainTitle').textContent=recommended?tip.label:point.title+' · 剖面';
  $('terrainGuide').textContent=recommended?tip.hint:sectionWord?point.body:'红点为当前观察点。从真北顺时针量至 B 端，比较两侧坡度。切回地图后点「显示剖面线」，可核对这条线穿过的街道、山地与水面。';
  const data=grid.section(point.at,sectionAngle);
  view.section(data);drawProfile(data,view)
 }
 setAmp(view.state.exag);cut();
 $('downloadDEM').onclick=()=>{
  const link=document.createElement('a'),url=URL.createObjectURL(terrainGLB(d,ref.name));
  link.href=url;link.download=ref.name+'-区域地形-原始高程.glb';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
 };
 releaseDetail=()=>{view.dispose();releaseDetail=()=>{}}
}
function drawProfile({points,before,length,origin},view){
 const svg=$('profile8'),heights=points.map(p=>p[2]),lo=Math.floor(Math.min(...heights)),hi=Math.max(lo+1,Math.ceil(Math.max(...heights)));
 const px=t=>38+t*276,py=z=>104-(z-lo)*89/(hi-lo);
 const line=heights.map((z,i)=>px(i/200).toFixed(1)+','+py(z).toFixed(1)).join(' ');
 const x=px(before/length),y=py(origin[2]);
 $('distance').textContent=km(length);
 svg.innerHTML=`<defs><linearGradient id="greenFade" x2="0" y2="1"><stop stop-color="#52a187" stop-opacity=".7"/><stop offset="1" stop-color="#e0ebe2"/></linearGradient></defs>
 <path d="M38 15H314 M38 60H314 M38 104H314" stroke="#ccd8cf" stroke-dasharray="3 4"/>
 <g font-size="11" fill="#496257"><text y="19">${hi} m</text><text y="107">${lo} m</text><text x="35" y="124">A</text><text x="309" y="124">B</text></g>
 <polygon fill="url(#greenFade)" points="38,105 ${line} 314,105"/><polyline fill="none" stroke="#225e4e" stroke-width="1.7" points="${line}"/>
 <path d="M${x} 9V107" stroke="#b34b2b" stroke-dasharray="3 2"/><circle cx="${x}" cy="${y}" r="4" fill="#b34b2b" stroke="white"/><circle id="hover8" r="4" fill="#efa734" stroke="#754621" visibility="hidden"/>`;
 function read(i){
  const hover=$('hover8');hover.setAttribute('visibility',i==null?'hidden':'visible');
  if(i!=null){hover.setAttribute('cx',px(i/200));hover.setAttribute('cy',py(heights[i]))}
  $('elevation8').textContent=(i==null?'观察点':('距 A '+km(length*i/200)))+' · 约 '+Math.round(i==null?origin[2]:heights[i])+' m';
  view.cursor(i)
 }
 svg.onpointermove=e=>{const box=svg.getBoundingClientRect();read(Math.round(Math.max(0,Math.min(1,((e.clientX-box.left)*324/box.width-38)/276))*200))};
 svg.onpointerleave=()=>read(null);read(null)
}
