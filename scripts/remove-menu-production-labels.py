"""Remove only production-label text operators; keep images and other drawing commands."""
import json,re,subprocess,xml.etree.ElementTree as ET
from pathlib import Path
from pypdf import PdfReader,PdfWriter
from pypdf.generic import ContentStream,NameObject

root=Path(__file__).resolve().parent.parent
out=root/'design/menu-label-cleanup-20261222';out.mkdir(parents=True,exist_ok=True)
source=root/'output/menu-label-source.pdf'
source.write_bytes(subprocess.check_output(['git','show','9b96594:dist/downloads/Myeongga_Menu_15Pages.pdf'],cwd=root))
poppler='/Users/kimhwan/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/poppler/poppler/bin/pdftotext'
bbox=out/'source-bbox.html';subprocess.run([poppler,'-bbox-layout',str(source),str(bbox)],check=True)
ns={'x':'http://www.w3.org/1999/xhtml'};pages=ET.parse(bbox).getroot().findall('.//x:page',ns)
pattern=re.compile(r'연출\s*(?:이미지|사진)|AI\s*보정|불판\s*보정|사진\s*기반|실제\s*메뉴\s*사진|기존\s*메뉴\s*이미지|추가\s*메뉴\s*샘플|ADDITIONAL MENU SAMPLE|Unlabelled still life|ภาพจัดฉากไม่มีฉลาก',re.I)
plan=[]
for n,page in enumerate(pages,1):
 for line in page.findall('.//x:line',ns):
  text=' '.join(w.text or '' for w in line.findall('x:word',ns))
  if pattern.search(text):plan.append({'page':n,'text':text,'box':{k:float(line.attrib[k]) for k in ['xMin','yMin','xMax','yMax']},'brandFooter':'ADDITIONAL MENU SAMPLE' in text})
reader=PdfReader(source);writer=PdfWriter();changed=[]
for n,page in enumerate(reader.pages,1):
 targets=[x for x in plan if x['page']==n]
 if targets:
  contents=page.get_contents();ops=contents.operations;index=[-1];selected=set();H=float(page.mediabox.height)
  def before(op,args,cm,tm):
   index[0]+=1
   if op not in [b'Tj',b'TJ',b"'",b'"']:return
   x=tm[4]*cm[0]+tm[5]*cm[2]+cm[4];y=H-(tm[4]*cm[1]+tm[5]*cm[3]+cm[5])
   if any(t['box']['xMin']-1.5<=x<=t['box']['xMax']+1.5 and t['box']['yMin']-1.5<=y<=t['box']['yMax']+1.5 for t in targets):selected.add(index[0])
  page.extract_text(visitor_operand_before=before)
  assert index[0]+1==len(ops),(n,'Nested operation indices require review',index[0],len(ops))
  assert selected,(n,'No label operators selected')
  for i in selected:assert ops[i][1] in [b'Tj',b'TJ',b"'",b'"']
  contents.operations=[entry for i,entry in enumerate(ops) if i not in selected]
  page[NameObject('/Contents')]=contents
  changed.append({'page':n,'removedTextOperators':len(selected),'labels':targets})
 writer.add_page(page)
writer.add_metadata({k:str(v) for k,v in (reader.metadata or {}).items() if v is not None})
with (out/'vector-labels-removed.pdf').open('wb') as f:writer.write(f)
after=PdfReader(out/'vector-labels-removed.pdf')
assert len(after.pages)==26
remaining='\n'.join(p.extract_text() for p in after.pages)
assert not pattern.search(remaining),'Production-label text remains'
(out/'removal-plan.json').write_text(json.dumps({'sourceCommit':'9b96594','changes':changed,'bakedArtworkFooterPage':10},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'vectorPages':[x['page'] for x in changed],'labels':len(plan),'removedOperators':sum(x['removedTextOperators'] for x in changed)}))
