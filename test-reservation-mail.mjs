import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './test-support/pos-fixture.mjs';
import worker from './server/worker.mjs';
import * as db from './server/dal.mjs';
import {saveMailKey,mailKey} from './server/mail-secret.mjs';
import {mailReady} from './server/mail.mjs';
const settings={restaurantEmail:'restaurant@fixture.example',fromEmail:'reservations@fixture.example'};
async function setup({fromEmail=settings.fromEmail,withKey=true}={}){
 const f=await fixture();Object.assign(f.env,{APP_ORIGIN:'http://localhost',LOCAL_ADMIN:'true'});
 const site=JSON.parse(await readFile('dist/site.json','utf8'));Object.assign(site.settings,settings,{fromEmail});await db.save(f.env,'site',site,0,'fixture','예약 이메일 설정 검증');
 if(withKey)await saveMailKey(f.env,'re_synthetic_fixture_mail_key_123456','fixture');
 const call=async(path,data)=>{const r=await worker.fetch(new Request('http://localhost'+path,{method:data?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined}),f.env,{waitUntil:p=>p.catch(()=>{})});return {status:r.status,data:await r.json()}};
 const b={requestId:crypto.randomUUID(),name:'예약 이메일 테스트',email:'guest@fixture.example',phone:'000000000',date:new Date(Date.now()+2*86400000).toISOString().slice(0,10),time:'18:26',guests:4,space:'room',notes:'격리 테스트 자료',consent:true};
 return {f,call,b,site};
}
function provider(t,handler){const sent=[];t.mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(url,'https://api.resend.com/emails');const payload=JSON.parse(options.body);sent.push({payload,key:options.headers['Idempotency-Key']});return handler?handler(payload,sent.length):new Response(JSON.stringify({id:'fixture-mail-'+sent.length}),{status:200})});return sent}
test('saved encrypted mail key plus both addresses enables bookings and sends separate notices to the restaurant and guest',async t=>{
 const {f,call,b}=await setup();try{const sent=provider(t);assert.equal((await call('/api/booking-config')).data.ready,true);const result=await call('/api/reservations',b);assert.equal(result.status,200);assert.equal(result.data.mail.sent,true);assert.equal(sent.length,2);assert.deepEqual(sent.map(x=>x.payload.to[0]).sort(),[settings.restaurantEmail,b.email].sort());assert.ok(sent.every(x=>x.payload.from===settings.fromEmail&&x.payload.reply_to===settings.restaurantEmail));assert.ok(sent.every(x=>x.payload.text.includes('18:26')&&x.payload.text.includes('4명')));assert.equal((await db.getBooking(f.env,b.requestId)).status,'pending');assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM mail_jobs WHERE status='sent'").get().n,2);
 }finally{f.close()}
});
test('saving the API key alone does not enable booking when the sender address is empty',async t=>{
 const {f,call,b}=await setup({fromEmail:''});try{const sent=provider(t);assert.ok(await mailKey(f.env));assert.equal((await call('/api/booking-config')).data.ready,false);assert.equal((await call('/api/reservations',b)).status,503);assert.equal(sent.length,0);assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM reservations').get().n,0);}finally{f.close()}
});
test('missing key blocks live booking even when both addresses exist',async t=>{
 const {f,call,b}=await setup({withKey:false});try{const sent=provider(t);assert.equal(await mailReady(f.env,settings),false);assert.equal((await call('/api/reservations',b)).status,503);assert.equal(sent.length,0);}finally{f.close()}
});
test('repeat submission with the same request id does not duplicate bookings or delivered notices',async t=>{
 const {f,call,b}=await setup();try{const sent=provider(t);assert.equal((await call('/api/reservations',b)).status,200);assert.equal((await call('/api/reservations',b)).status,200);assert.equal(sent.length,2);assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM reservations').get().n,1);assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM mail_jobs').get().n,2);}finally{f.close()}
});
test('partial delivery failure keeps the booking and retries only the failed recipient with the same idempotency key',async t=>{
 const {f,call,b}=await setup();try{let fail=true;const sent=provider(t,p=>p.to[0]===b.email&&fail?new Response(JSON.stringify({message:'fixture failure'}),{status:429}):new Response(JSON.stringify({id:'fixture-mail-ok'}),{status:200}));const result=await call('/api/reservations',b);assert.equal(result.status,200);assert.equal(result.data.mail.sent,false);assert.equal(result.data.mail.pending,1);assert.ok(await db.getBooking(f.env,b.requestId));const guestKey=sent.find(s=>s.payload.to[0]===b.email).key;fail=false;const retry=await call('/api/admin/reservation',{id:b.requestId,action:'retry'});assert.equal(retry.data.mail.sent,true);assert.equal(sent.length,3);assert.equal(sent[2].payload.to[0],b.email);assert.equal(sent[2].key,guestKey);assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM mail_jobs WHERE status='sent'").get().n,2);}finally{f.close()}
});
test('restaurant confirmation sends a distinct confirmed email to both recipients',async t=>{
 const {f,call,b}=await setup();try{const sent=provider(t);await call('/api/reservations',b);const confirmation=await call('/api/admin/reservation',{id:b.requestId,action:'confirm'});assert.equal(confirmation.status,200);assert.equal(confirmation.data.mail.sent,true);assert.equal(sent.length,4);assert.ok(sent.slice(2).every(s=>s.payload.subject.includes('확정')));assert.equal((await db.getBooking(f.env,b.requestId)).status,'confirmed');assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM mail_jobs').get().n,4);}finally{f.close()}
});
test('provider rejection records redacted diagnostics but does not expose them to booking guests',async t=>{
 const {f,call,b}=await setup();try{provider(t,()=>new Response(JSON.stringify({name:'validation_error',message:'Sender domain not verified. re_sensitive_test_key_123456 Bearer hidden-secret'}),{status:403}));const r=await call('/api/reservations',b);assert.equal(r.data.mail.sent,false);assert.equal(r.data.mail.pending,2);assert.doesNotMatch(JSON.stringify(r.data),/Sender domain|hidden-secret|sensitive/);const error=f.sqlite.prepare('SELECT last_error FROM mail_jobs LIMIT 1').get().last_error;assert.match(error,/403.*validation_error.*Sender domain/);assert.doesNotMatch(error,/re_sensitive|hidden-secret/);}finally{f.close()}
});
test('a proven domain-restricted key disables booking readiness until a different credential is saved',async t=>{
 const {f,call,b}=await setup();try{provider(t,()=>new Response(JSON.stringify({message:'This API key is not authorized to send emails from fixture.example'}),{status:403}));assert.equal((await call('/api/reservations',b)).data.mail.sent,false);assert.equal((await call('/api/booking-config')).data.ready,false);assert.equal((await call('/api/reservations',b)).status,503);await saveMailKey(f.env,'re_new_synthetic_fixture_key_123456','fixture');assert.equal((await call('/api/booking-config')).data.ready,true);}finally{f.close()}
});
test('temporary delivery failures leave booking readiness available for queued retries',async t=>{
 const {f,call,b}=await setup();try{provider(t,()=>new Response(JSON.stringify({message:'Rate limit exceeded'}),{status:429}));assert.equal((await call('/api/reservations',b)).data.mail.sent,false);assert.equal((await call('/api/booking-config')).data.ready,true);}finally{f.close()}
});
test('previously recorded authorization failure can be bound to its stored key revision without reading the credential',async()=>{
 const {f}=await setup();try{const id=crypto.randomUUID();await db.queueMail(f.env,id,'received','guest@fixture.example',{from:settings.fromEmail});const job=f.sqlite.prepare('SELECT id FROM mail_jobs WHERE reservation_id=?').get(id);await db.mailResult(f.env,job.id,'failed',null,'메일 제공사 응답 403 · This API key is not authorized to send emails from fixture.example · stored_key_revision:1');assert.equal(await mailReady(f.env,settings),false);await saveMailKey(f.env,'re_new_synthetic_fixture_key_123456','fixture');assert.equal(await mailReady(f.env,settings),true);}finally{f.close()}
});
