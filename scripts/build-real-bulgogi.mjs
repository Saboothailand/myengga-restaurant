// Original-food RGB cutouts on the owner supplied silver pan photo.
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument,PDFName,PDFDict,PDFRawStream,PDFNumber} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
const baseCommit='8b78f39',source=f=>execFileSync('git',['show',baseCommit+':'+f],{maxBuffer:40*1024*1024}),sha=b=>createHash('sha256').update(b).digest('hex');
const dir='design/bulgogi-real-composite-20261221',assets='dist/assets/bulgogi-real-composite-20261221';
const {createCanvas,loadImage}=createRequire(import.meta.url)(process.env.MYEONGGA_CANVAS_MODULE||'@napi-rs/canvas');
await fs.mkdir(assets,{recursive:true});await fs.mkdir('output/pdf',{recursive:true});
async function encode(input,file,w,h,type='image/jpeg',quality=92){const img=await loadImage(input),c=createCanvas(w,h);c.getContext('2d').drawImage(img,0,0,w,h);const b=c.toBuffer(type,quality);await fs.writeFile(file,b);return {file,width:w,height:h,bytes:b.length,sha256:sha(b)}}
const photos=[],aliases=[];
for(const [id,alias]of [['bulgogi','bulgogi-v2'],['vegetable','menu-012-v2'],['lunch',null]]){
 const name=id==='lunch'?'lunch-portrait':id+'-landscape',p=await encode(dir+'/'+name+'.png',assets+'/'+name+'.jpg',id==='lunch'?1024:1536,id==='lunch'?1536:1024,'image/jpeg',id==='lunch'?90:92);photos.push({id,...p});
 if(alias){await fs.copyFile(p.file,'dist/assets/'+alias+'.jpg');aliases.push({file:'dist/assets/'+alias+'.jpg',sha256:p.sha256},await encode(dir+'/'+name+'.png','dist/assets/'+alias+'.thumb.webp',720,480,'image/webp',83));}
}
const original=source('dist/downloads/Myeongga_Menu_15Pages.pdf'),pdf=await PDFDocument.load(original,{updateMetadata:false}),before=pageFingerprints(pdf,26),config=JSON.parse(source('dist/menu-book-config.json')),release=JSON.parse(source('dist/menu-book-release.json'));
assert.equal(pdf.getPageCount(),26);assert.equal(sha(original),release.pdfSha256);assert.deepEqual(await fs.readFile('dist/menu.json'),source('dist/menu.json'));
const lunch=photos.find(p=>p.id==='lunch'),oldSha256=release.bulgogiPanEdition.photoStreams[0].newSha256,references=new Map(),placements=[];
for(const [i,p]of pdf.getPages().entries()){
 const objects=p.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict);if(!objects)continue;
 for(const [name,ref]of objects.entries()){const stream=pdf.context.lookup(ref);if(!stream.getContents||sha(stream.getContents())!==oldSha256)continue;references.set(ref.toString(),{ref,stream});placements.push({page:i+1,name:name.toString()});}
}
assert.deepEqual(placements.map(p=>p.page),[10,11]);assert.equal(references.size,1);
for(const {ref,stream}of references.values()){
 const d=stream.dict.clone(pdf.context);for(const [k,v]of [['Width',1024],['Height',1536],['BitsPerComponent',8]])d.set(PDFName.of(k),PDFNumber.of(v));d.set(PDFName.of('ColorSpace'),PDFName.of('DeviceRGB'));d.set(PDFName.of('Filter'),PDFName.of('DCTDecode'));for(const k of ['DecodeParms','Decode','SMask'])d.delete(PDFName.of(k));pdf.context.assign(ref,PDFRawStream.of(d,await fs.readFile(lunch.file)));
}
const bytes=await pdf.save(),expected=structuredClone(before);for(const p of expected)p.images=p.images.map(i=>({...i,sha256:i.sha256===oldSha256?lunch.sha256:i.sha256}));
assert.deepEqual(pageFingerprints(await PDFDocument.load(bytes),26),expected,'All text/layout and other 24 pages preserved');assert.ok(bytes.length<25*1024*1024);
const outputPdf='output/pdf/명가_메뉴북_26쪽_실제고기_은색불고기판_2026-12-21.pdf';await fs.writeFile(outputPdf,bytes);await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',bytes);
await fs.mkdir('output/bulgogi-real-composite-fontcache',{recursive:true});const fontConfig=process.cwd()+'/output/bulgogi-real-composite-fontconfig.xml';await fs.writeFile(fontConfig,'<fontconfig><dir>/System/Library/Fonts</dir><dir>/Library/Fonts</dir><cachedir>'+process.cwd()+'/output/bulgogi-real-composite-fontcache</cachedir></fontconfig>');
const previews=[];
for(const n of [10,11]){const image='/assets/bulgogi-real-composite-20261221/page-'+n+'.jpg';execFileSync('pdftoppm',['-f',String(n),'-l',String(n),'-singlefile','-scale-to-x','1588','-scale-to-y','2246','-jpeg','-jpegopt','quality=95',outputPdf,'dist'+image.replace(/\.jpg$/,'')],{env:{...process.env,FONTCONFIG_FILE:fontConfig},maxBuffer:4*1024*1024});previews.push({page:n,image,sha256:sha(await fs.readFile('dist'+image))});config.pages[n-1].image_url=image;}
release.vesselEdition.previews=release.vesselEdition.previews.map(p=>({...p,...previews.find(n=>n.page===p.page)}));
release.bulgogiPanEdition={...release.bulgogiPanEdition,photos,aliases,previews,photoStreams:release.bulgogiPanEdition.photoStreams.map(p=>({...p,newSha256:lunch.sha256})),realCompositeSourceCommit:baseCommit};
release.version='20261221-original-food-silver-pan';release.pdfSha256=sha(bytes);release.bytes=bytes.length;
for(const edition of [release.collectedEdition,release.additions])edition.pages=edition.pages.map(p=>({...p,image:config.pages[p.number-1].image_url}));
release.bulgogiRealCompositeEdition={baseCommit,pages:[10,11],unchangedPages:24,all26TextAndLayoutStreamsUnchanged:true,menuFieldsAndPricesUnchanged:true,originalFoodRgb:true,originalSilverPan:true,generativeFoodPixelsUsed:false,sourcePdfSha256:sha(original),photoStreams:[{oldSha256,newSha256:lunch.sha256}],photos,aliases,previews,placements};
await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');
await fs.writeFile(dir+'/verification.json',JSON.stringify({...release.bulgogiRealCompositeEdition,pdf:outputPdf,pdfBytes:bytes.length,pdfSha256:sha(bytes),pdfPages:26,onlinePages:27},null,2)+'\n');
console.log(JSON.stringify({pages:[10,11],unchangedPages:24,pdfBytes:bytes.length,pdfSha256:sha(bytes)}));
