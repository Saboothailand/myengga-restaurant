import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './test-support/pos-fixture.mjs';
import worker from './server/worker.mjs';
import {translateAPI,limits} from './server/translate.mjs';
import {createSnapshot} from './server/backups.mjs';
import {detectLanguage} from './dist/translate-languages.mjs';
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
 const result=await send({action:'translate',text:'고수 빼 주세요',source:'auto',target:'th'});
 assert.deepEqual(result,{output:'ไม่ใส่ผักชี',saved:true});
 assert.ok(!calls[0].url.includes('fixture-key'));assert.equal(calls[0].options.headers['x-goog-api-key'],'fixture-key');
 assert.equal(calls[0].body.contents[0].parts[0].text,'고수 빼 주세요');assert.match(calls[0].body.systemInstruction.parts[0].text,/into Thai/);
 const state=await send();assert.equal(state.items.length,1);assert.equal(state.items[0].source,'ko');assert.ok(!JSON.stringify(state).includes('fixture-key'));
 await send({action:'delete',id:state.items[0].id});assert.equal((await send()).items.length,0);
 assert.ok(f.sqlite.prepare("SELECT deleted_at FROM pos_records WHERE kind='translation'").get().deleted_at);
}));
test('history stays inside the company and is part of the encrypted backup',()=>withGemini(()=>reply([{text:'Hello'}]),async({f,send})=>{
 await send({action:'translate',text:'안녕하세요',source:'ko',target:'en'});await createSnapshot(f.env,'fixture');
 f.env.COMPANY_ID='another-company';assert.equal((await send()).items.length,0);
}));
test('rejects invalid input before any paid call',()=>withGemini(()=>assert.fail('called Gemini'),async({f,send})=>{
 for(const [data,status] of [[{action:'translate',text:'a',source:'ko',target:'ko'},400],[{action:'translate',text:'a',source:'ko',target:'xx'},400],[{action:'translate',text:' ',source:'ko',target:'th'},400],[{action:'translate',text:'가'.repeat(limits.text+1),source:'ko',target:'th'},413],[{action:'speak',text:'가'.repeat(limits.speak+1)},413],[{action:'transcribe',lang:'ko',audio:'not base64!'},400],[{action:'unknown'},400],[{action:'delete',id:'missing'},404]])
  await assert.rejects(()=>send(data),error=>error.status===status,JSON.stringify(data).slice(0,80));
 delete f.env.GEMINI_API_KEY;assert.equal((await send()).ready,false);
 await assert.rejects(()=>send({action:'translate',text:'a',source:'en',target:'th'}),error=>error.status===503);
}));
test('falls back when a model is gone, stops on quota, and never shows the provider message',async()=>{
 await withGemini((call,n)=>n===1?new Response('gone',{status:404}):reply([{text:'ok'}]),async({calls,send})=>{assert.equal((await send({action:'translate',text:'a',source:'en',target:'ko'})).output,'ok');assert.equal(calls.length,2)});
 await withGemini(()=>new Response('secret provider detail',{status:429}),async({calls,send})=>{await assert.rejects(()=>send({action:'translate',text:'a',source:'en',target:'ko'}),error=>error.status===429&&!error.message.includes('secret'));assert.equal(calls.length,1)});
 await withGemini(()=>reply([{text:'half'}],{finishReason:'MAX_TOKENS'}),async({send})=>assert.rejects(()=>send({action:'translate',text:'a',source:'en',target:'ko'}),error=>error.status===502));
});
test('returns the translation even when the history cannot be saved',()=>withGemini(()=>reply([{text:'ok'}]),async({f,send})=>{
 const batch=f.env.DB.batch;f.env.DB.batch=async()=>{throw Error('fixture')};
 try{assert.deepEqual(await send({action:'translate',text:'a',source:'en',target:'ko'}),{output:'ok',saved:false})}finally{f.env.DB.batch=batch}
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
