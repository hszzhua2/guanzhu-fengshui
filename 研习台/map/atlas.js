// Esri may deliver attribution after the Leaflet pane was destroyed.
function disposeMap(map){
 map.remove();
 map.attributionControl=null
}
let atlas,geoId=5,idx=0,layerMode='sat',showInk=true,geoClean=()=>{};
const matches8=q=>/^case\d+$/.test(q.id)&&sites[q.id.slice(4)];
const geoChoices=()=>planningCases().filter(q=>!filter||filter==='全部'||q.tag===filter);
function atlasMarkup(detail){
 const items=detail?[detail.q]:geoChoices();
 if(!items.some(a=>caseKey(a)===geoId)){geoId=caseKey(items[0]);idx=0}
 const ctx=detail||caseContext(caseRecord(geoId)),{a,q,scope}=ctx;
 return `<section class="atlas" aria-label="实景读图"><div class="geobox">
 <div id="map8" aria-label="案例实景地图"></div>
 <div class="mapSwitch"><button data-basemap="sat">卫星影像</button><button data-basemap="road">街道图</button></div>
 <div class="mapControls"><button id="memo8" title="点选地图添加个人注记">写注</button><button id="ink8">标注</button><button id="home8">全景</button></div>
 ${detail?'<button id="toggleCut" aria-pressed="false">显示剖面线</button>':''}
 <div class="mapStatus" hidden></div>
 </div><aside class="geonote">
 <div class="geoTop"><span>${refs8[q.id]?'住宅小区':'实景读图'}　 /　${q.tag}</span><span>北 ↑</span></div>
 ${detail?`<h2>${esc(q.name)}</h2>`:`<select id="case8" aria-label="切换地图案例">${items.map(item=>`<option value="${caseKey(item)}" ${item===q?'selected':''}>${item.name}</option>`).join('')}</select>`}
 <div class="geoTiny">${esc(scope)}</div>
 <div id="steps8"></div>
 ${detail?previewPanel(ctx):''}
 <div class="geobottom"><button class="primary" data-open="${q.id}">三维实景 ${icon('arrow',16)}</button>${detail?'':`<button data-terrain="${q.id}">三维地形</button>`}<button id="step8">下一点 ${icon('right',15)}</button></div>
 <div class="geolinks"><a target="_blank" rel="noopener" id="loc8">查看坐标 ↗</a> ${a.source.map((s,i)=>`<a target="_blank" rel="noopener" href="${s}">地名参考${a.source.length>1?i+1:''} ↗</a>`).join('')}</div>
 <details class="geoSources"><summary>查阅案例文献 · ${a.refs.length}</summary>${a.refs.map(([t,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</details>
 ${detail?`<div class="geoFoot">编号可点选，圆圈为观察范围，虚线为阅读顺序。影像包括卫星和航拍资料，坐标为 WGS84 近似值。<br>地形 · ${surveyCredit(ctx.n)}</div>`:''}
 </aside></section>${detail?'':'<div class="geoFoot">编号可点选，圆圈为观察范围，虚线为阅读顺序。卫星与航拍资料受拍摄时间、屋顶偏移和遮挡影响。位置为 WGS84 近似点，仅供研习。</div><h2 class="atlasHeading">按案例浏览</h2>'}`
}
function changeCase(n){
 const q=caseRecord(n);if(!q)return;
 if(filter&&filter!=='全部'&&!geoChoices().includes(q))filter='';
 geoId=caseKey(q);idx=0;showInk=true;
 if(location.hash==='#cases/'+n)navigate();else route('cases/'+n)
}
function initAtlas(detail,onPoint){
 if(!$('map8'))return;
 const ctx=detail||caseContext(caseRecord(geoId)),{a,d,grid}=ctx,points=a.points,m=L.map('map8',{zoomControl:false,scrollWheelZoom:!!detail,minZoom:3,maxZoom:19,attributionControl:false,zoomAnimation:false,fadeAnimation:false});
 atlas=m;L.control.attribution({prefix:false}).addTo(m);L.control.zoom({position:'bottomright'}).addTo(m);L.control.scale({imperial:false,position:'bottomleft'}).addTo(m);
 const bounds=L.latLngBounds(points.map(p=>p.at));
 const fit=()=>detail&&$('toggleCut').getAttribute('aria-pressed')==='true'?
  m.fitBounds([[d.south,d.west],[d.north,d.east]],{paddingTopLeft:[36,85],paddingBottomRight:[36,46],animate:false}):
  m.fitBounds(bounds,{paddingTopLeft:[76,102],paddingBottomRight:[76,85],maxZoom:a.zoom+1,animate:false});
 fit();
 const reliefPane=m.createPane('offlineDEM');reliefPane.style.zIndex='150';reliefPane.style.pointerEvents='none';
 L.imageOverlay(topographyImage(d),[[d.south,d.west],[d.north,d.east]],{pane:'offlineDEM'}).addTo(m);
 const group=L.layerGroup().addTo(m),markers=[],rings=[];
 if(a.line.length)L.polyline(a.line,{color:'#ffcf81',weight:3,dashArray:'7 6',interactive:false}).addTo(group);
 points.forEach((p,i)=>{
  const circle=L.circle(p.at,{radius:p.radius,weight:1.5,interactive:false,dashArray:'4 4'}).addTo(group);
  const flip=i%2===1;
  const marker=L.marker(p.at,{riseOnHover:true,icon:L.divIcon({className:'geoPin'+(flip?' leftPin':''),iconSize:[31,31],iconAnchor:flip?[48,48]:[-17,48],html:String(i+1)}),title:p.title,alt:p.title}).addTo(group);
  marker.on('click',()=>focus(i,true));marker.bindTooltip(p.title,{direction:flip?'left':'right',offset:[flip?-45:45,-32]});markers.push(marker);rings.push(circle)
 });
 const cutLayer=L.layerGroup();
 function trace(){
  if(!detail)return;
  const btn=$('toggleCut');
  const on=btn.getAttribute('aria-pressed')==='true';
  cutLayer.clearLayers();
  if(!on)return;
  const section=grid.section(sectionWord?FUSION_TEXT.sites[ctx.n][sectionWord].at:points[idx].at,sectionAngle);
  const xy=([x,s])=>[d.north-(s/d.size+.5)*(d.north-d.south),d.west+(x/d.size+.5)*(d.east-d.west)];
  const ends=[xy(section.points[0]),xy(section.points.at(-1))];
  if(sectionWord)L.circleMarker(xy(section.origin),{radius:5,weight:2,color:'white',fillColor:'#c14c2a',fillOpacity:1}).bindTooltip(sectionWord+' · '+FUSION_TEXT.sites[ctx.n][sectionWord].name,{permanent:true,direction:'bottom',offset:[0,8]}).addTo(cutLayer);
  L.polyline(ends,{weight:5,color:'#fff7de',interactive:false}).addTo(cutLayer);
  L.polyline(ends,{weight:2.5,color:'#b33d16',interactive:false}).addTo(cutLayer);
  ends.forEach((p,i)=>L.marker(p,{interactive:false,icon:L.divIcon({className:'endCut',iconSize:[22,22],html:i?'B':'A'})}).addTo(cutLayer));
  cutLayer.addTo(group)
 }
 if(detail)$('toggleCut').onclick=()=>{
  const btn=$('toggleCut'),on=btn.getAttribute('aria-pressed')!=='true';
  btn.setAttribute('aria-pressed',on);btn.textContent=on?'隐藏剖面线':'显示剖面线';
  if(on){showInk=true;focus(idx);fit()}
  else{trace();fit()}
 };
 function ink(){
  if(showInk)group.addTo(m);else group.remove();
  $('ink8').classList.toggle('on',showInk);$('ink8').setAttribute('aria-pressed',showInk);$('ink8').textContent=showInk?'隐藏标注':'显示标注'
 }
 function focus(n,move=false){
  idx=n;if(move)sectionWord=null;onPoint?.(n);trace();const p=points[n];if(move)showInk=true;ink();
  $('steps8').innerHTML=points.map((t,i)=>`<button class="step ${i===n?'selected':''}" data-stop="${i}" aria-pressed="${i===n}"><b>${i+1}</b><span>${t.title}${i===n?`<small>${t.body}</small>`:''}</span></button>`).join('');
  $('loc8').href='https://www.openstreetmap.org/?mlat='+p.at[0]+'&mlon='+p.at[1]+'#map='+a.zoom+'/'+p.at.join('/');
  $('loc8').textContent=p.at.map(x=>x.toFixed(5)).join(', ')+' ↗';
  markers.forEach((mk,i)=>{
   mk.setZIndexOffset(i===n?900:0);
   if(mk.getElement())mk.getElement().classList.toggle('focus',i===n);
   rings[i].setStyle({color:i===n?'#ffcc77':'#49cbb7',fillOpacity:i===n?.17:.065,weight:i===n?2:1.4})
  });
  if(move){m.panInside(p.at,{padding:[75,105],animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});if(m.getSize().x>640)markers[n].openTooltip()}
 }
 $('steps8').onclick=e=>{const t=e.target.closest('[data-stop]');if(t)focus(+t.dataset.stop,true)};
 if($('case8'))$('case8').onchange=e=>changeCase(e.target.value);$('step8').onclick=()=>focus((idx+1)%points.length,true);
 $('home8').onclick=()=>{fit();markers.forEach(t=>t.closeTooltip())};$('ink8').onclick=()=>{showInk=!showInk;ink();if(showInk)focus(idx)};
 let layer,dead=false,slow,errors=0;const status=document.querySelector('.mapStatus');
 function message(t){if(dead)return;status.textContent=t;status.hidden=!t}
 function basemap(kind){
  clearTimeout(slow);if(layer)layer.remove();layerMode=kind;errors=0;
  document.querySelectorAll('[data-basemap]').forEach(el=>{el.classList.toggle('on',el.dataset.basemap===kind);el.setAttribute('aria-pressed',kind===el.dataset.basemap)});
  const sat=kind==='sat';
  layer=sat?L.esri.basemapLayer('Imagery',{maxNativeZoom:18}):L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a>'});
  const local=layer;
  message('正在加载'+(sat?'影像':'街道图')+'，下层为本地高程图');
  slow=setTimeout(()=>message('在线底图较慢，未加载区域显示本地高程图'),11000);
  layer.on('tileerror',()=>{if(local===layer)errors++});
  layer.on('tileload',()=>{if(local===layer&&!errors){message('正在加载，未覆盖处为本地高程图')}});
  layer.on('load',()=>{if(local!==layer||dead)return;clearTimeout(slow);
   const tiles=[...local.getContainer().querySelectorAll('img')];
   message(tiles.some(t=>!t.naturalWidth)?'底图未完整加载，缺图处显示本地高程图':'')
  });
  layer.addTo(m)
 }
 document.querySelectorAll('[data-basemap]').forEach(b=>b.onclick=()=>basemap(b.dataset.basemap));
 personalNotes(m,refs8[geoId]?'district-'+refs8[geoId]:geoId);
 basemap(layerMode);focus(idx);let width=m.getSize().x;const ro=new ResizeObserver(()=>{if(dead)return;m.invalidateSize();if(Math.abs(m.getSize().x-width)>2){width=m.getSize().x;fit()}});ro.observe($('map8'));
 geoClean=()=>{dead=true;ro.disconnect();clearTimeout(slow);disposeMap(m);atlas=null;geoClean=()=>{}}
}
function personalNotes(m,id){
 const key='geoMem'+id,btn=$('memo8'),layer=L.layerGroup().addTo(m);
 let enabled=false,notes=readStore(key,[]);
 if(!Array.isArray(notes))notes=[];
 const mode=v=>{enabled=v;btn.classList.toggle('on',v);btn.textContent=v?'取消':'写注';m.getContainer().style.cursor=v?'crosshair':''};
 btn.onclick=()=>{m.closePopup();mode(!enabled);if(enabled)note('点击地图，写下观察记录')};
 function edit(x,k){
  mode(false);
  const form=document.createElement('form');form.className='geoEdit';
  form.innerHTML='<strong>我的地图注记</strong><textarea maxlength="300" required placeholder="记录现场观察或待核对的问题"></textarea><div><button type="submit">保存到本机</button><button type="button">'+(k>=0?'删除':'取消')+'</button></div>';
  L.DomEvent.disableClickPropagation(form);L.DomEvent.disableScrollPropagation(form);
  const input=form.querySelector('textarea');input.value=x.text;
  const save=()=>{store(key,notes);draw();m.closePopup();note(JSON.stringify(readStore(key,null))===JSON.stringify(notes)?'注记已更新，仅保存在本机':'浏览器无法保存，当前仅临时显示')};
  form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;
   const value={at:x.at,text:input.value.trim()};if(k<0)notes.push(value);else notes[k]=value;save()};
  form.lastChild.lastChild.onclick=()=>{if(k<0)return m.closePopup();if(confirm('删除这条个人注记？')){notes.splice(k,1);save()}};
  L.popup({maxWidth:235,autoPanPadding:[18,63]}).setLatLng(x.at).setContent(form).openOn(m);input.focus({preventScroll:true})
 }
 function draw(){
  layer.clearLayers();notes.forEach((x,i)=>{
   if(!x||!Array.isArray(x.at)||!x.at.every(Number.isFinite)||typeof x.text!=='string')return;
   let label=document.createElement('span');label.textContent=x.text;
   L.marker(x.at,{icon:L.divIcon({className:'privatePin',html:'记',iconSize:[25,25]})}).bindTooltip(label).addTo(layer).on('click',()=>edit(x,i))
  })
 }
 m.on('click',e=>{if(enabled)edit({at:[e.latlng.lat,e.latlng.lng],text:''},-1)});draw()
}
