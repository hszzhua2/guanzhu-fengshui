const NAMES={wall:'墙体',entry:'入户门',door:'室内门',window:'窗 / 阳台口',screen:'屏风',beam:'横梁',mirror:'镜面',road:'道路',water:'水系',room:'房间',bed:'床',sofa:'沙发',table:'桌几',desk:'书桌',stove:'灶台',object:'其他家具',building:'建筑',hill:'山丘'};
const USE={garage:'车库',utility:'家政间',storage:'储藏室',corridor:'过道',other:'未分类',entry:'玄关',living:'客厅',dining:'餐厅',bedroom:'卧室',kitchen:'厨房',wc:'卫生间',balcony:'阳台',study:'书房'};
const linekind=k=>['wall','entry','door','window','screen','beam','mirror','road','water'].includes(k);
const furnishing=k=>['bed','sofa','table','desk','stove','object'].includes(k);
const typ=a=>a.label||NAMES[a.kind]||'图元',clip=(x,a,b)=>Math.min(b,Math.max(a,x)),norm=a=>((a%360)+360)%360,round=(x,n=1)=>Number(x.toFixed(n)),dgr=x=>x==null?'待定':round(norm(round(x)))+'°',D=Math.PI/180;
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),pt=(x,y)=>({x,y}),dot=(a,b)=>a.x*b.x+a.y*b.y,cross=(a,b)=>a.x*b.y-a.y*b.x,plus=(a,b,k=1)=>pt(a.x+k*b.x,a.y+k*b.y),minus=(a,b)=>plus(a,b,-1),unit=v=>plus(pt(0,0),v,1/(Math.hypot(v.x,v.y)||1)),normal=v=>pt(-v.y,v.x),vecAt=a=>pt(Math.sin(a*D),-Math.cos(a*D)),ang=v=>norm(Math.atan2(v.x,-v.y)/D);
const hasRoomRing=r=>r.kind==='room'&&r.poly?.length>=3;
const ends=a=>[pt(a.x1,a.y1),pt(a.x2,a.y2)],center=a=>linekind(a.kind)?pt((a.x1+a.x2)/2,(a.y1+a.y2)/2):hasRoomRing(a)?centroid(a.poly).O:pt(a.x+a.w/2,a.y+a.h/2);
const polygon=a=>linekind(a.kind)?ends(a):hasRoomRing(a)?a.poly:[pt(a.x,a.y),pt(a.x+a.w,a.y),pt(a.x+a.w,a.y+a.h),pt(a.x,a.y+a.h)];
const roomArea=r=>hasRoomRing(r)?centroid(r.poly).area:r.w*r.h;
function roomContains(r,p){
 if(nearRect(p,r)>1e-6)return false;
 return !hasRoomRing(r)||inPoly(p,r.poly)||pairs(r.poly).some(([a,b])=>atLine(p,a,b)<1e-6)
}
// Test the entire box. Four corners alone can straddle a re-entrant notch.
function roomFits(r,b){
 if(!hasRoomRing(r))return polygon(b).every(p=>nearRect(p,r)<.01);
 if(!polygon(b).every(p=>roomContains(r,p)))return false;
 return !pairs(r.poly).some(([a,c])=>{
  let l=0,h=1;
  for(const [key,w] of [['x',b.w],['y',b.h]]){
   const d=c[key]-a[key],lo=b[key]+1e-6,hi=b[key]+w-1e-6;
   if(!d){if(a[key]<lo||a[key]>hi)return false;continue}
   const u=(lo-a[key])/d,v=(hi-a[key])/d;
   l=Math.max(l,Math.min(u,v));h=Math.min(h,Math.max(u,v));
  }
  return l<h
 })
}
const pairs=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
function centroid(poly){let z=0,x=0,y=0;for(let [a,b] of pairs(poly)){let t=cross(a,b);z+=t;x+=(a.x+b.x)*t;y+=(a.y+b.y)*t}if(Math.abs(z)<.001)return null;return {O:pt(x/(3*z),y/(3*z)),area:Math.abs(z/2)}}
function inPoly(p,list){let c=false;for(let [a,b] of pairs(list))if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;return c}
function foot(p,a,b){let v=minus(b,a);return plus(a,v,clip(dot(minus(p,a),v)/(dot(v,v)||1),0,1))}
const atLine=(p,a,b)=>distance(p,foot(p,a,b)),nearRect=(p,a)=>Math.hypot(p.x-clip(p.x,a.x,a.x+a.w),p.y-clip(p.y,a.y,a.y+a.h));
function hit(p,u,q,v){let t=cross(u,v);if(Math.abs(t)<1e-7)return null;let w=minus(q,p);return {t:cross(w,v)/t,s:cross(w,u)/t}}
function goodPoly(pts){
 if(pts.length<3||!centroid(pts))return false;let es=pairs(pts);for(let i=0;i<es.length;i++){let [p,q]=es[i];if(distance(p,q)<1)return false;for(let j=i+2;j<es.length;j++){if(!i&&j===es.length-1)continue;let [a,b]=es[j],h=hit(p,minus(q,p),a,minus(b,a));if(h&&h.t>=0&&h.t<=1&&h.s>=0&&h.s<=1)return false}}
 return true
}
const sid='坎艮震巽离坤兑乾',snum=[1,8,3,4,9,2,7,6],sdir=['北','东北','东','东南','南','西南','西','西北'],wux='水土木木火土金金',MOUNTS='子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬',starNames=['伏位','祸害','绝命','天医','生气','六煞','五鬼','延年'],mask=[2,4,1,6,5,0,3,7];
const sector=a=>Math.floor(norm(a+22.5)/45),shan=a=>MOUNTS[Math.floor(norm(a+7.5)/15)],pairName=a=>shan(a+180)+'山'+shan(a)+'向';
function domain(d){
 let room=d.items.find(x=>x.id===d.scope&&x.kind==='room'),poly=room?polygon(room):d.boundary;
 if(!poly||poly.length<3)return null;
 let g=centroid(poly);if(!g)return null;
 let O=room?g.O:d.pivot||g.O,N=vecAt(d.north||0),E=normal(N);
 let xy=p=>[dot(minus(p,O),E),-dot(minus(p,O),N)],pts=poly.map(xy),hx=Math.max(1,...pts.map(q=>Math.abs(q[0]))),hy=Math.max(1,...pts.map(q=>Math.abs(q[1])));
 function read(p){
 if(d.north==null)return {};
 let [x,y]=xy(p),id=(x<-hx/3?0:x>=hx/3?2:1)+3*(y<-hy/3?0:y>=hy/3?2:1),grid=['乾六','坎一','艮八','兑七','中五','震三','坤二','离九','巽四'][id];
 if(distance(p,O)<.01)return {grid};if(!inPoly(p,poly)&&!pairs(poly).some(seg=>atLine(p,...seg)<1))grid=null;
 let a=norm(ang(minus(p,O))-d.north),i=sector(a);
 return {grid,a,i,dir:sdir[i],g:sid[i],n:snum[i],el:wux[i],mount:shan(a),near:Math.abs(a%45-22.5)<1}
 }
 return {...g,O,N,E,poly,hx,hy,room,read,at:(x,y)=>plus(plus(O,E,x),N,-y)}
}
function mapping(a){
 let label=({wall:'围护与遮挡',door:'房门 · 内部气口',entry:'门 · 主要气口',window:'开口 · 采光面',room:'空间分区',bed:'安床 · 静位',sofa:'坐席与靠',table:'几案 · 活动空间',stove:'灶具中心',mirror:'照面与反射',screen:'遮隔与转折',beam:'梁体投影',desk:'书几与窗光',building:'外局 · 建筑形体',road:'来路 · 路冲候选',water:'水形 · 水路',hill:'外局 · 山形',object:'占用空间'})[a.kind];
 if(a.kind==='room')label=({bedroom:'主 · 居处候选',kitchen:'灶 · 灶房',living:'起居 · 动区',wc:'卫浴湿区',dining:'用餐活动区',balcony:'外向参照',study:'读写静区',entry:'出入过渡'})[a.use]||label;
 return label
}
function lenTxt(d,x){return d.ppm?(x/d.ppm).toFixed(2)+' m':round(x,1)+' px'}
const areaTxt=(d,x)=>d.ppm?(x/d.ppm**2).toFixed(2)+' m²':Math.round(x)+' px²';
function bearing(d,a,g){
 if(!g||d.north==null||!linekind(a.kind))return null;
 let n=normal(unit(minus(ends(a)[1],ends(a)[0])));
 if(a.flip==null?dot(n,minus(center(a),g.O))<0:a.flip)n=plus(pt(0,0),n,-1);
 return norm(ang(n)-d.north)
}
function projectRange(o,t,points){let arr=points.map(p=>dot(minus(p,o),t));return [Math.min(...arr),Math.max(...arr)]}
function panel(a){let [u,v]=ends(a),p=normal(unit(minus(v,u))),t=(a.t||1)/2;return [plus(u,p,t),plus(v,p,t),plus(v,p,-t),plus(u,p,-t)]}
function segmentCuts(list,base,dir){
 let p=polygon(list),r=[];
 for(let [x,y] of linekind(list.kind)?[p]:pairs(p)){let h=hit(base,dir,x,minus(y,x));if(h&&h.s>=-.00001&&h.s<=1.00001)r.push(h.t)}
 return r
}
function overlap(a,b){return Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]))}
// A gap belongs to the wall only along a parallel interval. Distance to a
// door endpoint alone can accidentally puncture the adjoining return wall.
function wallOpeningAt(wall,p,holes){
 const [a,b]=ends(wall),u=unit(minus(b,a));
 for(const hole of holes){
  const [l,r]=ends(hole),v=unit(minus(r,l));
  if(Math.abs(cross(u,v))>.15)continue;
  const tolerance=Math.max(1,(wall.t||2)*.86,(hole.t||2)*.72);
  if(Math.abs(cross(u,minus(center(hole),a)))>tolerance)continue;
  const s=dot(u,minus(p,l)),e=dot(u,minus(r,l));
  if(s>=Math.min(0,e)-.01&&s<=Math.max(0,e)+.01)return true;
 }
 return false
}
function rayBlock(org,n,max,blocks,holes,ignore=''){
 for(let a of blocks){
  if(a.id===ignore)continue;
  let z=segmentCuts(a,org,n).find(x=>x>.6&&x<max-.6);if(z==null)continue;
  if(a.kind==='wall'&&wallOpeningAt(a,plus(org,n,z),holes))continue;
  return true
 }return false
}
function beamHit(a,b){
 let [u,v]=ends(a),t=unit(minus(v,u)),n=normal(t),l=distance(u,v);
 let [r,s]=projectRange(u,t,polygon(b)),[j,k]=projectRange(u,n,polygon(b));
 if(!overlap([r,s],[0,l])||!overlap([j,k],[-(a.t||1)/2,(a.t||1)/2]))return false;
 let q=panel(a),xs=q.map(p=>p.x),ys=q.map(p=>p.y);
 return overlap([Math.min(...xs),Math.max(...xs)],[b.x,b.x+b.w])>0&&overlap([Math.min(...ys),Math.max(...ys)],[b.y,b.y+b.h])>0
}
function analyze(d){
 let g=domain(d),fullg=d.scope?domain({...d,scope:null}):g,of=k=>d.items.filter(a=>!a.off&&k.split(' ').includes(a.kind));
 let rooms=of('room'),entry=of('entry'),doors=of('door'),ports=of('entry door'),windows=of('window'),holes=[...ports,...windows],beds=of('bed'),stoves=of('stove'),mirs=of('mirror'),beams=of('beam'),roads=of('road'),furn=of('bed stove object desk table sofa'),blocks=of('wall screen'),buildings=of('building'),P=d.ppm||Math.min(d.width,d.height)/12;
 const walls=of('wall'),solid=[...blocks,...windows];
 // A drawing may stop short of its boundary. A manually oriented door still
 // has a known inside. A room centre is not a substitute for the whole home.
 const inlets=entry.filter(a=>a.flip!=null||fullg&&Math.abs(cross(unit(minus(...ends(a))),minus(center(a),fullg.O)))>.01);
 const outlets=windows.filter(a=>!a.auto||a.exterior!==false);
 let scores=[],points=[],missing=[],remarks=[],hints=[],auto=d.items.filter(a=>a.auto).length;
 let add=(name,enable,detail,items=[],extra='')=>{
 if(!enable){missing.push({name,need:extra});return}
 let hits=items.filter(Boolean).sort((a,b)=>(b.amount||0)-(a.amount||0));
 scores.push({name,ok:!hits.length,detail,problems:hits,first:hits[0]})
 };
 let report=(a,b,h,desc,how)=>({a:a.id,b:b.id,path:h.path,amount:h.amount,desc,how});
 const exterior=entry[0],useRoom=(s,u)=>rooms.find(a=>a.id===s&&a.use===u)||rooms.filter(a=>a.use===u).sort((a,b)=>roomArea(b)-roomArea(a))[0];
 const entryDoor=d.items.find(a=>a.kind==='entry'&&a.id===d.front)||exterior;
 function roomPort(r){
  if(!r)return null;
  const ds=[],maxGap=Math.min(Math.max(r.w,r.h)*.17,P*.33);
  for(const a of doors){
   const [l,t]=ends(a),v=unit(minus(t,l));
   let best=Infinity;
   for(const [p,q] of pairs(polygon(r))){
    const u=unit(minus(q,p));
    if(Math.abs(cross(u,v))>.15)continue;
    const span=projectRange(p,u,[l,t]),inside=overlap([0,distance(p,q)],span);
    if(inside<.6*distance(l,t))continue;
    const gap=Math.abs(cross(u,minus(center(a),p)));
    if(gap<maxGap)best=Math.min(best,gap)
   }
   if(Number.isFinite(best))ds.push({a,gap:best})
  }
  ds.sort((a,b)=>a.gap-b.gap);
  if(ds.length>1)remarks.push(typ(r)+'邻接多扇门，暂用靠近房界的一扇。请检查取点，或改用房心、灶具。');
  return ds[0]?.a||null
 }
 let main=useRoom(d.mainId,d.mainUse==='living'?'living':'bedroom'),kitchen=useRoom(d.kitchenId,'kitchen');
 let mainDoor=d.mainAtCenter?null:doors.find(a=>a.id===d.mainDoorId)||roomPort(main),kitchDoor=d.cookStove?null:doors.find(a=>a.id===d.kitchenDoorId)||roomPort(kitchen),mainPt=d.mainAtCenter?main:mainDoor||main,cookPt=d.cookStove?stoves[0]:kitchDoor||kitchen||stoves[0];
 if(g){
 let base=entryDoor&&g.read(center(entryDoor));
 for(let [k,a,title] of [['门',entryDoor,'入户门中点'],['主',mainPt,mainDoor===mainPt&&mainDoor?(d.mainDoorId?'指定主门 · '+typ(mainDoor):typ(main)+'门'):main?typ(main)+'中心':'主卧'],['灶',cookPt,kitchDoor===cookPt&&kitchDoor?(d.kitchenDoorId?'指定灶房门 · '+typ(kitchDoor):'厨房门'):cookPt===kitchen?'厨房中心':'灶具中心']]){
 let loc=a?g.read(center(a)):{};
 let star=!g.room&&base?.i!=null&&loc.i!=null?starNames[mask[base.i]^mask[loc.i]]:null;
 points.push({k,item:a,title,...loc,star})
 }
 }
 if(!g)remarks.push('先描出闭合户界，才能确定立极点。');
 else if(!inPoly(g.O,g.poly))remarks.push('立极点落在边界以外，请检查凹形户界与取心方法。');
 if(d.north==null)remarks.push('北向未知，暂停八卦、九宫方位、二十四山及日照计算。');
 if(!d.ppm)remarks.push('未标比例。长度用像素表达，不能据此确定实际尺寸。');
 if(entry.length>1)remarks.push('有多个入户门，方位表采用所选主门，形势逐一检查。');
 if(windows.length&&entry.length>inlets.length)remarks.push('部分入户门未能确定内外，穿堂检查已略过。请核对全户边界或手动翻转门法线。');
 if(entry.length&&windows.length>outlets.length)remarks.push('穿堂检查已略过推测位于室内的窗。如为对外开口，请人工核实。');
 if(d.boundaryAuto)remarks.push((d.fromWalls?'户界按闭合墙网自动生成。':'户界仅取外包矩形。')+'请在“户界”核对阳台、凹角和外廊。');
 if(auto)remarks.push('仍有 '+auto+' 个机器候选。当前为试算，请对照原图校正。');
 if(d.warning)remarks.push('导入时提示 · '+d.warning);
 function cast(a,b,opt={}){
 let [l,r]=ends(a),T=unit(minus(r,l)),L=distance(l,r),N=normal(T),o=center(a),q=polygon(b),n=dot(minus(center(b),o),N)>0?N:plus(pt(0,0),N,-1);
 // A manually reversed door normal overrides the default centroid test.
 // Inward and outward are relative to the door, independent of true north.
 if(opt.inward){
  const flip=a.flip??(fullg&&dot(N,minus(o,fullg.O))<0);
  if(flip==null||dot(n,N)*(flip?-1:1)>0)return null;
 }
 let [start,end]=projectRange(l,T,q),[front,far]=projectRange(l,n,q),lo=Math.max(0,start),hi=Math.min(L,end);
 if(hi-lo<.6||far<.5||front<-.1||opt.max&&front>opt.max)return null;
 let nSamples=Math.max(8,Math.min(55,Math.ceil(hi-lo))),w=(hi-lo)/nSamples,hits=[];
 for(let j=0;j<nSamples;j++){
 let from=plus(l,T,lo+w*(j+.5)),range=segmentCuts(b,from,n).filter(t=>t>=0).sort((x,y)=>x-y)[0];
 if(range==null||range<.5||opt.max&&range>opt.max||rayBlock(from,n,range,opt.solid?solid:blocks,opt.solid?ports:holes))continue;
 hits.push([from,plus(from,n,range)])
 }
 if(!hits.length)return null;
 return {path:hits[Math.floor(hits.length/2)],amount:w*hits.length,depth:front}
 }
 const checks=(aa,bb,fn)=>{let out=[]; for(let a of aa)for(let b of bb)if(a!==b){let r=fn(a,b);if(r)out.push(r)}return out};
 const sight=(a,b,opt,tip)=>{let h=cast(a,b,opt);return h?report(a,b,h,typ(a)+'与'+typ(b)+'的正向投影约重合 '+lenTxt(d,h.amount)+'。',tip):null};
 add('穿堂 · 入户直通外窗',inlets.length&&outlets.length&&walls.length,'沿入户门向内采样，检查是否直达另一侧的窗。门按敞开处理，墙、屏风与中间窗会截断直投。请核实窗是否对外。',checks(inlets,outlets,(a,b)=>sight(a,b,{inward:true,solid:true},'从门外试看室内。可在视线经过处试摆窄屏或调整柜体，保留开门和通行空间。')),'入户门、外窗和墙体，并用全户边界或手动法线确定门向');
 add('门冲床 · 卧室私密性',ports.length&&beds.length&&walls.length,'把门洞宽度沿门面法线向两侧投影，扣除墙与屏风遮挡，按门敞开、窗透视估算。',checks(ports,beds,(a,b)=>sight(a,b,{},'先沿门槛平行方向平移床架，避开直投带。再核查下床、柜门与床头窗的位置。')),'门、床和墙体');
 add('门冲灶 · 出入干扰',ports.length&&stoves.length&&walls.length,'在平面中检查门洞的正向投影是否落在灶面。仅按门敞开、窗透视估算，不据此判断通行。',checks(ports,stoves,(a,b)=>sight(a,b,{},'先复核进出和端锅路径，可调整活动家具或重新规划操作区。灶具移位须由专业人员核实设备条件。')),'门、灶台和墙体');
 add('梁下安床 · 顶部投影',beams.length&&beds.length,'按梁宽与床架轮廓检验两者水平投影有无交叠，未计实际梁底净高。',checks(beams,beds,(a,b)=>beamHit(a,b)?report(a,b,{path:[center(a),center(b)]},'标出的梁体投影与'+typ(b)+'交叠。','先复核真实梁位和净高，再尝试将床架移出投影范围。保留结构梁。'):null),'梁与床');
 add('镜面朝床 · 正对关系',mirs.length&&beds.length&&walls.length,'沿镜面两侧法线查床架正投影。需再核实镜面哪一侧可反光、眼高和灯位。',checks(mirs,beds,(a,b)=>sight(a,b,{},'躺下查看真实反光。调整镜位或试用遮盖，保留日间整理衣着的功能。')),'镜子、床和墙体');
 let anti=[];for(let i=0;i<ports.length;i++)for(let b of ports.slice(i+1)){
 let a=ports[i],u=unit(minus(...ends(a))),v=unit(minus(...ends(b)));
 if(Math.abs(dot(u,v))<.985)continue;
 let h=cast(a,b);if(h&&h.depth>2)anti.push(report(a,b,h,typ(a)+'与'+typ(b)+'相对，直投宽约 '+lenTxt(d,h.amount)+'。','从两侧房间分别试看与试走，核实是否需要错开使用时段、增加可收起的遮挡。'))}
 add('两门相对 · 视线贯通',ports.length>=2&&walls.length,'比较近似平行的门面，按门敞开、窗透视检查视线。',anti,'两处门和墙体');
 let landing=+d.clearance||.85;
 add('门口留空 · 使用检查',ports.length&&furn.length&&walls.length&&d.ppm,'将门洞宽度向两侧各延伸 '+landing+' m 作为自定试摆区，检查家具是否占用。窗不作通道。距离可调，非规范限值。',checks(ports,furn,(a,b)=>{let h=cast(a,b,{max:P*landing,solid:true});if(!h&&beamHit({...a,t:1},b))h={depth:0,path:[center(a),center(b)]};return h?report(a,b,h,typ(b)+'距'+typ(a)+'约 '+lenTxt(d,h.depth)+'，在试摆区内。','沿墙后退或转移这件家具，再把门扇打开，站在门口验证。'):null}),'门、家具、墙体和比例尺');
 add('路冲 · 来路延长',roads.length&&entry.length,'把道路的末端沿绘制方向延长，在所画路宽内检查是否对准入口及有无遮挡。',checks(roads,entry,(a,b)=>{
 let [p,q]=ends(a),v=unit(minus(q,p)),n=normal(v),e=center(b),r=dot(v,minus(e,q)),delta=Math.abs(dot(n,minus(e,q)));
 let proj=projectRange(q,n,ends(b)),wd=(a.t||1)/2;
 if(r<0||proj[1]<-wd||proj[0]>wd||rayBlock(q,v,r,[...blocks,...buildings],holes))return null;
 return report(a,b,{path:[q,e]},'来路中线与入口中心横向偏移 '+lenTxt(d,delta)+'，入口落在延长带。','先核实车流方向与真实视距，再比较入口退让、转折步道或缓冲绿带。避开通行范围。')
 }),'有方向的道路和入户门');
 let solarPairs=[];
 if(d.north!=null&&d.ppm)for(let a of windows){
 let p=center(a),v=vecAt(d.north+180);
 for(let b of buildings){
 if(nearRect(p,b)<1||!b.height)continue;
 let ds=segmentCuts(b,p,v).filter(z=>z>.01);if(!ds.length)continue;
 let gap=Math.min(...ds)/P,fl=d.obFloor||4,height=(fl-.5)*(+d.floorHeight||2.9),alpha=d.altitude||20,rel=height+gap*Math.tan(alpha*D)-b.height;
 solarPairs.push({a:a.id,b:b.id,gap,fl,alpha,height,rel,path:[p,plus(p,v,gap*P)],amount:-rel,desc:typ(a)+'至'+typ(b)+'正南距离 '+gap.toFixed(2)+' m，假定光线低于近侧楼顶 '+Math.abs(rel).toFixed(2)+' m。',how:'比较楼层、间距或拟建楼高。仅为正南单时刻几何试算，另做真实日照分析。'})
 }}
 add('明堂借读 · 前楼遮挡',solarPairs.length,'从已标窗点朝正南沿太阳高度角试算。只检查射线穿过的已知高度邻楼，不计窗框和窗面方向。',solarPairs.filter(p=>p.rel<=0),'比例、北向、南方相交的邻楼及高度与窗点');
 let ok=scores.filter(a=>a.ok).length,total=scores.length;
 const external=!!(buildings.length||roads.length);
 const fragile=scores.filter(s=>/穿堂|门冲|镜面|两门相对/.test(s.name)).flatMap(s=>s.problems).filter(h=>h.amount>0&&h.amount<2);
 for(let h of fragile){h.desc='临界 · '+h.desc;h.how='重合不足 2 px，可能落在描线误差内。先复核边缘位置，暂缓调整。'}
 const unverified6=!auto&&typeof semanticLinks6==='function'&&d.audit6&&semanticLinks6(d).links.some(t=>t.conflict);
 const gate=unverified6?'空间用途证据冲突，待核对':auto||d.boundaryAuto?'候选图元或户界待确认':!fullg?'主体范围待补':!external&&!entryDoor?'入户门待指定':!external&&entry.length>1&&!d.front?'主门待选':total<2?'可查项目不足两类':fragile.length?'存在像素级临界投影':'';
 if(gate&&!auto)remarks.push('暂停总分 · '+gate+'。各项结果可单独复查。');
 let score=gate?null:Math.round(ok*100/total);
 return {g,points,entryDoor,scores,missing,remarks,solarPairs,auto,total,ok,score,gate}
}

