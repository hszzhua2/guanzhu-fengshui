let atlas,geoId=5,idx=0,layerMode='sat',showInk=true,geoClean=()=>{};
const matches8=q=>/^case\d+$/.test(q.id)&&sites[q.id.slice(4)];
const geoChoices=()=>filter==='住区规划'?[6,13,4,9].map(i=>lookup('case'+i)):list('cases',filter&&filter!=='全部'?filter:undefined).filter(matches8);
function atlasMarkup(){
 let items=geoChoices();
 if(!items.length)return '<div class="siteExplain">本组为住区规划推演，未指定真实地块。可在「城市空间」实景图中对照道路、滨水步道和塔楼围合。</div>';
 if(!items.some(a=>a.id==='case'+geoId)){geoId=+items[0].id.slice(4);idx=0}
 const a=sites[geoId],q=lookup('case'+geoId);
 return `${filter==='住区规划'?'<div class="siteExplain">本组模型为假设地块。下图选用真实村落与城市案例作区位对照，不代表模型的实际地址。</div>':''}<section class="atlas" aria-label="实景读图"><div class="geobox">
 <div id="map8" aria-label="案例实景地图"></div>
 <div class="mapSwitch"><button data-basemap="sat">卫星影像</button><button data-basemap="road">街道图</button></div>
 <div class="mapControls"><button id="memo8" title="点选地图添加个人注记">写注</button><button id="ink8">标注</button><button id="home8">全景</button></div>
 <div class="mapStatus" hidden></div>
 </div><aside class="geonote">
 <div class="geoTop"><span>实景读图　 /　${q.tag}</span><span>北 ↑</span></div>
 <select id="case8" aria-label="切换地图案例">${items.map(item=>`<option value="${item.id.slice(4)}" ${item===q?'selected':''}>${item.name}</option>`).join('')}</select>
 <div class="geoTiny">${q.keys.split(' ')[0]}　·　${a.scope}</div>
 <div id="steps8"></div><div class="geobottom"><button class="primary" data-open="${q.id}">对照三维场景 ${icon('arrow',16)}</button><button id="step8">下一点 ${icon('right',15)}</button></div>
 <div class="geolinks"><a target="_blank" rel="noopener" id="loc8">查看坐标 ↗</a> ${a.source.map((s,i)=>`<a target="_blank" rel="noopener" href="${s}">地名参考${a.source.length>1?i+1:''} ↗</a>`).join('')}</div>
 <details class="geoSources"><summary>查阅案例文献 · ${a.refs.length}</summary>${a.refs.map(([t,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</details></aside></section><div class="geoFoot">编号可点选，圆圈为观察范围，虚线为阅读顺序。影像含卫星与航拍资料，拍摄时间、楼顶偏移及遮挡均会影响判断。位置为 WGS84 近似点，仅供研习。</div><h2 class="atlasHeading">按案例浏览</h2>`
}
function changeCase(n){
 if(!sites[n])return;
 const q=lookup('case'+n);
 if(filter&&filter!=='全部'&&!geoChoices().includes(q))filter='';
 geoId=+n;idx=0;showInk=true;
 if(location.hash==='#cases/'+n)navigate();else route('cases/'+n)
}
function initAtlas(){
 if(!$('map8'))return;
 const a=sites[geoId],points=a.points,m=L.map('map8',{zoomControl:false,scrollWheelZoom:false,minZoom:3,maxZoom:19,attributionControl:false,zoomAnimation:false,fadeAnimation:false});
 atlas=m;L.control.attribution({prefix:false}).addTo(m);L.control.zoom({position:'bottomright'}).addTo(m);L.control.scale({imperial:false,position:'bottomleft'}).addTo(m);
 const bounds=L.latLngBounds(points.map(p=>p.at));
 const fit=()=>m.fitBounds(bounds,{paddingTopLeft:[68,105],paddingBottomRight:[68,87],maxZoom:a.zoom+1,animate:false});
 fit();
 const group=L.layerGroup().addTo(m),markers=[],rings=[];
 if(a.line.length)L.polyline(a.line,{color:'#ffcf81',weight:3,dashArray:'7 6',interactive:false}).addTo(group);
 points.forEach((p,i)=>{
  const circle=L.circle(p.at,{radius:p.radius,weight:1.5,interactive:false,dashArray:'4 4'}).addTo(group);
  const flip=i%2===1;
  const marker=L.marker(p.at,{riseOnHover:true,icon:L.divIcon({className:'geoPin'+(flip?' leftPin':''),iconSize:[31,31],iconAnchor:flip?[48,48]:[-17,48],html:String(i+1)}),title:p.title,alt:p.title}).addTo(group);
  marker.on('click',()=>focus(i,true));marker.bindTooltip(p.title,{direction:flip?'left':'right',offset:[flip?-45:45,-32]});markers.push(marker);rings.push(circle)
 });
 function ink(){
  if(showInk)group.addTo(m);else group.remove();
  $('ink8').classList.toggle('on',showInk);$('ink8').setAttribute('aria-pressed',showInk);$('ink8').textContent=showInk?'隐藏标注':'显示标注'
 }
 function focus(n,move=false){
  idx=n;const p=points[n];if(move)showInk=true;ink();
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
 $('case8').onchange=e=>changeCase(e.target.value);$('step8').onclick=()=>focus((idx+1)%points.length,true);
 $('home8').onclick=()=>{fit();markers.forEach(t=>t.closeTooltip())};$('ink8').onclick=()=>{showInk=!showInk;ink();if(showInk)focus(idx)};
 let layer,dead=false,slow,errors=0;const status=document.querySelector('.mapStatus');
 function message(t){if(dead)return;status.textContent=t;status.hidden=!t}
 function basemap(kind){
  clearTimeout(slow);if(layer)layer.remove();layerMode=kind;errors=0;
  document.querySelectorAll('[data-basemap]').forEach(el=>{el.classList.toggle('on',el.dataset.basemap===kind);el.setAttribute('aria-pressed',kind===el.dataset.basemap)});
  const sat=kind==='sat';
  layer=sat?L.esri.basemapLayer('Imagery',{maxNativeZoom:18}):L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a>'});
  const local=layer;
  message('正在加载'+(sat?'影像':'地图')+'…');
  slow=setTimeout(()=>message('底图加载较慢，可切换图层或打开右侧坐标链接'),11000);
  layer.on('tileerror',()=>{if(local===layer)errors++});
  layer.on('tileload',()=>{if(local===layer&&!errors){clearTimeout(slow);message('')}});
  layer.on('load',()=>{if(local!==layer||dead)return;clearTimeout(slow);
   const tiles=[...local.getContainer().querySelectorAll('img')];
   message(tiles.some(t=>!t.naturalWidth)?'部分底图不可用，可切换图层或打开坐标链接':'')
  });
  layer.addTo(m)
 }
 document.querySelectorAll('[data-basemap]').forEach(b=>b.onclick=()=>basemap(b.dataset.basemap));
 personalNotes(m,geoId);
 basemap(layerMode);focus(idx);let width=m.getSize().x;const ro=new ResizeObserver(()=>{if(dead)return;m.invalidateSize();if(Math.abs(m.getSize().x-width)>2){width=m.getSize().x;fit()}});ro.observe($('map8'));
 geoClean=()=>{dead=true;ro.disconnect();clearTimeout(slow);m.remove();atlas=null;geoClean=()=>{}}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-atlas]');if(b)changeCase(b.dataset.atlas)});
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
