'use strict';
// Preserve bookmarked URLs, but resolve each one to a distinct surveyed district.
const hkIds={4:'hk/4485543032T20050430',7:'hk/1869234380T20050430',15:'hk/2269519601T20050902',16:'hk/3447515691T20050430'};
const hkDataLink='https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/MapServer/0';
const hkCredits='© 香港特别行政区政府 地政总署 / DATA.GOV.HK';
const hkSource=n=>!!window.HK_BUILDINGS?.[n];
function surveyCredit(n){
 if(n===11)return `<a href="https://data.gov.tw/dataset/35430" target="_blank" rel="noopener">${PRECISE_DEM[n].attribution} ↗</a> · <a href="https://data.gov.tw/license" target="_blank" rel="noopener">许可</a> · <a href="https://github.com/alpha-rudy/taiwan-contour#copyright-and-distribution" target="_blank" rel="noopener">归档</a>`;
 return hkSource(n)?`<a href="研习台/map/DTM.md" target="_blank" rel="noopener">${hkCredits} · 5 m ↗</a>`:terrainCredit
}
function surveyFocus(n,structures){
 return structures.find(o=>o.row.id===SURVEY[n]?.id)||structures.find(o=>o.row.name)||structures[0]
}
function northBearing(a,b){
 const dy=b[0]-a[0],dx=(b[1]-a[1])*Math.cos(a[0]*Math.PI/180);
 return Math.round((Math.atan2(dx,dy)*180/Math.PI+360)%360*10)/10
}
function installSurvey(){
 DEM8[11]=PRECISE_DEM[11];
 for(const [key,n] of Object.entries(refs8)){
  const obj=HOUSING[n],q=records.find(x=>x.id===key);
  const {name,location,desc,site,survey,notes}=obj;
  Object.assign(q,{name,desc,keys:location+' '+name+' '+survey.target+' 香港 住宅小区 住区规划',pic:'estate'+n});
  sites[n]=site;SURVEY[n]=survey;FUSION_TEXT.sites[n]=notes;
  const [a,b]=site.points;
  terrainNotes[key]={point:1,bearing:northBearing(a.at,b.at),label:name+' · '+a.title+'至'+b.title,hint:b.body};
 }
 MEASURED['hk/4480643003T20080506']=MEASURED['way/1213533374']; // East Gate, same plan centre
 for(const [i,rows] of Object.entries(HK_BUILDINGS)){
  const n=+i,s=SURVEY[n];
  if(hkIds[n]){
   if(s?.id&&MEASURED[s.id])MEASURED[hkIds[n]]=MEASURED[s.id];
   s.id=hkIds[n]
  }
  FOOTPRINTS[n]=rows;EXTRA_FOOTPRINTS[n]=[];DEM8[n]=PRECISE_DEM[n];
 }
}
installSurvey();
// Decimate the software overview only. Cross-sections and exports retain the source grid.
function overviewGrid(grid,limit){
 const {d,sample}=grid;
 if(d.w<=limit&&d.h<=limit)return grid;
 const w=Math.min(limit,d.w),h=Math.min(limit,d.h),z=new Float32Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)z[j*w+i]=sample(d.size*(i/(w-1)-.5),d.size*(j/(h-1)-.5));
 return {...grid,d:{...d,w,h,z}}
}
