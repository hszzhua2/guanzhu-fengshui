function openArchive(){
 show('户型数据库 · 识图 7.0','<h3>中国住宅专项库</h3><p><a href="./建筑识图7.0-识别与方案实测.html" target="_blank" rel="noopener">7.0 新图复核与三维方案 ↗</a></p><p><a href="./建筑识图6.0-实测与标注.html" target="_blank" rel="noopener">6.0 多模态识别与矢量重建实测 ↗</a></p><p><a href="./建筑图纸5.0-跨图式实测.html" target="_blank" rel="noopener">查看 5.0 实测与纠错说明 ↗</a></p><p>1,000 套公寓户型，另有 42 张高层商品房、别墅、院落和农宅参考图样。打开一套户型即可在本机推理，点“看标注”与来源图对照。</p><div class="row wrap gap"><a class="primary" style="padding:10px;border-radius:6px;background:#14584b;color:#fff;text-decoration:none" target="_blank" rel="noopener" href="./中国住宅专项库/index.html">浏览中国住宅 ↗</a>　<a style="color:#14584b" target="_blank" rel="noopener" href="./建筑图纸4.0-训练与实测.html">4.0 基准报告 ↗</a></div><p class="tip gap">导入自己的图纸时可选通用围合或中国住宅清样图模式。彩色营销图、斜向图、院落和多层图优先用通用围合。图中问号为用途候选，真北、尺寸和入户门均须复核。</p><h3>海外图纸 · 3.0 扩展包</h3><p>图库和工作台在同一目录时，可按卧室数、图纸风格、斜墙、门窗与数据分组筛选。图库内点“原图识别”可以直接试跑，点“标注模型”查看参考工程。</p><a href="./住宅户型图库1000/index.html" target="_blank" rel="noopener" style="display:block;text-align:center;border-radius:6px;background:#14584b;color:white;padding:12px;text-decoration:none">打开 CubiCasa5K 图库（另包） ↗</a><div class="tip gap">若只保存了工作台单文件，请将图库文件夹与工作台放在一起。原图、标注和房间用途辅助模型来自 CubiCasa5K，仅限非商业使用。<br><a href="https://doi.org/10.5281/zenodo.2613548" target="_blank" rel="noopener">Kalervo 等 · CubiCasa5K</a>　<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a></div>')
}
function archiveSetup(){
 const local=location.hash.match(/^#cn-([a-d][0-9]{1,6}|CNX[0-9]{3})-(raw|auto|model|review)$/);
 if(local&&window.parent!==window){
  const [,id,mode]=local;let done=false;
  window.addEventListener('message',async e=>{
   if(done||e.source!==window.parent||e.data?.type!=='local-house'||e.data.id!==id)return;
   done=true;
   try{
    const url=e.data.src;
    if(typeof url!=='string'||url.length>50000000||!/^data:image\/(jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(url))throw Error('底图无效');
    if(mode==='raw'){
     let png=url.startsWith('data:image/png'),mime=png?'image/png':'image/jpeg',extension=png?'.png':'.jpg';
     const dt=new DataTransfer();
     dt.items.add(new File([Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))],id+extension,{type:mime}));
     $('file').files=dt.files;$('file').dispatchEvent(new Event('change'));return
    }
    const img=new Image();img.src=url;await img.decode();
    if(mode==='review'&&id.startsWith('CNX')&&img.width>0&&img.width*img.height<5000000){
     const c=document.createElement('canvas'),s=Math.min(1,1450/Math.max(img.width,img.height));
     c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
     const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(img,0,0,c.width,c.height);
     await feedback5.ready;
     const res=window.planRasterDetect({canvas:c,noMemory:true},0);
     const d={...res,name:id+' · 原图核对',source:'本地参考图 · '+id,width:c.width,height:c.height,boundaryAuto:!!res.boundary.length,ppm:null,north:null,calibrated:false,cut:true,floorHeight:2.9};
     if(d.boundary.length){const ring=wallOutline(d);if(ring){d.boundary=ring;d.fromWalls=true}}
     init(d,c.toDataURL('image/png'));openStudio6();return
    }
    if(!img.width||img.width*img.height>5000000||id.startsWith('CNX'))throw Error('请从原图识别入口裁切单户。');
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
    c.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0);
    await feedback5.ready;const res=window.planRasterDetect({canvas:c},0);
    const d={...res,name:'中国住宅 · '+id,source:'Mendeley Data · c49bkshg2w.1 · '+id,width:c.width,height:c.height,boundaryAuto:!!res.boundary.length,ppm:null,calibrated:false,north:null,floorHeight:2.9,cut:true};
    if(d.boundary.length){const ring=wallOutline(d);if(ring){d.boundary=ring;d.fromWalls=true}}
    init(d,url);vis.opacity=.30;
    setView(mode==='model'?'3d':'plan');toast('已从黑白图推理。问号为用途候选，比例和真北待核。')
   }catch(err){show('本地识别未完成',esc(err.message))}
  });
  window.parent.postMessage({type:'ready-house',id},'*');return
 }
 const m=location.hash.match(/^#archive-(\d+)-(raw|ref|model)$/);
 if(!m||window.parent===window)return;
 const mode=m[2];let done=false;
 window.addEventListener('message',e=>{
  if(e.source!==window.parent||done||e.data?.id!==m[1]||e.data?.type!=='local-sample')return;
  done=true;
  try{
   let {png,project}=e.data;
   if(typeof png!=='string'||png.length>50000000||!/^[a-zA-Z0-9+/=]+$/.test(png))throw new Error('原图无效');
   if(mode==='raw'){
    const transfer=new DataTransfer();
    transfer.items.add(new File([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],'CubiCasa5K '+m[1]+'.png',{type:'image/png'}));
    $('file').files=transfer.files;$('file').dispatchEvent(new Event('change'));
   }else{
    if(project?.plan?.name!=='CubiCasa5K · '+m[1])throw new Error('编号不一致');
    loadGeoProject(JSON.stringify({...project,image:'data:image/png;base64,'+png}));
    vis.opacity=.29;setView(mode==='model'?'3d':'plan');toast('当前是 SVG 标注转换的参考模型，需对图复核。')
   }
  }catch(err){show('样本载入失败',esc(err.message))}
 });
 window.parent.postMessage({type:'ready-plan',id:m[1]},'*')
}
