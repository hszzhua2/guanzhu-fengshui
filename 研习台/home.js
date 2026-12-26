'use strict';
const $=id=>document.getElementById(id);
const paths={
 home:'M3 10 12 3l9 7M5 9v11h14V9m-9 11v-6h4v6',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l3 .5M5 12l3 .5M19 9l-3 .5M19 12l-3 .5',
 analysis:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M4 12h16M7 10V7h10v3M7 14v3h4m3 0h3v-3',
 plans:'M3 3h18v18H3zM3 10h7V3m0 7v3m0 5v3m4-9h7m-5 0v4m0-13v4',
 cases:'M3 20V8l7-4v16m0-10 5-2 6 3v9M1 20h22M6 10v1m0 3v1m8-2v1m4-1v1',
 files:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
 upload:'M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5',
 search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0ZM16 16l5 5',
 heart:'M12 21 3.6 12.7C-2 6.4 6.6-.3 12 6c5.4-6.3 14 0.4 8.4 6.7Z',
 left:'m14.5 5-7 7 7 7',right:'m9 5 7 7-7 7',arrow:'M4 12h16M14 6l6 6-6 6',
 external:'M9 5H4v15h15v-5M11 13 21 3h-7m7 0v7',close:'M5 5l14 14M19 5 5 19',
 orbit:'M2 13c0-7 20-7 20 0 0 4-7 5-14 4l3-3m-3 3 3 3M12 4v7',
 download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
 model:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10',
 play:'M20 12 6 3v18Z',check:'m4 12 5 5L20 6'
};
const icon=(k,size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]||paths.book}"/></svg>`;
document.querySelectorAll('[data-ico]').forEach(a=>a.outerHTML=icon(a.dataset.ico));
if(!/Mac/.test(navigator.platform))document.querySelector('kbd').textContent='Ctrl K';
const nav={home:'首页',teach:'实景教学',analysis:'识图分析',plans:'户型图库',cases:'规划案例',files:'模型资料',saved:'我的收藏'};
const desc={teach:'5 篇 · 27 节交互课程',analysis:'图纸识别与三维重建',plans:'中外住宅 · 2,000 套',cases:'20 个案例 · 实景与地形',files:'原典、模型与实测报告'};
const data=new Map(records.map(q=>[q.id,q])),lookup=k=>data.get(k),list=(cat,tag)=>records.filter(q=>q.cat===cat&&(!tag||q.tag===tag));
const esc=s=>String(s??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const readStore=(k,d)=>{try{return JSON.parse(localStorage.getItem('gz8'+k))||d}catch{return d}};
const store=(k,d)=>{try{localStorage.setItem('gz8'+k,JSON.stringify(d))}catch{}};
const fav=new Set(readStore('stars',[]));let recent=readStore('recent',[]);
const homes=[6,9,3,14,5,11],page=$('content');let hero=0,current='home',filter='',lastPage='',opened=null,carry=null,prior=0,off=0;
window.initialScene=homes[hero];
$('nav').innerHTML=Object.entries(nav).slice(0,6).map(([k,n])=>`<button data-route="${k}">${n}</button>`).join('');
$('shortcuts').innerHTML=Object.entries(desc).map(([k,d])=>`<button data-route="${k}"><span class="sig ${k}">${icon(k,25)}</span><span><b>${nav[k]}</b><small>${d}</small></span>${icon('right',15)}</button>`).join('');
function terrain(){
 let seed=381,rand=()=>((seed=seed*16807%2147483647)/2147483647);
 let s='<svg viewBox="0 0 1400 400" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="hill" x2="0" y2="100%"><stop stop-color="#518372" stop-opacity=".44"/><stop offset="1" stop-color="#a7c8b0" stop-opacity=".08"/></linearGradient></defs>';
 for(let k=0;k<5;k++){
  let pts=[],height=15;
  for(let x=-5;x<1412;x+=2){
   height=height*.88+(rand()-.5)*4.8;
   const y=193+38*k+36*Math.sin(x/116+k*1.24)+26*Math.sin(x/72+k*2)+14*Math.cos(x/28+k)+height+Math.sin(x/11+k)*4-98*Math.exp(-((x-683)**2)/10200)-66*Math.exp(-((x-1344)**2)/8000);
   pts.push(Math.round(x)+','+Math.round(y))
  }
  s+=`<path d="M${pts.join(' ')}V402H-8Z" fill="url(#hill)" opacity="${.5+k*.073}"/>`
 }
 for(let k=0;k<29;k++)s+=`<path d="M-5 ${241+5*k} Q215 ${500+1.8*k} 565 ${341+4*k} T1450 ${283+5*k}" fill="none" stroke="#668f79" stroke-width=".65" opacity=".15"/>`;
 for(let [x,y,r] of [[579,114,1],[597,94,.62],[636,117,.74],[1218,66,.7],[1240,80,1]])s+=`<path d="M-9 -3Q-2 -2 0 2Q4 -3 11 -4" stroke="#54776b" fill="none" stroke-width="1.6" stroke-linecap="round" transform="translate(${x} ${y})scale(${r})"/>`;
 document.querySelector('.terrain').innerHTML=s+'</svg>'
}
terrain();
function showHero(delta=0){
 hero=(hero+delta+homes.length)%homes.length;const n=homes[hero],c=lookup('case'+n);
 $('curScene').dataset.open=c.id;$('curScene').innerHTML=icon('model',15)+c.name+icon('external',13);
 window.mountCase?.(n);window.initialScene=n
}
showHero();
function media(q){
 if(refs8[q.id])return `<img loading="lazy" src="研习台/map/imagery/${refs8[q.id]}-view.jpg" alt="${esc(q.name)}三维总图">`;
 const p=q.pic;
 if(['cn','intl','demo'].includes(p))return `<img class="sheet" loading="lazy" src="${p==='cn'?'中国住宅专项库/plans/a2/plan.jpg':p==='intl'?'住宅户型图库1000/plans/13/F1_original.png':'研习台/d433.jpg'}" alt="">`;
 return p?`<img loading="lazy" src="研习台/${p}.webp" alt="">`:icon('files',40)
}
function star(id){return `<button aria-label="${fav.has(id)?'取消收藏':'收藏'}" class="star ${fav.has(id)?'on':''}" data-star="${id}">${icon('heart',17)}</button>`}
function card(q){
 const pin=matches8(q)||refs8[q.id];
 return `<article class="card ${pin?'hasGeo':''}"><button data-open="${q.id}" class="cardBtn"><div class="art">${media(q)}<em>${esc(q.tag)}</em></div><div class="text"><h3>${esc(q.name)}</h3><p>${esc(q.desc)}</p>${icon('arrow',17)}</div></button>${star(q.id)}${pin?`<button class="mapCard" data-terrain="${q.id}">三维地形</button>`:''}</article>`
}
const grid=(items,cl='')=>`<div class="grid ${cl}">${items.map(card).join('')}</div>`;
const line=q=>`<article class="line"><button data-open="${q.id}"><span class="lsig">${icon(q.kind==='download'?'download':q.cat==='teach'?'book':q.cat==='cases'?'model':q.cat in desc?q.cat:'files')}</span><span><b>${esc(q.name)}</b><small>${esc(q.desc||q.tag)}</small></span>${icon(q.kind==='download'?'download':q.kind==='pdf'?'external':'right',16)}</button>${star(q.id)}</article>`;
const lines=arr=>`<div class="lines">${arr.map(line).join('')}</div>`;
const ids=s=>s.split(' ').map(lookup).filter(Boolean);
const heading=(t,action='')=>`<div class="sectiontitle"><h2>${t}</h2>${action}</div>`;
const link=(t,k,route=false)=>`<button class="more" data-${route?'route':'open'}="${k}">${t}${icon('arrow',16)}</button>`;
const tabs=arr=>`<div class="tabs">${arr.map((t,i)=>`<button data-filter="${esc(t)}" class="${filter===t||!filter&&!i?'active':''}">${t}</button>`).join('')}</div>`;
const upload=`<button class="primary" data-go="upload">${icon('upload')}导入图纸</button>`;
const sub=(k,s,button='')=>`<div class="sub"><div><h1>${nav[k]}</h1><p>${s}</p></div>${button}</div>`;
function render(){geoClean();
 const k=current;$('overview').hidden=k!=='home';
 document.querySelectorAll('[data-route]').forEach(el=>el.classList.toggle('now',el.dataset.route===k));
 let h='';
 if(k==='home'){
  const order={'精选场景':'case9 direction room case5','山水与聚落':'case1 case3 case4 case6','城市与住区':'case14 site case15 case16','户型与陈设':'room ch4 ch5 param'};
  h=`<div class="sectiontitle homeTitle"><h2>场景探索</h2>${tabs(Object.keys(order))}${link('全部案例','cases',true)}</div>`+grid(ids(order[filter]||order['精选场景']));
  const history=recent.map(lookup).filter(Boolean).slice(0,4);
  h+=heading(history.length?'最近打开':'研习起点',link('全部课程','teach',true))+lines(history.length?history:ids('lesson1-1 lesson2-1 lesson3-1 demo'))
 }else if(k==='teach'){
  h=sub(k,'从传统用语、原典出处到场景演示。每节都可以动手操作并检验理解。',link('查阅术语','words'));
  h+=tabs(chapters8);
  let j=filter?chapters8.indexOf(filter):0;
  h+=`<div class="course">${card(lookup('lesson'+(j+1)+'-1'))}<div>${lines(list('teach',chapters8[j]))}</div></div>`;
  h+=heading('专题演示',link('学习进度','outline'))+grid(ids('ch3 ch4 ch5'),'three')
 }else if(k==='analysis'){
  h=sub(k,'8.0 工作台　/　从原图识别、几何校正、空间通行，到三维模型与方案推演。',upload)+grid(ids('desk demo room param'))+heading('专项工具')+lines(ids('space anno learn record'))+heading('识图验证',link('全部资料','files',true))+lines(ids('test8 test7 test6 test5'))
 }else if(k==='plans'){
  h=sub(k,'两套千户图库，另有 42 张专项参考图样。可按户型浏览，或直接搜索样本编号。',upload)+grid(ids('cn intl'),'two')+heading('中国住宅分类')+grid(list(k,'户型筛选').filter(q=>q.id.startsWith('ct')).slice(0,4).map((q,i)=>({...q,pic:'cn',index:i})),'houseTypes')+lines(list(k,'户型筛选').slice(4));
 }else if(k==='cases'){
  const tags=['全部','住区规划','山水选址','聚落规划','街巷与住宅','城市空间'];
  h=sub(k,'20 处实景，依山水读形势。点选建筑可查轮廓、标高、屋顶取法和图档。',link('打开三维案例馆','archive'))+tabs(tags)+atlasMarkup();
  h+=grid(!filter||filter==='全部'?list(k).filter(q=>q.id!=='archive'):list(k,filter))
 }else if(k==='files'){
  const tags=['全部',...new Set(list(k).map(a=>a.tag))];
  h=sub(k,'查阅原典与实测记录，下载三维模型、标注索引或可编辑工程。',link('查看 8.0 验证','test8'))+tabs(tags);
  for(let t of tags.slice(1))if(!filter||filter==='全部'||filter===t)h+=heading(t)+lines(list(k,t))
 }else{
  const a=[...fav].map(lookup).filter(Boolean);
  h=sub('saved','收藏保存在当前浏览器中。')+(a.length?lines(a):'<div class="empty">在课程、案例或资料旁点击爱心，即可保存到这里。</div>');
  if(recent.length)h+=heading('最近打开')+lines(recent.map(lookup).filter(Boolean))
 }
 page.innerHTML=h;if(k==='cases')initAtlas();
 if(k==='plans')page.querySelectorAll('.houseTypes img').forEach((e,i)=>e.src='中国住宅专项库/plans/'+planIds.find(a=>a[1]===['2BR1WC','3BR1WC','3BR2WC','4BR2WC'][i])[0]+'/plan.jpg');
 document.title=nav[k]+' · 观筑建筑风水研习台';
}
function note(s){$('note').textContent=s;$('note').hidden=false;clearTimeout(off);off=setTimeout(()=>$('note').hidden=true,2600)}
function closeDialogs(){document.querySelectorAll('dialog[open]').forEach(d=>d.close())}
function find(){
 let key=$('query').value.trim().toLowerCase(),parts=key.split(/\s+/);
 let found=key?records.filter(q=>parts.every(s=>[q.name,q.tag,q.desc,q.keys,nav[q.cat],q.path].join(' ').toLowerCase().includes(s))):ids('demo class cn site test8');
 let plans=[];
 if(/^(?:[a-d]|cnx)?\d+$/i.test(key)){
  for(let [id,t] of planIds)if(id.toLowerCase()===key)plans.push({id:'idcn'+id,name:'中国住宅 · '+id,desc:t,path:'中国住宅专项库/index.html#q-'+id,cat:'plans'});
  for(let id of worldIds)if(id===key)plans.push({id:'idintl'+id,name:'CubiCasa5K · '+id,desc:'单户图纸与标注',path:'住宅户型图库1000/index.html#q-'+id,cat:'plans'})
 }
 const res=plans.concat(found);
 $('results').innerHTML=`<p>${key?res.length+' 条结果':'常用入口'}</p>`+res.slice(0,60).map(q=>`<button data-open="${q.id}"><span>${icon(q.cat)}${nav[q.cat]}</span><b>${esc(q.name)}</b>${icon(q.kind==='download'?'download':'right',16)}</button>`).join('')+(!res.length?'<div class="empty">没有匹配项，试试“明堂”“三居”或“1202”。</div>':'')
}
for(const [id,t] of planIds)data.set('idcn'+id,{id:'idcn'+id,name:'中国住宅 · '+id,desc:t,path:'中国住宅专项库/index.html#q-'+id,cat:'plans'});
for(const id of worldIds)data.set('idintl'+id,{id:'idintl'+id,name:'CubiCasa5K · '+id,desc:'单户图纸与标注',path:'住宅户型图库1000/index.html#q-'+id,cat:'plans'});
$('query').oninput=find;
$('finder').onkeydown=e=>{if(e.key==='Enter'&&document.activeElement===$('query')){e.preventDefault();e.stopPropagation();$('results').querySelector('button')?.click()}};
function route(s){closeDialogs();if(location.hash.slice(1)===s)navigate();else location.hash=s}
function openItem(id){
 let q=lookup(id);if(!q)return;
 closeDialogs();
 if(q.kind==='download'||q.kind==='pdf'){
  let a=document.createElement('a');a.href=q.path;
  if(q.kind==='download')a.download=q.path.split('/').pop();else{a.target='_blank';a.rel='noopener'}
  document.body.append(a);a.click();a.remove();return
 }
 route('view/'+id)
}
function showViewer(q,pane='fusion'){
 const detail=q.cat==='cases'&&q.id!=='archive',changed=opened?.id!==q.id;
 closeDialogs();geoClean();releaseDetail();
 if(!opened){prior=window.scrollY;lastPage=detail&&!page.childElementCount?'cases':current}
 page.querySelector('.atlas')?.remove();
 opened=q;opened.unsaved=false;$('viewer').hidden=false;document.body.classList.add('reading');
 document.title=q.name+' · 观筑';$('crumb').textContent=nav[q.cat]+'　/　'+q.name;
 $('viewerSave').innerHTML=icon('heart');$('viewerSave').dataset.star=q.id;
 $('viewerSave').classList.toggle('on',fav.has(q.id));$('newtab').href=q.path;
 casePane='';
 if(detail)mountCaseDetail(q,pane,changed);
 else{
  $('loading').hidden=false;const el=document.createElement('iframe');el.setAttribute('title',q.name);el.allow='fullscreen';el.onload=()=>{$('loading').hidden=true};
  el.src=carry?lookup('desk').path+'#receive8':q.path;
  $('surface').replaceChildren(el)
 }
 recent=[q.id,...recent.filter(i=>i!==q.id)].slice(0,12);store('recent',recent)
}
function navigate(){
 let s=location.hash.slice(1)||'home';
 if(s.startsWith('view/')){
  const [,key,sub]=s.split('/');
  let a=lookup(key==='archive'?'case9':key);
  if(a&&a.kind!=='download'&&a.kind!=='pdf'){
   const pane=key==='archive'?'model':['terrain','model','map','survey'].includes(sub)?sub:'fusion';
   if(key==='archive')history.replaceState(null,'','#view/case9/model');
   showViewer(a,pane);return
  }
 }
 geoClean();releaseDetail();casePane='';
 const geo=/^cases\/(\d+|site|direction|river|bearing)$/.exec(s);
 if(geo&&caseRecord(geo[1])){
  const record=caseRecord(geo[1]);if(geoId!==caseKey(record))idx=0;
  geoId=caseKey(record);if(!geoChoices().includes(record))filter='';s='cases'
 }
 let back=!!opened;
 $('viewer').hidden=true;$('surface').replaceChildren();opened=null;carry=null;document.body.classList.remove('reading');
 let next=Object.hasOwn(nav,s)?s:'home';
 if(next!==current)filter='';
 current=next;render();scrollTo(0,back&&current===lastPage?prior:0)
}
function accept(f){if(!f)return;carry=f;route('view/desk')}
window.addEventListener('message',e=>{
 const frame=$('surface').querySelector('iframe');
 if(!frame||e.source!==frame.contentWindow)return;
 if(e.data?.type==='gallery-scene'&&casePane==='model'&&matches8(opened)){
  const id=e.data.scene;if(!Number.isInteger(id)||!sites[id]||id===geoId)return;
  geoId=id;sectionWord=null;const next=caseRecord(id);opened=next;idx=terrainNotes[id].point-1;sectionAngle=terrainNotes[id].bearing;
  history.replaceState(null,'','#view/'+next.id+'/model');frame.title=next.name;updateCaseHeader(next,'model');
  recent=[next.id,...recent.filter(i=>i!==next.id)].slice(0,12);store('recent',recent)
 }
 if(e.data?.type==='ready-plan-8'&&carry){e.source.postMessage({type:'local-plan-8',file:carry},'*');carry=null}
 if(e.data?.type==='dirty8'&&opened)opened.unsaved=!!e.data.dirty
});
window.addEventListener('hashchange',navigate);
$('localFile').onchange=e=>{accept(e.target.files[0]);e.target.value=''};
function action(k){
 if(k==='prev'||k==='next')showHero(k==='next'?1:-1);
 if(k==='upload')$('importer').showModal();
 if(k==='choose')$('localFile').click();
 if(k==='back'){
  if(opened?.unsaved&&!confirm('当前工程有未保存的修改。确认离开工作台？'))return;
  if(opened)opened.unsaved=false;
  location.replace('#'+(lastPage==='cases'&&geoChoices().length?'cases/'+geoId:lastPage||'home'))
 }
 if(k==='search'){$('finder').showModal();$('query').value='';find();$('query').focus()}
 if(k==='close')closeDialogs()
}
document.addEventListener('click',e=>{
 let a=e.target.closest('button');if(!a)return;const d=a.dataset;
 if(d.star){
  if(fav.has(d.star))fav.delete(d.star);else fav.add(d.star);
  store('stars',[...fav]);a.classList.toggle('on',fav.has(d.star));a.setAttribute('aria-label',fav.has(d.star)?'取消收藏':'收藏');
  if(current==='saved'&&!opened)render();note(fav.has(d.star)?'已添加到我的收藏':'已取消收藏')
 }else if(d.go)action(d.go);else if(d.route)route(d.route);else if(d.open)openItem(d.open);
 else if(d.filter){filter=d.filter;if(current==='cases'){idx=0;history.replaceState(null,'','#cases')}render();page.querySelector('.tabs .active')?.scrollIntoView({block:'nearest',inline:'nearest'})}
});
document.addEventListener('pointerdown',e=>{
 const a=e.target.closest('button');if(!a||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const b=a.getBoundingClientRect(),z=document.createElement('span');z.className='pulse';
 z.style.cssText=`left:${e.clientX-b.left}px;top:${e.clientY-b.top}px;--d:${Math.max(b.width,b.height)*2}px`;
 a.append(z);setTimeout(()=>z.remove(),550)
});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!opened){e.preventDefault();closeDialogs();action('search')}
 if(e.key==='Escape'&&opened)action('back')
});
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}});
let drag=0;
window.addEventListener('dragover',e=>{if(opened||!Array.from(e.dataTransfer.types).includes('Files'))return;e.preventDefault();$('dragmask').hidden=false;clearTimeout(drag);drag=setTimeout(()=>$('dragmask').hidden=true,210)});
window.addEventListener('drop',e=>{if(opened)return;e.preventDefault();$('dragmask').hidden=true;accept(e.dataTransfer.files[0])});
navigate();
