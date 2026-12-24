/* Geometry workbench · coordinates are ground X/Z in plan-pixel basis. */
(function(){
'use strict';
window.plan3D=function plan3D(container){
 const T=window.THREE, rad=Math.PI/180, v=(x,z,y=0)=>new T.Vector3(x,y,z);
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,200);
 let model=new T.Group(),restored=null,frameId=0,W=0,H=0,dead=false,perPx=1;
 scene.add(model);
 function element(type,css){let e=document.createElement(type);e.style.cssText=css;container.appendChild(e);return e}
 if(getComputedStyle(container).position==='static'){container.style.position='relative';restored=true}
 const canvas=element('canvas','display:block;position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none;outline-offset:-4px');
 canvas.setAttribute('tabindex','0');canvas.setAttribute('aria-label','三维模型，拖动旋转，滚轮缩放，右键平移。方向键旋转，0 复位。');
 const compass=element('div','position:absolute;left:11px;bottom:11px;pointer-events:none;text-align:center;font:600 11px/1.5 "Microsoft YaHei",sans-serif;color:#184e42');
 const note=element('div','position:absolute;right:13px;bottom:12px;pointer-events:none;border:1px solid #d8e2db;border-radius:7px;padding:6px 9px;background:#fffefaed;color:#45625a;font:12px/1.5 "Microsoft YaHei",sans-serif');
 const tag=element('div','position:absolute;pointer-events:none;padding:5px 8px;border:1px solid #ffffeb88;border-radius:6px;font:600 12px/1.5 "Microsoft YaHei",sans-serif;white-space:nowrap;max-width:52%;overflow:hidden;text-overflow:ellipsis;background:#9b4025ed;color:#fff;transform:translate(-50%,-100%);box-shadow:0 2px 10px #34201a20');
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
 mat.shadowSide=T.DoubleSide;
 let renderer,soft;

// An orthographic depth-buffer renderer for browsers where WebGL is disabled.
function raster(canvas){
 const ctx=canvas.getContext("2d");
 let w=0,h=0,buf,depth;
 function setSize(W,H){
 const k=Math.min(1.35,Math.sqrt(900000/(W*H)));
 w=canvas.width=Math.round(W*k);h=canvas.height=Math.round(H*k);
 buf=ctx.createImageData(w,h);depth=new Float32Array(w*h)
 }
 function render(scene,cam){
 const out=buf.data;out.fill(0);depth.fill(Infinity);
 const m=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements;
 const lx=-.442,ly=.809,lz=.383,c=new T.Color();
 for(const mesh of model.children){
  if(!mesh.visible)continue;
  const g=mesh.geometry.attributes,p=g.position.array,n=g.normal.array,rgb=g.color.array;
  for(let j=0;j<p.length;j+=9){
   const ax=(m[0]*p[j]+m[4]*p[j+1]+m[8]*p[j+2]+m[12]+1)*w*.5;
   const ay=(1-m[1]*p[j]-m[5]*p[j+1]-m[9]*p[j+2]-m[13])*h*.5;
   const bx=(m[0]*p[j+3]+m[4]*p[j+4]+m[8]*p[j+5]+m[12]+1)*w*.5;
   const by=(1-m[1]*p[j+3]-m[5]*p[j+4]-m[9]*p[j+5]-m[13])*h*.5;
   const cx=(m[0]*p[j+6]+m[4]*p[j+7]+m[8]*p[j+8]+m[12]+1)*w*.5;
   const cy=(1-m[1]*p[j+6]-m[5]*p[j+7]-m[9]*p[j+8]-m[13])*h*.5;
   const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
   const t=Math.max(0,Math.ceil(Math.min(ay,by,cy))),b=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
   if(r<l||t>b)continue;
   const u=bx-ax,v=by-ay,s=cx-ax,o=cy-ay,det=u*o-s*v;
   if(Math.abs(det)<.0001)continue;
   const sign=det>0?-1:1,lighting=.56+.62*Math.max(0,sign*(n[j]*lx+n[j+1]*ly+n[j+2]*lz))+.1*Math.max(0,n[j+1]*sign);
   c.fromArray(rgb,j).multiplyScalar(lighting).convertLinearToSRGB();
   let red=c.r*255,green=c.g*253,blue=c.b*244;
   let za=p[j]*m[2]+p[j+1]*m[6]+p[j+2]*m[10],dz1=p[j+3]*m[2]+p[j+4]*m[6]+p[j+5]*m[10]-za,dz2=p[j+6]*m[2]+p[j+7]*m[6]+p[j+8]*m[10]-za;
   for(let y=t;y<=b;y++){
    for(let x=l;x<=r;x++){
     let m1=((x-ax)*o-(y-ay)*s)/det;if(m1<0||m1>1)continue;
     let m2=((y-ay)*u-(x-ax)*v)/det;if(m2<0||m1+m2>1)continue;
     const offset=x+y*w,z=za+dz1*m1+dz2*m2;if(z>=depth[offset])continue;
     depth[offset]=z;let f=offset*4;out[f]=red;out[f+1]=green;out[f+2]=blue;out[f+3]=255;
    }
   }
  }
 }
 ctx.putImageData(buf,0,0)
 }
 return {domElement:canvas,shadowMap:{},setPixelRatio(){},setSize,render}
}

 const opt={canvas,alpha:true,antialias:true,preserveDrawingBuffer:true};
 const context=canvas.getContext('webgl2',opt)||canvas.getContext('webgl',opt);
 renderer=context?new T.WebGLRenderer({...opt,context}):raster(canvas);soft=!context;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const sun=new T.DirectionalLight(0xfff5dd,2.08),fill=new T.DirectionalLight(0xe3f0ff,.62);
 sun.shadow.mapSize.set(2048,2048);sun.castShadow=true;sun.shadow.bias=-.00017;fill.position.set(10,21,-13);
 scene.add(new T.HemisphereLight(0xfffcf7,0xeeece2,1.86),sun,sun.target,fill);
 const plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.14,color:0x294034}));
 plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);
 const verts=new Map(),colors=new Map(),p=new T.Vector3(),color=new T.Color(),matrix=new T.Matrix4(),rotMat=new T.Matrix4();
 function raw(key,make){
   if(!verts.has(key)){let g=make();if(g.index)g=g.toNonIndexed();verts.set(key,g.attributes.position.array);g.dispose()}
   return verts.get(key);
 }
 const unit=raw('box',()=>new T.BoxGeometry(1,1,1));
 let points,paint,ca=1,sa=0,ox=0,oz=0,spot=null,subs=[],activeKey=null;
 function basis(x=0,z=0,a=0){ox=x;oz=z;ca=Math.cos(a);sa=Math.sin(a)}
 function put(arr,x,y,z,w,h,d,c,a=0){
   if(!(w>1e-6&&d>1e-6&&h>1e-6))return;
   if(!colors.has(c))colors.set(c,new T.Color(c));
   const rgb=colors.get(c),u=Math.cos(a),s=Math.sin(a),f=ca*u-sa*s,g=sa*u+ca*s;
   const X=ox+x*ca-z*sa,Z=oz+x*sa+z*ca;
   for(let j=0;j<arr.length;j+=3){
     let l=arr[j]*w,m=arr[j+2]*d;
     points.push(X+f*l-g*m,y+arr[j+1]*h,Z+g*l+f*m);paint.push(rgb.r,rgb.g,rgb.b)
   }
 }
 const box=(x,z,y,w,d,h,c,a)=>put(unit,x,y+h/2,z,w,h,d,c,a);
 const pot=(x,z,y,r,h,c)=>put(raw('pot',()=>new T.CylinderGeometry(1,1,1,16)),x,y+h/2,z,r,h,r,c);
 const orb=(x,z,y,rx,rz,ry,c)=>put(raw('ball',()=>new T.IcosahedronGeometry(1,1)),x,y,z,rx,ry,rz,c);
 const tri=(a,b,c,col)=>put([a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]],0,0,0,1,1,1,col);
 function planeShape(pts,thick,color,y=0){
   const ring=pts.map(q=>new T.Vector2(q.x,q.z)),faces=T.ShapeUtils.triangulateShape(ring,[]);
   const top=ring.map(q=>[q.x,y,q.y]),low=ring.map(q=>[q.x,y-thick,q.y]);
   for(const [i,j,k] of faces){tri(top[i],top[k],top[j],color);tri(low[i],low[j],low[k],'#b9b5a4')}
   for(let i=0;i<ring.length;i++){
     const j=(i+1)%ring.length;
     tri(low[i],top[i],top[j],'#bdb9a9');tri(top[j],low[j],low[i],'#bdb9a9')
   }
 }
 function batch(meta,name,fn){
   points=[];paint=[];basis();fn();
   if(!points.length)return;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(paint,3));g.computeVertexNormals();
   const arr=g.attributes.normal.array;
   for(let i=0;i<arr.length;i+=3)if(arr[i]===0&&arr[i+1]===0&&arr[i+2]===0)arr[i+1]=1;
   g.computeBoundingBox();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,mat);mesh.name=String(meta.label||name);mesh.castShadow=true;mesh.receiveShadow=true;
   mesh.userData={id:meta.id,kind:meta.kind,profile:meta.build7||undefined,wallThickness:meta.kind==='wall'?meta.t:undefined,roomUse:meta.use||undefined};
   if(meta.id!=null&&meta.id===activeKey){
     spot={p:g.boundingBox.getCenter(new T.Vector3()),name:mesh.name};spot.p.y=g.boundingBox.max.y;
     let c=g.attributes.color.array;
     for(let i=0;i<c.length;i+=3){c[i]=.39+c[i]*.59;c[i+1]=.05+c[i+1]*.59;c[i+2]=.009+c[i+2]*.59}
     mesh.userData.highlight=true;
     // Keep the source colours on export.
     mesh.userData.unlit=Float32Array.from(paint)
   }
   model.add(mesh);points=[];paint=[]
 }
 const wood='#b47d50',walnut='#825637',birch='#dbac74',accent='#346d63',linen='#f6e7d1',bronze='#aa7046',sage='#95afa4',blue='#84acb5',white='#fff8e9',ink='#355550',metal='#566363',moss='#5e8e82';
 let par7={};
 let full=2.9,wallH=1.17,cut=true,busy=false;
 const names={wall:'墙体',entry:'入户门',door:'门洞',window:'窗',mirror:'镜面',screen:'屏风',road:'道路',beam:'梁',water:'水系',room:'房间',bed:'床',table:'餐桌',desk:'书桌',sofa:'沙发',stove:'灶台',object:'物件',hill:'山体',building:'建筑'};
 const boxNames={kitchen:'厨房',bedroom:'卧室',wc:'卫生间',living:'客厅',other:'房间'};
 function room(i,w,d){
   const kind=i.use==='other'&&(i.fromNet||i.fromText6)?i.guess:(i.use||'other'),tile=['wc','kitchen','entry','balcony'].includes(kind);
   const c=({wc:'#bfd5d2',kitchen:'#dedcc8',entry:'#e8daca',dining:'#e9c8a0',balcony:'#d4cbbc',living:'#e7c497',bedroom:'#e5b78c'})[kind]||'#e0d5be';
   const ring=i.poly?.map(p=>({x:(p.x-i.x)/ppm-w/2,z:(p.y-i.y)/ppm-d/2}));
   if(ring)planeShape(ring,kind==='balcony'?.147:.013,c,.014);
   else {
     if(kind==='balcony')box(0,0,-.133,w,d,.134,'#bbaf9c');
     box(0,0,.001,w,d,.013,c);
   }
   if(busy)return;
   const N=Math.min(32,Math.max(1,Math.round(w/(tile?.58:.32)))),M=Math.min(24,Math.max(1,Math.round(d/(tile?.58:1.74))));
   const a=w/N,b=d/M,hue=tile?'#96a9a5':'#bf9268';
   // Clip each seam to all spans inside the actual floor, including notches.
   function seam(vertical,v,l,h){
     const paint=(a,b)=>{if(b>a)vertical?box(v,(a+b)/2,.014,.006,b-a,.001,hue):box((a+b)/2,v,.014,b-a,.005,.001,hue)};
     if(!ring)return paint(l,h);
     const axis=vertical?'x':'z',along=vertical?'z':'x',xs=[];
     for(let i=0;i<ring.length;i++){
       const p=ring[i],q=ring[(i+1)%ring.length];
       if((p[axis]>v)!==(q[axis]>v))xs.push(p[along]+(v-p[axis])*(q[along]-p[along])/(q[axis]-p[axis]));
     }
     xs.sort((a,b)=>a-b);
     for(let j=1;j<xs.length;j+=2)paint(Math.max(l,xs[j-1]),Math.min(h,xs[j]))
   }
   for(let k=1;k<N;k++)seam(true,-w/2+a*k,-d/2,d/2);
   if(tile){for(let k=1;k<M;k++)seam(false,-d/2+b*k,-w/2,w/2)}
   else if(N*M<150)for(let k=0;k<N;k++)for(let j=0;j<M;j++){
     let n=j+.1+(k%3)*.33;
     seam(false,-d/2+b*n,-w/2+a*k,-w/2+a*(k+1))
   }
 }
 function rectItem(i,w,d){
   const t=Math.min(w,d),h0=.017,s=Math.min(1,t/.48);
   const legs=(h,p=.09,c=walnut)=>{for(let dx of [-1,1])for(let dz of [-1,1])box(dx*w*(.5-p),dz*d*(.5-p),h0,.055*s,.055*s,h,c)};
   if(i.kind==='room')return room(i,w,d);
   if(i.kind==='object'){
     const tag=i.label||'';
     if(/空调位|空调外机/.test(tag)){
       box(0,0,h0,w*.97,d*.96,.71*s,'#dddcd2');
       for(let j=0;j<8;j++)box(0,d*.49,h0+(.12+j*.063)*s,w*.75,d*.024,.027*s,'#879893');
       return
     }
     if(/餐椅|椅子/.test(tag)){
       legs(.41*s,.13);box(0,0,h0+.41*s,.98*w,.94*d,.083*s,'#cda477');
       box(0,-.42*d,h0+.487*s,w*.94,d*.12,.314*s,'#aa805b');
       box(0,-.404*d,h0+.712*s,w*.92,d*.12,.041*s,walnut);return
     }
     if(/水槽|盥洗盆|洗手盆/.test(tag)){
       box(0,0,h0,.96*w,.92*d,.76*s,'#b2ac9b');box(0,0,h0+.76*s,w,d,.09*s,white);
       box(0,.06*d,h0+.85*s,w*.8,d*.65,.01*s,metal);
       box(0,.06*d,h0+.86*s,w*.7,d*.54,.004*s,'#c2d8d5');
       pot(0,-.37*d,h0+.85*s,t*.04,.16*s,metal);box(0,-.26*d,h0+1*s,t*.08,d*.22,.04*s,metal);return
     }
     if(/坐便器|马桶/.test(tag)){
       box(0,-.37*d,h0,w*.86,d*.23,.71*s,white);
       box(0,-.37*d,h0+.71*s,w*.90,d*.25,.035*s,'#bacdc9');
       box(0,.042*d,h0,w*.55,d*.47,.28*s,white);
       orb(0,.095*d,h0+.30*s,w*.49,d*.39,.134*s,white);
       orb(0,.105*d,h0+.413*s,w*.32,d*.29,.045*s,'#bbd2cf');return
     }
     if(/浴缸/.test(tag)){
       box(0,0,h0,w,d,.53*s,white);box(0,0,h0+.53*s,w*.82,d*.84,.012*s,'#accfcd');return
     }
   }
   if(i.kind==='bed'){
     let scale=Math.min(1,w/.7,d/1.4);
     box(0,0,h0,w*.89,d*.95,.157*scale,'#755238');
     box(0,0,h0+.15*scale,w,d,.17*scale,wood);
     box(0,-d*.475,h0,w,d*.05,1.02*scale,walnut);
     box(0,-d*.44,h0+.37*scale,w*.925,d*.024,.56*scale,'#c99460');
     box(0,d*.021,h0+.32*scale,w*.96,d*.929,.195*scale,white);
     box(0,d*.182,h0+.515*scale,w*.961,d*.60,.064*scale,'#e7dac3');
     box(0,d*.321,h0+.578*scale,w*.966,d*.145,.025*scale,'#789b8d');
     box(0,d*.252,h0+.604*scale,w*.962,d*.018,.008*scale,'#ede7ce');
     let count=w>1.2?2:1;
     for(let k=0;k<count;k++){
       let x=(k-(count-1)*.5)*w*.45;
       box(x,-.283*d,h0+.515*scale,w*.75/count,d*.187,.09*scale,'#fff8e9');
       box(x,-.296*d,h0+.605*scale,w*.63/count,d*.114,.04*scale,'#3e7569')
     }
     return
   }
   if(i.kind==='sofa'){
     legs(.14*s);
     box(0,0,h0+.13*s,w,d,.205*s,accent);
     box(0,-.402*d,h0+.28*s,w,d*.196,.602*s,moss);
     for(let k of [-1,1])box(w*.457*k,d*.016,h0+.28*s,w*.086,d*.934,.303*s,'#76a194');
     let n=clamp(Math.round(w/.71),1,6);
     for(let j=0;j<n;j++){
       let x=w*.816*((j+.5)/n-.5);
       box(x,.117*d,h0+.335*s,w*.80/n,d*.728,.119*s,'#9ab7a8');
       box(x,-.23*d,h0+.454*s,w*.792/n,d*.194,.367*s,'#b6c7b3');
       if(!j||j===n-1)box(x+w*(j?1:-1)*.097/n,-.056*d,h0+.455*s,w*.431/n,.174*d,.262*s,j?'#d28a5d':white,j?-.16:.16)
     }
     return
   }
   if(i.kind==='table'&&/茶几|矮几|边几/.test(i.label||'')){
     legs(.34*s);box(0,0,h0+.33*s,w,d,.062*s,walnut);
     box(0,0,h0+.392*s,w*.946,d*.933,.012*s,'#ac714b');
     let h=h0+.404*s;
     box(-w*.154,d*.144,h,.24*s,.30*s,.047*s,moss,.11);
     box(-w*.154,d*.144,h+.047*s,.223*s,.279*s,.012*s,white,.11);
     pot(w*.206,-d*.178,h,.106*s,.018*s,'#dac9b3');pot(w*.206,-d*.178,h+.018*s,.06*s,.094*s,white);
     return
   }
   if(i.kind==='table'||i.kind==='desk'){
     legs(.67*s);box(0,0,h0+.67*s,w,d,.076*s,birch);
     const h=h0+.746*s;
     if(i.kind==='desk'){
       box(0,-d*.18,h,w*.21,d*.235,.027*s,metal);
       box(0,-d*.215,h+.02*s,w*.046,.043*s,.224*s,metal);
       box(0,-d*.224,h+.123*s,w*.49,.044*s,.344*s,'#334146');
       box(0,-d*.224+.023*s,h+.146*s,w*.454,.006*s,.297*s,'#8ab5b0');
       box(0,.21*d,h,w*.34,d*.19,.024*s,metal);
       box(w*.37,.152*d,h,w*.12,d*.356,.033*s,'#c56239',-.115);
       box(w*.37,.152*d,h+.026*s,w*.105,d*.326,.018*s,white,-.115)
     }else{
       box(0,0,h,w*.18,d,.005,linen);
       let n=clamp(Math.round(w/.66),1,5);
       for(let k of [-1,1])for(let j=0;j<n;j++){
         const x=((j+.5)/n-.5)*w,rd=.137*Math.min(1,d/.72,w/n/.5);
         pot(x,k*d*.257,h+.005,rd,.019,white);
         pot(x,k*d*.257,h+.024,.63*rd,.008,'#ebd5b2')
       }
       pot(0,0,h+.01,t*.082,.113*s,accent);orb(0,0,h+.17*s,t*.095,t*.095,.093*s,'#8caa66')
     }
     return
   }
   if(i.kind==='stove'){
     box(0,0,h0,w,d,.82*s,'#b98a5b');
     box(0,0,h0+.815*s,w,d,.073*s,linen);
     box(0,0,h0+.888*s,w*.932,d*.852,.030*s,'#28413c');
     for(let j of [-1,1]){let r=Math.min(w*.167,d*.286);pot(j*w*.222,0,h0+.918*s,r,.014,'#77847d');pot(j*w*.222,0,h0+.932*s,r*.857,.012,'#2d3737')}
     return
   }
   if(i.kind==='hill'){
     const h=Number(i.hMeters||i.height)||.35*Math.max(w,d);
     for(let q=0;q<6;q++){
       const r=.49-q*.053;
       orb(q*t*.015,0,h*(q/7+.02),w*r,d*r,h*.25,['#779b7c','#537f65','#699575','#7da17b','#76986c','#9db381'][q])
     }
     return
   }
   if(i.kind==='building'){
     let h=Number(i.hMeters||i.height||i.heightM)||Math.max(1,Number(i.floors)||3)*full;
     let levels=clamp(Math.round(h/full),1,64),dz=h/levels;
     box(0,0,h0,w*.975,d*.975,h*.99,'#dbc7aa');
     for(let j=0;j<levels;j++){
       box(0,0,j*dz,w,d,dz*.092,'#817c6f');
       for(let k of [-1,1]){
         box(0,d*.49*k,j*dz+.32*dz,w*.807,d*.007,dz*.438,'#6d8d93');
         box(w*.49*k,0,j*dz+.32*dz,w*.007,d*.764,dz*.438,'#6d8d93')
       }
     }
     box(0,0,h-dz*.08,w,d,dz*.08,'#657a79');
     box(0,0,h-dz*.01,w*.91,d*.92,dz*.011,'#b8b29e');
     return
   }
   if(/柜|台面|操作台|备菜台/.test(i.label||'')){
      let counter=/操作台|台面|备菜台/.test(i.label||''),closet=/衣柜/.test(i.label||'');
      let high=Number(i.hMeters||i.height)||(closet?Math.min(wallH+.3,2.26):counter?.87:.96);
      if(w<d){basis(ox,oz,Math.atan2(sa,ca)-Math.PI/2);[w,d]=[d,w]}
      box(0,0,.016,w*.983,d*.938,high-.05,walnut);
      let N=clamp(Math.round(w/.52),1,12);
      for(let j=0;j<N;j++){
        let x=w*((j+.5)/N-.5);
        for(let sign of [-1,1]){
           box(x,sign*d*.481,.07,w/N*.976,d*.038,high-.101,j%2?'#be8c5e':'#cb9e73');
           box(x-w/N*.327,sign*(d*.50+.009),high*.59,.019,.023,high*.17,'#775131')
        }
      }
      box(0,0,high-.041,w,d,.05,counter?'#f0dfc6':'#b78756');
      return
   }
   let objH=Number(i.hMeters||i.height)||.66*s;
   box(0,0,h0,w,d,objH*.94,'#bfa783');box(0,0,h0+objH*.94,w,d,.06*objH,'#d7c29c')
 }


 function strip(i,holes){
   let {kind:k,L,t}=i;
   basis(i.x,i.z,i.a);
   if(k==='wall'){
     let gaps=[],startCap=true,endCap=true;
     const wh=Math.min(wallH,Number(i.build7?.top||i.height||i.hMeters)||wallH);
     for(let h of holes){
       if(Math.abs(h.cs*i.sn-h.sn*i.cs)>.15)continue;
       let dx=h.x-i.x,dz=h.z-i.z;
       if(Math.abs(dx*i.sn-dz*i.cs)>Math.max(t*.86,h.t*.72,.047))continue;
       let q=dx*i.cs+dz*i.sn,r=q+h.L*(h.cs*i.cs+h.sn*i.sn);
       if(Math.abs(Math.max(q,r))<.008)startCap=false;
       if(Math.abs(Math.min(q,r)-L)<.008)endCap=false;
       let a=clamp(Math.min(q,r),0,L),b=clamp(Math.max(q,r),0,L);
       if(b-a<.01)continue;
       h.t=Math.max(h.t,t);gaps.push([a,b])
     }
     function piece(a,b){
       if(b-a<.001)return;
       if(a===0&&startCap)a-=t*.5;if(b===L&&endCap)b+=t*.5;
       let x=(a+b)/2,l=b-a;
       if(/矮栏|栏杆/.test(i.label||'')){
         const nr=clamp(Math.ceil(l/1.1),1,14);
         box(x,0,0,l,t,.12,'#a6aea4');
         box(x,0,.12,l,t*.41,wh-.16,'#afc9c4');
         for(let n=0;n<=nr;n++)box(a+l*n/nr,0,.12,t,t,wh-.12,'#4e6864');
         box(x,0,wh-.05,l,t*1.15,.05,'#3b5552');
         return
       }
       box(x,0,.0,l,t,wh-.018,'#ded2bc');
       box(x,0,wh-.018,l,t,.018,cut?'#53635d':'#a29e91');
       if(!busy)box(x,0,.01,l,t+.009,.076,'#9c8c7d')
     }
     gaps.sort((a,b)=>a[0]-b[0]);let p=0;
     for(let q of gaps){piece(p,q[0]);p=Math.max(p,q[1])}
     piece(p,L);return
   }
   if(k==='road'||k==='water'){
     if(k==='water')for(const end of [0,L])pot(end,0,.012,t/2,.01,'#74b5bb');
     box(L/2,0,.014,L,t,.009,k==='road'?'#989789':'#74b5bb');
     if(k==='road'){
       let N=clamp(Math.ceil(L/2.4),1,120);
       for(let j=0;j<N;j++)box((j+.5)*L/N,0,.023,L*.52/N,t*.029,.005,'#fff4c5')
     }
     for(let j of [-1,1])box(L/2,j*t*.466,.023,L,t*.018,.005,k==='road'?white:'#b7deda');
     return
   }
   if(k==='beam'){let h=Math.min(.32,full*.138);box(L/2,0,full-h,L,t,h,'#99593b');return}
   if(k==='screen'){
     let h=Math.min(1.8,wallH);box(L/2,0,.052,L,t*.54,h-.052,'#e4c89e');
     let N=clamp(Math.ceil(L/.142),2,22);
     for(let j=0;j<=N;j++)box(j*L/N,0,0,.029,t,h,walnut);
     box(L/2,0,h-.048,L,t,.048,wood);return
   }
   if(k==='mirror'){
     let h=Math.min(wallH*1.17,1.86);
     box(L/2,0,.19,L,t,h-.19,walnut);
     for(let j of [-1,1])box(L/2,t*.5*j,.241,L*.924,.015,h-.29,'#91bab9');
     return
   }
   let win=k==='window',bottom=win?(i.build7?.sill??par7.sill):0;
   let sill=Math.min(wallH,bottom),doorH=Math.min(wallH,i.build7?.top??(win?par7.head:par7.door));
   if(sill)box(L/2,0,0,L,t,sill,'#dacdb8');
   if(doorH-sill<.06)return;
   let c=win?ink:k==='entry'?'#9f4627':wood;
   let r=Math.min(L*.1,.049);
   for(let j of [0,1])box(j?L-r*.5:r*.5,0,sill,r,t+.028,doorH-sill,c);
   box(L/2,0,sill,L,t+.048,win?.047:.028,c);
   if(doorH<wallH){box(L/2,0,doorH,L,t,wallH-doorH,'#dacdb8');box(L/2,0,doorH-.052,L,t+.024,.052,c)}
   if(win){
    box(L/2,0,sill+.04,L-r*2,.02,doorH-sill-.04,'#b0d4d4');
    let N=clamp(Math.ceil(L/.895),2,12);
    for(let j=1;j<N;j++)box(L*j/N,0,sill,.029,.06,doorH-sill,c);
    box(L/2,0,doorH-.046,L,.076,.046,c)
   }else if(k==='entry')box(L/2,0,.028,L*.71,t+.035,.007,'#d69654')
 }
 let north=null,middle=v(0,0),edge=v(10,10,3),radius=14,origin,ppm,loaded=false;
 function draw(state){
   if(dead||!state)return;
   while(model.children.length){let m=model.children[0];model.remove(m);m.geometry.dispose()}
   activeKey=state.selected?.id??state.selected;spot=null;
   let items=(state.items||[]).filter(i=>i&&i.visible!==false&&!i.off);
   busy=items.length>145;cut=state.cut!==false;
   full=clamp(+state.floorHeight||2.9,1.3,100);par7=typeof settings7==='function'?settings7(state):{section:1.135,slab:.16,head:2.25,sill:.72,door:2.13};wallH=cut?Math.min(full,par7.section):full;
   north=Number.isFinite(state.north)?state.north:null;
   let bx=state.width||900,bz=state.height||900;
   ppm=state.ppm>0?+state.ppm:Math.max(bx,bz)/(items.some(i=>i.kind==='building')?82:14);
   origin={x:bx/2,y:bz/2};const X=x=>(x-origin.x)/ppm,Z=z=>(z-origin.y)/ppm;
   let boundary=(state.boundary||[]).map(p=>({x:X(p.x??p[0]),z:Z(p.y??p[1])})).filter(o=>isFinite(o.x+o.z));
   model.name=state.ppm>0?'图纸空间模型':'图纸空间模型 · 比例未标';
   model.userData={originPx:[origin.x,origin.y],pixelsPerMetre:state.ppm>0?ppm:null,estimatedScale:!(state.ppm>0),displayPPM:ppm,northCW:north,cut,floorHeight:full,profile:par7,axes:'X = plan right, Z = plan down, Y = up'};
   const site=items.some(i=>['building','road','hill','water'].includes(i.kind));
   if(site)batch({kind:'ground'},'总平面示意地表',()=>box(0,0,-.54,bx/ppm,bz/ppm,.524,'#c7d5b8'));
   if(boundary.length>=3)batch({kind:'ground'},'户界与地板',()=>planeShape(boundary,par7.slab,'#f4e5cd'));
   else if(!items.length||!items.some(i=>i.x1!=null&&i.x2!=null||i.w>0&&i.h>0))batch({kind:'ground'},'未标注范围',()=>box(0,0,-.124,bx/ppm,bz/ppm,.124,'#e4dcc6'));
   let rects=[],lines=[];
   for(let i of items){
     if(i.x1!=null&&i.x2!=null){
       let x=X(i.x1),z=Z(i.y1),u=X(i.x2)-x,v=Z(i.y2)-z,L=Math.hypot(u,v);
       if(!(L>.001&&isFinite(L)))continue;
       let t=(i.t>0?i.t/ppm:({water:2,road:4,beam:.26,screen:.075,mirror:.045})[i.kind]||.127);
       lines.push({...i,x,z,L,t,cs:u/L,sn:v/L,a:Math.atan2(v,u)})
     }else if(isFinite(+i.x+ +i.y+ +i.w+ +i.h)&&+i.w>0&&+i.h>0)rects.push(i)
   }
   let holes=lines.filter(i=>['window','door','entry'].includes(i.kind));
   for(let i of [...lines.filter(q=>!holes.includes(q)),...holes])batch(i,names[i.kind],()=>strip(i,holes));
   for(let i of rects){
     let a=i.poly?0:Math.round((+i.rot||0)/90),w=i.w/ppm,d=i.h/ppm;
     batch(i,i.kind==='room'?boxNames[i.use]||'房间':names[i.kind]||'物件',()=>{
       basis(X(+i.x+i.w/2),Z(+i.y+i.h/2),a*Math.PI/2);
       if(a%2)rectItem(i,d,w);else rectItem(i,w,d)
     })
   }
   let bb=new T.Box3().setFromObject(model);if(bb.isEmpty())bb.set(v(-1,-1,0),v(1,1,2));
   bb.getCenter(middle);bb.getSize(edge);radius=Math.max(.5,edge.length());
   sun.position.copy(middle).add(v(-radius,1.14*radius,1.96*radius));sun.target.position.copy(middle);
   Object.assign(sun.shadow.camera,{left:-radius*.68,right:radius*.68,bottom:-radius*.68,top:radius*.68,near:.05,far:radius*5});
   sun.shadow.normalBias=radius*.00055;sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
   plane.position.set(middle.x,bb.min.y-.006,middle.z);plane.scale.setScalar(radius*6);
   if(!loaded){loaded=true;reset()}else resize()
 }
 let az=-31,el=52,zoom=1,pan=v(0,0);
 const pointer=new Map();
 function render(){
   if(dead||!W||!H)return;
   let a=az*rad,b=el*rad,c=Math.cos(a),s=Math.sin(a),co=Math.cos(b),si=Math.sin(b);
   const sw=edge.x*Math.abs(c)+edge.z*Math.abs(s),sh=(edge.x*Math.abs(s)+edge.z*Math.abs(c))*si+edge.y*co;
   let w=Math.max(sw,sh*W/H,.25)*1.16/zoom,h=w*H/W;
   perPx=w/W;Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2,near:radius*.01,far:radius*12});
   let target=middle.clone().add(pan);
   cam.position.copy(target).add(v(s*co,c*co,si).multiplyScalar(radius*4));cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   renderer.render(scene,cam);
   tag.hidden=!spot;if(spot){
     let q=spot.p.clone().project(cam);tag.textContent=spot.name;
     tag.style.left=clamp((1+q.x)*W*.5,52,Math.max(53,W-52))+'px';tag.style.top=clamp((1-q.y)*H*.5-10,40,H-15)+'px';
     tag.hidden=Math.abs(q.x)>1||Math.abs(q.y)>1
   }
   const n=(az+(north||0))*rad,angle=Math.atan2(Math.sin(n),Math.cos(n)*si)/rad;
   let k=W<520?52:64;
   compass.innerHTML=`<svg viewBox="-50 -50 100 100" width="${k}" height="${k}"><circle r="46" fill="#fffefaec" stroke="#bacabd"/><circle r="39" fill="none" stroke="#81998f" stroke-width="4" stroke-dasharray="1 5.12"/><g transform="rotate(${angle})"><path d="M0 -20L-7 4 0 1 7 4Z" fill="#a74227"/><path d="M0 20L-7 -4 0 -1 7 -4Z" fill="#166250"/><text transform="translate(0 -28) rotate(${-angle})" y="5" fill="#8c351f" font-size="13" font-weight="bold" text-anchor="middle">${north===null?'图上':'北'}</text></g></svg>`;
   note.textContent=[model.userData.estimatedScale?'比例待标':'',north===null?'北向待定':'',W>610?'拖动旋转 · 右键平移 · 滚轮缩放':W>340?'双指缩放':''].filter(Boolean).join('　');note.hidden=!note.textContent;
 }
 function resize(){if(dead)return;let x=container.clientWidth,y=container.clientHeight;if(!x||!y)return;if(W!==x||H!==y){W=x;H=y;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(x,y,false)}render()}
 function reset(){az=-31;el=52;zoom=1;pan.set(0,0,0);resize()}
 function queue(){if(!frameId)frameId=requestAnimationFrame(()=>{frameId=0;render()})}
 function move(dx,dy){pan.add(v(-dx,0,0).applyQuaternion(cam.quaternion).multiplyScalar(perPx));pan.add(v(0,0,dy).applyQuaternion(cam.quaternion).multiplyScalar(perPx))}
 function centroid(){let [a,b]=pointer.values();return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[a[0],a[1],0]}
 let down;
 canvas.onpointerdown=e=>{canvas.focus({preventScroll:true});canvas.style.cursor='grabbing';canvas.setPointerCapture(e.pointerId);pointer.set(e.pointerId,[e.clientX,e.clientY]);down=pointer.size===1&&e.button===0?[e.clientX,e.clientY]:null};
 canvas.onpointermove=e=>{
   if(!pointer.has(e.pointerId))return;
   const [x,y,g]=centroid();pointer.set(e.pointerId,[e.clientX,e.clientY]);let [u,t,l]=centroid(),dx=u-x,dy=t-y;
   if(down&&Math.hypot(u-down[0],t-down[1])>4)down=null;
   if(g||e.shiftKey||(e.buttons&6)){if(g)zoom=clamp(zoom*l/g,.35,18);move(dx,dy)}
   else{az=(az-dx*.36)%360;el=clamp(el+dy*.29,4,89.97)}
   queue()
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(down&&e.type==='pointerup'&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<=4){
     let r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
     let hit=ray.intersectObjects(model.children,false).find(q=>q.object.userData.id!=null);
     if(hit)container.dispatchEvent(new CustomEvent('planpick',{detail:{id:hit.object.userData.id},bubbles:true}))
   }
   down=null;pointer.delete(e.pointerId);if(!pointer.size)canvas.style.cursor='grab'
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-clamp(e.deltaY,-160,160)*.00192),.35,18);queue()};
 canvas.onkeydown=e=>{
   if(e.key==='0')return reset();
   if(e.key==='ArrowLeft')az-=13;else if(e.key==='ArrowRight')az+=13;
   else if(e.key==='ArrowUp')el=clamp(el+9,4,89.97);else if(e.key==='ArrowDown')el=clamp(el-9,4,89.97);
   else if(e.key==='+'||e.key==='=')zoom=clamp(zoom*1.2,.35,18);else if(e.key==='-')zoom=clamp(zoom/1.2,.35,18);else return;
   e.preventDefault();e.stopPropagation();queue()
 };
 const observer=new ResizeObserver(resize);observer.observe(container);
 function dispose(){dead=true;observer.disconnect();cancelAnimationFrame(frameId);model.children.forEach(c=>c.geometry.dispose());plane.geometry.dispose();plane.material.dispose();mat.dispose();renderer.dispose?.();sun.shadow.dispose?.();[canvas,tag,compass,note].forEach(n=>n.remove());if(restored)container.style.position=''}

function glb(){
 const views=[],accessors=[],nodes=[],meshes=[],chunks=[];
 let len=0;
 function attribute(v,isPos=false){
 let a=v.array; const f=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
 const ac={bufferView:views.length,componentType:5126,count:v.count,type:'VEC3'};
 if(isPos){const b=new T.Box3().setFromBufferAttribute(v);ac.max=b.max.toArray();ac.min=b.min.toArray()}
 views.push({buffer:0,byteOffset:len,byteLength:f.length,target:34962});len+=f.length; chunks.push(f);return accessors.push(ac)-1}
 for(const obj of model.children){
 if(!obj.visible)continue;const a=obj.geometry.attributes;
 nodes.push({name:obj.name,extras:obj.userData,mesh:meshes.length});
 meshes.push({name:obj.name,primitives:[{mode:4,material:0,attributes:{POSITION:attribute(a.position,true),NORMAL:attribute(a.normal),COLOR_0:attribute(obj.userData.highlight?new T.BufferAttribute(obj.userData.unlit,3):a.color)}}]})
 }
 const json={asset:{version:'2.0',generator:'建筑风水 · 图纸建模'},scene:0,scenes:[{name:model.name,extras:model.userData,nodes:nodes.map((_,i)=>i)}],nodes,meshes,accessors,bufferViews:views,buffers:[{byteLength:len}],materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.94}}]};
 let raw=new TextEncoder().encode(JSON.stringify(json)),t=(raw.byteLength+3)&~3;
 let b=new Uint8Array(t);b.fill(32);b.set(raw);
 return new Blob([new Uint32Array([0x46546c67,2,28+t+len,t,0x4e4f534a]),b,new Uint32Array([len,0x004e4942]),...chunks],{type:'model/gltf-binary'})
}

return {draw,resize,reset,glb,dispose,pose(a,b){az=a;el=b;zoom=1;pan.set(0,0,0);resize();queue()}};};})();
