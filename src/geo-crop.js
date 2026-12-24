// Return repeated large PDF picture areas, or well separated raster columns.
function splitHints(frame){
 const c=frame.canvas,{width:w,height:h}=c;
 let panels=(frame.pictureAreas||[]).filter(a=>a.w>w*.15&&a.h>h*.19&&a.w*a.h>w*h*.045);
 function separate(a,b){return a.x+a.w<b.x+w*.006||b.x+b.w<a.x+w*.006||a.y+a.h<b.y+h*.006||b.y+b.h<a.y+h*.006}
 if(panels.length>1&&panels.length<8&&panels.every(a=>panels.every(b=>a===b||separate(a,b))))return panels.sort((a,b)=>Math.abs(a.y-b.y)<h*.06?a.x-b.x:a.y-b.y);
 if(frame.items?.length||w<440)return [];
 const px=c.getContext('2d').getImageData(0,0,w,h).data;
 let hist=new Uint32Array(w),t0=Math.floor(h*.145),t1=Math.ceil(h*.784);
 for(let i=t0*w;i<w*t1;i++)if(px[4*i]+px[4*i+1]+px[4*i+2]<440)hist[i%w]++;
 let s=0,best=0,at=0;
 for(let i=Math.floor(.28*w);i<w*.72;i++){if(hist[i]<h*.004){if(++s>best){best=s;at=i-s/2}}else s=0}
 const busy=arr=>arr.filter(x=>x>h*.12).length>Math.max(5,w*.005)&&arr.reduce((v,n)=>v+n,0)>.007*w*h;
 if(best>w*.048&&busy(hist.slice(0,at))&&busy(hist.slice(at)))return [{x:0,y:0,w:at,h},{x:at,y:0,w:w-at,h}];
 return []
}
function bindCrop({canvas,read,set,redraw,lock,valid,file,source,alertText}){
 let armed=false,start=null,end=null,cached,candidates=[],ignored=false;
 const tools=$('clipBar'),crop=$('clipBtn'),apply=$('clipApply'),boxes=$('clipHints');
 function refresh(){
  const frame=read();
  if(cached!==frame){cached=frame;armed=false;ignored=false;start=end=null;candidates=!frame.clipped&&!frame.transformed?splitHints(frame):[]}
  tools.hidden=!!frame.items?.length;crop.textContent=armed?'退出框选':'框选单户';
  apply.hidden=!armed||!start||!end;
  boxes.innerHTML=candidates.length&&!armed&&!ignored?'<div class="warning gap6">检测到多个独立图区，请只取一户。下方为建议范围，也可拖框微调。</div><div class="row wrap gap6">'+candidates.map((a,i)=>'<button class="edge" data-part="'+i+'">范围 '+(i+1)+'</button>').join('')+'<button id="useWhole" class="bare">确认整页仅一户</button></div>':'';
  if(candidates.length&&!armed&&!ignored)$('fileRun').disabled=true;
  if(armed){
   $('fileRun').disabled=$('fileOnly').disabled=true;$('fileHelp').textContent='在预览图上沿对角线拖出一套住宅的范围。请保留完整外墙，尽量排除图名和表格。';
   canvas.style.cursor='crosshair'
  }
  if(!armed&&(!candidates.length||ignored))return;
  let g=canvas.getContext('2d'),u=canvas.width/(canvas.getBoundingClientRect().width||400);
  let opts=armed?(end?[selection()]:[]):candidates;
  g.save();
  opts.forEach((r,i)=>{g.strokeStyle='#b64b21';g.fillStyle='rgba(206,110,45,.08)';g.lineWidth=2*u;g.fillRect(r.x,r.y,r.w,r.h);g.strokeRect(r.x,r.y,r.w,r.h);if(!armed){g.fillStyle='#aa4823';g.fillRect(r.x,r.y,24*u,21*u);g.fillStyle='white';g.font='bold '+13*u+'px Arial';g.fillText(i+1,r.x+8*u,r.y+15*u)}});
  g.restore()
 }
 const selection=()=>({x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.abs(start.x-end.x),h:Math.abs(start.y-end.y)});
 async function take(rect){
  let {x,y,w,h}=rect,f=read(),base=f.canvas;
  if(Math.min(w,h)<32)return alertText('选区太小，请重新拖选。');
  lock(true);
  try{
   if(rect.bitmap){
    set({...f,canvas:rect.bitmap,items:[],texts:[],pictureAreas:[],clipped:true,ppm:null,warning:'已提取 PDF 内嵌单图。请核对页面叠加的标注与实际尺寸。'});return
   }
   if(!f.clipped&&!f.transformed&&file&&source==='PDF 图纸'){
    const hi=await readPlanFile(file,f.pageIndex,Math.min(4096,Math.ceil(Math.max(base.width,base.height)*1450/Math.max(w,h))));
    if(!valid())return;
    let sx=hi.canvas.width/base.width,sy=hi.canvas.height/base.height;
    x*=sx;y*=sy;w*=sx;h*=sy;base=hi.canvas;f=hi
   }
   const scale=Math.min(1,1450/Math.max(w,h)),out=document.createElement('canvas');
   out.width=Math.round(w*scale);out.height=Math.round(h*scale);
   const ctx=out.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,out.width,out.height);ctx.imageSmoothingQuality='high';ctx.drawImage(base,x,y,w,h,0,0,out.width,out.height);
   const texts=(f.texts||[]).filter(a=>a.x>=x&&a.y>=y&&a.x<x+w&&a.y<y+h).map(a=>({...a,x:(a.x-x)*scale,y:(a.y-y)*scale}));
   set({...f,texts,canvas:out,items:[],pictureAreas:[],clipped:true,ppm:f.ppm?f.ppm*scale:null});
  }catch(e){alertText(e.message)}finally{if(valid()){lock(false);redraw()}}
 }
 function local(e){const b=canvas.getBoundingClientRect();return {x:Math.round(clamp((e.clientX-b.x)/b.width,0,1)*canvas.width),y:Math.round(clamp((e.clientY-b.y)/b.height,0,1)*canvas.height)}}
 crop.onclick=()=>{armed=!armed;start=end=null;redraw()};
 canvas.onpointerdown=e=>{if(!armed)return;canvas.setPointerCapture(e.pointerId);start=local(e);end=null};
 canvas.onpointermove=e=>{if(armed&&canvas.hasPointerCapture(e.pointerId)){end=local(e);redraw()}};
 canvas.onpointerup=e=>{if(armed&&start){end=local(e);redraw()}};
 boxes.onclick=e=>{const t=e.target.closest('button');if(!t)return;if(t.id==='useWhole'){ignored=true;redraw()}else take(candidates[+t.dataset.part])};
 apply.onclick=()=>{if(start&&end)take(selection())};
 return {refresh,pending:()=>armed||(!ignored&&candidates.length>1),cancel:()=>{armed=false;start=end=null}}
}
