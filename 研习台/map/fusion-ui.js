'use strict';
const fusionWords=['龙','穴','砂','水','明堂'];
const fusionTones=['#38695c','#a24e46','#826044','#306981','#977031'];
function fusionAnnotations(host,notes,geo,activate){
 const dots=fusionWords.map((word,k)=>{
  const row=notes[word],anchor=geo.world(row.at);
  const e=document.createElement('button');e.className='worldPin';e.dataset.term=word;e.style.setProperty('--tone',fusionTones[k]);
  e.innerHTML=`<b>${word}</b><span>${esc(row.name)}</span>`;
  e.onclick=()=>activate(word,true);e.title=word+' · '+row.name;
  host.append(e);return {word,e,anchor}
 });
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 host.prepend(svg);
 function place(project,W,H,active,enabled){
  host.hidden=!enabled;if(!enabled)return;
  const mini=W<641,space=[],paths=[];
  const gap=mini?6:12;
  for(const {word,e,anchor}of [...dots].sort((a,b)=>(b.word===active)-(a.word===active))){
   const [x,y]=project(anchor),outside=x<5||y<5||x>W-5||y>H-5;
   e.classList.toggle('picked',active===word);e.classList.toggle('distant',outside);
   e.setAttribute('aria-pressed',active===word);
   const w=e.offsetWidth,h=e.offsetHeight;
   let best=Infinity,px,py;
   const A=Math.min(W-1,Math.max(0,x)),B=Math.min(H-1,Math.max(0,y));
   for(let r=0;r<7;r++){
    for(const sign of [1,-1]){
     for(const dx of [0,1,-1]){
      const u=Math.min(W-w-gap,Math.max(gap,A-w*.5+dx*(w*.5+20)));
      const v=Math.min(H-h-62,Math.max(mini?53:65,B-sign*(44+r*36)-h*.5));
      let cost=Math.hypot(u+w/2-A,v+h/2-B)+(sign<0?8:0);
      if(u+w>W-66&&v+h>H-172||v+h>H-90||u+w>W-72&&v<79)cost+=520;
      for(const [l,t,a,b]of space)if(u<l+a+4&&u+w+4>l&&v<t+b+5&&v+h+5>t)cost+=1000;
      if(cost<best){best=cost;px=u;py=v}
     }
    }
   }
   e.style.transform=`translate(${Math.round(px)}px,${Math.round(py)}px)`;
   space.push([px,py,w,h]);
   if(outside){
    e.style.setProperty('--dir',Math.atan2(y-H/2,x-W/2)+'rad');
    e.setAttribute('aria-label',word+' · '+notes[word].name+'，点此移至画面内')
   }else{
    e.setAttribute('aria-label',word+' · '+notes[word].name);
    const color=fusionTones[fusionWords.indexOf(word)],gx=px+w/2,gy=py+h/2;
    const r=active===word?6:4;
    paths.push(`<path d="M${gx} ${gy}L${x} ${y}" stroke="white" stroke-width="2.5"/><path d="M${gx} ${gy}L${x} ${y}" stroke="${color}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${r+4}" fill="${color}" opacity=".4"/><circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#fff" stroke-width="2"/>`)
   }
  }
  svg.innerHTML=paths.join('')
 }
 return {place,points:dots.map(o=>o.anchor)}
}
function fusionLayout(c){
 const {q,ref,scope,key,n}=c;
 return `<div class="fusionView">
 <div class="globe">
 <canvas id="fusionCanvas" tabindex="0" aria-label="三维地形、卫星影像与建筑。拖动旋转，滚轮缩放，右键平移，点选建筑查看记录"></canvas>
 <div id="liveLayer" aria-hidden="true"></div>
 <div id="worldLabels"></div><svg id="measureStroke"></svg><output id="measureTip" hidden></output>
 <div class="sceneLayers sceneHUD"><select id="textureChoice" aria-label="地形表面"><option value="live">在线影像</option><option value="local">卫星合成</option><option value="none">纯地形</option></select><button id="buildToggle" aria-pressed="true">建筑</button><button id="labelsToggle" aria-pressed="true">五要素</button><button id="measure3" aria-pressed="false">测轴</button></div>
 <button class="north3" id="north3" title="正北俯视" aria-label="正北俯视"><span>北</span><i></i></button>
 <div class="sceneTools sceneHUD"><button id="return3" title="返回案例中心">聚焦</button><button id="survey3" title="查看全部五个观察点">五点全览</button><button id="region3">全域</button></div>
 <div class="sceneZoom sceneHUD"><button id="pan3" aria-label="切换平移手势" title="切换平移手势" aria-pressed="false">平移</button><button id="up3" aria-label="放大场景">＋</button><button id="down3" aria-label="缩小场景">−</button></div>
 <div id="scale3"></div><div class="sceneStatus"><span id="sceneStatus">载入地形…</span><span id="liveCredit"></span></div>
 </div>
 <aside class="fusionInfo">
 <div class="geoTop"><span>${refs8[key]?'真实住区':'三维实景'}　/　${q.tag}</span><span>竖向 1×</span></div>
 <h2>${esc(q.name)}</h2><div class="sceneScope">${esc(scope)} · 建筑抽样，含估高</div>
 <button class="verify3" data-pane="survey">${icon('plans',16)}<span>测绘校核</span>${hkSource(n)?'地政总署 · 5 m 地形':'建筑图档与尺寸'} ${icon('right',14)}</button>
 <div class="termList">${fusionWords.map((name,i)=>`<button data-word="${name}" style="--tone:${fusionTones[i]}">${name}</button>`).join('')}</div>
 <div id="lecture3" aria-live="polite"></div>
 <div class="studyNav"><button id="next3">下一要素 ${icon('right',15)}</button><button data-pane="terrain">查看剖面 ${icon('cases',16)}</button></div>
 <div id="record3"></div>
 <label class="reliable"><input type="checkbox" id="heightFilter">仅显示有高度资料的建筑<span id="count3"></span></label>
 <div class="sceneHint">拖动旋转，滚轮或双指缩放。点选建筑看轮廓数据。带箭头的标签在当前视野外，点击可定位。</div>
 <details class="fusionSources"><summary>数据、精度及案例文献</summary>
 <p>区域采用 WGS84 坐标。地形源格网间距约 ${c.d.resolution} 米。楼顶、树冠和岸线可能影响高程。${hkSource(n)?"有基底记录的建筑按香港主水平基准 mPD 放置，塔楼可能从平台起算。5 米为间距，高程精度约 ±5 米。":"无基底资料时采用轮廓中心网格值。"}屋顶细部和阴影为示意。公开数据的年份、投影和精度有差异，不能当作现场测绘成果。</p>
 <p>图中五项是传统形势用语的教学解读，点位代表观察对象。古籍涉及葬地的论述在这里作空间类比，无法据此推定营建者的动机或吉凶。</p>
 ${surveyLinks(SURVEY[n].refs)}${c.a.refs.map(([name,url])=>`<a href="${esc(url)}" rel="noopener" target="_blank">${esc(name)} ↗</a>`).join('')}
 <a target="_blank" rel="noopener" href="研习台/map/FOOTPRINTS.md">建筑轮廓来源与处理 ↗</a>
 <a target="_blank" rel="noopener" href="研习台/map/imagery/README.md">卫星影像范围及时间 ↗</a>
 <a target="_blank" rel="noopener" href="研习台/map/DEM.md">高程网格说明 ↗</a>
 </details>
 <button class="primary" id="saveFusion" disabled>${icon('download',16)}导出叠合场景 · GLB</button>
 <div class="sceneFine">导出全部轮廓，不受高度筛选影响。内容包括 ${esc(ref.name)} 的历史合成影像、地形、建筑体量与五个标注点。在线影像不随文件导出。历史影像局部可见云雾、拼接和偏移。</div>
 <div class="fusionCredit">建筑 · ${hkSource(n)?hkCredits+" · ":""}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>${EXTRA_FOOTPRINTS[n]?.length?' · <a href="https://doi.org/10.5281/zenodo.8174931" target="_blank" rel="noopener">Shi et al. · 东亚建筑 CC BY 4.0</a>':''}<br>高程 · ${surveyCredit(n)}<br>EOxCloudless <a href="https://cloudless.eox.at" target="_blank" rel="noopener">https://cloudless.eox.at</a> by <a href="https://eox.at" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017) · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · 按范围裁切</div>
 </aside></div>`
}
function mountFusion(c,body){
 body.innerHTML=fusionLayout(c);
 const canvas=$('fusionCanvas');
 if(!window.THREE){
  const ready=()=>{if(canvas.isConnected)mountFusion(c,body)};
  document.addEventListener('DOMContentLoaded',ready,{once:true});
  releaseDetail=()=>document.removeEventListener('DOMContentLoaded',ready);return
 }
 const {n,q,ref,d}=c,T=window.THREE,geo=siteFrame(d);
 const sourceRows=FOOTPRINTS[n].concat(EXTRA_FOOTPRINTS[n]||[]);
 const geom=fusionGeometry(T,c,geo,sourceRows),structures=geom.structures;
 const notes=Object.fromEntries(fusionWords.map(w=>[w,{...FUSION_TEXT.terms[w],...FUSION_TEXT.sites[n][w]}]));
 const renderer=sceneRenderer(T,canvas,geom,geo);
 const measured=structures.filter(o=>o.H.known);
 const estimated=structures.filter(o=>!o.H.known&&(o.row.levels||o.record.levels)).length,remote=structures.filter(o=>o.H.remote).length;
 const heightNote='楼层推算 '+estimated+' 个，遥感估高 '+remote+' 个，其他示意 '+(structures.length-measured.length-estimated-remote)+' 个。';
 $('count3').textContent=measured.length+' / '+structures.length;
 $('heightFilter').onchange=e=>{
  st.known=e.target.checked;st.buildings=true;$('buildToggle').setAttribute('aria-pressed',true);
  if(!st.known)$('note').hidden=true;
  if(st.known&&(!selected||!selected.H.known)){
   if(measured.length)record(measured[0]);else{record(null,{x:st.x,z:st.z,y:geo.altitude(st.x,st.z)});note('当前区域没有可靠高度资料，只显示地形与标注')}
  }
  if(!st.known&&!selected)record(keyObject);
  orbit.queue()
 };
 let selected=null,active=sectionWord||'穴',dead=false,online=false,baseImage=null;
 const ruler=[];let measuring=false;
 const pins=fusionAnnotations($('worldLabels'),notes,geo,lecture);
 const orbit=geoOrbit(T,canvas,geo,geom,c,(camera,state,project,scale,W,H)=>{
  renderer.draw(camera,state,selected);
  pins.place(project,W,H,active,state.labels&&!measuring);
  if(measuring){
   const points=ruler.map(project);
   $('measureStroke').innerHTML=(points.length===2?`<polyline points="${points.join(' ')}" fill="none" stroke="#1e4235" stroke-width="5"/><polyline points="${points.join(' ')}" fill="none" stroke="#ffc567" stroke-width="3"/>`:'')+points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="11" fill="#a74629" stroke="white" stroke-width="2"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="12" font-weight="bold" fill="white">${i?'B':'A'}</text>`).join('')
  }
  $('north3').style.setProperty('--heading',Math.atan2(Math.sin(state.az*Math.PI/180),Math.cos(state.az*Math.PI/180)*Math.sin(state.tilt*Math.PI/180))+'rad');
  const space= Math.pow(10,Math.floor(Math.log10(105/scale))),m=[5,2,1].map(u=>u*space).find(v=>v*scale<=105)||space;
  $('scale3').style.width=m*scale+'px';$('scale3').textContent=m>=1000?m/1000+' km':m+' m';
  const next=state.satellite?(state.live&&online?'在线卫星 / 航拍':baseImage?'EOxCloudless · 2016/17':'地形底图'):'地形底图';
  if($('sceneStatus').textContent!==next)$('sceneStatus').textContent=next;
  drape.update(state)
 });
 const drape=liveDrape(geo,geom.terrain,(img,uv)=>{if(dead)return;online=!!img;renderer.online(img,uv);orbit.queue()});
 const st=orbit.state;
 function lecture(word,travel){
  if(measuring)measure(false);active=word;sectionWord=word;const row=notes[word],{at}=row,pt=geo.world(at);
  const color=fusionTones[fusionWords.indexOf(word)];
  body.querySelectorAll('[data-word]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.word===word));
  $('lecture3').innerHTML=`<h3><em style="background:${color}">${word}</em>${esc(row.name)}</h3>
  <div class="position3">${at.map(v=>v.toFixed(5)).join(', ')}　·　网格约 ${Math.round(pt[1])} m</div>
  <p>${esc(row.text)}</p>
  <blockquote><strong>「${esc(row.quote)}」</strong><a target="_blank" rel="noopener" href="${esc(row.url)}">${esc(row.source)} ↗</a><span>${esc(row.gloss)}</span></blockquote>`;
  $('next3').innerHTML=`下一项 · ${fusionWords[(fusionWords.indexOf(word)+1)%5]} ${icon('right',15)}`;
  if(travel){
   body.scrollTop=0;st.labels=true;$('labelsToggle').setAttribute('aria-pressed',true);
   orbit.go(pt[0],pt[2],Math.max(175,Math.min(st.span,word==='龙'?d.size*.75:880)))
  }
  orbit.queue()
 }
 function record(obj,location){
  selected=obj;
  surveySelection=obj?{n,id:obj.row.id}:null;
  const el=$('record3'),stats=`<div class="recordTop"><b>建筑叠合</b><span>${structures.length} 个轮廓 · ${structures.filter(o=>o.H.known).length} 个有高度资料</span></div>`;
  if(!obj){
   const at=geo.ll(location.x,location.z);
   el.innerHTML=stats+`<div class="pickedHeight">选点高程约 ${Math.round(location.y)} m　·　${at.map(v=>v.toFixed(5)).join(', ')}</div><button id="first3">查看代表建筑 ${icon('right',14)}</button>`;
   $('first3').onclick=()=>{st.known=false;$('heightFilter').checked=false;record(keyObject)};orbit.queue();return
  }
  const {row,H,m}=obj,[source,url]=footprintLink(row),rounded=surveyRound(obj);
  const ll=geo.ll(m.cx,m.cz);
  el.innerHTML=stats+`<div class="recordName"><button id="focus3" title="拉近查看建筑">${esc(surveyName(obj,n,structures.indexOf(obj)))} ${icon('external',13)}</button><a href="${url}" target="_blank" rel="noopener">${source} ↗</a></div>
  <div class="recordDims">外包矩形 ${m.wide.toFixed(1)} × ${m.deep.toFixed(1)} m　${rounded?'无明确长轴':'长轴 '+m.bearing.toFixed(1)+'°'}<br>
   ${H.known?'资料':'估算'}高度 ${Number(H.h.toFixed(2))} m　${H.url?`<a href="${H.url}" rel="noopener" target="_blank">${esc(H.basis)} ↗</a>`:esc(H.basis)}<br>${esc(obj.form)} · ${esc(obj.roofBasis)}${Number.isFinite(row.top)?`<br>基底 ${row.base} → 顶部 ${row.top} mPD`:''}</div>
  ${obj.top<=obj.ground||Math.abs(obj.base-obj.ground)>5?datumNotice(obj):''}
  <button class="dwGo" data-pane="survey">查看此栋平面与校核依据 →</button>
  <details><summary>定位与方向说明</summary>中心 ${ll.map(v=>v.toFixed(6)).join(', ')}。外包矩形按建筑轮廓计算，长轴方位从真北顺时针量取，按 180° 折算。判断门向另需入口资料。<br>${esc(row.id)}<br>${heightNote}</details>`;
  $('focus3').onclick=()=>{body.scrollTop=0;st.buildings=true;$('buildToggle').setAttribute('aria-pressed',true);orbit.go(m.cx,m.cz,Math.max(95,m.wide*2.5,H.h*3.3))};
  orbit.queue()
 }
 function measure(on){
  measuring=on;ruler.length=0;
  $('measure3').setAttribute('aria-pressed',on);canvas.classList.toggle('ruler',on);
  $('measureTip').hidden=!on;$('measureTip').textContent='依次点选 A、B 两处，测水平距离和真北方位';
  $('measureStroke').innerHTML='';orbit.queue()
 }
 $('measure3').onclick=()=>measure(!measuring);
 orbit.tap=(x,y)=>{
  const hit=renderer.pick(orbit.cam,x,y,st.buildings);if(!hit)return;
  if(!measuring){record(hit.info,hit.point);return}
  if(ruler.length===2)ruler.length=0;
  ruler.push(hit.point.toArray());
  if(ruler.length===1)$('measureTip').textContent='已选 A 点，继续点选 B 点';
  else{
   const [a,b]=ruler,dx=b[0]-a[0],north=a[2]-b[2],len=Math.hypot(dx,north);
   const bearing=(Math.atan2(dx,north)*180/Math.PI+360)%360;
   $('measureTip').textContent=len<.2?'两点过近，请重新选点':`A → B　水平约 ${len.toFixed(1)} m　真北顺时针 ${bearing.toFixed(1)}°`
  }
  orbit.queue()
 };
 body.querySelectorAll('[data-word]').forEach(b=>b.onclick=()=>lecture(b.dataset.word,true));
 $('next3').onclick=()=>lecture(fusionWords[(fusionWords.indexOf(active)+1)%5],true);
 $('up3').onclick=()=>orbit.zoom(.72);$('down3').onclick=()=>orbit.zoom(1.4);
 $('return3').onclick=()=>orbit.home();$('region3').onclick=()=>orbit.region();
 $('survey3').onclick=()=>{body.scrollTop=0;st.labels=true;$('labelsToggle').setAttribute('aria-pressed',true);if(measuring)measure(false);orbit.extent(pins.points)};
 $('north3').onclick=()=>orbit.go(st.x,st.z,st.span,0,89.98);
 for(const [id,prop]of [['pan3','pan'],['buildToggle','buildings'],['labelsToggle','labels']]){
  $(id).onclick=()=>{if(measuring&&prop==='labels'){measure(false);st.labels=false}st[prop]=!st[prop];$(id).setAttribute('aria-pressed',st[prop]);canvas.classList.toggle('hand',!!st.pan);orbit.queue()}
 }
 $('textureChoice').value=st.live?'live':'local';
 $('textureChoice').onchange=e=>{st.live=e.target.value==='live';st.satellite=e.target.value!=='none';orbit.queue()};
 const picture=new Image();
 picture.onload=()=>{if(dead)return;baseImage=picture.src;renderer.image(picture);$('saveFusion').disabled=false;orbit.queue()};
 picture.onerror=()=>{if(!dead)note('历史影像暂不可用，仍可查看地形和建筑')};
 picture.src=FUSION_TEXTURES[n];
 $('saveFusion').onclick=async e=>{
  const b=e.currentTarget;b.disabled=true;
  try{
   const blob=await fusionGLB(c,geo,geom,baseImage,notes);
   const link=document.createElement('a'),url=URL.createObjectURL(blob);
   link.href=url;link.download=ref.name+'-地形与建筑叠合.glb';document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch(err){console.error(err);note('导出失败，请重新加载该案例')}
  finally{b.disabled=false}
 };
 const keyObject=surveyFocus(n,structures);
 const focus=surveySelection?.n===n&&surveySelection.focus&&structures.find(o=>o.row.id===surveySelection.id);
 record(focus||keyObject);lecture(active,!focus&&active!=='穴');
 if(focus){$('labelsToggle').click();$('focus3').click()}
 releaseDetail=()=>{dead=true;orbit.dispose();drape.dispose();renderer.dispose();releaseDetail=()=>{}}
}
