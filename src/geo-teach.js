function relations(report){
 const {points:p,g}=report;if(!g||g.room||p.length!==3||p.filter(a=>a.el).length<2)return '';
 const relate=(a,b)=>{
 if(!a.el||!b.el)return '';
 const cycle='木火土金水',diff=(cycle.indexOf(b.el)-cycle.indexOf(a.el)+5)%5;
 const type=['同属'+a.el,a.el+'生'+b.el,a.el+'克'+b.el,b.el+'克'+a.el,b.el+'生'+a.el][diff];
 const suffix=diff===0?'同类':diff===1||diff===4?'相生':'相克';
 return row(a.k+'（'+a.g+'）与'+b.k+'（'+b.g+'）',type+' · '+suffix)
 };
 return '<h3 class="gap">门主灶 · 方位五行</h3><div class="group">'+relate(p[0],p[1])+relate(p[0],p[2])+relate(p[1],p[2])+'</div><p class="sub">此处五行取自各点所在的方位卦。例如，若灶位属水，表示取点落在坎方，与炉具材质、用火方式无关。</p>'
}
const classicalBridge=`<h3>从院落到公寓</h3><p>《阳宅三要》卷一以各院为参照，主房按屋脊高大取舍，门看通街入口，灶看厨房的门。高层住宅很少能照用这一组条件。这里在单户内以入户门、所选主空间和厨房作类比，主与灶的门按房界附近最近的室内门推定，有多个开口时请核对。</p>
<p>大游年把门方记作伏位，按方位次序查其余七方。伏位、生气、天医、延年、祸害、五鬼、六煞、绝命是传统配对名称。门卦和主卦或灶卦换了，配对也会变。五行另按三处所在的卦读相生、相克或同类，保留两种读法各自的结果。</p>
<div class="tip">试一试　打开 1202 室的“九宫”，勾选“主取房心”。主卧门靠近八方分界，改用房心后留意角度、卦位、五行和配对的变化。家具没有移动，所以平面视线检查保持不变。</div>`;
function runExample(){
 let binary=atob(examplePNG),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 let dt=new DataTransfer();dt.items.add(new File([bytes],'1202 室识图练习.png',{type:'image/png'}));
 $('file').files=dt.files;$('file').dispatchEvent(new Event('change'))
}
