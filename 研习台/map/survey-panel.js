'use strict';
let surveySelection=null;
function footprintLink(row){
 if(row.id.startsWith('hk/'))return ['地政总署原始记录',hkDataLink+'/query?where='+encodeURIComponent("BuildingCSUID='"+row.id.slice(3).split('#')[0]+"'")+'&outFields=*&returnGeometry=true&outSR=4326&f=pjson'];
 if(row.id.startsWith('east/'))return ['东亚建筑面','https://doi.org/10.5281/zenodo.8174931'];
 return ['OpenStreetMap','https://www.openstreetmap.org/'+row.id.split('#')[0]]
}
function surveyRound(o){
 return o.m.wide/o.m.deep<1.1||['tower','pyramid'].includes(o.type)
}
function surveyName(o,n,i){
 return (SURVEY[n].id===o.row.id&&SURVEY[n].target)||o.row.name||'建筑 '+(i+1)+' · '+o.row.id
}
function surveyLinks(refs){
 return refs.filter(v=>v?.[1]&&/^https?:/.test(v[1])).map(([label,href])=>`<a target="_blank" rel="noopener" href="${esc(href)}">${esc(label)} ↗</a>`).join('')
}
function datumNotice(obj){
 if(!Number.isFinite(obj?.row.base))return '';
 const dz=obj.ground-obj.base;
 const issue=obj.top<=obj.ground?'中心处地形高于或等于建筑顶部，可能遮住该体量。':dz>1?'基底在网格面下，部分墙面可能被遮挡。':dz< -5?'高差可能来自平台、架空层或两期数据差异。':'';
 return `<div class="datumDiff">中心地形约 ${obj.ground.toFixed(1)} mPD，${Math.abs(dz)<.05?'与基底接近':(dz>0?'高于':'低于')+'基底 '+Math.abs(dz).toFixed(1)+' m'}。${issue}保留原始标高。</div>`
}
function mountSurvey(c,body){
 const {n,d,q}=c,s=SURVEY[n],geo=siteFrame(d);
 const rows=FOOTPRINTS[n].concat(EXTRA_FOOTPRINTS[n]||[]);
 const all=rows.map(row=>geometryRecord(row,n,geo)).filter(Boolean);
 const main=surveyFocus(n,all);
 let obj=all.find(o=>surveySelection?.n===n&&surveySelection.id===o.row.id)||main;
 let detail=true;
 const count=all.filter(o=>o.H.known).length;
 body.innerHTML=`<section class="folio">
 <div class="drawing">
 <div class="drawHead"><div><span>观筑　／　图档 ${String(n).padStart(2,'0')}</span><h2 id="dwTitle"></h2></div><div class="dwTools"><button id="dwLocal">单体</button><button id="dwGroup">总图</button></div></div>
 <svg id="dwSheet" viewBox="0 0 740 515" aria-label="建筑正投影与真北方位，选择总图可点选其他建筑"></svg>
 <div class="drawFoot"><span id="dwLegend"></span><span>据轮廓绘制 · 单位 m</span></div>
 </div>
 <aside class="surveyInfo">
 <div class="geoTop"><span>测绘校核　/　${esc(q.name)}</span><span>北 ↑</span></div>
 <label>选择建筑<select id="dwItem">${all.map((o,i)=>`<option value="${i}">${esc(surveyName(o,n,i))}</option>`).join('')}</select></label>
 <div id="dwRecord"></div>
 <div class="dwTools"><button id="dwFocus" class="primary">三维定位 ${icon('model',16)}</button><button id="dwMain">回到代表建筑</button></div>
 <h3>${esc(s.target)} · 资料核对</h3><p>${esc(s.note)}</p>
 <div class="dwRefs">${surveyLinks(s.refs)}</div>
 <a class="csvLink" href="研习台/map/校核清单.csv" download>下载 20 区校核清单 · CSV ↓</a>
 <details><summary>本区数据与精度</summary>
 <p>${all.length} 个建筑面中有 ${count} 个带高度资料。${hkSource(n)?'地形格网 5 m，高程精度约 ±5 m，基准为 HKPD。塔楼基底可能是平台顶面。建筑高差采用独立建筑记录，和地形读数的误差不同。':'地形源像素间距约 '+d.resolution+' m，主要用于读地势。'} 长轴与真北夹角折算至 0° 到 180°。对称轮廓和复杂平面需另查入口、使用空间与主要界面。图上尺寸取自外包矩形，不能视为施工尺寸。</p>${surveyCredit(n)}</details>
 ${refs8[q.id]?'':'<button data-pane="model" class="dwOld">打开早期建筑示意 →</button>'}
 </aside></section>`;
 function draw(){
  surveySelection={n,id:obj.row.id};
  const {m,H,row,base,top,form,roofBasis,record,adjustment}=obj;
  const selected=all.indexOf(obj),near=surveyRound(obj),name=surveyName(obj,n,selected);
  $('dwItem').value=selected;$('dwTitle').textContent=detail?name:q.name+' · 总图';
  $('dwLocal').setAttribute('aria-pressed',detail);$('dwGroup').setAttribute('aria-pressed',!detail);
  $('dwLegend').textContent=detail?'实线为建筑边界，虚线为外包矩形':'朱红为选中建筑，点选可切换';
  const [y,x]=geo.ll(m.cx,m.cz),links=[footprintLink(row)];
  if(record?.dimensionsUrl)links.push(['建筑尺度资料',record.dimensionsUrl]);
  if(H.remote)links.push([H.basis,H.url]);
  if(record?.url)links.push([record.source||'文献记录',record.url]);
  const axis=near?'无明确长轴':m.bearing.toFixed(1)+'°';
  $('dwRecord').innerHTML=`<div class="dwMetrics">
   <div><small>外包长 × 宽</small><b>${m.wide.toFixed(1)} × ${m.deep.toFixed(1)} m</b></div>
   <div><small>真北长轴</small><b>${axis}</b></div>
   <div><small>${H.known?'资料高度':'估算高度'}</small><b>${+H.h.toFixed(3)} m</b></div>
   <div><small>${esc(roofBasis)}</small><b>${esc(form)}</b></div>
  </div><p>中心 ${y.toFixed(6)}, ${x.toFixed(6)}<br>${esc(H.basis)}${(row.levels||record.levels)?' · '+(row.levels||record.levels)+' 层':''}
  ${Number.isFinite(row.base)&&Number.isFinite(row.top)?`<br>基底 ${base} → 顶部 ${top} mPD`:''}
  ${record.width&&record.depth?`<br>文献尺度 ${record.width} × ${record.depth} m`:''}
  ${record.bays?`<br>面阔 ${record.bays} 间${record.depthBays?' · 进深 '+record.depthBays+' 间':''}`:''}
  ${record.facing?`<br>资料朝向　${esc(record.facing)}`:''}
  ${record.height&&record.height!==H.h?`<br>另一资料口径 ${record.height} m${record.levels?' · '+record.levels+' 层':''}`:''}
  ${adjustment?'<br>'+esc(adjustment):''}${record.dimensionsNote?'<br>'+esc(record.dimensionsNote):''}${record.heightNote?'<br>'+esc(record.heightNote):''}</p>
  ${datumNotice(obj)}<div class="dwRefs">${surveyLinks(links)}</div>`;
  const extent=detail?obj.ring:all.flatMap(o=>o.ring);
  const xs=extent.map(a=>a[0]),zs=extent.map(a=>a[1]);
  const bounds=v=>[Math.min(...v),Math.max(...v)];
  const [l,r]=bounds(xs),[t,b]=bounds(zs);
  const scale=Math.min(530/(r-l||1),342/(b-t||1));
  const X=x=>370+scale*(x-(l+r)/2),Y=z=>253+scale*(z-(t+b)/2);
  const pt=([x,z])=>X(x).toFixed(2)+' '+Y(z).toFixed(2);
  const shape=(o,i)=>`<path data-dw="${i}" fill-rule="evenodd" d="${o.rings.map(loop=>'M'+loop.map(pt).join('L')+'Z').join(' ')}" class="${obj===o?'dwChosen':'dwNear'}"/>`;
  const w=m.wide*scale,h=m.deep*scale,cx=X(m.cx),cy=Y(m.cz);
  let rot=Math.atan2(m.s,m.c)*180/Math.PI;
  if(rot>90)rot-=180;if(rot< -90)rot+=180;
  const dim=(a,v)=>`<path d="M${-a/2} ${-v/2}v-28m${a} 28v-28M${-a/2-6} ${-v/2-22}h${a+12}" stroke="#8e4b41" fill="none"/>
    <text y="${-v/2-31}" text-anchor="middle">${(a/scale).toFixed(2)}</text>`;
  const unit=Math.pow(10,Math.floor(Math.log10(130/scale))),bar=[5,2,1].map(v=>v*unit).find(v=>v*scale<=130);
  $('dwSheet').innerHTML=`<g class="dwNorth" transform="translate(670 56)"><text y="-21" text-anchor="middle">北</text><path d="M0 -11L-10 23L0 16L10 23Z" fill="#994f43"/><path d="M0 -11V16L10 23Z" fill="#c08f6a"/></g>
   ${detail?'':all.map((o,i)=>o===obj?'':shape(o,i)).join('')}${shape(obj,selected)}
   ${detail?`<g transform="translate(${cx} ${cy}) rotate(${rot})">
    <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="none" stroke="#925046" stroke-dasharray="6 5"/>
    ${near?'':`<path d="M${-w/2-16} 0H${w/2+16}" stroke="#fff9ee" stroke-width="2" stroke-dasharray="9 4 2 4"/>`}
    ${dim(w,h)}<g transform="rotate(-90)">${dim(h,w)}</g></g>`:''}
   <g transform="translate(40 473)"><path d="M0 -7V2H${bar*scale}V-7" fill="none" stroke="currentColor" stroke-width="2"/><text y="-13">${bar} m</text></g>`;
 }
 $('dwSheet').onclick=e=>{if(!detail&&e.target.dataset.dw!=null){obj=all[+e.target.dataset.dw];draw()}};
 $('dwLocal').onclick=()=>{detail=true;draw()};$('dwGroup').onclick=()=>{detail=false;draw()};
 $('dwItem').onchange=e=>{obj=all[+e.target.value];draw()};
 $('dwMain').onclick=()=>{obj=main;detail=true;draw()};
 $('dwFocus').onclick=()=>{surveySelection.focus=true;switchPane(q.id,'fusion')};
 draw()
}
