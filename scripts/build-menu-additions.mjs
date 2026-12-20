// Build the six-page, --expanded nine-page, or --crab-features eleven-page sample.
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {recommendations,applyRecommendations} from '../design/menu-additions-20261220/recommendations.mjs';
import {expandedAdditions,expandForReadability} from '../design/menu-additions-20261220/expanded.mjs';
import {crabFeatures,renderCrabFeatures} from '../design/menu-additions-20261220/crab-features.mjs';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
import {additions,lunch,dishes,spirits,supporting,pending,renderAdditions} from '../design/menu-additions-20261220/content.mjs';
const withCrabs=process.argv.includes('--crab-features'),expanded=withCrabs||process.argv.includes('--expanded'),activeAdditions=withCrabs?[...expandedAdditions,...crabFeatures]:expanded?expandedAdditions:additions,count=activeAdditions.length,pdfPages=15+count,onlinePages=pdfPages+1;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);
const require=createRequire(import.meta.url),{createCanvas,loadImage}=require(process.env.MYEONGGA_CANVAS_MODULE||'@napi-rs/canvas');
const {chromium}=await import(process.env.MYEONGGA_PLAYWRIGHT_MODULE||'playwright');
const baseCommit='b0ad020',readBase=file=>execFileSync('git',['show',baseCommit+':'+file],{maxBuffer:40*1024*1024}),sha=b=>createHash('sha256').update(b).digest('hex');
const crabBaseCommit='47dcba6',readCrabBase=file=>execFileSync('git',['show',crabBaseCommit+':'+file],{maxBuffer:40*1024*1024});
async function preserveNineSamplePages(rendered,baseFile){
 const previous=await PDFDocument.load(readCrabBase(baseFile)),current=await PDFDocument.load(rendered),result=await PDFDocument.create();assert.equal(previous.getPageCount(),9);assert.equal(current.getPageCount(),11);
 for(const p of await result.copyPages(previous,previous.getPageIndices()))result.addPage(p);for(const p of await result.copyPages(current,[9,10]))result.addPage(p);
 const bytes=await result.save();assert.deepEqual(pageFingerprints(await PDFDocument.load(bytes),9),pageFingerprints(previous,9),'Preserve the approved nine-page sample');return bytes;
}
const oldPdf=readBase('dist/downloads/Myeongga_Menu_15Pages.pdf'),config=JSON.parse(readBase('dist/menu-book-config.json')),release=JSON.parse(readBase('dist/menu-book-release.json'));
assert.equal(sha(oldPdf),release.pdfSha256);
const menu=JSON.parse(await fs.readFile('dist/menu.json','utf8')),all=menu.flatMap(c=>c.items),assets='dist/assets/menu-book-additions',out=withCrabs?'output/menu-design/additions-11-pages':expanded?'output/menu-design/additions-9-pages':'output/menu-design/additions';
await fs.mkdir(assets,{recursive:true});await fs.mkdir(out,{recursive:true});await fs.mkdir('output/pdf',{recursive:true});
const reused=[...new Set([...lunch,...dishes])],thumbs={};
for(const [i,name] of reused.entries()){
 const m=all.find(m=>m.ko===name);assert.ok(m?.image&&!m.image.endsWith('.svg'),name+' has an existing dish image');
 const image=await loadImage('dist/'+m.image),cv=createCanvas(320,320),c=cv.getContext('2d'),scale=Math.max(320/image.width,320/image.height),w=image.width*scale,h=image.height*scale;
 c.drawImage(image,(320-w)/2,(320-h)/2,w,h);const file='mb-add-thumb-'+String(i+1).padStart(2,'0')+'-reused.jpg';await fs.writeFile(assets+'/'+file,cv.toBuffer('image/jpeg',92));thumbs[name]=file;
}
let html='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>명가 · 추가 메뉴 샘플 6장</title><link rel="stylesheet" href="/menu-additions-sample.css"></head><body><nav class="proof-nav"><span>명가 · 추가 메뉴 샘플 / 6 pages</span><a href="/ko/menu-book#page=16">메뉴북에서 보기 ↗</a></nav>'+renderAdditions(menu,thumbs)+'</body></html>';
html=html.replace('샘플 6장','샘플 '+count+'장').replace('/ 6 pages','/ '+count+' pages').replace('</head>','<link rel="stylesheet" href="/menu-additions-expanded.css"><link rel="stylesheet" href="/menu-recommendations.css"></head>');
if(withCrabs)html=html.replace('</head>','<link rel="stylesheet" href="/menu-crab-features.css"></head>');
await fs.writeFile('dist/menu-additions-sample.html',html);
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost'),file=path.resolve('dist','.'+decodeURIComponent(url.pathname));if(!file.startsWith(path.resolve('dist')+path.sep))throw Error('path');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file))}catch{res.writeHead(404).end('Not found')}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.MYEONGGA_CHROMIUM_PATH?{executablePath:process.env.MYEONGGA_CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:1000,height:1300},deviceScaleFactor:2});await page.goto(base+'/menu-additions-sample.html');
 if(expanded){await page.evaluate(expandForReadability,expandedAdditions);if(withCrabs)await page.evaluate(html=>document.body.insertAdjacentHTML('beforeend',html),renderCrabFeatures(menu));await page.evaluate(applyRecommendations,recommendations);await page.evaluate(count=>{document.querySelector('.proof-nav>span').textContent='명가 · 추가 메뉴 샘플 / '+count+' pages';document.title='명가 · 추가 메뉴 샘플 '+count+'장'},count);await fs.writeFile('dist/menu-additions-sample.html',await page.content())}
 await page.evaluate(async()=>{await Promise.all([document.fonts.load('28pt MenuMyeongjo','명가 정성'),document.fonts.load('10pt MenuThai','อาหารเกาหลี')]);await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))});
 const validation=await page.evaluate(()=>{
  const sheets=[...document.querySelectorAll('.sheet')],bounds=[];
  for(const [index,s] of sheets.entries()){
   const box=s.querySelector('.trim').getBoundingClientRect(),walk=document.createTreeWalker(s,NodeFilter.SHOW_TEXT);let n;
   while(n=walk.nextNode())if(n.textContent.trim()){const r=document.createRange();r.selectNodeContents(n);for(const b of r.getClientRects())if(b.width&&b.height&&(b.left<box.left+40||b.right>box.right-40||b.top<box.top+40||b.bottom>box.bottom-40))bounds.push({page:index+1,text:n.textContent.trim(),left:b.left-box.left,right:b.right-box.left,top:b.top-box.top,bottom:b.bottom-box.top})}
  }
  return {pages:sheets.length,recommendations:[...document.querySelectorAll('[data-recommendation-menu]')].map(n=>({menu:n.dataset.recommendationMenu,crowns:Number(n.dataset.crowns),icons:n.querySelectorAll('svg').length,kind:n.className})),fontsLoaded:document.fonts.check('28pt MenuMyeongjo','명가')&&document.fonts.check('10pt MenuThai','อาหาร'),brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),outsideSafety:bounds,prices:[...document.querySelectorAll('[data-price-source]')].map(n=>({name:n.dataset.priceSource,price:n.dataset.priceValue}))};
 });
 assert.equal(validation.pages,count);assert.ok(validation.fontsLoaded);assert.deepEqual(validation.brokenImages,[]);assert.deepEqual(validation.outsideSafety,[],'Text must remain inside the 12mm safe area');
 for(const m of validation.prices)assert.equal(m.price,all.find(a=>a.ko===m.name)?.price,m.name);
 if(expanded)for(const r of validation.recommendations){assert.equal(r.crowns,recommendations[r.menu]);assert.equal(r.icons,r.crowns)}
 const sheets=page.locator('.sheet');for(let i=0;i<count;i++){const number=String(i+1).padStart(2,'0'),file=out+'/add-'+number+'.jpg';if(withCrabs&&i<9)await fs.writeFile(file,readCrabBase(assets+'/page-add-'+number+'.jpg'));else await sheets.nth(i).screenshot({path:file,type:'jpeg',quality:96})}
 let samplePdf=await page.pdf({format:'A4',printBackground:true,preferCSSPageSize:true});if(withCrabs)samplePdf=await preserveNineSamplePages(samplePdf,'design/menu-additions-20261220/sample-9-pages.pdf');await fs.writeFile('output/pdf/Myeongga_Menu_Additions_'+count+'Pages_Sample.pdf',samplePdf);await fs.writeFile('design/menu-additions-20261220/sample-'+count+'-pages.pdf',samplePdf);
 if(withCrabs){const extra=await PDFDocument.load(samplePdf),crabPdf=await PDFDocument.create();for(const p of await crabPdf.copyPages(extra,[9,10]))crabPdf.addPage(p);crabPdf.setTitle('Myeong Ga - Spicy and Soy Marinated Crab');const bytes=await crabPdf.save();await fs.writeFile('design/menu-additions-20261220/crab-feature-pages.pdf',bytes);await fs.writeFile('output/pdf/Myeongga_Crab_Features_2Pages_Sample.pdf',bytes)}
 await page.evaluate(()=>document.body.classList.add('bleed'));await page.addStyleTag({content:'@page{size:216mm 303mm;margin:0}'});
 const bleedBytes=await page.pdf({printBackground:true,preferCSSPageSize:true});const bleed=await PDFDocument.load(bleedBytes),pt=72/25.4;for(const p of bleed.getPages()){p.setTrimBox(3*pt,3*pt,210*pt,297*pt);p.setBleedBox(0,0,216*pt,303*pt)}let bleedPdf=await bleed.save();if(withCrabs)bleedPdf=await preserveNineSamplePages(bleedPdf,'design/menu-additions-20261220/sample-9-pages-bleed.pdf');await fs.writeFile('output/pdf/Myeongga_Menu_Additions_'+count+'Pages_Bleed.pdf',bleedPdf);await fs.writeFile('design/menu-additions-20261220/sample-'+count+'-pages-bleed.pdf',bleedPdf);
 const original=await PDFDocument.load(oldPdf),extra=await PDFDocument.load(samplePdf),combined=await PDFDocument.create();assert.equal(extra.getPageCount(),count);assert.equal(original.getPageCount(),15);
 for(const p of await combined.copyPages(original,original.getPageIndices()))combined.addPage(p);for(const p of await combined.copyPages(extra,extra.getPageIndices()))combined.addPage(p);
 combined.setTitle('Myeong Ga Menu - '+pdfPages+' Pages with Sample Additions');combined.setAuthor('Myeong Ga');const merged=await combined.save();assert.ok(merged.length<25*1024*1024,'Keep combined PDF within Cloudflare asset limit');
 assert.deepEqual(pageFingerprints(await PDFDocument.load(merged)),pageFingerprints(original),'Preserve existing PDF content streams and embedded pictures');
 await fs.writeFile('design/menu-additions-20261220/base-page-fingerprints.json',JSON.stringify({commit:baseCommit,pdfSha256:sha(oldPdf),pages:pageFingerprints(original)},null,2)+'\n');
 await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',merged);await fs.writeFile('output/pdf/Myeongga_Menu_'+pdfPages+'Pages_Sample.pdf',merged);
 for(let i=0;i<count;i++){const number=String(i+1).padStart(2,'0');await fs.copyFile(out+'/add-'+number+'.jpg',assets+'/page-add-'+number+'.jpg')}
 const booking=config.pages.pop();config.pages.push(...activeAdditions.map((p,i)=>({sort_order:16+i,image_url:'/assets/menu-book-additions/page-add-'+String(i+1).padStart(2,'0')+'.jpg',label:{ko:p.ko,en:p.en,th:p.th},overlays:[],contact:null})),{...booking,sort_order:onlinePages});config.document.page_count=onlinePages;
 release.version=withCrabs?'20261220-crab-features-sample':expanded?'20261220-recommendations-sample':'20261220-additions-sample';release.pages=pdfPages;release.onlinePages=onlinePages;release.bytes=merged.length;release.pdfSha256=sha(merged);release.onlineReservationPage='Existing interactive booking form retained as page '+onlinePages;
 release.additions={status:'sample - owner confirmation pending',baseCommit,basePages:15,basePdfSha256:sha(oldPdf),pages:activeAdditions.map((p,i)=>({number:16+i,id:p.id,layout:p.type,image:config.pages[15+i].image_url,label:config.pages[15+i].label})),pending,recommendations:expanded?recommendations:{},generatedImages:7,reusedThumbnails:reused.length};
 if(withCrabs){release.additions.reusedFeatureImages=crabFeatures.map(p=>({name:p.ko,source:p.image}));release.additions.preservedSampleCommit=crabBaseCommit}
 await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');
 const manifest={...validation,baseCommit,basePdfSha256:sha(oldPdf),pdfPages,onlinePages,pdfBytes:merged.length,pdfSha256:sha(merged),generatedImages:7,reused:reused.map(name=>({name,source:all.find(m=>m.ko===name).image,file:thumbs[name]})),priceSources:[...new Set([...lunch,...dishes,...spirits,...supporting])].map(name=>{const m=all.find(m=>m.ko===name);return {name,price:m.price}}),pending};
 await fs.writeFile(out+'/verification.json',JSON.stringify(manifest,null,2)+'\n');await fs.writeFile('design/menu-additions-20261220/'+(withCrabs?'crab-verification.json':expanded?'expanded-verification.json':'verification.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({pages:pdfPages,onlinePages,bytes:merged.length,prices:validation.prices.length,outsideSafety:validation.outsideSafety.length},null,2));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
