import {withSignatureLayout,originalPhotoPreview} from './test-support/menu-layout-edition.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {pageFingerprints} from './design/menu-additions-20261220/preservation.mjs';
import {PDFDocument,PDFName,PDFDict} from 'pdf-lib';
test('the original black menu viewer ignores the shared White preference without changing other screens',async()=>{
 const html=await readFile('dist/book.html','utf8'),root=html.match(/<html\b[^>]*>/)[0],data={};for(const [,key,value] of root.matchAll(/data-([\w-]+)="([^"]*)"/g))data[key.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;
 const storage=new Map([['myengga-color-theme','white'],['myengga-recipes-color-theme','white']]),listeners={};
 vm.runInNewContext(await readFile('dist/theme.js','utf8'),{document:{documentElement:{dataset:data},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener:(name,fn)=>{listeners[name]=fn}});
 assert.equal(data.theme,'black');assert.equal(storage.get('myengga-color-theme'),'white');assert.equal(storage.get('myengga-recipes-color-theme'),'white');assert.equal(storage.get('myengga-menu-book-color-theme'),'black');
 listeners.storage({key:'myengga-color-theme',newValue:'white'});assert.equal(data.theme,'black');
 for(const id of ['book-category','zoom-in','zoom-out','fit-page','fit-width','expand-view','download','previous','next'])assert.ok(html.includes('id="'+id+'"'));
});
test('the white-type publication has all online previews, matching PDF, centered photo numbers, preserved cover, selected promotion and reservation page',async()=>{
 const release=JSON.parse(await readFile('dist/menu-book-release.json')),config=JSON.parse(await readFile('dist/menu-book-config.json')),pdf=await readFile('dist'+release.pdf);
 assert.equal(createHash('sha256').update(pdf).digest('hex'),release.pdfSha256);assert.equal(pdf.length,release.bytes);assert.ok(pdf.length<25*1024*1024);assert.equal(config.pages.length,27);assert.equal(release.photoNumberBadges.count,77);
 let lastOriginal=-1;for(let i=1;i<=15;i++){const expected=originalPhotoPreview(i===1?release.originalCoverPreview:release.previewPrefix+String(i).padStart(2,'0')+'.jpg',release),index=config.pages.findIndex(p=>p.image_url===expected);assert.ok(index>lastOriginal);lastOriginal=index;assert.equal(config.pages.filter(p=>p.image_url===expected).length,1);const image=await readFile('dist'+expected);assert.equal(image.readUInt16BE(0),0xffd8);assert.equal(image.readUInt16BE(image.length-2),0xffd9)}
 assert.equal(release.officialOrigin,'https://myeong-ga.com');const document=await PDFDocument.load(pdf);assert.equal(document.getPageCount(),26);const links=document.getPages()[0].node.Annots().asArray().map(ref=>document.context.lookup(ref,PDFDict).lookup(PDFName.of('A'),PDFDict).lookup(PDFName.of('URI')).decodeText());assert.ok(links.includes('https://myeong-ga.com'));assert.ok(links.includes('https://myeong-ga.com/th/menu-book'));assert.equal(release.coverQr.target,'https://myeong-ga.com/th/menu-book');assert.equal(release.coverQr.page,1);
 assert.deepEqual(await readFile('dist'+release.originalCoverPreview),await readFile('dist/assets/menu-book-20261212-official-domain/page-01-website-qr.jpg'));
 assert.equal(config.pages[0].image_url,release.coverPreview);assert.equal(config.pages[1].image_url,release.frontCoverEdition.preview);
 const reviewed=JSON.parse(await readFile('design/menu-front-cover-20261220/verification.json'));const approved=execFileSync('git',['show','4f367d8:dist/downloads/Myeongga_Menu_15Pages.pdf'],{maxBuffer:40*1024*1024});assert.equal(createHash('sha256').update(approved).digest('hex'),reviewed.pdfSha256);const approvedPages=pageFingerprints(await PDFDocument.load(approved),26);assert.deepEqual(pageFingerprints(document,26),await withSignatureLayout([approvedPages[1],approvedPages[0],...approvedPages.slice(2)],release));if(!release.grillEdition)assert.deepEqual(await readFile('dist'+release.frontCoverEdition.preview),await readFile('docs/previews/menu-front-cover-20261220/page-01.jpg'));
 if(release.grillEdition)assert.equal(createHash('sha256').update(await readFile('dist'+release.frontCoverEdition.preview)).digest('hex'),release.grillEdition.previewSha256);
 assert.deepEqual(await readFile('dist'+release.previewPrefix+'02.jpg'),await readFile('dist/assets/menu-book-20261212-official-domain/page-02.jpg'));
 assert.equal(release.typography.pronunciationLines,false);
 assert.deepEqual(await readFile('dist'+release.previewPrefix+'02.jpg'),await readFile('dist'+release.promotionArtwork.image));
 assert.equal(release.typography.color,'#ffffff');assert.equal(release.photoNumberBadges.text,'#ffffff');assert.equal(release.photoNumberBadges.alignment,'Actual glyph bounding-box center');assert.equal(release.photoNumberBadges.diameterArtworkPx,72);assert.equal(release.photoNumberBadges.maxFontArtworkPx,46);assert.equal(release.typography.menuNameNumberArtworkPx,54);assert.equal(release.typography.compactMenuNameNumberArtworkPx,46);
 assert.equal(config.pages[26].booking_form,true);
});
