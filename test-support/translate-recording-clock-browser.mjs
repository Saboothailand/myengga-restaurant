const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd(),base='http://127.0.0.1:8147',out='docs/previews/focused-translate';await mkdir(out,{recursive:true});
const browser=await (process.env.WEBKIT?webkit.launch({headless:true}):chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}));
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('myengga-admin-language','ko');localStorage.setItem('myengga-admin-color-theme','white')});
const docs=Object.fromEntries(await Promise.all([['site','site.json'],['menu','menu.json'],['magazine','news.json']].map(async([key,file])=>[key,{revision:0,body:JSON.parse(await readFile(path.join(root,'dist',file),'utf8'))}])));
await p.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();
 if(u.pathname==='/api/admin/translate'&&route.request().method()==='POST'){const data=route.request().postDataJSON();if(data.action==='transcribe'){assert.equal(data.pair,'ko-my');assert.equal(data.lang,undefined);await new Promise(r=>setTimeout(r,2000));return route.fulfill({json:{text:'မြန်မာ အသံ'}})}return route.fulfill({json:{output:'สวัสดี',source:'ko',target:'th',saved:true}})}
 if(u.pathname.startsWith('/api/')){
  const data=u.pathname==='/api/admin/state'?{user:{name:'교육 화면'},documents:docs}:u.pathname==='/api/admin/checklists'?{dashboard:[{name:{ko:'오픈',en:'Open',th:'เปิดร้าน'},complete:false,alerts:[]}]}:u.pathname==='/api/admin/stock'?{low:[{id:'fixture'}]}:u.pathname==='/api/admin/translate'?{ready:true,limits:{text:3000},pairs:['ko-my','ko-th','my-th'],items:[]}:u.pathname==='/api/admin/pos/orders'?{orders:[],items:[]}:{orders:[],items:[]};
  return route.fulfill({json:data});
 }
 try{const file=u.pathname==='/admin'?'admin.html':u.pathname.slice(1);const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'}[path.extname(file)]||'application/octet-stream';return route.fulfill({body:await readFile(path.join(root,'dist',file)),contentType:mime})}catch{return route.fulfill({status:404,body:''})}
});


await p.addInitScript(()=>{
 window.speechCalls=0;window.lastSpeech=null;window.trackStops=0;window.mediaRecorder=null;
 window.SpeechRecognition=class{constructor(){window.lastSpeech=this}start(){window.speechCalls++}stop(){this.onend?.()}abort(){this.onend?.()}};
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:()=>new Promise(resolve=>window.grantMic=()=>resolve({getTracks:()=>[{stop(){window.trackStops++}}]}))}});
 window.MediaRecorder=class{constructor(){this.state='inactive';window.mediaRecorder=this}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['fixture-audio'],{type:'audio/wav'})});this.onstop?.()}};
 window.AudioContext=class{async decodeAudioData(){return {duration:.1}}async close(){}};
 window.OfflineAudioContext=class{constructor(){this.destination={}}createBufferSource(){return {connect(){},start(){}}}async startRendering(){return {getChannelData:()=>new Float32Array(1600)}}};
});

try{
 await p.clock.install({time:new Date('2026-12-20T09:30:00+07:00')});
 await p.goto(base+'/admin?section=translate');await p.locator('.translation-desk').waitFor();const voice=p.locator('.translate-main-actions .translate-icon-button').first();
 assert.equal(await p.locator('.translate-recording-meter').isVisible(),false);await voice.click();assert.equal(await p.locator('.translate-recording-meter').isVisible(),false);await p.evaluate(()=>window.grantMic());await p.waitForFunction(()=>window.mediaRecorder?.state==='recording');
 assert.equal(await p.locator('.translate-recording-meter').isVisible(),true);await p.clock.fastForward(1100);assert.equal(await p.locator('.translate-recording-clock').innerText(),'00:01 / 00:30');await p.screenshot({path:out+'/recording-390.png',fullPage:true});for(const theme of ['white','black']){await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);const contrast=await p.evaluate('('+await readFile(path.join(root,'test-support/contrast-browser.js'),'utf8')+')()');assert.equal(contrast.failures.length,0,JSON.stringify(contrast.failures));}
 await p.clock.fastForward(29000);assert.equal(await p.locator('.translate-recording-clock').innerText(),'00:30 / 00:30');assert.equal(await p.locator('.translate-recording-caption').innerText(),'녹음 완료');assert.equal(await p.locator('.translate-voice-status').innerText(),'음성 인식 중…');assert.equal(await p.evaluate(()=>window.mediaRecorder.state),'inactive');assert.ok(await p.evaluate(()=>window.trackStops>0));
 await p.waitForFunction(()=>document.querySelector('textarea').value.includes('မြန်မာ အသံ'));assert.equal(await p.locator('.translate-recording-meter').isVisible(),false);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({startsAfterMic:true,oneSecond:true,thirtySecondAutoStop:true,completionVisible:true,hiddenWhenDone:true,errors}));
}finally{await browser.close()}
