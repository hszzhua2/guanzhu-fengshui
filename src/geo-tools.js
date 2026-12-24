/* Plan primitives, reusable dimensions and small local ink templates. */
const families=[
 ['建筑与开口',[
 ['wall','实线与成组墙边，长斜段单独拟合。','轴线＋厚度'],['entry','外墙缺口、门弧与外侧空间。','开口＋内外向'],['door','墙缝、开门圆弧和滑轨，常与柜门混淆。','开口线'],['window','外墙内平行细线，需区别通行口。','窗线'],['room','墙网围合与用途分割，支持手动拆分与多边形编辑。','功能区'],['wall','用斜墙两端定轴线，属性中调厚度。','任意角','斜墙']]],
 ['家具与陈设',[
 ['bed','床框、枕形和被面，核实床边界。','符号＋矩形'],['sofa','外框与坐垫分段，易与长柜混淆。','符号＋矩形'],['stove','相邻双环与台面，检查与水槽的区别。','符号＋矩形'],['table','桌面及周边椅位。','符号＋矩形'],['desk','仅凭矩形难区分书桌与矮柜。','手绘或模板'],['object','设备与柜体按占地核对，固定项可锁定。','矩形'],['screen','标出实体遮隔的长度与高度。','手绘线段'],['mirror','标出镜面宽度，另行查验反光方向。','手绘线段'],['beam','按真实投影位置标注。','手绘线段']]],
 ['外部环境',[
 ['road','按来路顺序布置分段轴线。','手绘线段'],['water','沿水系中心分段输入河宽。','手绘线段'],['building','按周边建筑轮廓与高度输入。','手绘矩形'],['hill','概括地形体量与相对高度。','手绘矩形']]]
];
const symbolStore='localPlanGlyphs3';
function readSymbols(){
 try{return JSON.parse(localStorage.getItem(symbolStore)||'[]').filter(t=>furnishing(t.kind)&&typeof t.name==='string'&&t.w>0&&t.h>0).slice(0,48)}catch{return []}
}
let symbols=readSymbols();
function keepSymbols(){try{localStorage.setItem(symbolStore,JSON.stringify(symbols));return true}catch{return false}}
async function sourceInk(){
 let img=new Image();img.src=underlay;await img.decode();
 const w=img.naturalWidth,h=img.naturalHeight;
 if(w*h>6000000||w!==plan.width||h!==plan.height)throw Error('原图过大或与图纸尺寸不同，请裁成单户再使用模板。');
 let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0);
 let bytes=g.getImageData(0,0,w,h).data,S=new Float64Array((w+1)*(h+1));
 for(let y=0;y<h;y++)for(let x=0,k=0;x<w;x++){
  let i=(y*w+x)*4;k+=255-(bytes[i]+2*bytes[i+1]+bytes[i+2])/4;
  S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+k
 }
 return {w,h,S}
}
function descriptor(ink,x,y,w,h,dst){
 const n=12,s=ink.w+1,f=ink.S;let mean=0,mag=0;
 for(let j=0;j<n;j++){
  let a=Math.round(y+j*h/n)*s,b=Math.round(y+(j+1)*h/n)*s;
  for(let i=0;i<n;i++){
   let l=Math.round(x+i*w/n),r=Math.round(x+(i+1)*w/n);
   let v=(f[b+r]+f[a+l]-f[a+r]-f[b+l])*s/Math.max(1,(r-l)*(b-a));
   dst[j*n+i]=v;mean+=v;mag+=v*v
  }
 }
 mean/=144;let norm=Math.sqrt(Math.max(0,mag-144*mean*mean));if(norm<55)return false;
 for(let i=0;i<144;i++)dst[i]=(dst[i]-mean)/norm;
 return true
}
async function captureSymbol(){
 let a=active();if(!a||!furnishing(a.kind))return;
 if(symbols.length>=48)return toast('本地图元库最多保留 48 个自定模板。');
 let t={name:typ(a),kind:a.kind,w:a.w,h:a.h,ppm:plan.ppm||0,fixed:!!a.fixed,rot:a.rot||0};
 if(underlay&&a.w>=16&&a.h>=16&&a.x>=0&&a.y>=0&&a.x+a.w<=plan.width&&a.y+a.h<=plan.height){
  try{
   let ink=await sourceInk(),vec=[];
   if(descriptor(ink,a.x,a.y,a.w,a.h,vec))t.vec=vec.map(z=>round(z,6))
  }catch(e){return toast(e.message)}
 }
 show('保存图元模板',`<label class="field">图元名称<input id="symName" value="${esc(t.name)}" maxlength="40"></label>
 <p>${NAMES[a.kind]}　${lenTxt(plan,a.w)} × ${lenTxt(plan,a.h)}</p><div class="tip">${t.vec?'将保存尺寸和选区的 12 × 12 灰度特征，可搜索相似符号。':'当前没有清晰可用的原图纹理，仅保存类型和尺寸。'} 数据保存在当前浏览器，可在“图元库”移除。</div><button class="primary gap" id="keepT">保存到本地</button>`,475);
 $('keepT').onclick=()=>{t.name=$('symName').value.trim()||t.name;symbols.push(t);let ok=keepSymbols();symbolDialog(3);if(!ok)toast('无法写入浏览器，仅在本次页面保留。')}
}
function putSymbol(t){
 if(plan.items.length>=600)return;
 let s=t.ppm&&plan.ppm?plan.ppm/t.ppm:1,w=t.w*s,h=t.h*s;
 if(w>plan.width||h>plan.height)return show('尺寸超出画布','请先校对两张图纸的比例。',380);
 let a={x:clamp(cam.x-w/2,0,plan.width-w),y:clamp(cam.y-h/2,0,plan.height-h),kind:t.kind,rot:t.rot||0,w,h,label:t.name,id:uid(),auto:true,fixed:t.fixed};
 closeBox();setTool('select');view='plan';modify(()=>plan.items.push(a));pick(a.id,false);page();toast('已添加为候选。移动到正确位置并校核。')
}
function matchSymbols(ink,t,d){
 const {w:W,h:H}=ink,vec=t.vec,x=new Float32Array(144),refs=[vec];
 for(let n=1;n<4;n++)refs.push(Array.from({length:144},(_,i)=>refs[n-1][(11-i%12)*12+Math.floor(i/12)]));
 const mirrors=t.reflect?refs.map(v=>Array.from({length:144},(_,i)=>v[12*Math.floor(i/12)+11-i%12])):null;
 const scale=t.ppm&&d.ppm?d.ppm/t.ppm:1,possible=[];
 // Plan symbols for dining chairs intentionally overlap the edge of the table.
 const pair=(a,b)=>(a.kind==='table'&&/椅/.test(b.label||b.name||''))||(/椅/.test(a.label||'')&&b.kind==='table');
 const avoid=d.items.filter(a=>furnishing(a.kind)&&!pair(a,t));
 const dup=(a,b)=>overlap([a.x,a.x+a.w],[b.x,b.x+b.w])*overlap([a.y,a.y+a.h],[b.y,b.y+b.h])>.37*Math.min(a.w*a.h,b.w*b.h);
 for(let s of [scale,scale*.89,scale*1.12])for(let j=0;j<=1;j++){
  let w=Math.round((j?t.h:t.w)*s),h=Math.round((j?t.w:t.h)*s);if(Math.min(w,h)<14)continue;
  const step=Math.max(2,Math.floor(Math.min(w,h)/16),Math.ceil(Math.sqrt(W*H/85000)));
  const score=(a,b)=>{
   if(!descriptor(ink,a,b,w,h,x))return 0;
   let p=0,q=0;
   for(let k=0;k<144;k++){p+=x[k]*refs[j][k];q+=x[k]*refs[j+2][k]}
   if(mirrors){
    let r=0,s=0;
    for(let k=0;k<144;k++){r+=x[k]*mirrors[j][k];s+=x[k]*mirrors[j+2][k]}
    p=Math.max(p,r);q=Math.max(q,s)
   }
   return p>=q?p:-q
  };
  const tests=[];
  for(let a=0;a<=W-w;a+=step)for(let b=0;b<=H-h;b+=step){
   let value=score(a,b);if(Math.abs(value)>.46)tests.push({a,b,value})
  }
  for(let {a,b,value} of tests.sort((x,y)=>Math.abs(y.value)-Math.abs(x.value)).slice(0,72)){
   let best={x:a,y:b,w,h,value};
   for(let i=Math.max(0,a-step);i<=Math.min(W-w,a+step);i+=Math.max(1,Math.floor(step/5)))
   for(let k=Math.max(0,b-step);k<=Math.min(H-h,b+step);k+=Math.max(1,Math.floor(step/5))){
    let v=score(i,k);if(Math.abs(v)>Math.abs(best.value))best={x:i,y:k,w,h,value:v}
   }
   if(Math.abs(best.value)>=.73&&!avoid.some(a=>dup(a,best)))possible.push({...best,rot:norm(t.rot+90*(j+(best.value<0?2:0)))})
  }
 }
 let result=[];
 for(let a of possible.sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)))if(result.length<24&&!result.some(b=>dup(a,b)))result.push(a);
 return result
}
async function similar(t){
 show('在底图查找同款 · '+t.name,'<p id="tplBusy">正在比较多种缩放比例及四个朝向…</p>');
 try{
  const ink=await sourceInk();await pause();if(!$('tplBusy')||!box.open)return;
  const found=matchSymbols(ink,t,plan);
  if(!found.length)return show('未发现新的同款图元','<p>已跳过与已有家具重叠的区域。模板适用于图例一致、比例接近的重复对象。可重选更贴合符号的范围再保存。</p>'+btn('symbols','返回图元库','grid','edge'));
  const u=Math.max(plan.width,plan.height)/670;
  show('同款候选 · '+t.name,`<div class="studio"><div class="studioMap"><svg viewBox="0 0 ${plan.width} ${plan.height}" width="100%" height="100%"><image href="${underlay}" width="${plan.width}" height="${plan.height}"/>${found.map((a,i)=>poly(polygon(a),'#b9532922','#ac512b',u*2)+chipSvg(center(a),i+1,12*u,'#983f20')).join('')}</svg></div>
  <div><p>勾选需要加入的候选。数字表示图案相似度，不代表分类正确率。</p><div class="zoneGrid">${found.map((a,i)=>`<label class="tip"><input type="checkbox" data-sel="${i}"> ${i+1}　${Math.round(Math.abs(a.value)*100)}%</label>`).join('')}</div><button id="takeTemplates" class="primary gap">加入图纸待核对</button></div></div>`,920);
  $('takeTemplates').onclick=()=>{
   const checked=$$('[data-sel]:checked');
   if(!checked.length||plan.items.length+checked.length>600){$('takeTemplates').textContent='请勾选，图元总数上限 600';return}
   closeBox();modify(()=>{for(let k of checked){
    let {x,y,w,h,rot}=found[+k.dataset.sel];plan.items.push({id:uid(),kind:t.kind,label:t.name,x,y,w,h,rot,auto:true,fixed:t.fixed})
   }});setView('plan');geoList()
  }
 }catch(e){show('无法匹配模板',esc(e.message))}
}
function symbolDialog(index=0){
 let tabs=[...families.map(t=>t[0]),'自定模板 · '+symbols.length];
 const item=([k,s,tag,name],i)=>`<button data-symbol="${i}"><b>${icon(k)}${name||NAMES[k]}</b>${chip(tag)}<span class="sub">${s}</span><small>${mapping({kind:k})}　↗</small></button>`;
 show('图元库 · 从图形到空间含义',`<div class="row wrap picklib">${tabs.map((n,i)=>`<button class="${index===i?'on':'edge'}" data-lib="${i}">${n}</button>`).join('')}</div>
 ${index<3?`<p>选择图元回到画布绘制。线段点两端，家具与功能区点两个对角。斜线可按住 Shift 暂停吸附。</p><div class="primGrid">${families[index][1].map(item).join('')}</div>`:
 `<div class="tip">先在图上选中一件家具，点属性中的“存为图元模板”。有底图时，选框应贴合符号。匹配在本机完成，已标家具不重复添加。未标定时沿用像素尺寸。</div>
 ${symbols.map((t,i)=>`<div class="lineItem wrap"><span>${icon(t.kind)}　${esc(t.name)}　${lenTxt(t,t.w)} × ${lenTxt(t,t.h)}</span><div class="row"><button data-put="${i}" class="edge">放入图纸</button>${underlay&&t.vec?`<button class="primary" data-sim="${i}">找同款</button>`:''}<button data-del="${i}" class="rust">移除</button></div></div>`).join('')||'<div class="empty">还没有保存的模板。</div>'}`}`,902);
 $('pop').querySelectorAll('[data-lib]').forEach(b=>b.onclick=()=>symbolDialog(+b.dataset.lib));
 $$('[data-symbol]').forEach(b=>b.onclick=()=>{closeBox();vis.items=true;setTool(families[index][1][+b.dataset.symbol][0])});
 $$('[data-put]').forEach(b=>b.onclick=()=>putSymbol(symbols[+b.dataset.put]));
 $$('[data-sim]').forEach(b=>b.onclick=()=>similar(symbols[+b.dataset.sim]));
 $$('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('从本机图元库移除此模板？')){symbols.splice(+b.dataset.del,1);keepSymbols();symbolDialog(3)}})
}
