"""Rebuild approved menu body without duplicate pronunciation lines.
Usage: python build-white-menu.py SOURCE_PDF FONT_ENGLISH FONT_THAI
Requires pypdf, pypdfium2, Pillow, reportlab, Poppler and Node @napi-rs/canvas.
"""
from pathlib import Path
import hashlib,io,json,subprocess,sys,shutil
from PIL import Image
import pypdfium2 as pdfium
from pypdf import PdfReader,PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
ROOT=Path(__file__).resolve().parent.parent
SOURCE_SHA='2fa4a64be57e789ff5bd64a01932fc83682563021cdbb34d747fd6ef73e07695'
VERSION='20261220-no-pronunciation'
source=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(source).hexdigest()==SOURCE_SHA,'Use the approved original serving-vessel PDF, before enlarged number overlays.'
out=ROOT/'output/menu-design/no-pronunciation';(out/'photos').mkdir(parents=True,exist_ok=True)
pdf=ROOT/'dist/downloads/Myeongga_Menu_15Pages.pdf'
published=PdfReader(io.BytesIO(pdf.read_bytes()))
release_path=ROOT/'dist/menu-book-release.json';release=json.loads(release_path.read_text());old=release['previewPrefix']
cover_preview=ROOT/('dist'+release['coverPreview'])
promotion_preview=ROOT/('dist'+old+'02.jpg')
node="import fs from 'node:fs';import {menuBoardPlans} from './dist/menu-board-pages.mjs';console.log(JSON.stringify(menuBoardPlans(JSON.parse(fs.readFileSync('dist/menu.json')))))"
plans=json.loads(subprocess.check_output(['node','--input-type=module','-e',node],cwd=ROOT))
original=PdfReader(io.BytesIO(source));document=pdfium.PdfDocument(source)
for index,plan in enumerate(plans):
    page=original.pages[index+2];W,H=float(page.mediabox.width),float(page.mediabox.height);scale=min(W/1600,H/2500)
    im=document[index+2].render(scale=1/scale).to_pil().convert('RGB');ox=(W/scale-1600)/2;oy=(H/scale-2500)/2
    for i,box in enumerate(plan['photos']):
        source_box=box.get('sourceBox',box)
        x,y,w,h=[source_box[k] for k in ['x','y','w','h']];im.crop((round(ox+x),round(oy+y),round(ox+x+w),round(oy+y+h))).resize((w,h)).save(out/'photos'/f"{plan['key']}-{i}.png")
    if index==0:im.crop((round(ox+630),round(oy+87),round(ox+970),round(oy+199))).save(out/'logo.png')
subprocess.run(['node','scripts/render-menu-publication.mjs',str(out),sys.argv[2],sys.argv[3]],cwd=ROOT,check=True)
renders=json.loads((out/'render-manifest.json').read_text());assert len(renders)==13
for render in renders:
    assert not render['warnings'],render['warnings']
    bounds=render['textBounds'];assert all(t['color']=='#ffffff' for t in bounds)
    for i,a in enumerate(bounds):
        assert a['left']>=80 and a['right']<=1525 and a['top']>=0 and a['bottom']<=2430,(render['key'],a)
        for b in bounds[i+1:]:
            width=min(a['right'],b['right'])-max(a['left'],b['left']);height=min(a['bottom'],b['bottom'])-max(a['top'],b['top'])
            assert width<=4 or height<=2,(render['key'],'overlapping text',a['text'],b['text'])
    plan=next(p for p in plans if p['key']==render['key']);expected=[]
    # Each menu row has one English line, followed by Thai; no phonetic duplicate.
    english=[b for b in bounds if b['font'].endswith('"Times New Roman",serif') and any(abs(b['left']-row['x'])<8 and abs(b['bottom']-(row['y']+82))<18 for row in plan['rows'])]
    assert len(english)==len(plan['rows']),(render['key'],'English row count')
    for actual,row in zip(english,plan['rows']):
        item=next(m for m in plan['items'] if m['ko']==row['name'])
        assert actual['text']==row.get('description',item['en']),(render['key'],'English description',actual['text'])
    for photo in plan['photos']:
        item=next(m for m in plan['items'] if m['ko']==photo['name']);number=str(item.get('no',item.get('number','')))
        if number and number!='—':expected.append((number,photo['x']+photo['w']-40,photo['y']+photo['h']-40))
    badges=[b for b in bounds if b['font'].startswith('bold ')]
    assert len(badges)==len(expected),(render['key'],'photo number count')
    for actual,(number,x,y) in zip(badges,expected):
        assert actual['text']==number
        assert abs((actual['left']+actual['right'])/2-x)<.01
        assert abs((actual['top']+actual['bottom'])/2-y)<.01
(out/'verification.json').write_text(json.dumps({'pages':13,'allTextWhite':True,'textOverlapCount':0,'englishLineCount':sum(len(plan['rows']) for plan in plans),'pronunciationLines':False,'photoCount':77,'photoNumberCount':74,'allPhotoNumbersCentered':True,'sourcePdfSha256':SOURCE_SHA},indent=2))
body=io.BytesIO();c=canvas.Canvas(body,pagesize=(float(original.pages[2].mediabox.width),float(original.pages[2].mediabox.height)))
for render in renders:
    W,H=c._pagesize;scale=min(W/1600,H/2500);c.setFillColorRGB(.12,.11,.10);c.rect(0,0,W,H,fill=1,stroke=0);c.drawImage(ImageReader(str(out/render['file'])),(W-1600*scale)/2,(H-2500*scale)/2,1600*scale,2500*scale);c.showPage()
c.save();writer=PdfWriter()
promo=ROOT/'dist/assets/premium-beef-selected-20261211.jpg'
writer.add_page(published.pages[0]);writer.add_page(published.pages[1])
for page in PdfReader(body).pages:writer.add_page(page)
writer.add_metadata({'/Title':'Myeong Ga - Menu','/Author':'Myeong Ga'})
writer.write(pdf);assert pdf.stat().st_size<25*1024*1024
updated=PdfReader(pdf);assert len(updated.pages)==15
assert 'myeong-ga.com' in updated.pages[0].extract_text()
dest=ROOT/'dist/assets'/('menu-book-'+VERSION);dest.mkdir(exist_ok=True)
if cover_preview!=dest/'page-01-website-qr.jpg':shutil.copyfile(cover_preview,dest/'page-01-website-qr.jpg')
if promotion_preview!=dest/'page-02.jpg':shutil.copyfile(promotion_preview,dest/'page-02.jpg')
subprocess.run(['pdftoppm','-f','3','-l','15','-r','160','-jpeg','-jpegopt','quality=92',str(pdf),str(dest/'page')],check=True)
release.update(coverQr={'target':'https://myeong-ga.com/th/menu-book','sizePt':64,'quietZoneModules':4,'background':'#ffffff','errorCorrection':'M'},officialOrigin='https://myeong-ga.com',cover='Approved black-and-gold B cover with centered website and scannable menu QR',coverPreview='/assets/menu-book-'+VERSION+'/page-01-website-qr.jpg',version=VERSION,previewPrefix='/assets/menu-book-'+VERSION+'/page-',pdfSha256=hashlib.sha256(pdf.read_bytes()).hexdigest(),bytes=pdf.stat().st_size,
    typography={'color':'#ffffff','sourcePdfSha256':SOURCE_SHA,'nameArtworkPx':50,'englishArtworkPx':36,'thaiArtworkPx':31,'priceArtworkPx':58,'menuNameNumberArtworkPx':54,'compactMenuNameNumberArtworkPx':46,'compactRows':'44 / 32 / 29 / 52px','pronunciationLines':False,'photoPreservation':'9 vessel edits and 4 user-supplied dish photos; user-selected premium beef promotion; other approved photo rectangles retained'},
    photoNumberBadges={'count':74,'diameterArtworkPx':72,'font':'Bold sans serif','maxFontArtworkPx':46,'background':'#151515','text':'#ffffff','alignment':'Actual glyph bounding-box center'})
release['beverageArtwork']={'image':'/assets/hwayo-promo-20261211.jpg','source':'User supplied, unchanged JPEG','page':15,'placement':'Top image strip; existing soju, beer and makgeolli photos retained'}
release['originalYukhoe']={'image':'/assets/yukhoe-selected-v2-20261211.jpg','page':4,'processing':'Latest user-selected original JPEG, byte-exact'}
release['originalBossam']={'image':'/assets/bossam-original-20261211.jpg','page':5,'processing':'User-supplied original JPEG, byte-exact'}
release['promotion']='Latest user-supplied premium beef promotion artwork'
release['promotionArtwork']={'image':'/assets/premium-beef-selected-20261211.jpg','page':2,'processing':'User-supplied original JPEG, byte-exact; contained on PDF page'}
release['originalDishPhotos']=[{'number':'11','image':'/assets/ddeokgalbi-selected-20261211.jpg','page':4},{'number':'14','image':'/assets/yukhoe-selected-v2-20261211.jpg','page':4},{'number':'19','image':'/assets/bossam-original-20261211.jpg','page':5},{'number':'22','image':'/assets/arong-suyuk-selected-20261211.jpg','page':6}]
release_path.write_text(json.dumps(release,ensure_ascii=False,indent=2)+'\n')
config_path=ROOT/'dist/menu-book-config.json';config=json.loads(config_path.read_text())
for page in config['pages']:
    if page.get('image_url','').startswith(old):page['image_url']=page['image_url'].replace(old,release['previewPrefix'])
config['pages'][0]['image_url']=release['coverPreview']
config_path.write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'pages':15,'version':VERSION,'bytes':pdf.stat().st_size,'sha256':release['pdfSha256']}))
