// Update the two corresponding menu-book pages; preserve the other 24 PDF pages.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {ORIGINAL_PHOTOS} from './menu-originals-update.mjs';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
const {chromium}=await import(process.env.MYEONGGA_PLAYWRIGHT_MODULE||'playwright');
const grillCorrected=ORIGINAL_PHOTOS.some(p=>p.grillCorrected);
const baseCommit=grillCorrected?(process.env.MYEONGGA_MENU_BASE_COMMIT||'8752bd0'):'d15d0e9',source=f=>execFileSync('git',['show',baseCommit+':'+f],{maxBuffer:40*1024*1024});
const enhanced=ORIGINAL_PHOTOS.some(p=>p.enhanced),cleaned=ORIGINAL_PHOTOS.some(p=>p.cleaned),sha=b=>createHash('sha256').update(b).digest('hex'),dir='design/menu-originals-20261220',folder=grillCorrected?'dist/assets/menu-book-grill-base':cleaned?'dist/assets/menu-book-20261220-clean-photo':enhanced?'dist/assets/menu-book-20261220-sharpened':'dist/assets/menu-book-20261220-original-photos';
const original=source('dist/downloads/Myeongga_Menu_15Pages.pdf'),base=await PDFDocument.load(original);
const config=JSON.parse(source('dist/menu-book-config.json')),release=JSON.parse(source('dist/menu-book-release.json'));
assert.equal(sha(original),release.pdfSha256);assert.equal(base.getPageCount(),26);
await fs.mkdir(dir,{recursive:true});await fs.mkdir(folder,{recursive:true});await fs.mkdir('output/pdf',{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.MYEONGGA_CHROMIUM_PATH?{executablePath:process.env.MYEONGGA_CHROMIUM_PATH}:{})});
let single;
try{
 const page=await browser.newPage();await page.goto((process.env.MYEONGGA_BOOK_BASE||'http://127.0.0.1:8147')+'/menu-vessels-sample.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(({image,grillCorrected})=>{
  const sheet=document.querySelector('[data-addition="saenggalbi-signature"]');if(!sheet)throw Error('Signature sheet missing');
  document.body.replaceChildren(sheet);const photo=sheet.querySelector('.rib-photo img');photo.src='/'+image;photo.alt=grillCorrected?'생갈비 · 실제 사진 기반 AI 불판 보정':'생갈비 · 사장님 제공 실제 사진';
  const label=grillCorrected?'사진 기반 · AI 불판 보정':image.includes('-enhanced')?'실제 사진 · 선명도 보정':'실제 메뉴 사진';sheet.querySelector('.proof-tag').textContent=label;
  sheet.querySelector('.page-foot>span:first-child').textContent='MYEONG GA · KOREAN BARBECUE';
  sheet.querySelector('.page-foot>span:last-child').textContent=label+' · 02';
 },{image:ORIGINAL_PHOTOS[1].image,grillCorrected});
 await page.addStyleTag({content:'.rib-photo img{object-fit:contain;object-position:center top}.rib-photo:after{display:none}'+(grillCorrected?'.rib-photo{height:166mm}':'')});
 await page.emulateMedia({media:'print'});await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));});
 assert.equal(await page.locator('[data-recommendation-menu="생갈비"]').getAttribute('data-crowns'),'3');
 assert.equal(await page.locator('[data-price-source="생갈비"]').getAttribute('data-price-value'),'850');
 single=await page.pdf({printBackground:true,preferCSSPageSize:true,margin:{top:0,right:0,bottom:0,left:0}});
 assert.equal((await PDFDocument.load(single)).getPageCount(),1);await fs.writeFile(dir+'/page-05.pdf',single);
}finally{await browser.close()}
const body=await PDFDocument.create(),[page6]=await body.copyPages(base,[5]);body.addPage(page6);
const font=await body.embedFont(StandardFonts.HelveticaBold),{width:W,height:H}=page6.getSize(),scale=Math.min(W/1600,H/2500),ox=(W-1600*scale)/2,oy=(H-2500*scale)/2;
const rect=(x,y,w,h)=>({x:ox+x*scale,y:oy+(2500-y-h)*scale,width:w*scale,height:h*scale});
const placements=[];
for(const [i,p]of ORIGINAL_PHOTOS.entries()){
 const box={x:91,y:435+i*380,w:560,h:360},bytes=await fs.readFile('dist/'+p.image),jpg=await body.embedJpg(bytes);
 page6.drawRectangle({...rect(box.x,box.y,box.w,box.h),color:rgb(31/255,30/255,27/255)});
 // Keep the entire source and its attribution clear of the original number badge.
 const available={x:box.x+2,y:box.y+2,w:box.w-86,h:box.h-4},fit=Math.min(available.w/jpg.width,available.h/jpg.height),w=jpg.width*fit,h=jpg.height*fit;
 const area={x:available.x+(available.w-w)/2,y:available.y+(available.h-h)/2,w,h};page6.drawImage(jpg,rect(area.x,area.y,w,h));
 page6.drawRectangle({...rect(box.x,box.y,box.w,box.h),borderWidth:scale,borderColor:rgb(137/255,115/255,75/255),borderOpacity:.33});
 const cx=ox+(box.x+box.w-40)*scale,cy=oy+(2500-box.y-box.h+40)*scale,size=46*scale;
 page6.drawCircle({x:cx,y:cy,size:36*scale,color:rgb(21/255,21/255,21/255),borderColor:rgb(1,1,1),borderWidth:3*scale});
 const text=p.number;page6.drawText(text,{x:cx-font.widthOfTextAtSize(text,size)/2,y:cy-font.heightAtSize(size,{descender:false})/2,size,font,color:rgb(1,1,1)});
 placements.push({page:6,number:p.number,name:p.name,image:p.image,sourceSha256:sha(bytes),fullPhotoContained:true,numberBadgeClearOfPhoto:true,visibleTextRemoved:p.cleaned===true,box,photo:area});
}
const bodyBytes=await body.save();await fs.writeFile(dir+'/page-06.pdf',bodyBytes);
const replacement5=await PDFDocument.load(single),replacement6=await PDFDocument.load(bodyBytes),result=await PDFDocument.create();
// Copy unchanged pages together so shared photographs/fonts are not duplicated.
const retained=await result.copyPages(base,base.getPageIndices().filter(i=>i!==4&&i!==5));
const [five]=await result.copyPages(replacement5,[0]),[six]=await result.copyPages(replacement6,[0]);let retainedIndex=0;
for(let i=0;i<26;i++)result.addPage(i===4?five:i===5?six:retained[retainedIndex++]);
result.setTitle('Myeong Ga - Korean Barbecue Menu - Original Beef Photographs');result.setAuthor('Myeong Ga');
const bytes=await result.save();assert.ok(bytes.length<25*1024*1024);const expected=pageFingerprints(base,26);expected[4]=pageFingerprints(replacement5,1)[0];expected[5]=pageFingerprints(replacement6,1)[0];assert.deepEqual(pageFingerprints(await PDFDocument.load(bytes),26),expected);
const pdfPath=grillCorrected?'output/pdf/명가_메뉴북_불판바닥수정_26쪽.pdf':cleaned?'output/pdf/명가_메뉴북_생갈비사진문구삭제_26쪽.pdf':enhanced?'output/pdf/명가_메뉴북_생갈비선명도보정_26쪽.pdf':'output/pdf/명가_메뉴북_실제고기사진_26쪽.pdf';await fs.writeFile(pdfPath,bytes);
await fs.mkdir('output/menu-originals-20261220/fontcache',{recursive:true});const fontConfig=path.resolve('output/menu-originals-20261220/fontconfig.xml');
await fs.writeFile(fontConfig,'<fontconfig><dir>/System/Library/Fonts</dir><dir>/Library/Fonts</dir><cachedir>'+path.resolve('output/menu-originals-20261220/fontcache')+'</cachedir></fontconfig>');
const previews=[];
for(const n of [5,6]){const oldImage=config.pages[n-1].image_url,image='/'+folder.slice(5)+'/page-'+String(n).padStart(2,'0')+'.jpg';
 execFileSync('pdftoppm',['-f',String(n),'-l',String(n),'-singlefile','-scale-to-x','1588','-scale-to-y','2246','-jpeg','-jpegopt','quality=95',pdfPath,'dist'+image.replace(/\.jpg$/,'')],{env:{...process.env,FONTCONFIG_FILE:fontConfig},maxBuffer:1024*1024});
 config.pages[n-1].image_url=image;previews.push({page:n,sourceImage:release.originalPhotoEdition?.previews.find(p=>p.page===n)?.sourceImage||oldImage,previousImage:oldImage,image,sha256:sha(await fs.readFile('dist'+image))});
}
release.version=grillCorrected?'saenggalbi-grill-base-v2':cleaned?'20261220-saenggalbi-cleaned':enhanced?'20261220-saenggalbi-enhanced':'20261220-original-beef-photos';release.bytes=bytes.length;release.pdfSha256=sha(bytes);
release.collectedEdition.pages=release.collectedEdition.pages.map(p=>({...p,image:config.pages[p.number-1].image_url}));
release.additions.pages=release.additions.pages.map(p=>({...p,image:config.pages[p.number-1].image_url}));
release.publication={...release.publication,approval:grillCorrected?'사이트 메뉴에 적용해주고 메뉴판에 적용 / PDF':cleaned?'사진 오른쪽 아래 문구 삭제':enhanced?'2번 사진을 크게 보면 선명하지 않아 보정해줘':'이게 실제 사진이야 해당 메뉴 사진 바꿔주고 배포해 / 생갈비는 2번으로 통일',source:grillCorrected?'Owner photograph with AI-edited reference grill base':cleaned?'AI-enhanced short-rib photo with bottom-right text removed at owner request':enhanced?'Owner-supplied ribeye original and AI-enhanced short-rib original':'Owner-supplied original ribeye and short-rib photographs'};
release.originalPhotoEdition={baseCommit,pages:[5,6],unchangedPages:24,previews,photos:ORIGINAL_PHOTOS,pricesAndOrderPreserved:true,attributionRetained:grillCorrected||!cleaned,sourceAttributionRecorded:true};
if(grillCorrected)release.grillBaseEdition={baseCommit,pages:[5,6],unchangedPages:24,photo:ORIGINAL_PHOTOS[1].image,sourcePdfSha256:sha(original),status:'reviewed image applied to menu and PDF'};
await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',bytes);await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');
await fs.writeFile(dir+'/verification.json',JSON.stringify({...release.originalPhotoEdition,pdfPath,pdfSha256:sha(bytes),pdfBytes:bytes.length,pdfPages:26,onlinePages:27,placements},null,2)+'\n');
console.log(JSON.stringify({changedPages:[5,6],unchangedPages:24,pdfBytes:bytes.length,pdfSha256:sha(bytes)},null,2));
