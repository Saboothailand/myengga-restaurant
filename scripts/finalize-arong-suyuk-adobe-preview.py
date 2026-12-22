"""Connect Adobe Acrobat's JPEG export to menu page 9; no image processing."""
import hashlib, json, sys, zipfile
from pathlib import Path
archive = Path(sys.argv[1] if len(sys.argv) > 1 else 'output/arong-menu-adobe-pages-final.zip')
asset = Path('dist/assets/arong-suyuk-adobe-20261222/page-09.jpg')
with zipfile.ZipFile(archive) as z:
    matches = [name for name in z.namelist() if name.endswith('_9.jpg')]
    assert len(matches) == 1
    image = z.read(matches[0])
    assert image.startswith(b'\xff\xd8') and image.endswith(b'\xff\xd9')
    asset.write_bytes(image)
report_path = Path('design/arong-suyuk-adobe-20261222/verification.json')
report = json.loads(report_path.read_text())
report['edits'] = list(dict.fromkeys(report['edits'] + ['Adobe menu-layout crop: x=0,y=503,w=960,h=530']))
report['preview'] = {'page':9,'image':'/'+str(asset.relative_to('dist')),'sha256':hashlib.sha256(image).hexdigest(),'renderer':'Adobe Acrobat PDF to JPEG'}
config_path = Path('dist/menu-book-config.json')
config = json.loads(config_path.read_text())
config['pages'][8]['image_url'] = report['preview']['image']
release_path = Path('dist/menu-book-release.json')
release = json.loads(release_path.read_text())
release.update(version='20261222-arong-suyuk-adobe',pdfSha256=report['pdfSha256'],bytes=report['pdfBytes'])
for section in ['collectedEdition','additions']:
    for page in release.get(section,{}).get('pages',[]):
        if page.get('number') == 9:
            page['image'] = report['preview']['image']
release['arongSuyukAdobeEdition'] = report
for target,value in [(report_path,report),(config_path,config),(release_path,release)]:
    target.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
