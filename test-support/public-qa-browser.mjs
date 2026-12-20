const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {readFile,writeFile,mkdir} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import path from 'node:path';import assert from 'node:assert/strict';
const root=process.cwd(),base='http://127.0.0.1:8147',out='docs/previews/public-qa-20261220';await mkdir(out,{recursive:true});
const {fixture}=await import(pathToFileURL(path.join(root,'test-support/pos-fixture.mjs'))),{localizedPage}=await import(pathToFileURL(path.join(root,'server/seo.mjs')));
const f=await fixture();f.env.APP_ORIGIN=base;f.env.ASSETS.fetch=async req=>{const p=new URL(req.url).pathname;try{return new Response(await readFile('dist'+p))}catch{return new Response(await readFile('dist'+p+'.html'))}};
const site=JSON.parse(await readFile('dist/site.json','utf8'));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),p=await b.newPage({viewport:{width:1280,height:900}}),results=[],errors=[];let submissions=0;
p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',async route=>{const u=new URL(route.request().url());if(['fonts.googleapis.com','fonts.gstatic.com'].includes(u.hostname))return route.continue();if(u.origin!==base)return route.abort();
 if(u.pathname==='/api/booking-config')return route.fulfill({json:{ready:true}});
 if(u.pathname==='/api/public/site')return route.fulfill({json:site});
 if(u.pathname==='/api/reservations'){submissions++;return route.fulfill({json:{calendar:'BEGIN:VCALENDAR\nEND:VCALENDAR',ok:true}})}
 if(u.pathname.startsWith('/api/'))return route.fulfill({json:{}});
 if(/^\/(ko|th|en)(\/|$)/.test(u.pathname)){const response=await localizedPage(new Request(u.href),f.env);if(response)return route.fulfill({status:response.status,contentType:'text/html',body:await response.text()})}
 try{const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'}[path.extname(u.pathname)]||'application/octet-stream';return route.fulfill({body:await readFile('dist'+u.pathname),contentType:mime})}catch{return route.fulfill({status:404,body:''})}
});
try{
 for(const width of [1280,1440,1600]){
  await p.setViewportSize({width,height:900});await p.goto(base+'/th');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(350);
  const row=await p.evaluate(()=>{const nav=document.querySelector('.site-header>nav'),links=[...nav.querySelectorAll(':scope>a,:scope>.nav-menu>.nav-menu-link')],header=document.querySelector('.site-header').getBoundingClientRect();return {width:innerWidth,heights:links.map(n=>Number(n.getBoundingClientRect().height.toFixed(2))),positions:links.map(n=>({top:n.getBoundingClientRect().top,bottom:n.getBoundingClientRect().bottom})),items:links.length,navRight:nav.getBoundingClientRect().right,actionsLeft:document.querySelector('.header-actions').getBoundingClientRect().left,scroll:document.documentElement.scrollWidth,headerHeight:header.height}});
  console.log('HEADER',JSON.stringify(row));assert.equal(row.items,7);assert.ok(Math.max(...row.heights)-Math.min(...row.heights)<1);assert.ok(row.navRight<=row.actionsLeft+1);assert.ok(row.scroll<=width+1);results.push(row);await p.screenshot({path:out+'/th-header-'+width+'.png'});
 }
 await p.setViewportSize({width:390,height:844});await p.goto(base+'/th');await p.waitForTimeout(300);const banner=p.locator('#cookie-banner');assert.equal(await banner.isVisible(),true);await p.locator('.mobile-toggle').click();assert.equal(await banner.isVisible(),false);await p.locator('.mobile-toggle').click();assert.equal(await banner.isVisible(),true);results.push({cookieMenuRestored:true});
 for(const lang of ['ko','th','en']){
  await p.goto(base+'/'+lang);await p.waitForTimeout(250);await p.evaluate(()=>document.querySelector('#cookie-banner')?.setAttribute('hidden',''));
  const themes=await p.locator('.theme-switch button').evaluateAll(ns=>ns.map(n=>({text:n.textContent,aria:n.getAttribute('aria-label')})));assert.ok(themes.every(n=>n.text===n.aria));results.push({lang,themes});
  await p.evaluate(()=>document.querySelector('[data-reserve]').click());await p.locator('#reserve-dialog').waitFor();await p.waitForFunction(()=>!document.querySelector('#booking-submit').disabled);
  const form=p.locator('#booking-form');await form.locator('[name=name]').fill('Local fixture only');const date=new Date(Date.now()+2*86400000).toISOString().slice(0,10);await form.locator('[name=date]').fill(date);await p.locator('#booking-hour').selectOption('18');await p.locator('#booking-minute').selectOption('00');await form.locator('[name=consent]').check();
  await form.locator('[name=phone]').fill('abc');assert.equal(await form.locator('[name=phone]').evaluate(n=>n.checkValidity()),false);
  await form.locator('[name=phone]').fill('0812345678');await form.locator('[name=email]').fill('wrong@');assert.equal(await form.locator('[name=email]').evaluate(n=>n.checkValidity()),false);await form.locator('[name=email]').fill('');assert.equal(await form.evaluate(n=>n.checkValidity()),true);
  assert.equal(await form.locator('[data-booking-privacy]').getAttribute('href'),'/'+lang+'/privacy');assert.equal(await form.locator('[data-booking-privacy]').getAttribute('target'),'_blank');await p.locator('#booking-submit').click();await p.waitForFunction(()=>document.querySelector('#booking-calendar')&&!document.querySelector('#booking-calendar').hidden);results.push({lang,phoneRejected:true,emailOptional:true,badEmailRejected:true,mockSubmit:true});
  await p.goto(base+'/'+lang+'/terms');assert.equal(await p.locator('h1').count(),1);assert.equal(await p.locator('article').getAttribute('lang'),lang);await p.goto(base+'/'+lang+'/contact');assert.equal(await p.locator('main#main').count(),1);
 }
 await p.evaluate(()=>{const img=document.createElement('img');img.id='replacement-fixture';img.src='/assets/table-v2.jpg';document.body.append(img)});await p.waitForFunction(()=>document.querySelector('#replacement-fixture')?.hasAttribute('srcset'));await p.evaluate(()=>document.querySelector('#replacement-fixture').src='/media/fixture-owner.jpg');await p.waitForFunction(()=>document.querySelector('#replacement-fixture').getAttribute('src')==='/media/fixture-owner.jpg'&&!document.querySelector('#replacement-fixture').hasAttribute('srcset'));results.push({ownerReplacementPreserved:true});
 assert.equal(submissions,3);await writeFile(out+'/results.json',JSON.stringify({results,errors,submissions},null,2));console.log(JSON.stringify({results,errors,submissions}));
}finally{await b.close();f.close()}
