// Replace only the opening photograph, preserving the live PDF's other 25 pages.
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument,PDFName,PDFDict,PDFRawStream,PDFNumber} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
const baseCommit='5a03f15',source=f=>execFileSync('git',['show',baseCommit+':'+f],{maxBuffer:40*1024*1024}),sha=b=>createHash('sha256').update(b).digest('hex');
const {createCanvas,loadImage}=createRequire(import.meta.url)(process.env.MYEONGGA_CANVAS_MODULE||'@napi-rs/canvas');
const dir='design/hero-grill-base-20261221',assets='dist/assets/hero-grill-base-20261221';
await fs.mkdir(assets,{recursive:true});await fs.mkdir('output/pdf',{recursive:true});
async function encode(input,output,format,quality){const image=await loadImage(input),canvas=createCanvas(1086,1448);canvas.getContext('2d').drawImage(image,0,0,1086,1448);const bytes=canvas.toBuffer(format,quality);await fs.writeFile(output,bytes);return {file:output,width:1086,height:1448,bytes:bytes.length,sha256:sha(bytes)}}
const photo=await encode(dir+'/hero-base-ai.png',assets+'/hero-base-ai.jpg','image/jpeg',94);
const hero=await encode(dir+'/hero-base-ai.png','dist/assets/hero-charcoal-20261220-ai.webp','image/webp',85);
assert.ok(hero.bytes<300*1024);
const original=source('dist/downloads/Myeongga_Menu_15Pages.pdf'),pdf=await PDFDocument.load(original),before=pageFingerprints(pdf,26),config=JSON.parse(source('dist/menu-book-config.json')),release=JSON.parse(source('dist/menu-book-release.json'));
assert.equal(sha(original),release.pdfSha256);assert.equal(pdf.getPageCount(),26);assert.deepEqual(await fs.readFile('dist/menu.json'),source('dist/menu.json'));
const oldHash=sha(source('design/menu-front-cover-20261220/hero-front-ai.jpg')),newBytes=await fs.readFile(photo.file),newHash=sha(newBytes);let matched=0;
const objects=pdf.getPages()[1].node.Resources().lookup(PDFName.of('XObject'),PDFDict);
for(const [,ref]of objects.entries()){const stream=pdf.context.lookup(ref);if(!stream.getContents||sha(stream.getContents())!==oldHash)continue;matched++;const dict=stream.dict.clone(pdf.context);dict.set(PDFName.of('Width'),PDFNumber.of(1086));dict.set(PDFName.of('Height'),PDFNumber.of(1448));dict.set(PDFName.of('ColorSpace'),PDFName.of('DeviceRGB'));dict.set(PDFName.of('BitsPerComponent'),PDFNumber.of(8));dict.set(PDFName.of('Filter'),PDFName.of('DCTDecode'));for(const key of ['DecodeParms','Decode','SMask'])dict.delete(PDFName.of(key));pdf.context.assign(ref,PDFRawStream.of(dict,newBytes))}
assert.equal(matched,1,'Exactly one opening photo must be replaced');
const bytes=await pdf.save(),expected=structuredClone(before);expected[1].images=expected[1].images.map(i=>({...i,sha256:i.sha256===oldHash?newHash:i.sha256}));assert.deepEqual(pageFingerprints(await PDFDocument.load(bytes),26),expected,'All text/layout streams and other 25 pages must stay identical');assert.ok(bytes.length<25*1024*1024);
const outputPdf='output/pdf/명가_메뉴북_26쪽_불판수정_2026-12-21.pdf';await fs.writeFile(outputPdf,bytes);await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',bytes);
const preview='/assets/hero-grill-base-20261221/menu-book-page-02.jpg';
execFileSync('pdftoppm',['-f','2','-l','2','-singlefile','-scale-to-x','1588','-scale-to-y','2246','-jpeg','-jpegopt','quality=95',outputPdf,'dist'+preview.replace(/\.jpg$/,'')],{maxBuffer:1024*1024});
config.pages[1].image_url=preview;release.version='20261221-hero-grill-base';release.pdfSha256=sha(bytes);release.bytes=bytes.length;release.frontCoverEdition.preview=preview;release.frontCoverEdition.previewSha256=sha(await fs.readFile('dist'+preview));
release.collectedEdition.pages[1].image=preview;release.additions.pages=release.additions.pages.map(p=>p.number===2?{...p,image:preview}:p);
release.grillEdition={status:'reviewed hero photograph matching owner grill assembly',baseCommit,pages:[2],unchangedPages:25,sourcePdfSha256:sha(original),photoStreams:[{oldSha256:oldHash,newSha256:newHash}],preview,previewSha256:sha(await fs.readFile('dist'+preview)),menuAndPricesUnchanged:true,textAndLayoutStreamsUnchanged:true,images:[photo],aliases:[hero]};
await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');
await fs.writeFile(dir+'/verification.json',JSON.stringify({...release.grillEdition,pdf:outputPdf,pdfSha256:sha(bytes),pdfBytes:bytes.length,pdfPages:26,onlinePages:27,rawBeefPhotoPreserved:release.grillBaseEdition.photo},null,2)+'\n');
console.log(JSON.stringify({pdfPages:26,onlinePages:27,changedPdfPages:[2],unchangedPdfPages:25,pdfBytes:bytes.length,pdfSha256:sha(bytes),photo,hero},null,2));
