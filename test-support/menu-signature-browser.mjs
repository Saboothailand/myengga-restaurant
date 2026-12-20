import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const {chromium}=await import(process.env.MYEONGGA_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.MYEONGGA_BOOK_BASE||'http://127.0.0.1:8147';
const out=process.env.MYEONGGA_UI_OUTPUT||'docs/previews/menu-signature-layout-20261220',mode=base.includes('127.0.0.1')?'local':'production';
const release=JSON.parse(await fs.readFile('dist/menu-book-release.json')),config=JSON.parse(await fs.readFile('dist/menu-book-config.json'));
await fs.mkdir(out,{recursive:true});const results=[],browser=await chromium.launch({headless:true,...(process.env.MYEONGGA_CHROMIUM_PATH?{executablePath:process.env.MYEONGGA_CHROMIUM_PATH}:{})});
try{
 for(const width of [1400,390])for(const language of ['ko','th','en']){
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},reducedMotion:'reduce',acceptDownloads:true});
  await context.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname===new URL(base).hostname||['data:','blob:'].includes(u.protocol)?route.continue():route.abort()});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/'+language+'/menu-book#page=17',{waitUntil:'domcontentloaded'});await page.waitForSelector('#book[aria-busy="false"]');
  assert.equal(await page.locator('#book-category option').count(),27);
  const show=async n=>{
   await page.locator('#book-category').selectOption(String(n-1));
   await page.waitForFunction(n=>{const numbers=document.querySelector('#page-number').textContent.split('/')[0].match(/\d+/g)?.map(Number)||[];return numbers.length&&(numbers.length===1?numbers[0]===n:numbers[0]<=n&&numbers[1]>=n)},n);
   if(n<27)await page.waitForFunction(image=>{const im=[...document.images].find(im=>new URL(im.src).pathname===image),parent=im?.closest('.book-flip-page');return im?.complete&&im.naturalWidth>0&&parent&&getComputedStyle(parent).display!=='none'&&parent.getBoundingClientRect().width>0},config.pages[n-1].image_url);
   await page.waitForFunction(()=>document.querySelector('#book-viewer').dataset.flipState==='read');
   await page.evaluate(async()=>{const nodes=[...document.querySelectorAll('.book-flip-page')].filter(p=>getComputedStyle(p).display!=='none'&&p.getBoundingClientRect().width>0);await Promise.all(nodes.flatMap(p=>[...p.querySelectorAll('img')]).map(im=>im.decode().catch(()=>{})));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))});
  };
  await show(17);await page.screenshot({path:out+'/'+mode+'-'+language+'-'+width+'-page-17.jpg',type:'jpeg',quality:87,fullPage:true});
  const first=await page.locator('#page-number').textContent();await page.locator('#next').click();await page.waitForFunction(old=>document.querySelector('#page-number').textContent!==old,first);await page.waitForFunction(()=>!document.querySelector('#book-category').disabled);await page.locator('#previous').click();await show(17);
  await page.locator('.viewer-options summary').click();await page.locator('#zoom-in').click();await page.waitForFunction(()=>document.querySelector('#zoom-value').textContent==='150%');await page.locator('#zoom-in').click();await page.waitForFunction(()=>document.querySelector('#zoom-value').textContent==='200%');await page.waitForFunction(()=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.book-flip-layer')).transform).a-2)<.001);
  const readability=await page.locator('img[src*="menu-book-20261220-signature-layout"]').first().evaluate(im=>{const r=im.getBoundingClientRect(),pageWidth=Math.min(r.width,r.height*im.naturalWidth/im.naturalHeight),artWidth=pageWidth*(1600/2500)/(595/842);return {koreanPx:Number((artWidth/1600*50).toFixed(1)),thaiPx:Number((artWidth/1600*31).toFixed(1))}});
  if(width===390){assert.ok(readability.koreanPx>=18);assert.ok(readability.thaiPx>=11);await page.locator('.viewer-options summary').click();await page.screenshot({path:out+'/'+mode+'-'+language+'-'+width+'-page-17-200.jpg',type:'jpeg',quality:87,fullPage:true});await page.locator('.viewer-options summary').click()}
  let pdfChecked=false;if(language==='ko'&&width===390){const event=page.waitForEvent('download');await page.locator('#download').click();const download=await event,bytes=await fs.readFile(await download.path());assert.equal(createHash('sha256').update(bytes).digest('hex'),release.pdfSha256);pdfChecked=true}
  await page.locator('#fit-page').click();await page.waitForFunction(()=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.book-flip-layer')).transform).a-1)<.001);await page.locator('.viewer-options summary').click();
  for(const n of [1,2,16,17,18,27])await show(n);
  assert.equal(await page.locator('.book-reservation-frame').count(),1);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);assert.deepEqual(errors,[]);
  results.push({width,language,checkedPages:[1,2,16,17,18,27],forwardBackward:true,zoom:'200%',readability,pdfChecked,bookingSubmitted:false,overflow,pageErrors:errors});await context.close();console.log(language,width,'passed');
 }
 await fs.writeFile(out+'/'+mode+'-ui.json',JSON.stringify({base,cases:results.length,pdfSha256:release.pdfSha256,results},null,2)+'\n');
}finally{await browser.close()}
