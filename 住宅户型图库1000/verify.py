"""Verify the published subset without installing dependencies.
python verify.py [C:/path/to/cubicasa5k.zip]
"""
from pathlib import Path
import csv,json,sys,zipfile,hashlib,struct
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parent
rows=json.loads((root/'index.json').read_text(encoding='utf8'))
with (root/'index.csv').open(encoding='utf-8-sig',newline='') as f: ids=[r['id'] for r in csv.DictReader(f)]
assert len(rows)==len(set(ids))==1000 and ids==[r['id'] for r in rows]
archive=zipfile.ZipFile(sys.argv[1]) if len(sys.argv)>1 else None
for field in ['sha256','scaledSha256','svgSha256','source']:assert len({r[field] for r in rows})==len(rows)
count=nbytes=0
for r in rows:
 for key,check in [('image','sha256'),('scaled','scaledSha256'),('svg','svgSha256')]:
  p=root/r[key]
  data=p.read_bytes()
  assert hashlib.sha256(data).hexdigest()==r[check],r[key]
  if archive:assert data==archive.read(r['source']+p.name),r['source']
  count+=1
  nbytes+=len(data)
  if key=='svg':
   doc=ET.fromstring(data)
   tags=[e.get('class','').split(' ')[0] for e in doc.iter()]
   for cls,name in [('Wall','walls'),('Space','rooms'),('Door','doors'),('Window','windows')]:
    assert tags.count(cls)==r[name],(r['id'],cls)
  else:
   assert data[:8]==b'\x89PNG\r\n\x1a\n'
   w,h=struct.unpack('>II',data[16:24])
   assert (w,h)==((r['width'],r['height']) if key=='image' else (r['scaledWidth'],r['scaledHeight']))
if archive:archive.close()
print(f'OK · {len(rows)} plans · {count} source files · {nbytes} bytes')
