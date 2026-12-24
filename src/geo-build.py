from pathlib import Path
import json,shutil
w=Path(__file__).parent
root=w.parent/'build'
root.mkdir(exist_ok=True)
rd=lambda name:(w/name).read_text('utf8')
def write(name,data):(w/name).write_text(data,'utf8')
room=json.loads(rd('geo1202.json'))
room['sample']='room'
for a in room['items']:
 if a['id']=='s43':a['label']='主卧床'
 if a['kind']=='entry':a['x1']=a['x2']=109
site=json.loads(rd('geo-site.json'))
site['sample']='site'
a=site['items']
a[0]['t']=64
a[3]['x']=651
a[1]['x2']=186
a[1]['y2']=740
a.append(dict(a[1],id='s9',x1=186,y1=740,x2=320,y2=1200,label='西渠下段'))
three='/*'+rd('LICENSE')+'*/\n!'+rd('three.min.js').split(',\n',1)[1]
src='const roomSample='+json.dumps(room,ensure_ascii=False)+',siteSample='+json.dumps(site,ensure_ascii=False)+';\n'
import base64
src+='const realImages='+rd('geo-fixtures.json')+';\n'
src+='const labData='+rd('geo-real.json')+';\n'
src+="const examplePNG='"+base64.b64encode((w/'geo1202.png').read_bytes()).decode('ascii')+"';\n"
src+="const useModel="+rd('geo-usage.json')+";\n"
src+="const portModel="+rd('geo-ports.json')+";\n"
src+="const segWeights="+rd('geo-seg.json')+";\n"
if (w/'v4/openings.js').exists():src+=rd('v4/openings.js')+'\n;\n'
for m in ['furniture','ports','usage','arc','beds','vision','repair','detect','text','3d','rules','outline','teach','app','canvas','outdoor','exports','crop','io','lab','space','hull','opt','tools','studio','archive','poly','cn','paper','learn','feedback','han','dims','wall6','signs','faces','evidence','annotate','build7','wall7','ocr7','red7','sign7','device7','options7','design7','demo8','axis8','rebuild8','view8','interact']:
 file='geo-'+m+'.js'
 src+=rd(file)+'\n;\n'
write('geo-combined.js',src)
html=rd('geo.html').replace('__CSS__',rd('geo.css')+rd('geo-studio.css')+rd('geo-feedback.css')+rd('geo-annotate.css')+rd('geo-design7.css')+rd('geo-view8.css'))
for k,data in [('THREE',three),('IMPORT',rd('geo-import.js')),('CODE',src)]:
 html=html.replace('__'+k+'__',data.replace('</script>','<\\/script>'))
(root/'建筑风水-图纸分析工作台.html').write_text(html,encoding='utf8')
shutil.copyfile(w/'geo1202.png',root/'1202室-识图测试.png')
print(len(html))
