import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './test-support/pos-fixture.mjs';
import worker from './server/worker.mjs';
import {translateAPI,limits} from './server/translate.mjs';
import {createSnapshot} from './server/backups.mjs';
import {unseal} from './server/vendor/gmp/accounts-security.mjs';
import {company,site} from './server/pos-dal.mjs';
import {detectLanguage,direction} from './dist/translate-languages.mjs';
import {geminiKey,mailKey,saveMailKey} from './server/mail-secret.mjs';
import {slipHtml} from './dist/translate-admin.mjs';
import {wav,playable,toBase64,fromBase64} from './dist/translate-audio.mjs';
import {translateWords} from './dist/translate-words.mjs';
import {translateAdminText} from './dist/admin-translations.mjs';

const who={user_id:'fixture-admin'},base='https://fixture.example';
const request=data=>new Request(base+'/api/admin/translate',data?{method:'POST',body:JSON.stringify(data)}:{});
const reply=(parts,extra={})=>Response.json({candidates:[{content:{parts},...extra}]});
async function withGemini(handler,work){
 const f=await fixture({engine:'web-v1'}),original=globalThis.fetch,calls=[];f.env.GEMINI_API_KEY='fixture-key';
 globalThis.fetch=async(url,options)=>{const call={url:String(url),options,body:JSON.parse(options.body)};calls.push(call);return handler(call,calls.length)};
 const send=async data=>(await translateAPI(request(data),f.env,who)).json();
 try{await work({f,calls,send})}finally{globalThis.fetch=original;f.close()}
}

test('translates, stores history, soft deletes and keeps the key out of the URL and response',()=>withGemini(()=>reply([{text:'thinking',thought:true},{text:' ไม่ใส่ผักชี '}]),async({f,calls,send})=>{
 const result=await send({action:'translate',text:'고수 빼 주세요',pair:'ko-th'});
 assert.deepEqual(result,{output:'ไม่ใส่ผักชี',source:'ko',target:'th',saved:true});
 assert.ok(!calls[0].url.includes('fixture-key'));assert.equal(calls[0].options.headers['x-goog-api-key'],'fixture-key');
 assert.equal(calls[0].body.contents[0].parts[0].text,'고수 빼 주세요');assert.match(calls[0].body.systemInstruction.parts[0].text,/either Korean or Thai/);
 const state=await send();assert.equal(state.items.length,1);assert.equal(state.items[0].source,'ko');assert.ok(!JSON.stringify(state).includes('fixture-key'));
 await send({action:'delete',id:state.items[0].id});assert.equal((await send()).items.length,0);
 assert.ok(f.sqlite.prepare("SELECT deleted_at FROM pos_records WHERE kind='translation'").get().deleted_at);
}));
test('history stays inside the company and is part of the encrypted backup',()=>withGemini(()=>reply([{text:'Hello'}]),async({f,send})=>{
 await send({action:'translate',text:'안녕하세요',pair:'en-ko'});await createSnapshot(f.env,'fixture');
 f.env.COMPANY_ID='another-company';assert.equal((await send()).items.length,0);
}));
test('rejects invalid input before any paid call',()=>withGemini(()=>assert.fail('called Gemini'),async({f,send})=>{
 for(const [data,status] of [[{action:'translate',text:'a',pair:'ko-ko'},400],[{action:'translate',text:'a',pair:'ko-xx'},400],[{action:'translate',text:'a'},400],[{action:'translate',text:' ',pair:'ko-th'},400],[{action:'translate',text:'가'.repeat(limits.text+1),pair:'ko-th'},413],[{action:'speak',text:'가'.repeat(limits.speak+1)},413],[{action:'transcribe',lang:'ko',audio:'not base64!'},400],[{action:'unknown'},400],[{action:'delete',id:'missing'},404]])
  await assert.rejects(()=>send(data),error=>error.status===status,JSON.stringify(data).slice(0,80));
 delete f.env.GEMINI_API_KEY;assert.equal((await send()).ready,false);
 await assert.rejects(()=>send({action:'translate',text:'a',pair:'en-th'}),error=>error.status===503);
}));
test('falls back when a model is gone, stops on quota, and never shows the provider message',async()=>{
 await withGemini((call,n)=>n===1?new Response('gone',{status:404}):reply([{text:'ok'}]),async({calls,send})=>{assert.equal((await send({action:'translate',text:'a',pair:'en-ko'})).output,'ok');assert.equal(calls.length,2)});
 await withGemini(()=>new Response('secret provider detail',{status:429}),async({calls,send})=>{await assert.rejects(()=>send({action:'translate',text:'a',pair:'en-ko'}),error=>error.status===429&&!error.message.includes('secret'));assert.equal(calls.length,1)});
 await withGemini(()=>reply([{text:'half'}],{finishReason:'MAX_TOKENS'}),async({send})=>assert.rejects(()=>send({action:'translate',text:'a',pair:'en-ko'}),error=>error.status===502));
});
test('returns the translation even when the history cannot be saved',()=>withGemini(()=>reply([{text:'ok'}]),async({f,send})=>{
 const batch=f.env.DB.batch;f.env.DB.batch=async()=>{throw Error('fixture')};
 try{assert.deepEqual(await send({action:'translate',text:'a',pair:'en-ko'}),{output:'ok',source:'en',target:'ko',saved:false})}finally{f.env.DB.batch=batch}
}));
test('voice input sends WAV; read aloud asks Google not to store the text',()=>withGemini(call=>call.url.endsWith('/v1beta/interactions')?Response.json({steps:[{type:'thought'},{type:'model_output',content:[{type:'audio',data:toBase64(wav(new Uint8Array(4),24000))}]}]}):reply([{text:'สวัสดี'}]),async({send,calls})=>{
 assert.deepEqual(await send({action:'transcribe',lang:'th',audio:toBase64(wav(new Uint8Array(4),16000))}),{text:'สวัสดี'});assert.equal(calls[0].body.contents[0].parts[0].inlineData.mimeType,'audio/wav');
 const spoken=await send({action:'speak',text:'สวัสดี'}),view=new DataView(await playable(spoken.audio).arrayBuffer());
 assert.equal(calls[1].body.store,false);assert.equal(calls[1].body.model,'gemini-3.8-flash-tts');assert.equal(view.getUint32(24,true),24000);assert.equal(view.getUint32(40,true),4);
}));
test('worker requires the administrator session and allows the microphone on the admin page only',async()=>{
 const f=await fixture({engine:'web-v1'}),ctx={waitUntil(){}};try{
  const denied=await worker.fetch(new Request(base+'/api/admin/translate',{headers:{Cookie:f.cc}}),f.env,ctx);assert.equal(denied.status,401);
  f.env.ASSETS={fetch:async()=>new Response('<html></html>')};
  assert.match((await worker.fetch(new Request(base+'/order'),f.env,ctx)).headers.get('Permissions-Policy'),/microphone=\(\)/);
  assert.match((await worker.fetch(new Request(base+'/admin'),f.env,ctx)).headers.get('Permissions-Policy'),/microphone=\(self\)/);
 }finally{f.close()}
});
test('80mm slip escapes text; language detection does not guess; copy has three languages',()=>{
 const html=slipHtml({input:'<img src=x onerror=alert(1)>',output:'မင်္ဂလာပါ\nb'});assert.ok(!html.includes('<img'));assert.match(html,/80mm auto/);assert.match(html,/မင်္ဂလာပါ<br>b/);
 assert.deepEqual(['안녕','สวัสดี','မင်္ဂလာပါ','hola'].map(detectLanguage),['ko','th','my','auto']);
 for(const source of Object.keys(translateWords))for(const language of ['en','th'])assert.ok(!/[가-힣]/.test(translateAdminText(source,language)),source);
});
test('pairs work both ways, cannot repeat and never run out',()=>withGemini(()=>reply([{text:'ok'}]),async({send})=>{
 assert.deepEqual((await send()).pairs,['ko-my','ko-th','my-th']);
 assert.deepEqual((await send({action:'add-pair',a:'en',b:'th'})).pairs,['ko-my','ko-th','my-th','en-th']);
 await assert.rejects(()=>send({action:'add-pair',a:'ko',b:'my'}),error=>error.status===409);
 await assert.rejects(()=>send({action:'add-pair',a:'ko',b:'ko'}),error=>error.status===400);
 await send({action:'remove-pair',a:'en',b:'th'});
 for(const [a,b] of [['th','my'],['ko','th']])await send({action:'remove-pair',a,b});
 await assert.rejects(()=>send({action:'remove-pair',a:'ko',b:'my'}),error=>error.status===400);
 assert.deepEqual((await send()).pairs,['ko-my']);
 assert.deepEqual(direction('안녕','สวัสดี','ko','th'),{source:'ko',target:'th'});assert.deepEqual(direction('สวัสดี','안녕','ko','th'),{source:'th',target:'ko'});
 assert.deepEqual(direction('hello','안녕','en','ko'),{source:'en',target:'ko'});assert.deepEqual(direction('안녕','hello','en','ko'),{source:'ko',target:'en'});
}));
test('the Gemini key is checked, stored encrypted, kept out of backups and never returned',async()=>{
 const f=await fixture({engine:'web-v1'}),original=globalThis.fetch,key='AIza'+'x'.repeat(35);let status=200;
 f.env.ACCOUNTS_SESSION_WRAP_KEY='ab'.repeat(32);
 const call=async data=>(await translateAPI(new Request(base+'/api/admin/gemini-connection',data?{method:'POST',body:JSON.stringify(data)}:{}),f.env,who)).json();
 globalThis.fetch=async(url,options)=>{assert.ok(!String(url).includes(key));assert.equal(options.headers['x-goog-api-key'],key);return new Response('secret provider detail',{status})};
 try{
  assert.deepEqual(await call(),{saved:false,checked:true});
  await assert.rejects(()=>call({apiKey:'short'}),error=>error.status===400);
  status=400;await assert.rejects(()=>call({apiKey:key}),error=>error.status===400&&!error.message.includes('secret'));assert.equal((await call()).saved,false);
  status=500;await assert.rejects(()=>call({apiKey:key}),error=>error.status===502);assert.equal((await call()).saved,false);
  status=429;assert.deepEqual(await call({apiKey:key}),{ok:true,checked:false});assert.deepEqual(await call(),{saved:true,checked:false});
  status=200;assert.deepEqual(await call({apiKey:key}),{ok:true,checked:true});assert.deepEqual(await call(),{saved:true,checked:true});
  const row=f.sqlite.prepare("SELECT body FROM documents WHERE key='private-gemini'").get();assert.ok(!row.body.includes(key));
  f.env.GEMINI_API_KEY='older-secret';assert.equal(await geminiKey(f.env),key);
  let sealed;const put=f.env.MEDIA.put.bind(f.env.MEDIA);f.env.MEDIA.put=async(name,value,...rest)=>{sealed=typeof value==='string'?value:await new Response(value).text();return put(name,value,...rest)};
  await createSnapshot(f.env,'fixture');const snapshot=await unseal(sealed,f.env.ACCOUNTS_SESSION_WRAP_KEY+'|backups|'+company(f.env)+'|'+site),keys=snapshot.tables.documents.map(d=>d.key);
  assert.ok(keys.includes('site'));assert.ok(!keys.some(k=>k.startsWith('private-')));assert.ok(!JSON.stringify(snapshot).includes(JSON.parse(row.body).cipher));
  await saveMailKey(f.env,'re_'+'y'.repeat(20),'fixture');assert.equal(await mailKey(f.env),'re_'+'y'.repeat(20));assert.equal(await geminiKey(f.env),key);
 }finally{globalThis.fetch=original;f.close()}
});

test('the three restaurant pairs support all six translation directions',()=>{
 const cases=[['ko-my','안녕하세요','မင်္ဂလာပါ','ko','my'],['ko-my','မင်္ဂလာပါ','안녕하세요','my','ko'],['ko-th','감사합니다','ขอบคุณ','ko','th'],['ko-th','ขอบคุณ','감사합니다','th','ko'],['my-th','ကျေးဇူးတင်ပါတယ်','สวัสดี','my','th'],['my-th','สวัสดี','ကျေးဇူးတင်ပါတယ်','th','my']];
 return withGemini(call=>reply([{text:cases.find(c=>c[1]===call.body.contents[0].parts[0].text)[2]}]),async({send})=>{
  for(const [pair,text,output,source,target] of cases){const result=await send({action:'translate',pair,text});assert.equal(result.output,output);assert.equal(result.source,source);assert.equal(result.target,target)}
 });
});

test('paired voice detects either spoken language and keeps its original script without a language selector',()=>withGemini((call,n)=>reply([{text:n===1?'မင်္ဂလာပါ':'สวัสดี'}]),async({calls,send})=>{
 const audio=toBase64(wav(new Uint8Array(8),16000));
 assert.deepEqual(await send({action:'transcribe',pair:'my-th',audio}),{text:'မင်္ဂလာပါ'});
 assert.deepEqual(await send({action:'transcribe',pair:'my-th',audio}),{text:'สวัสดี'});
 for(const call of calls){const instruction=call.body.contents[0].parts[1].text;assert.match(instruction,/Burmese/);assert.match(instruction,/Thai/);assert.match(instruction,/Do not translate/);assert.match(instruction,/Detect which language/)}
 for(const pair of ['my-my','xx-th','my-th-ko'])await assert.rejects(()=>send({action:'transcribe',pair,audio}),e=>e.status===400);
}));
