import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=process.cwd(),base='http://print.local';const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});const p=await browser.newPage();let calls=0;
await p.context().route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();try{if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});const file=path.resolve(root,'dist','.'+u.pathname);assert.ok(file.startsWith(path.resolve(root,'dist')+path.sep));return route.fulfill({contentType:u.pathname.endsWith('.woff2')?'font/woff2':'text/javascript',body:await readFile(file)})}catch{return route.fulfill({status:404,body:'Not found'})}});
await p.goto(base);await p.evaluate(async()=>{window.printModule=await import('/slip-print.mjs');window.textModule=await import('/text-print-admin.mjs');window.translateModule=await import('/translate-admin.mjs')});
for(const kind of ['text','translation','long']){
 const result=await p.evaluate(async kind=>{let html=kind==='translation'?window.translateModule.slipHtml({input:'안녕하세요\n땅콩 알레르기',output:'สวัสดี\nမြေပဲ ဓာတ်မတည့်မှု'}):window.textModule.textSlipHtml(kind==='long'?'한글 ภาษาไทย မြန်မာ\n'.repeat(160):'한글\nภาษาไทย\nမြန်မာစာ\n<script>');const f=document.createElement('iframe');document.body.append(f);f.contentDocument.open();f.contentDocument.write(html);f.contentDocument.close();const result=await window.printModule.rasterizeSlip(f.contentDocument);const doc=f.contentDocument;return{...result,images:doc.images.length,allLoaded:[...doc.images].every(i=>i.naturalWidth>0),width:doc.body.getBoundingClientRect().width,text:doc.querySelector('.slip-raster').getAttribute('aria-label'),scripts:doc.scripts.length,css:[...doc.styleSheets].flatMap(s=>[...s.cssRules].map(r=>r.cssText)).join('\n')}} ,kind);
 assert.ok(result.images>0&&result.allLoaded);assert.equal(result.scripts,0);assert.ok(result.width<=273);assert.match(result.text,kind==='translation'?/안녕하세요/:/한글/);assert.match(result.css,/size: auto/);console.log(kind,JSON.stringify({rows:result.rowCount,width:result.width,images:result.images}));
}
// The actual UI transport must invoke exactly one native print request without opening a popup.
await p.evaluate(()=>{
 window.alerts=[];window.printCalls=0;window.openCalls=0;window.open=()=>{window.openCalls++;throw Error('Unexpected popup')};
 const original=document.body.append.bind(document.body);document.body.append=(...nodes)=>{original(...nodes);for(const n of nodes)if(n.tagName==='IFRAME')window.lastFrame=n};
 window.printModule.openRasterSlip(window.textModule.textSlipHtml('한글 ไทย မြန်မာ'),m=>window.alerts.push(m));
 window.lastFrame.contentWindow.print=()=>{window.printCalls++;window.lastFrame.contentWindow.dispatchEvent(new Event('afterprint'))};
});
await p.waitForFunction(()=>window.printCalls===1||window.alerts.length,null,{polling:100});
assert.deepEqual(await p.evaluate(()=>window.alerts),[]);assert.equal(await p.evaluate(()=>window.openCalls),0);assert.equal(browser.contexts()[0].pages().length,1);assert.equal(await p.evaluate(()=>window.lastFrame.contentDocument.images.length>0),true);assert.equal(await p.evaluate(()=>window.lastFrame.contentDocument.querySelectorAll('button').length),0);assert.equal(await p.evaluate(()=>window.printCalls),1);
await browser.close();console.log('PASS: 3 raster documents; one native print request, no visible popup, no second print button; no physical printing performed');
