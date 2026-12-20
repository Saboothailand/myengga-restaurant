// Read-only UI verification against the isolated Wrangler local server.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const {chromium}=await import(process.env.MYEONGGA_PLAYWRIGHT_MODULE||'playwright');
const base='http://127.0.0.1:8147',out=process.env.MYEONGGA_UI_OUTPUT||'docs/previews/menu-additions-9p-20261220';await fs.mkdir(out,{recursive:true});
const release=JSON.parse(await fs.readFile('dist/menu-book-release.json','utf8')),results=[],viewPages=release.collectedEdition?.pages||release.additions.pages,count=viewPages.length,total=release.onlinePages;
const addition=id=>release.additions.pages.find(p=>p.id===id),first=viewPages[0].number,lunchPage=addition('lunch-menu-expanded').number;
const browser=await chromium.launch({headless:true,...(process.env.MYEONGGA_CHROMIUM_PATH?{executablePath:process.env.MYEONGGA_CHROMIUM_PATH}:{})});
try{
 for(const width of [1400,390])for(const language of ['ko','th','en']){
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},deviceScaleFactor:1,acceptDownloads:true});
  await context.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'||['data:','blob:'].includes(u.protocol)?route.continue():route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/'+language+'/menu-book#page='+first,{waitUntil:'domcontentloaded'});await page.waitForSelector('#book[aria-busy="false"]');
  assert.equal(await page.locator('#book-category option').count(),total);
  const waitForPage=async n=>{
   await page.waitForFunction(n=>{const s=document.querySelector('#page-number').textContent,range=s.split('/')[0].match(/\d+/g)?.map(Number)||[];return range.length&&(range.length===1?range[0]===n:range[0]<=n&&range[1]>=n)},n);
   await page.waitForFunction(()=>!document.querySelector('#book-category').disabled);
   const image=viewPages.find(p=>p.number===n)?.image;
   await page.waitForFunction(image=>{const node=image?[...document.images].find(im=>new URL(im.src).pathname===image):document.querySelector('.book-reservation-frame'),container=node?.closest('.book-flip-page');return node&&(!image||(node.complete&&node.naturalWidth>0))&&container&&getComputedStyle(container).display!=='none'&&container.getBoundingClientRect().width>0},image||null);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  };
  const show=async n=>{await page.locator('#book-category').selectOption(String(n-1));await waitForPage(n)};
  for(const p of viewPages){await show(p.number);if(p.label?.[language]){const alt=await page.evaluate(image=>[...document.images].find(im=>new URL(im.src).pathname===image)?.alt,p.image);assert.equal(alt,p.label[language]+' — '+p.number+' / '+total)}}
  await show(first);await page.screenshot({path:out+'/'+language+'-'+width+'-book.png',fullPage:true});
  if(language==='ko'&&release.additions.recommendations){
   const ids=width===390?['saenggalbi-signature','myeongga-table','signature-dishes-expanded']:['saenggalbi-signature','signature-dishes-expanded'];
   for(const id of ids){const n=addition(id).number;await show(n);await page.screenshot({path:out+'/'+language+'-'+width+'-crowns-page-'+n+'.png',fullPage:true})}
  }
  if(release.additions.reusedFeatureImages){for(const id of ['yangnyeom-gejang-feature','ganjang-gejang-feature']){const n=addition(id).number;await show(n);await page.screenshot({path:out+'/'+language+'-'+width+'-crab-page-'+n+'.png',fullPage:true})}}
  await show(first);
  const before=await page.locator('#page-number').textContent();await page.locator('#next').click();await page.waitForFunction(before=>document.querySelector('#page-number').textContent!==before,before);await page.waitForFunction(()=>!document.querySelector('#book-category').disabled);await page.locator('#previous').click();await waitForPage(first);
  await show(lunchPage);
  await page.locator('.viewer-options summary').click();await page.locator('#zoom-in').click();await page.waitForFunction(()=>document.querySelector('#zoom-value').textContent==='150%');await page.locator('#zoom-in').click();await page.waitForFunction(()=>document.querySelector('#zoom-value').textContent==='200%');await page.waitForFunction(()=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.book-flip-layer')).transform).a-2)<.001);
  const readability=await page.locator('img[src$="page-add-05.jpg"]').first().evaluate(im=>{const r=im.getBoundingClientRect(),renderedWidth=Math.min(r.width,r.height*im.naturalWidth/im.naturalHeight),scale=renderedWidth/(210*96/25.4);return {renderedPageWidth:Math.round(renderedWidth),menuNamePx:Number((15*96/72*scale).toFixed(1)),englishThaiPx:Number((9*96/72*scale).toFixed(1))}});
  if(width===390){await page.locator('.viewer-options summary').click();await page.screenshot({path:out+'/'+language+'-'+width+'-lunch-200.png',fullPage:true});const box=await page.locator('#book-viewport').boundingBox();await page.mouse.move(box.x+box.width*.8,box.y+box.height*.48);await page.mouse.down();await page.mouse.move(box.x+box.width*.2,box.y+box.height*.48,{steps:8});await page.mouse.up();await page.screenshot({path:out+'/'+language+'-'+width+'-lunch-200-right.png',fullPage:true});await page.locator('.viewer-options summary').click()}
  const downloadEvent=page.waitForEvent('download');await page.locator('#download').click();const download=await downloadEvent;const bytes=await fs.readFile(await download.path());assert.equal(createHash('sha256').update(bytes).digest('hex'),release.pdfSha256);
  await page.locator('#fit-page').click();await show(total);assert.equal(await page.locator('.book-reservation-frame').count(),1);
  const overflow=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth}));assert.ok(overflow.documentWidth<=width+1,JSON.stringify(overflow));assert.deepEqual(errors,[]);
  results.push({language,width,pageViews:count,pageCount:total,forwardBackward:true,zoom:'200%',bookingKeptLast:true,bookingSubmitted:false,pdfBytes:bytes.length,pdfMatches:true,horizontalOverflow:false,readability,pageErrors:errors,screenshot:language+'-'+width+'-book.png'});await context.close();console.log(language+' '+width+': passed');
 }
 const result={base,pdfSha256:release.pdfSha256,cases:results.length,pageViews:results.reduce((n,r)=>n+r.pageViews,0),results};await fs.writeFile(out+'/ui-verification.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({cases:result.cases,pageViews:result.pageViews,pdfDownloads:results.length,passed:true}));
}finally{await browser.close()}
