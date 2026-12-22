import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument,PDFName,PDFDict,PDFRawStream,PDFNumber,StandardFonts,rgb} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
const base='486d976', source=f=>execFileSync('git',['show',base+':'+f],{maxBuffer:50*1024*1024}), sha=b=>createHash('sha256').update(b).digest('hex');
const {createCanvas,loadImage}=createRequire(import.meta.url)('/Users/kimhwan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const dir='design/approved-menu-photos-20261222', assets='dist/assets/approved-menu-photos-20261222';
await fs.mkdir(assets,{recursive:true});await fs.mkdir('output/pdf',{recursive:true});
async function encode(input,file,w,h,type='image/jpeg',quality=94){const img=await loadImage(input),c=createCanvas(w,h);c.getContext('2d').drawImage(img,0,0,w,h);const bytes=c.toBuffer(type,quality);await fs.writeFile(file,bytes);return{file,width:w,height:h,bytes:bytes.length,sha256:sha(bytes)}}
const photos=[];
for(const [id,alias]of [['jeyuk','menu-061-v2'],['ganjang-gejang','ganjang-gejang-plated-v2'],['galbijjim','menu-005-v2']]){
 const p=await encode(dir+'/'+id+'.png',assets+'/'+id+'.jpg',1536,1024);p.pdf=await encode(dir+'/'+id+'.png',assets+'/'+id+'-pdf.jpg',1200,800,'image/jpeg',84);await fs.copyFile(p.file,'dist/assets/'+alias+'.jpg');
 const thumb=await encode(dir+'/'+id+'.png','dist/assets/'+alias+'.thumb.webp',720,480,'image/webp',83);photos.push({id,alias,...p,thumbnail:thumb});
}
const square=await encode(dir+'/ganjang-gejang-square.png',assets+'/ganjang-gejang-square.jpg',320,320,'image/jpeg',84);
const original=source('dist/downloads/Myeongga_Menu_15Pages.pdf'),pdf=await PDFDocument.load(original),before=pageFingerprints(pdf,26),config=JSON.parse(source('dist/menu-book-config.json')),release=JSON.parse(source('dist/menu-book-release.json'));
assert.equal(pdf.getPageCount(),26);assert.equal(sha(original),release.pdfSha256);assert.deepEqual(await fs.readFile('dist/menu.json'),source('dist/menu.json'));
const changes=[
 {id:'galbijjim',old:'dist/assets/menu-005-v2.jpg',photo:photos.find(p=>p.id==='galbijjim').pdf},
 {id:'ganjang-feature',old:'dist/assets/menu-book-20261220-vessels/photos/mb-vessel-07-ganjang-ai.jpg',photo:photos.find(p=>p.id==='ganjang-gejang').pdf},
 {id:'ganjang-thumbnail',old:'dist/assets/menu-book-20261220-vessels/photos/mb-vessel-thumb-ganjang-ai.jpg',photo:square}
].map(c=>({...c,oldSha256:sha(source(c.old)),newSha256:c.photo.sha256}));
const byOld=new Map(changes.map(c=>[c.oldSha256,c])),refs=new Map(),placements=[];
for(const [i,p]of pdf.getPages().entries()){const objects=p.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict);if(!objects)continue;for(const[name,ref]of objects.entries()){const stream=pdf.context.lookup(ref);if(!stream.getContents)continue;const change=byOld.get(sha(stream.getContents()));if(change){refs.set(ref.toString(),{ref,stream,change});placements.push({page:i+1,id:change.id,name:String(name)});}}}
assert.deepEqual(placements.map(p=>p.page),[6,17,20,22]);
for(const {ref,stream,change}of refs.values()){const d=stream.dict.clone(pdf.context),p=change.photo;d.set(PDFName.of('Width'),PDFNumber.of(p.width));d.set(PDFName.of('Height'),PDFNumber.of(p.height));d.set(PDFName.of('ColorSpace'),PDFName.of('DeviceRGB'));d.set(PDFName.of('BitsPerComponent'),PDFNumber.of(8));d.set(PDFName.of('Filter'),PDFName.of('DCTDecode'));for(const k of['DecodeParms','Decode','SMask'])d.delete(PDFName.of(k));pdf.context.assign(ref,PDFRawStream.of(d,await fs.readFile(p.file)));}
// Original pages 18 and 23 are flattened artwork. Overlay only their photo rectangles.
const font=await pdf.embedFont(StandardFonts.HelveticaBold),overlays=[];
await encode('dist/assets/menu-vessels-20261211/menu-66.jpg',assets+'/tofu-overlay.jpg',720,480,'image/jpeg',80);
await encode('dist/assets/japchae-v2.jpg',assets+'/japchae-overlay.jpg',720,480,'image/jpeg',80);
async function photoBox(n,file,box,label){const page=pdf.getPages()[n-1],{width:W,height:H}=page.getSize(),sx=W/1323,sy=H/1871,rect=(x,y,w,h)=>({x:x*sx,y:H-(y+h)*sy,width:w*sx,height:h*sy});
 page.drawRectangle({...rect(box.x,box.y,box.w,box.h),color:rgb(31/255,30/255,27/255)});const img=await pdf.embedJpg(await fs.readFile(file));
 const aw=box.w-64,ah=box.h-4,fit=Math.min(aw/img.width,ah/img.height),w=img.width*fit,h=img.height*fit;page.drawImage(img,rect(box.x+2+(aw-w)/2,box.y+2+(ah-h)/2,w,h));
 page.drawRectangle({...rect(box.x,box.y,box.w,box.h),borderColor:rgb(137/255,115/255,75/255),borderWidth:.5,borderOpacity:.4});
 const cx=(box.x+box.w-28)*sx,cy=H-(box.y+box.h-28)*sy,size=30*sx;page.drawCircle({x:cx,y:cy,size:25*sx,color:rgb(.08,.08,.08),borderColor:rgb(1,1,1),borderWidth:1});page.drawText(label,{x:cx-font.widthOfTextAtSize(label,size)/2,y:cy-font.heightAtSize(size,{descender:false})/2,size,font,color:rgb(1,1,1)});overlays.push({page:n,file,box,label,fullPhotoContained:true});}
{const p=pdf.getPages()[17],{width:W,height:H}=p.getSize();p.drawRectangle({x:130/1323*W,y:H-835/1871*H,width:514/1323*W,height:509/1871*H,color:rgb(31/255,30/255,27/255)});}
for(const [i,file,label]of [[0,photos[0].pdf.file,'65'],[1,assets+'/tofu-overlay.jpg','66'],[2,assets+'/japchae-overlay.jpg','67']])await photoBox(18,file,{x:130,y:326+i*175,w:514,h:159},label);
await encode(dir+'/ganjang-gejang.png',assets+'/ganjang-overlay.jpg',720,480,'image/jpeg',80);
await photoBox(23,assets+'/ganjang-overlay.jpg',{x:489,y:1516,w:345,h:226},'86');
const bytes=await pdf.save();console.log('PDF bytes',bytes.length);const after=pageFingerprints(await PDFDocument.load(bytes),26),changedPages=[6,17,18,20,22,23],expected=structuredClone(before);
for(const p of expected)p.images=p.images.map(i=>({...i,sha256:byOld.get(i.sha256)?.newSha256||i.sha256}));
for(let i=0;i<26;i++){if(![17,22].includes(i))assert.deepEqual(after[i],expected[i]);else{assert.deepEqual(after[i].mediaBox,before[i].mediaBox);for(const h of before[i].contentStreams)assert.ok(after[i].contentStreams.includes(h));for(const image of before[i].images)assert.ok(after[i].images.some(a=>a.name===image.name&&a.sha256===image.sha256));}}
assert.ok(bytes.length<25*1024*1024,'Cloudflare static asset limit');const output='output/pdf/Myeongga_Menu_26Pages_Approved_Photos_20261222.pdf';await fs.writeFile(output,bytes);await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',bytes);
await fs.mkdir('output/fontcache',{recursive:true});const fc=process.cwd()+'/output/fontconfig.xml';await fs.writeFile(fc,'<fontconfig><dir>/System/Library/Fonts</dir><dir>/Library/Fonts</dir><cachedir>'+process.cwd()+'/output/fontcache</cachedir></fontconfig>');
const previews=[];for(const n of changedPages){const image='/assets/approved-menu-photos-20261222/page-'+String(n).padStart(2,'0')+'.jpg';execFileSync('/Users/kimhwan/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/poppler/poppler/bin/pdftoppm',['-f',String(n),'-l',String(n),'-singlefile','-scale-to-x','1588','-scale-to-y','2246','-jpeg','-jpegopt','quality=95',output,'dist'+image.replace(/\.jpg$/,'')],{env:{...process.env,FONTCONFIG_FILE:fc},maxBuffer:4*1024*1024});config.pages[n-1].image_url=image;previews.push({page:n,image,sha256:sha(await fs.readFile('dist'+image))});}
release.version='20261222-approved-dish-photos';release.pdfSha256=sha(bytes);release.bytes=bytes.length;release.collectedEdition.pages=release.collectedEdition.pages.map(p=>({...p,image:config.pages[p.number-1].image_url}));release.additions.pages=release.additions.pages.map(p=>({...p,image:config.pages[p.number-1].image_url}));
release.approvedDishPhotosEdition={baseCommit:base,changedPages,unchangedPages:20,menuFieldsAndPricesUnchanged:true,allExistingTextAndArtworkRetained:true,ganjangRoeReduced:true,photos,previews,placements,overlays,photoStreams:changes.map(({id,oldSha256,newSha256})=>({id,oldSha256,newSha256})),sourcePdfSha256:sha(original)};
await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');await fs.writeFile(dir+'/verification.json',JSON.stringify({...release.approvedDishPhotosEdition,pdf:output,pdfSha256:sha(bytes),pdfBytes:bytes.length},null,2)+'\n');console.log(JSON.stringify({changedPages,pdfBytes:bytes.length,pdfSha256:sha(bytes)},null,2));
