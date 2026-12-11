"""Overlay clear vector photo numbers on the approved PDF, preserving its artwork.

Run with the pinned, unmodified publication PDF as the sole positional argument.
Requires reportlab, pypdf, Pillow and pdftoppm; creates versioned online previews.
"""
import hashlib, io, json, shutil, subprocess, sys
from pathlib import Path
import reportlab
from reportlab.pdfgen import canvas
from reportlab.pdfbase.pdfmetrics import stringWidth, registerFont
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader, PdfWriter

ROOT=Path(__file__).resolve().parent.parent
SOURCE_SHA='2fa4a64be57e789ff5bd64a01932fc83682563021cdbb34d747fd6ef73e07695'
VERSION='20261211-photo-numbers'
FONT='MenuPhotoNumber'
registerFont(TTFont(FONT,str(Path(reportlab.__file__).parent/'fonts/VeraBd.ttf')))
source=Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(source).hexdigest()==SOURCE_SHA, 'Use the original approved serving-dish PDF, without prior number overlays.'
plans=json.loads(subprocess.check_output(['node','scripts/menu-photo-badges.mjs'],cwd=ROOT))
original=PdfReader(io.BytesIO(source));assert len(original.pages)==15
writer=PdfWriter();count=0
for index,page in enumerate(original.pages):
    plan=next((p for p in plans if p['page']==index+1),None)
    if plan and plan['badges']:
        W,H=float(page.mediabox.width),float(page.mediabox.height)
        scale=min(W/1600,H/2500);stream=io.BytesIO();c=canvas.Canvas(stream,pagesize=(W,H))
        for badge in plan['badges']:
            x=(W-1600*scale)/2+badge['x']*scale;y=(H+2500*scale)/2-badge['y']*scale
            c.setFillColorRGB(1,244/255,217/255);c.setStrokeColorRGB(43/255,36/255,26/255);c.setLineWidth(3*scale)
            c.circle(x,y,44*scale,fill=1,stroke=1)
            label=badge['number'];size=min(56,56*72/max(1,stringWidth(label,FONT,56)))*scale
            c.setFont(FONT,size);c.setFillColorRGB(23/255,19/255,14/255);c.drawCentredString(x,y-size*.26,label)
            count+=1
        c.showPage();c.save();page.merge_page(PdfReader(stream).pages[0])
    writer.add_page(page)
writer.add_metadata({'/Title':'Myeong Ga - Menu Book','/Author':'Myeong Ga'})
out=ROOT/'dist/downloads/Myeongga_Menu_15Pages.pdf';writer.write(out)
updated=PdfReader(out);original=PdfReader(io.BytesIO(source))
for index in [0,1,14]:
    assert updated.pages[index].get_contents().get_data()==original.pages[index].get_contents().get_data()
for index in range(15):
    old=original.pages[index]['/Resources'].get('/XObject',{});new=updated.pages[index]['/Resources'].get('/XObject',{})
    for key in old: assert old[key].get_object().get_data()==new[key].get_object().get_data(), 'Artwork image bytes changed'
assert out.stat().st_size<25*1024*1024
manifest_path=ROOT/'dist/menu-book-release.json';manifest=json.loads(manifest_path.read_text());old_prefix=manifest['previewPrefix']
dest=ROOT/'dist/assets'/('menu-book-'+VERSION);dest.mkdir(exist_ok=True)
for index in [1,2,15]:shutil.copyfile(ROOT/('dist'+old_prefix+f'{index:02}.jpg'),dest/f'page-{index:02}.jpg')
subprocess.run(['pdftoppm','-f','3','-l','14','-r','160','-jpeg','-jpegopt','quality=92',str(out),str(dest/'page')],check=True)
manifest.update(version=VERSION,previewPrefix='/assets/menu-book-'+VERSION+'/page-',pdfSha256=hashlib.sha256(out.read_bytes()).hexdigest(),bytes=out.stat().st_size,
    photoNumberBadges={'count':count,'sourcePdfSha256':SOURCE_SHA,'diameterArtworkPx':88,'font':'Bitstream Vera Sans Bold (embedded)','maxFontArtworkPx':56,'background':'#fff4d9','text':'#17130e'})
manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
config_path=ROOT/'dist/menu-book-config.json';config=json.loads(config_path.read_text())
for page in config['pages']:
    if page.get('image_url','').startswith(old_prefix):page['image_url']=page['image_url'].replace(old_prefix,manifest['previewPrefix'])
config_path.write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'badges':count,'pdfBytes':out.stat().st_size,'pdfSha256':manifest['pdfSha256'],'previews':str(dest)}))
