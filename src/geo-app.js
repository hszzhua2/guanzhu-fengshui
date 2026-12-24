const $=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),clone=x=>JSON.parse(JSON.stringify(x)),uid=()=>Math.random().toString(36).slice(2,11);
const glyph={
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3v.2',arrow:'M6 9l6 6 6-6',up:'M12 16V3M6 9l6-6 6 6M3 15v6h18v-6',download:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',x:'M5 5l14 14M5 19L19 5',undo:'M8 5l-6 5 6 5M3 10h12q6 0 6 5t-6 5H9',redo:'M16 5l6 5-6 5m5-5H9q-6 0-6 5t6 5h6',ruler:'M2 16L16 2l6 6L8 22Zm11-11 3 3M9 9l2 2m-6 2 3 3',compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 16l2-6 6-2-2 6-6 2ZM10 10l4 4',plan:'M3 3h18v18H3ZM3 13h5m5 0h8M12 3v10',grid:'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',box:'M12 2l10 5v10l-10 5-10-5V7l10-5ZM2 7l10 5 10-5M12 12v10',select:'M4 3l16 9-7 1-3 7Z',layers:'M12 3l10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5',expand:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',edit:'M14 6l4 4M4 20l4-1L21 6l-3-3L5 16Z',compare:'M3 4h6v16H3zM15 4h6v16h-6ZM12 2v20',list:'M4 6h2m4 0h11M4 12h2m4 0h11M4 18h2m4 0h11',file:'M5 2h10l4 4v16H5ZM14 2v6h5M9 12h6m-6 4h6',check:'M4 12l6 5L20 6',door:'M4 21V3h16v18M8 21V6h8v15M13 14h1',entry:'M3 21V3h16v18M2 21h6m7 0h7M9 14h12m-5-5 5 5-5 5',window:'M3 3h18v18H3ZM12 3v18M3 10h18',room:'M3 3h18v18h-6M9 21H3V3M9 17v4M7 8h9v6H7Z',wall:'M2 6h20v12H2ZM2 12h20M8 6v6m7 0v6',bed:'M2 6v15M22 11v10M2 17h20M2 12h20M5 11V8h5v4m2 0V9h8v3',stove:'M3 5h18v14H3ZM10 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM19 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',sofa:'M5 11V6q0-3 3-3h8q3 0 3 3v5M6 15h12v-4q1-3 4-1v9H2v-9q3-2 4 1ZM5 19v2m14-2v2',mirror:'M6 12V7a6 6 0 0 1 12 0v5a6 6 0 0 1-12 0ZM12 18v4M7 22h10M9 10l4-4m-2 7 4-4',table:'M2 7h20v4H2ZM5 11v10m14-10v10',screen:'M3 19V6l6-2 6 2 6-2v15l-6 2-6-2-6 2ZM9 4v15m6 2V6',beam:'M3 5h18v5H3ZM6 10v10m12-10v10',road:'M2 21 8 3m14 18L16 3m-4 0v3m0 5v3m0 5v3',water:'M2 8q3-5 7 0t7 0q3-4 6 0M2 15q3-5 7 0t7 0q3-4 6 0',hill:'M2 20 10 4l5 9 3-5 4 12ZM7 10l3 2 2-3',building:'M4 21V3h12v18M16 8h5v13M2 21h20M8 7h.5m3 0h.5M8 11h.5m3 0h.5M8 15h.5m3 0h.5',home:'M3 10l9-7 9 7v11H3ZM10 21v-8h4v8',hide:'M3 3l18 18M4 8Q0 12 4 15q6 6 12 3M8 6Q17 3 22 12l-2 3',eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.2',more:'M4 12h.5M11.8 12h.5M19.5 12h.5',target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v6m0 8v6M2 12h6m8 0h6',trash:'M3 6h18M7 6V3h10v3M6 8l1 13h10l1-13M10 10v7m4-7v7',copy:'M7 8h13v13H7ZM15 5V3H4v13'}
const icon=t=>`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="${glyph[t]||glyph.plan}"/></svg>`;
const btn=(id,t,ico='',cls='',hint='')=>`<button class="${cls}" data-act="${id}" title="${esc(hint||t)}" aria-label="${esc(hint||t)}">${ico?icon(ico):''}${t}</button>`;
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const box=$('box'),paper=$('paper');
function show(title,content,width=610){if(typeof freeStudio==='function')freeStudio();$('pop').onchange=null;$('dialogtitle').textContent=title;$('pop').innerHTML=content;box.style.width='min('+width+'px,95vw)';if(!box.open)box.showModal();box.scrollTop=0}
const closeBox=()=>{if(box.open)box.close()};
function toast(t){let el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(el.t);el.t=setTimeout(()=>el.hidden=true,2900)}
function busy(t){$('mask').hidden=!t;$('busy').textContent=t||''}
const pause=()=>new Promise(r=>setTimeout(r,50)),clamp=clip;
const color={wall:'#3c504a',door:'#b1814b',entry:'#b75527',window:'#277988',room:'#508371',screen:'#985937',beam:'#994960',water:'#457e98',road:'#7a7e73',mirror:'#468991',bed:'#648e84',stove:'#ae5833',sofa:'#6a8675',table:'#a87950',building:'#567a72',hill:'#628050'};
let plan,ref,underlay='',info,initial,selected=null,ruleIdx=-1,hitIdx=0,view='plan',tab='eval',tool='select',points=[],art='',stack=[],future=[],moving=null,trial=null,mode3D=null,mouse,cam={x:0,y:0,z:1},ids=[],sourceFile=null,taskId=0,dirty=false;
const vis={foundation:true,items:true,labels:true,lines:true,base:false,opacity:.42,snap:true};
const active=()=>plan.items.find(v=>v.id===selected);
const idOf=id=>plan.items.find(v=>v.id===id);
const phone=()=>innerWidth<=960;
function page(p='mid'){for(let k of ['left','right'])document.body.classList.toggle(k,k===p);$$('#mobile button').forEach(b=>b.classList.toggle('on',b.dataset.act===p||p==='right'&&b.dataset.tab===tab))}
function init(d,img='',b=null){
 $('toast').hidden=true;currentCase=null;if(mode3D)mode3D.reset();$('panel').scrollTop=0;$('left').scrollTop=0;moving=null;
 plan=clone(d);selected=null;ruleIdx=-1;hitIdx=0;trial=null;underlay=img;initial=clone(d);ref=clone(b||d);stack=[];future=[];dirty=false;view='plan';tab='eval';tool='select';points=[];art='';vis.foundation=true;vis.items=vis.labels=vis.lines=true;vis.base=false;vis.opacity=img?.60:.3;cam={x:d.width/2,y:d.height/2,z:1};
 feedback5.begin(plan);closeBox();page();document.body.classList.remove('full');info=analyze(plan);ruleIdx=info.scores.findIndex(s=>!s.ok);
 if(info.g&&!plan.scope&&plan.items.some(a=>a.kind==='building'))ruleIdx=info.scores.findIndex(s=>s.name.includes('明堂'));
 update()
}
function stamp(prior=plan){stack.push(clone(prior));if(stack.length>75)stack.shift();future=[];dirty=true;trial=null}
function modify(fn){stamp();fn();feedback5.record();trial=null;ruleIdx=-1;hitIdx=0;update()}
function historyGo(back){
 let A=back?stack:future,B=back?future:stack;
 if(!A.length)return;B.push(plan);plan=A.pop();feedback5.record(back?'undo':'redo');trial=null;selected=null;ruleIdx=-1;dirty=true;tool='select';points=[];art='';update()
}
function setTool(t){if(t!=='select'&&t!=='pivot'&&t!=='north')view='plan';tool=t;points=[];art='';trial=null;selected=null;ruleIdx=-1;if(view==='3d')view='plan';if(tab==='edit')tab='eval';page();update()}
function setTab(t){tab=t;page('right');$('panel').scrollTop=0;rightUI()}
function setView(t){if(t!=='plan')trial=null;if(t!==view)$('panel').scrollTop=0;view=t;if(t==='3d'){tool='select';points=[];art=''}if(t==='nine'||t==='eight'){tab='map';ruleIdx=-1;tool='select';selected=null;art='';points=[];vis.items=true;vis.lines=true}page();update()}
function pick(id,open=true){selected=id;trial=null;ruleIdx=-1;tool='select';points=[];art='';if(open){tab='edit';$('panel').scrollTop=0}update();if(open&&phone()&&!document.body.classList.contains('full'))page('right')}
function update(keep=true){info=analyze(plan);if(selected&&!active())selected=null;
 $('project').innerHTML=`<span class="ell">${esc(plan.name)}</span><span class="chip ${info.auto?'warn':''}">${info.auto||plan.boundaryAuto?'待校对':currentCase?'对图标绘':underlay?'本地图纸':'示例 / 绘制'}</span>${icon('arrow')}`;
 leftUI();bars();render();rightUI(keep)
}
function baselineScore(){let a=analyze(ref);return {a,compare:plan.items.length===ref.items.length&&ref.items.every(a=>idOf(a.id)?.kind===a.kind)&&info.score!=null&&a.score!=null&&a.scores.map(v=>v.name).join()===info.scores.map(v=>v.name).join()&&(plan.clearance||.85)===(ref.clearance||.85)&&(plan.altitude||20)===(ref.altitude||20)&&(plan.obFloor||4)===(ref.obFloor||4)&&(plan.floorHeight||2.9)===(ref.floorHeight||2.9)&&plan.ppm===ref.ppm&&plan.north===ref.north}}
const ck=v=>v?'checked':'',pickOpts=(map,k)=>Object.entries(map).map(([v,n])=>`<option value="${esc(v)}" ${String(k)===v?'selected':''}>${esc(n)}</option>`).join('');
function row(key,v){return `<div class="lineItem"><span>${key}</span><b>${v}</b></div>`}
const chip=(v,b=false)=>`<span class="chip ${b?'warn':''}">${v}</span>`;
const groups=['wall','entry','door','window','room','bed','stove','mirror','screen','beam','sofa','table'],other=['desk','object','building','road','water','hill'];
function palette(list){return `<div class="palette">${list.map(k=>btn('add-'+k,({window:'窗户',door:'房门',object:'物体'})[k]||NAMES[k],k,tool===k?'on':'')).join('')}</div>`}
function leftUI(){
 const old=$('leftbody'),opened=Array.from(old.querySelectorAll('details')).map(v=>v.open);
 $('info').innerHTML=`<div class="ell" title="${esc(plan.source)}">${esc(plan.source)}</div><div class="spread"><span>${plan.items.length} 个图元 · ${plan.items.filter(x=>x.kind==='room').length} 个房间区</span>${underlay?btn('recheck','重识别','','bare'):''}</div>`;
 $('calib').innerHTML=[['bounds','户界','plan',plan.boundary.length?(plan.pivot?'自选立极':plan.boundaryAuto?'待确认':plan.boundary.length+' 顶点'):'待描绘'],['scale','比例','ruler',plan.ppm?round(plan.ppm,2)+' px/m':'待标定'],['north','真北','compass',plan.north!=null?dgr(plan.north):'待定向']].map(([k,n,i,x])=>`<button data-act="cfg-${k}" class="${tool===k?'on':''}">${icon(i)}${n}<span class="value ${x.startsWith('待')?'dim':''}">${x}</span>${icon('arrow')}</button>`).join('');
 old.innerHTML=`<div class="spread line-head"><h2>编辑图元</h2><button data-act="symbols" class="bare">图元库</button>${btn('list','清单','list','bare')}</div><div style="margin-bottom:8px"><button id="select-tool" class="${tool==='select'?'on':'edge'}" data-act="choose">${icon('select')}选择 / 移动<span class="kbd">V</span></button></div>${palette(groups)}
 <details ${opened[0]||other.includes(tool)?'open':''}><summary>外部环境与其他</summary><div class="gap6">${palette(other)}</div></details>
 <details ${opened[1]?'open':''}><summary>分析参数</summary><div class="gap6">${settings()}</div></details>
 <div style="margin-top:15px">${btn('measure','两点测距','ruler','edge wide')}<div class="tiny gap6">${linekind(tool)?'依次点击起点与终点。':NAMES[tool]?'点击两个对角点确定范围。':'点选图元查看属性，拖动手柄可调整尺寸或房间转角。'}</div></div>`;
}
function field(t,k,v,n='number',more=''){return `<label class="field">${t}<input type="${n}" data-field="${k}" value="${esc(v)}" ${n==='number'?'step="any"':''} ${more}></label>`}
function settings(){return `<div class="fields">${field('层高 m','d.floorHeight',plan.floorHeight||2.9)}${field('观察楼层','d.obFloor',plan.obFloor||4)}${field('太阳高度 °','d.altitude',plan.altitude||20)}${field('门前留空 m','d.clearance',plan.clearance||.85)}</div><div class="tiny gap6">留空为可调试摆距离。日照取正南单束光，窗点取层高中部，地面等高。</div>`}
const modeName={plan:'平面',nine:'九宫',eight:'八方','3d':'三维'};
function bars(){
 $('modes').innerHTML=Object.entries(modeName).map(([k,v])=>btn('view-'+k,v,({plan:'plan',nine:'grid',eight:'compass','3d':'box'})[k],view===k?'on':'')).join('');
 $('history').querySelector('[data-act=undo]').disabled=!stack.length;$('history').querySelector('[data-act=redo]').disabled=!future.length;
 $('model').hidden=view!=='3d';$('viewport').hidden=view==='3d';
 $('zoombar').hidden=view==='3d';$('north').hidden=$('scale').hidden=$('coor').hidden=view==='3d';
 $('leg').hidden=view==='3d'||!!underlay&&phone();
 $('zoombar').innerHTML=btn('plus','','plus','','放大')+'<span id="pct"></span>'+btn('minus','','minus','','缩小')+btn('fit','','expand','','适合窗口');
 $('leg').innerHTML=(view==='plan'?[['#384f49','墙体'],['#2d8392','窗'],['#b68144','门'],['#c4502a','核查位置']]:[['#15574e','户心'],['#b44a27','量方线']]).map(([c,t])=>`<span><i class="swatch" style="background:${c}"></i>${t}</span>`).join('');
 let def=({bounds:'依次点击户界转角，最后闭合',scale:'点击一段已知尺寸的两端',north:'从任意点沿真北方向点两点',pivot:'点击自选立极点',measure:'依次点击两个测量点'})[tool]||'绘制'+NAMES[tool]+' · '+(linekind(tool)?'点起点和终点':'点两个对角');
 if(points.length===1&&tool!=='bounds')def='已选起点，请确定终点';
 let ctx='';
 if(view==='3d')ctx=btn('design7','参数与方案','box')+btn('cut',plan.cut?'剖切显示':'完整层高','layers')+btn('reset3d','复位','reset')+btn('glb','GLB','download');
 else if(view!=='plan')ctx=btn('scope',info.g?.room?'房间立极':'全户立极','target')+btn('cfg-north',plan.north==null?'设置北向':'真北 '+dgr(plan.north),'compass');
 else if(underlay)ctx=btn('background',vis.foundation?'隐藏底图':'显示底图','eye')+btn('see',vis.items?'看原图':'看图元','layers');
 else ctx='<span class="pill">'+(esc(plan.name)+' · '+(info.g?areaTxt(plan,info.g.area):'未定户界'))+'</span>';
 $('context').innerHTML=ctx;
 let hint='';
 if(tool!=='select')hint=icon('target')+'<span class="flex">'+def+'</span>'+(tool==='bounds'?btn('finish','闭合','','primary'):'')+btn('choose','取消','','edge');
 else if(trial)hint=`${icon('compare')}<span class="flex">试摆 · ${esc(trial.text)}　${trial.score===null?'':'匹配率 '+info.score+' → '+trial.score+'%'}</span>${btn('adopt','应用','','primary')}${btn('cancelTrial','取消','','edge')}`;
 else if(view!=='3d'&&info.scores[ruleIdx]?.first){let s=info.scores[ruleIdx],h=s.problems[hitIdx]||s.first;hint=icon('target')+'<span class="flex">'+esc(h.desc)+'</span>'+(h.b&&idOf(h.b)?.kind==='bed'?btn('trial','试移床位','compare','edge'):btn('locate','查看对象','eye','edge'))}
 else if(view!=='plan'&&view!=='3d'&&(!info.g||plan.north==null))hint=icon('info')+'请先确认户界与真北。未标定时不会假定图上方为北。';
 else if(info.auto)hint=icon('info')+'<span class="flex">自动提取 '+info.auto+' 个候选图元，请逐项核对。</span>'+btn('list','打开清单','','edge');
 else if(view==='3d'&&!plan.ppm)hint=icon('info')+'未标比例，三维尺寸仅为估算。';
 $('notice').firstElementChild.innerHTML=hint;
 $('footer').innerHTML='<span class="ell">'+(phone()?'':view==='3d'?'拖动旋转 · 滚轮缩放 · 点击选择':phone()?esc(plan.name):'滚轮缩放 · 拖动空白平移 · 点选图元编辑')+'</span>'+btn('baselineView',vis.base?'关闭原案叠图':'对照原案','compare','bare')+btn('resetDoc','还原图纸','reset','bare');
}

const srcs=[
 ['《阳宅三要》定门定主定灶法','https://changxianyi.com/guji/yangzhai-sanyao/qing-volume-one-complete-20261112/each-taiji-method/'],
 ['《阳宅三要》大游年歌','https://changxianyi.com/guji/yangzhai-sanyao/qing-volume-one-complete-20261112/great-wandering-year/'],
 ['《阳宅三要》五行相生与相克','https://changxianyi.com/guji/yangzhai-sanyao/qing-volume-one-complete-20261112/five-phase-relations/'],
 ['《安居金镜》开门安床法','https://www.shidianguji.com/book/HY1440/chapter/1l3wflk0bv0o5'],
 ['《阳宅撮要》床','https://www.shidianguji.com/book/NGJ89241200000532620209/chapter/1lqxwz1ub2j3e'],
 ['《阳宅十书》宅外形','https://zh.wikisource.org/zh-hans/欽定古今圖書集成/博物彙編/藝術典/第675卷'],
 ['《协纪辨方书》二十四山','https://www.shidianguji.com/book/SK1619/chapter/1l9llp3chybky']];
const methodText=classicalBridge+`<h3>读数如何产生</h3><p>以闭合户界的面积重心立极，可另选房间或自定中心。北向为图面上由竖直向上顺时针量到真北的角度。方位角从真北顺时针读。九宫用相对户心、对准真北的对称外接框三等分，再裁到户界。八方每方 45°，二十四山每山 15°。</p>
<p>门位从户心指向门中点。门向取门洞法线，默认朝远离户心一侧，可翻转。按门位所在的卦起伏位，依大游年比较主、灶的卦位。主默认取面积最大的已标卧室相邻门，灶优先取厨房门。没有相邻门才取房心或灶具。可在方位页换取法。传统星名仅作文化对读。</p>
<h3>形势与使用检查</h3><p>空间拓扑在二维栅格上检查家具和墙体，视线以门洞和家具的中心连线为准。调整方案按 10 厘米步长试摆，默认在原房间内累计移动不超过 1.6 米，检查移动路径、原有通行和视线。阈值用于试摆。</p><p>系统把传统的形势问题改写成可核查的几何条件。穿堂、门冲、路冲和梁下安床等采用平面投影，默认门敞开，墙与屏风挡视线。镜面只查正对关系，不计算真实镜像。日照只查正南单束光与已标建筑的交点。</p>
<p>匹配率 = 未触发的规则类别数 ÷ 已具备输入的规则类别数 × 100%，取整。每类权重相同，同类多处冲突只计一次。缺少对象的类别列为待补充。视线投影重合不足 2 px 时提示先测量。未核对图元和户界、缺少入户或少于两类可查时暂停汇总。只在图元身份与类别、检查项和关键参数相同时比较分数。此为本工具的试摆指标，不能解释成传统吉凶分数、健康财运预测或工程合规结论。</p>
<h3>房间用途候选</h3><p>图中文字与家具线索优先。对未分类房间，按几何尺寸、开口分布和图内纹理计算辅助候选。42 棵分类树的平均支持度达到 60% 才提示，支持度未经概率校准。输入房界错误也会影响结果。候选在核实前不作为主卧、灶房自动取点。</p><p>辅助模型基于 Kalervo 等的 <a href="https://doi.org/10.5281/zenodo.2613548" target="_blank" rel="noopener">CubiCasa5K</a> 839 个训练样本，改变了数据的表示方式。开口复核另用 210 户的几何候选训练，按开口位置、长宽比与邻近墙线辅助筛选。两个模型按 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a> 分享。</p><h3>原典对照</h3><p>门、主、灶与大游年可对照下列卷一章节。安床参考房门动静和床位，来路参考宅外形，山向依方位分段。计算方法、留空距离和修改建议属于本系统的现代几何解释。</p>${srcs.map(([t,u])=>`<a class="bare" href="${u}" target="_blank" rel="noopener noreferrer">${t} ↗</a>`).join(' ')}`;
function assess(){
 let {a,compare}=baselineScore(),delta=info.score-a.score,problems=info.scores.filter(s=>!s.ok),all=problems.reduce((n,s)=>n+s.problems.length,0),status=!info.total?'资料待补充':!all?(info.score==null?'待复核图纸':'已查项未见冲突'):all+' 处建议复核';
 let summary=`<div class="scoreBox"><div class="score" style="--percent:${info.score||0}%"><div><b>${info.score??'—'}<span style="font-size:14px">${info.score!=null?'%':''}</span></b><small>几何匹配</small></div></div><div class="flex"><h2>${status}</h2><p>${info.ok} / ${info.total} 类未触发　·　${info.missing.length} 类待补</p>${chip(info.score==null?'暂不评分':'形势检查',!!info.auto)} ${btn('method','如何计算','','bare')}</div></div>`;
 if(stack.length||JSON.stringify(plan)!==JSON.stringify(ref))summary+=`<div class="group spread" style="font-size:12px">${compare?'原案 '+a.score+'% → 当前 '+info.score+'%　'+(delta>0?'+':'')+delta+' 点':'条件或资料改变，暂不比较分数。'}${btn('backbase','恢复原案','','bare')}</div>`;
 summary+='<div class="starter">'+btn('space','空间拓扑','plan','edge')+btn('versions7','生成方案','compare','primary')+'</div>';
 if(currentCase)summary+=caseStrip();
 summary+=intro6(plan);
 if(plan.engine)summary+='<div class="tip gap"><b>识图 6.0 · '+(plan.engine==='cn'?'住宅语义分割':'墙线围合')+'</b><br>'+plan.items.filter(a=>a.kind==='room'&&a.poly).length+' 个房间多边形 · '+plan.items.filter(a=>a.kind==='room'&&a.fromNet).length+' 个分区预测。请先复核用途和边界。</div>';
 const learned=plan.items.filter(a=>a.review5||a.reviewOnly);
 if(learned.length)summary+='<div class="tip gap">本地学习或扩展检测有 '+learned.length+' 个待核对的提示。'+btn('feedback5','查看','','bare')+'</div>';
 const guesses=plan.items.filter(a=>a.guess&&a.use==='other');
 if(guesses.length)summary+='<div class="tip gap">'+guesses.length+' 个房间有用途候选，未写入取法。'+btn('space','查看依据','eye','bare')+'</div>';
 if(underlay&&!currentCase||info.auto)summary+=checklist();
 if(info.remarks.length)summary+=`<div class="warning gap">${info.remarks.map(esc).join('<br>')}<div class="row wrap">${(!plan.boundary.length||plan.boundaryAuto)?btn('cfg-bounds','核对户界','','bare'):''}${!plan.ppm?btn('cfg-scale','标比例','','bare'):''}${plan.north==null?btn('cfg-north','定北向','','bare'):''}${info.auto?btn('list','校对候选','','bare'):''}</div></div>`;
 let issues=info.scores.map((s,i)=>{if(s.ok)return '';let h=s.problems[ruleIdx===i?hitIdx:0]||s.first;
 return `<div class="rule ${ruleIdx===i?'on':''}" data-index="${i}" tabindex="0"><div class="spread"><h3><span class="num">${String(i+1).padStart(2,'0')}</span>${s.name}</h3>${chip('复核 '+s.problems.length,true)}</div><p>${esc(h.desc)}</p><p class="advice"><b>建议</b>${esc(h.how)}</p>${ruleIdx===i?`<p class="tiny gap6">${s.detail}</p>`:''}<div class="row wrap">${btn('focus-'+i,'图上定位','target','bare')}${s.problems.length>1?btn('cycle-'+i,'下一处','','bare'):''}${idOf(h.b)?.kind==='bed'?btn('trial-'+i,'试移床位','compare','bare'):''}</div></div>`}).join('');
 let ok=info.scores.filter(s=>s.ok).map(s=>`<div class="rule ok"><div class="spread"><h3>${s.name}</h3>${icon('check')}</div><small>${s.detail}</small></div>`).join('');
 let pending=info.missing.map(s=>`<p><b>${s.name}</b><br>需标注${s.need}</p>`).join('');
 return summary+`<div class="spread line-head"><h2>形势与调整</h2>${btn('settings','参数','edit','bare')}</div>`+issues+ok+outdoor(plan)+
 (info.solarPairs.length?`<div class="tip gap">${info.solarPairs.map(x=>`正南 ${x.gap.toFixed(2)} m · ${x.fl} 层 · 高度角 ${x.alpha}°<br>光线${x.rel>0?'越过':'低于'}屋顶 ${Math.abs(x.rel).toFixed(2)} m。`).join('<br>')}</div>`:'')+
 `<details ${!info.total?'open':''}><summary>待补充的检查 · ${info.missing.length} 类</summary>${pending}</details><div class="tiny gap">仅检查已标图元。未检测到的要素不会计作通过。匹配率不预测吉凶。</div>`
}
function directions(){
 let g=info.g,mainRooms=plan.items.filter(a=>a.kind==='room'&&a.use==='bedroom'),entries=plan.items.filter(a=>a.kind==='entry'),h=info.entryDoor,normalDir=h?bearing(plan,h,g):null;
 let s=`<div class="spread"><h2>立极与方位</h2>${btn('scope',g?.room?'房间立极':'全户立极','target','edge')}</div><p class="sub gap6">${g?(g.room?esc(typ(g.room)):plan.pivot?'自选中心':'全户面积重心')+' · '+areaTxt(plan,g.area):'请先确定户界。'}</p><div class="row wrap gap">${btn('view-nine','九宫','grid','edge')}${btn('view-eight','八方','compass','edge')}${btn('cfg-north',plan.north==null?'定北向':'北 '+dgr(plan.north),'','edge')}</div>`;
 if(!g)s+=btn('cfg-bounds','描绘户界','','primary gap');
 if(plan.north==null)s+='<div class="warning gap">北向未知。请用图中指北针标定，方位不会默认取图上方。</div>';
 if(plan.boundaryAuto)s+='<div class="warning gap">当前户界为自动推测。请核实阳台、外廊和缺角。'+btn('cfg-bounds','校正户界','','bare')+'</div>';
 if(g&&g.room)s+='<div class="tip gap">当前仅以该房间为中心。全户各点按此重新量方，门卦对读暂停。</div>';
 s+=`<div class="sep"></div><h2>门 · 主 · 灶</h2><div class="group">${entries.length>1?'<label class="field">主门<select data-field="d.front">'+pickOpts(Object.fromEntries(entries.map((a,i)=>[a.id,typ(a)+' '+(i+1)])),h.id)+'</select></label>':''}<label class="field">主位参照<select data-field="uses">${pickOpts({bedroom:'卧室 · 默认最大一间',living:'客厅',...Object.fromEntries(mainRooms.map((a,i)=>[a.id,typ(a)+' '+(i+1)]))},plan.mainId||plan.mainUse||'bedroom')}</select></label><div class="row wrap gap6"><label><input type="checkbox" data-field="d.mainAtCenter" ${ck(plan.mainAtCenter)}>主取房心</label><label><input type="checkbox" data-field="d.cookStove" ${ck(plan.cookStove)}>灶取设备</label></div></div>`;
 const dlist=plan.items.filter(a=>a.kind==='door');
 if(dlist.length){
 const options={'':'自动匹配相邻门',...Object.fromEntries(dlist.map((a,i)=>[a.id,typ(a)+' · '+(i+1)+' ('+Math.round(center(a).x)+', '+Math.round(center(a).y)+')']))};
 s+='<details><summary>手动指定房门取点</summary><p class="sub gap">门廊内凹、共用过道或一室多门时，可按图元中心坐标（px）指定门。取房心或取灶具时相应设置暂停。</p><div class="fields gap"><label class="dbl">主空间的门<select data-field="d.mainDoorId">'+pickOpts(options,plan.mainDoorId||'')+'</select></label><label class="dbl">厨房的门<select data-field="d.kitchenDoorId">'+pickOpts(options,plan.kitchenDoorId||'')+'</select></label></div></details>'
 }
 for(let p of info.points){
 s+=`<div class="rule" ${p.item?'data-select="'+p.item.id+'"':''}><div class="spread"><h3>${p.k} · ${p.item?esc(p.title):'待指定'}</h3><b class="rust">${dgr(p.a)}</b></div><p>${p.g?p.dir+' · '+p.g+'卦属'+p.el+' · '+p.mount+'方　'+(p.grid?p.grid+'宫':'界外'):p.item?'需要北向及有效取点':'在属性中指定图元或房间用途。'}</p>${p.star&&!g.room?'<p>门卦对读　'+p.star+'</p>':''}${p.near?'<small class="rust">距八方边界不足 1°，复核取点。</small>':''}</div>`}
 s+=relations(info);
 if(normalDir!=null)s+=row('主门外向',dgr(normalDir)+' · '+pairName(normalDir));
 if(info.points[0]?.i!=null&&!g.room){
 let i=info.points[0].i;
 s+='<h3 class="gap">以门位起伏位 · 大游年</h3><div class="pat">'+[7,0,1,6,-1,2,5,4,3].map(j=>`<button disabled style="opacity:1"><b>${j<0?'中宫':sid[j]+' '+sdir[j]}</b>${j<0?'五':starNames[mask[i]^mask[j]]}</button>`).join('')+'</div>'
 }
 return s+'<div class="tiny gap">门位从立极点量，门向看门的外法线。星名仅作传统术语对照，不加入几何匹配率。</div>'+btn('method','看古籍与计算方法','file','bare gap')
}
function editor(){
 let a=active();
 if(!a)return `<h2>图元属性</h2><div class="empty">点击平面图或三维模型中的对象进行校对。可把一条开口线改为入户门，或把一个矩形改成床、厨房等。</div>${btn('list','打开图元清单','list','primary wide')}<div class="sep"></div>${settings()}`;
 let ln=linekind(a.kind),pos=center(a),loc=info.g?.read(pos),choices=Object.fromEntries(Object.entries(NAMES).filter(([k])=>linekind(k)===ln)),unit=plan.ppm?'m':'px',v=plan.ppm||1;
 let sel=`<div class="spread"><div class="itemTitle">${esc(typ(a))}</div>${chip(a.auto?'待核对':'已标注',!!a.auto)}</div><div class="tip">对应概念　<b>${mapping(a)}</b></div>
 <div class="fields gap">${field('名称','label',a.label||'','text','maxlength="35"')}<label>图元类型<select data-field="kind">${pickOpts(choices,a.kind)}</select></label>
 ${a.kind==='room'?`<label class="dbl">用途<select data-field="use">${pickOpts(USE,a.use||'other')}</select></label>`:''}
 ${(ln?['x1','y1','x2','y2','t']:['x','y','w','h']).map((k,i)=>field((ln?['起点 X','起点 Y','终点 X','终点 Y','宽度 / 厚度']:['左上 X','左上 Y','水平宽度','竖向长度'])[i]+' · '+unit,k,round((a[k]||0)/v,3))).join('')}
 ${furnishing(a.kind)?'<label class="dbl"><span><input type="checkbox" data-field="fixed" '+ck(a.fixed)+'> 固定位置，自动试摆时锁定</span></label>':''}
 ${['building','hill','wall','screen'].includes(a.kind)||furnishing(a.kind)?field('高度 m','height',a.height||''):''}
 </div><p class="tiny gap6">图面左上角为坐标原点，X 向右，Y 向下。拖动形体或控制点可直接调整。</p>`;
 if(a.kind==='room')sel+=btn('splitRoom5','沿隔墙拆分房间','room','edge wide gap6');
 if(a.review5)sel+='<div class="tip gap">'+(a.review5.negative?'与历史误检相似，建议检查是否删除。':'本地标注建议 · '+esc(USE[a.review5.use]||a.review5.label)+'　相似度 '+a.review5.score+'%'+btn('adopt5','采用本地建议','','edge wide gap6'))+'</div>';
 if(a.reviewOnly)sel+='<div class="tip gap">扩展厨卫候选，置信度较低，请对照底图。</div>';
 if(a.kind==='object')sel+=equipment5(a);
 if(a.guess&&a.use==='other')sel+='<div class="tip gap">用途候选 · '+esc(USE[a.guess])+(a.fromText6?'　房名文字候选':a.review5?.use?'　基于本地相似标注':a.fromNet?'　分区模型平均支持度 '+a.vote+'%':a.fromSymbol?'　由区内家具推测':'　模型支持度 '+a.vote+'%')+'。请核对开口与家具后再指定用途。</div>';
 if(a.kind==='window')sel+='<label class="field gap6"><span><input type="checkbox" data-field="sliding" '+ck(a.sliding)+'> 核实为可通行的阳台推拉口</span></label>';
 if(furnishing(a.kind))sel+=btn('capture','存为图元模板','copy','edge wide gap6');
 if(a.auto&&a.kind==='room'&&a.use==='other'&&a.guess)sel+=btn('useGuess','采用候选用途 · '+esc(USE[a.guess]),'check','edge wide gap6');
 if(a.auto)sel+=btn('accept','确认该图元','check','primary wide gap');
 if(ln)sel+=row('线段长度',lenTxt(plan,distance(...ends(a))));
 else {
 if(a.kind==='room'&&a.poly)sel+=row('房间面积 · '+a.poly.length+' 个顶点',areaTxt(plan,roomArea(a)));
 sel+=row('包围框面积',areaTxt(plan,a.w*a.h))
 }
 if(loc?.g)sel+=row('中心方位',dgr(loc.a)+' · '+loc.dir+loc.g+' · '+(loc.grid?loc.grid+'宫':'界外'));
 if(['entry','window','door'].includes(a.kind)){
 let dir=bearing(plan,a,info.g);if(dir!=null)sel+=row('法线方向',dgr(dir)+' · '+pairName(dir));
 sel+=btn('flip','翻转法线','reset','edge gap')+'<div class="tiny gap6">默认取远离立极点的一侧。若在内墙或凹形边界，请对照现场确认。</div>'
 }
 if(a.kind==='road')sel+=btn('reverse','反转来路','reset','edge gap');
 if(a.kind==='room')sel+='<p class="tiny gap6">拖动边中点可增加转角，按住 Ctrl 点击顶点可删除。建议先核对墙线，再调整边界。</p>'+btn('roomScope','按此房间立极','target','edge gap');
 sel+=`<div class="row wrap gap">${btn('rotate','转 90°','reset','edge')}${btn('clone','复制','copy','edge')}${btn('delete','删除','trash','edge rust')}</div>`;
 return sel+'<div class="sep"></div>'+btn('showPlan','返回图纸','plan','primary wide')+btn('list','图元清单','list','edge wide gap6')
}
function rightUI(keep=true){
 let panel=$('panel'),y=panel.scrollTop;
 $('tabs').innerHTML=['eval','map','edit'].map((k,j)=>`<button data-tab="${k}" class="${tab===k?'on':''}">${['分析评价','方位取法','图元属性'][j]}</button>`).join('');
 panel.innerHTML=tab==='eval'?assess():tab==='map'?directions():editor();
 panel.scrollTop=keep?y:0;
}

