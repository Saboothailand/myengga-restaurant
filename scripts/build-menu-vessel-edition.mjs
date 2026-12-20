// Substitute only approved photo objects. All PDF drawing/text streams stay intact.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument,PDFName,PDFDict,PDFRef,PDFRawStream,PDFNumber} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);
const baseCommit='94d1155',source=file=>execFileSync('git',['show',baseCommit+':'+file],{maxBuffer:40*1024*1024}),sha=b=>createHash('sha256').update(b).digest('hex');
const original=source('dist/downloads/Myeongga_Menu_15Pages.pdf'),pdf=await PDFDocument.load(original),before=pageFingerprints(pdf,26),config=JSON.parse(source('dist/menu-book-config.json')),release=JSON.parse(source('dist/menu-book-release.json')),plan=JSON.parse(await fs.readFile('design/menu-vessels-20261220/images.json'));
assert.equal(sha(original),release.pdfSha256);assert.equal(pdf.getPageCount(),26);assert.deepEqual(await fs.readFile('dist/menu.json'),source('dist/menu.json'));
const byOld=new Map(),references=new Map(),placements=[];
for(const p of plan.replacements){assert.deepEqual(await fs.readFile(p.source),source(p.source),'Preserve original '+p.source);const bytes=await fs.readFile(p.output);assert.equal(sha(bytes),p.newSha256);byOld.set(p.oldSha256,{...p,bytes,matches:0})}
for(const [i,page]of pdf.getPages().entries()){
 const objects=page.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict);if(!objects)continue;
 for(const [name,ref]of objects.entries()){const stream=pdf.context.lookup(ref);if(!stream.getContents)continue;const match=byOld.get(sha(stream.getContents()));if(!match)continue;assert.ok(ref instanceof PDFRef);assert.equal(stream.dict.get(PDFName.of('Subtype')).toString(),'/Image');match.matches++;placements.push({page:i+1,name:name.toString(),id:match.id});references.set(ref.toString(),{ref,stream,match})}
}
for(const p of byOld.values())assert.ok(p.matches>0,'Missing embedded source image: '+p.id);
const changedPages=[...new Set(placements.map(p=>p.page))].sort((a,b)=>a-b);assert.deepEqual(changedPages,[2,3,5,10,11,17,20,21,22]);
for(const {ref,stream,match}of references.values()){
 const dict=stream.dict.clone(pdf.context);dict.set(PDFName.of('Width'),PDFNumber.of(match.width));dict.set(PDFName.of('Height'),PDFNumber.of(match.height));dict.set(PDFName.of('ColorSpace'),PDFName.of('DeviceRGB'));dict.set(PDFName.of('BitsPerComponent'),PDFNumber.of(8));dict.set(PDFName.of('Filter'),PDFName.of('DCTDecode'));
 for(const key of ['DecodeParms','Decode','SMask'])dict.delete(PDFName.of(key));pdf.context.assign(ref,PDFRawStream.of(dict,match.bytes));
}
pdf.setTitle('Myeong Ga - Complete Menu - Reference Tableware Edition');const bytes=await pdf.save();assert.ok(bytes.length<25*1024*1024,'Cloudflare asset limit');
const expected=before.map(p=>({...p,images:p.images.map(image=>({...image,sha256:byOld.get(image.sha256)?.newSha256||image.sha256}))}));assert.deepEqual(pageFingerprints(await PDFDocument.load(bytes),26),expected,'Only approved photo bytes may change');
const work='output/menu-vessels-20261220',folder='dist/assets/menu-book-20261220-vessels',pdfFile='output/pdf/Myeongga_Complete_Menu_26Pages_Vessels.pdf';await fs.mkdir(work+'/fontcache',{recursive:true});await fs.writeFile(pdfFile,bytes);await fs.writeFile('output/pdf/Myeongga_Complete_Menu_26Pages.pdf',bytes);
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),dirs=[];for(const d of ['/System/Library/Fonts','/Library/Fonts','/usr/share/fonts',...(process.env.WINDIR?[path.join(process.env.WINDIR,'Fonts')]:[])])try{await fs.access(d);dirs.push(d)}catch{}
const fontConfig=path.resolve(work+'/fontconfig.xml');await fs.writeFile(fontConfig,'<fontconfig>'+dirs.map(d=>'<dir>'+escape(d)+'</dir>').join('')+'<cachedir>'+escape(path.resolve(work+'/fontcache'))+'</cachedir></fontconfig>');
const previews=[];
for(const n of changedPages){const page=config.pages[n-1],oldImage=page.image_url,newImage='/assets/menu-book-20261220-vessels/'+path.basename(oldImage),prefix=path.resolve('dist'+newImage.replace(/\.jpg$/,''));assert.ok(oldImage.startsWith('/assets/menu-book-additions/page-add-'));
 execFileSync('pdftoppm',['-f',String(n),'-l',String(n),'-singlefile','-scale-to-x','1588','-scale-to-y','2246','-jpeg','-jpegopt','quality=95',path.resolve(pdfFile),prefix],{env:{...process.env,FONTCONFIG_FILE:fontConfig},maxBuffer:1024*1024});page.image_url=newImage;previews.push({page:n,source:oldImage,image:newImage,sha256:sha(await fs.readFile('dist'+newImage))});
}
release.version='20261220-reference-vessels-sample';release.bytes=bytes.length;release.pdfSha256=sha(bytes);
release.collectedEdition.pages=release.collectedEdition.pages.map(p=>({...p,image:config.pages[p.number-1].image_url}));release.additions.pages=release.additions.pages.map(p=>({...p,image:config.pages[p.number-1].image_url}));
release.vesselEdition={status:'sample - owner confirmation pending',baseCommit,sourcePdfSha256:sha(original),editedPhotos:plan.images.length,photoStreams:plan.replacements.map(({id,oldSha256,newSha256})=>({id,oldSha256,newSha256})),changedPages,previews,all26TextAndLayoutStreamsUnchanged:true,original15PagesUnchanged:true};
const verification={...release.vesselEdition,pdfSha256:sha(bytes),pdfBytes:bytes.length,pdfPages:26,onlinePages:27,pages:release.collectedEdition.pages,placements,menuUnchanged:true};
let html=source('dist/menu-additions-sample.html').toString();for(const p of plan.replacements)html=html.replaceAll('/'+p.source.slice(5),'/'+p.output.slice(5));html=html.replace('샘플 11장','기물 반영 샘플 11장');await fs.writeFile('dist/menu-vessels-sample.html',html);
await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',bytes);await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');await fs.writeFile('design/menu-vessels-20261220/verification.json',JSON.stringify(verification,null,2)+'\n');
console.log(JSON.stringify({editedPhotos:plan.images.length,changedPdfPages:changedPages,pdfBytes:bytes.length,textAndLayoutUnchanged:true},null,2));
