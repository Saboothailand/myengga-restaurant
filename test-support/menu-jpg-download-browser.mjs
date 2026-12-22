import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const {chromium}=await import('/Users/kimhwan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const base=process.env.PHOTO_BASE||'http://127.0.0.1:8148',local=base.includes('127.0.0.1'),phase=local?'local':'production',out='docs/previews/menu-jpg-download-20261222';await fs.mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex'),release=JSON.parse(await fs.readFile('dist/menu-book-release.json')),menu=JSON.parse(await fs.readFile('dist/menu.json'));
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),context=await browser.newContext(),page=await context.newPage(),errors=[],rows=[];page.on('pageerror',e=>errors.push(e.message));let fixture;
if(local){fixture=await(await import('./pos-fixture.mjs')).fixture();const worker=(await import('../server/worker.mjs')).default;fixture.env.APP_ORIGIN=base;fixture.env.PUBLIC_ORIGIN=base;fixture.env.COMPANY_ID=JSON.parse(await fs.readFile('dist/menu-book-config.json')).company_id;
 fixture.env.ASSETS.fetch=async req=>{try{const f='dist'+new URL(req.url).pathname,b=await fs.readFile(f).catch(()=>fs.readFile(f+'.html')),mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf'}[path.extname(f)]||'text/html';return new Response(b,{headers:{'Content-Type':mime}})}catch{return new Response('Not found',{status:404})}};
 await context.route('**/*',async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();if(r.method()!=='GET')return route.fulfill({json:{ok:true}});const res=await worker.fetch(new Request(r.url()),fixture.env,{waitUntil:()=>{}});await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())})});}
try{
 const config=JSON.parse(await fs.readFile('dist/menu-book-config.json'));
 const expected=[...config.pages].sort((a,b)=>a.sort_order-b.sort_order);
 for(const lang of ['ko','en','th'])for(const width of [390,1400]){
  await page.setViewportSize({width,height:width===390?844:1000});
  await page.goto(base+'/'+lang+'/menu-book');await page.locator('#book[aria-busy="false"]').waitFor();
  const targets=lang==='ko'&&width===390?Array.from({length:27},(_,i)=>i+1):[1,5,27];
  for(const n of targets){
   await page.locator('#book-category').selectOption(String(n-1));
   await page.waitForFunction(()=>document.querySelector('#book-viewer').dataset.flipState!=='flipping');
   const buttons=page.locator('#page-downloads button');
   for(const button of await buttons.all()){
    const number=Number(await button.getAttribute('data-page'));
    await button.waitFor({state:'visible'});assert.equal(await button.isEnabled(),true);
    const pending=page.waitForEvent('download');await button.click();const download=await pending;
    assert.equal(download.suggestedFilename(),`Myeongga_Menu_Page_${String(number).padStart(2,'0')}.jpg`);
    const actual=await fs.readFile(await download.path()),original=await fs.readFile('dist'+new URL(expected[number-1].image_url,base).pathname);
    assert.equal(sha(actual),sha(original));rows.push({lang,width,page:number,bytes:actual.length,sha256:sha(actual)});
   }
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:out+'/'+phase+'-'+lang+'-'+width+'.jpg'});
 }
 await page.setViewportSize({width:390,height:844});await page.goto(base+'/ko/menu-book');await page.locator('#book[aria-busy="false"]').waitFor();
 await page.locator('#next').click();await page.waitForFunction(()=>document.querySelector('#page-downloads button')?.dataset.page==='2'&&!document.querySelector('#page-downloads button').disabled);
 await page.locator('#previous').click();await page.waitForFunction(()=>document.querySelector('#page-downloads button')?.dataset.page==='1'&&!document.querySelector('#page-downloads button').disabled);
 if(!local){await page.locator('.viewer-options').evaluate(d=>d.open=true);const pdfPending=page.waitForEvent('download');await page.locator('#download').click();const pdf=await pdfPending;assert.equal(sha(await fs.readFile(await pdf.path())),release.pdfSha256);}
 if(local){
  await page.setViewportSize({width:390,height:844});await page.goto(base+'/ko/menu-book');await page.locator('#book[aria-busy="false"]').waitFor();
  const imageURL=new URL(expected[0].image_url,base).href;
  await context.route(imageURL,route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.locator('#page-downloads button').click();await page.locator('#page-download-status').filter({hasText:'다시 시도'}).waitFor();assert.equal(await page.locator('#page-downloads button').isEnabled(),true);
  await context.unroute(imageURL);
  const retry=page.waitForEvent('download');await page.locator('#page-downloads button').click();await retry;
  assert.equal(await page.locator('#page-download-status').textContent(),'');
 }
 assert.deepEqual(errors,[]);await fs.writeFile(out+'/'+phase+'-ui.json',JSON.stringify({base,downloads:rows,errors,failureRetryTested:local,operationalFormsSubmitted:false},null,2)+'\n');console.log(JSON.stringify({phase,downloads:rows.length,errors}));
}finally{await browser.close();fixture?.close()}
