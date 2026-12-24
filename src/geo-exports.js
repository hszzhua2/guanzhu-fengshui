;(function(){
'use strict';
const coord=p=>p?Math.round(p.x)+'，'+Math.round(p.y):'—';
const pct=r=>r.score==null?'暂不评分':r.score+'%';
function download(data,type,ext,tag){
 const a=document.createElement('a'),url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
 a.href=url;a.download=String(plan.name||'图纸').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,70)+'_'+tag+'.'+ext;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function saveProject(){dirty=false;download(JSON.stringify({format:'geom1',plan,ref,image:underlay}),'application/json','json','工程')}
function saveGLB(){
 if(!plan.items.length&&!plan.boundary?.length)return toast('请先绘制户界或添加图元');
 const m=ensure3();m.draw({...plan,selected});download(m.glb(),'model/gltf-binary','glb','三维模型')
}
function vector(d,r,mode='plan'){
 let u=Math.max(d.width,d.height)/860,pad=u*14;
 let src=underlay,idx=ruleIdx,hit=hitIdx;
 try{
  if(!/^data:image\/(?:png|webp|jpe?g|bmp);base64,[A-Za-z0-9+/=]+$/i.test(underlay))underlay='';
  ruleIdx=mode==='plan'?r.scores.findIndex(x=>!x.ok):-1;
  hitIdx=0;
  const art=artwork({...d,items:d.items.map(a=>({...a,id:esc(a.id)}))},r,mode,u,true);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${+d.width+2*pad}" height="${+d.height+2*pad}" viewBox="${-pad} ${-pad} ${+d.width+2*pad} ${+d.height+2*pad}"><title>${esc(d.name)}</title>${rect(-pad,-pad,+d.width+2*pad,+d.height+2*pad,'#f8f7f1')}${art}</svg>`
 }finally{underlay=src;ruleIdx=idx;hitIdx=hit}
}
function saveSvg(){
 let m=['nine','eight'].includes(view)?view:'plan';download(vector(plan,analyze(plan),m),'image/svg+xml;charset=utf-8','svg',({nine:'九宫',eight:'八方',plan:'平面'})[m])
}
const table=(heads,rows)=>`<table><thead><tr>${heads.map(x=>'<th>'+esc(x)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x??'—')+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
const css=`
*{box-sizing:border-box}body{margin:0 auto;padding:4% 6%;max-width:960px;font:14px/1.75 "Microsoft YaHei",sans-serif;color:#243e36;background:white;overflow-wrap:anywhere}header{border-top:5px solid #15554c;padding:16px 0 6px}small,figcaption{color:#5f736a;font-size:12px}h1,h2,h3{line-height:1.4;break-after:avoid}h1{font-size:27px;margin:10px 0}h2{font-size:20px;margin:28px 0 12px;border-bottom:1px solid #cadaCF;padding-bottom:6px}h3{font-size:15px;margin:14px 0 5px}p{margin:6px 0 10px}figure{margin:16px 0;text-align:center;break-inside:avoid}figure img{display:block;width:100%;max-height:60vh;object-fit:contain;margin-bottom:6px}strong{color:#13604f;font-size:24px}.lineItem{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid #dde4db;padding:5px 0}.sub,.tip{font-size:13px;color:#486657}.gap{margin-top:10px}.group{margin:8px 0 12px}.tip{padding:12px 14px;background:#eff6f1}article,aside{padding:10px 16px;background:#f0f6f2;margin:12px 0;border-left:3px solid #398572}article h3{margin-top:0}.warn{background:#fff6ec;border-color:#ad5a32}.warn h3{color:#994522}table{border-collapse:collapse;width:100%;font-size:13px}th,td{border-bottom:1px solid #dce5df;text-align:left;padding:6px 7px;vertical-align:top}th{background:#eaf1ed}tr,li{break-inside:avoid}ul,ol{padding-left:22px}li{margin:5px 0}a{color:#126056;display:inline-block;margin-right:14px}@media print{@page{size:A4;margin:14mm}body{padding:0;font-size:10.5pt}figure img{max-height:145mm}table{font-size:9pt}article{break-inside:avoid}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}`;
function report(){
 const d=plan,r=analyze(d),{g}=r,{a:old,compare}=baselineScore(),score=x=>pct(x)+'（'+x.ok+' / '+x.total+'）',title=esc(d.name||'未命名图纸');
 const fig=(o,v,m,t)=>`<figure><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(vector(o,v,m))}" alt="${esc(t)}"><figcaption>${esc(t)}</figcaption></figure>`;
 const angle=n=>Number.isFinite(n)?dgr(n):'待定';
 const front=r.entryDoor&&bearing(d,r.entryDoor,g),keys=new Map(ref.items.map(a=>[a.id,a])),changes=[];
 for(const a of d.items){
  const b=keys.get(a.id);keys.delete(a.id);
  if(!b)changes.push(['新增',typ(a),'—',coord(center(a)),'—']);
  else if(JSON.stringify(a)!==JSON.stringify(b))changes.push([distance(center(a),center(b))>.01?'移动':'属性调整',typ(a),coord(center(b)),coord(center(a)),lenTxt(d,distance(center(a),center(b)))])
 }
 for(const b of keys.values())changes.push(['移除',typ(b),coord(center(b)),'—','—']);
 const hits=r.scores.reduce((v,s)=>v+s.problems.length,0);
 const names=[...new Set([...old.scores,...r.scores].map(s=>s.name))];
 const status=(v,n)=>{let s=v.scores.find(q=>q.name===n);return !s?'待补充':s.ok?'未触发':s.problems.length+' 处复核'};
 const transitions=names.map(n=>[n,status(old,n),status(r,n)]).filter(x=>x[1]!==x[2]);
 let h=`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>${title} · 图纸研判报告</title><style>${css}</style></head><body>
 <header><small>图纸研判报告　 /　 ${new Date().toLocaleDateString('zh-CN')}</small><h1>${title}</h1>
 ${esc(d.source||'图纸')}　·　${+d.width} × ${+d.height} px　·　${d.items.length} 个图元</header>
 <aside>${r.auto||d.boundaryAuto?'候选试算 · ':''}几何匹配率　<strong>${pct(r)}</strong>　${r.ok} / ${r.total} 类未触发　·　${hits} 处需复核　·　${r.missing.length} 类待补充
 <p>${r.gate?esc(r.gate)+'。':''}匹配率只统计输入足够的规则。传统方位解读单独列出，不计入匹配率。结果供布局试摆参考，不预测吉凶，也不能代替现场测量与专业审查。</p></aside>
 ${table(['比例','图面北向','立极范围','范围面积','中心坐标 / px'],[[d.ppm?round(d.ppm,2)+' px/m':'待标定',angle(d.north),g?(g.room?typ(g.room):d.pivot?'自选中心':'全户'):'待定',g?areaTxt(d,g.area):'—',coord(g?.O)]])}
 ${r.remarks.map(s=>'<p>'+esc(s)+'</p>').join('')}
 ${fig(d,r,'plan','当前图纸 · 坐标原点为图纸左上角。'+(hits?'棕红虚线示意一处需复核关系。':''))}
 <h2>01　逐项检查与调整建议</h2>
 <p>门前试摆距离 ${esc(d.clearance||.85)} m　·　观察楼层 ${esc(d.obFloor||4)}　·　层高 ${esc(d.floorHeight||2.9)} m　·　太阳高度角 ${esc(d.altitude||20)}°</p>
 ${r.scores.map(s=>`<article class="${s.ok?'':'warn'}"><h3>${esc(s.name)}　·　${s.ok?'未触发':s.problems.length+' 处复核'}</h3>${esc(s.detail)}${s.problems.length?'<ol>'+s.problems.map(p=>`<li>${esc(p.desc)}<br><b>建议　</b>${esc(p.how)}</li>`).join('')+'</ol>':''}</article>`).join('')}
 ${r.solarPairs.length?'<h3>正南光线试算</h3>'+table(['窗点','邻楼','间距 / m','窗点高度 / m','光线相对楼顶 / m'],r.solarPairs.map(s=>[typ(d.items.find(a=>a.id===s.a)),typ(d.items.find(a=>a.id===s.b)),s.gap.toFixed(2),s.height.toFixed(2),s.rel.toFixed(2)]))+'<p>光线相对楼顶的高度为正，表示这条光线越过楼顶。</p>':''}
 ${r.missing.length?'<h3>待补充的输入</h3>'+table(['检查项','所需资料'],r.missing.map(x=>[x.name,x.need])):''}
 <h2>02　立极、九宫与门主灶</h2>
 ${g&&d.north!=null?fig(d,r,'nine','九宫分区与取点 · 连线表示从立极点到目标的方位。'):'<p>补齐户界与北向后可生成方位图。</p>'}
 ${table(['取点','对象','九宫','方位角','八方 / 山','大游年'],r.points.map(p=>[p.k,p.item?p.title:'待补充',p.grid||(p.g?'界外':'—'),angle(p.a),p.mount?[p.dir,p.g,p.el,p.mount].join(' · ')+(p.near?'（近界）':''):'—',p.star||'—']))}
 <p>主门外向　${front!=null?esc(angle(front)+' · '+pairName(front)):'待定'}。门向是门洞法线方向，门位按门中点相对立极点的位置读取。</p>
 ${relations(r)}<h2>03　原案与当前方案</h2>
 <p>原案 ${score(old)}　→　当前 ${score(r)}　${compare?(r.score>old.score?'+':'')+(r.score-old.score)+' 个百分点':'当前资料或参数不足以直接比较两案匹配率。'}</p>
 ${transitions.length?table(['检查状态变化','原案','当前'],transitions):''}
 ${changes.length?fig(ref,old,'plan','原案平面 · 与当前图纸对照')+table(['变化','图元','原中心 / px','现中心 / px','平移量'],changes):'<p>图元与原案一致。</p>'}
 ${studioReport(d,table)}${outdoor(d)}<h2>04　几何图元与风水用语对照</h2>
 ${table(['图元','对应概念','中心 / px','九宫','方向','来源'],d.items.map(a=>{let p=center(a),q=g?.read(p);return [typ(a),mapping(a),coord(p),q?.grid,angle(q?.a),a.auto?'自动候选':'已标注']}))}
 <h2>05　计算方法与原典</h2>${methodText}</body></html>`;
 return h
}
function previewReport(){
 let html=report();
 show('图纸研判报告','<div class="row wrap gap"><button class="primary" id="geoPrint">打印 / 存为 PDF</button><button class="edge" id="geoHtml">下载 HTML 报告</button></div><iframe id="geoDoc" title="图纸研判报告" style="width:100%;height:65vh;margin-top:12px;background:white;border:1px solid #dce5df;border-radius:9px"></iframe>',950);
 let f=$('geoDoc');f.srcdoc=html;
 $('geoPrint').onclick=()=>{f.contentWindow.focus();f.contentWindow.print()};
 $('geoHtml').onclick=()=>download(html,'text/html;charset=utf-8','html','研判报告')
}
function exportMenu(){
 const list=[
 ['file','图文研判报告','查看结果、原案变化和依据，保存 HTML 或打印 PDF。',previewReport],
 ['download','工程文件 · JSON','保留原案、当前方案与底图，可重新导入。',saveProject],
 ['plan','矢量图纸 · SVG','保存平面或当前九宫、八方图，含已上传的位图底图。',saveSvg],
 ['box','三维模型 · GLB',plan.ppm?'按标定比例生成，模型保留当前剖切状态。':'比例尚未标定，尺寸仅供示意。',saveGLB]];
 show('导出成果',list.map(([i,t,s],n)=>`<button id="geoOut${n}" class="choice">${icon(i)}<span><b>${t}</b><small>${s}</small></span></button>`).join(''));
 list.forEach((x,n)=>$('geoOut'+n).onclick=x[3])
}
Object.assign(window,{geoDownload6:download,exportMenu,previewReport,saveGLB,saveProject});
})();
