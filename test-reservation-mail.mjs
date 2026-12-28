import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './test-support/pos-fixture.mjs';
import worker from './server/worker.mjs';
import * as db from './server/dal.mjs';
import {saveMailKey} from './server/mail-secret.mjs';
import {bangkokToday} from './dist/reservation-calendar.mjs';

test('guest and administrator bookings share the calendar with email handled manually',async t=>{
 const f=await fixture();
 t.after(()=>f.close());
 Object.assign(f.env,{APP_ORIGIN:'http://localhost',LOCAL_ADMIN:'true'});
 const site=JSON.parse(await readFile('dist/site.json','utf8'));
 Object.assign(site.settings,{fromEmail:'reservations@fixture.example',restaurantEmail:'restaurant@fixture.example'});
 await db.save(f.env,'site',site,0,'fixture','Manual reservation confirmation');
 const outbound=t.mock.method(globalThis,'fetch',async()=>{throw Error('Unexpected outgoing network request')});
 async function call(path,data,env=f.env){
  const r=await worker.fetch(new Request('http://localhost'+path,{method:data?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined}),env);
  return {status:r.status,data:await r.json()};
 }
 const guest={requestId:crypto.randomUUID(),name:'Guest reservation',email:'guest@fixture.example',phone:'000000000',date:bangkokToday(new Date(Date.now()+2*86400000)),time:'18:26',guests:4,space:'any',restaurant:'gaborae',notes:'Local test',consent:true};
 const manual={...guest,requestId:crypto.randomUUID(),name:'Phone reservation',phone:'',email:'',restaurant:'dongi',consent:false,status:'confirmed'};
 assert.equal((await call('/api/booking-config')).data.ready,true);
 assert.equal((await call('/api/admin/reservations',manual,{...f.env,LOCAL_ADMIN:'false'})).status,401);
 assert.equal((await call('/api/admin/reservations',{...manual,status:'cancelled'})).status,400);
 assert.equal((await call('/api/admin/reservations',{...manual,restaurant:'unknown'})).status,400);
 assert.equal((await call('/api/reservations',{...guest,restaurant:'unknown'})).status,400);
 assert.equal((await call('/api/admin/reservations',{...manual,date:'2027-02-30'})).status,400);
 const request=await call('/api/reservations',guest);
 assert.equal(request.status,200);
 assert.equal(request.data.status,'pending');
 assert.equal((await db.getBooking(f.env,guest.requestId)).status,'pending');
 assert.equal('mail' in request.data,false);
 assert.match(request.data.calendar,/SUMMARY:가보래 reservation request/);
 assert.equal((await call('/api/reservations',{...guest,restaurant:'dongi'})).status,409);
 const results=await Promise.all([call('/api/admin/reservations',manual),call('/api/admin/reservations',manual)]);
 assert.ok(results.every(r=>r.status===200&&r.data.status==='confirmed'));
 assert.equal((await call('/api/admin/reservations',{...manual,guests:8})).status,409);
 const calendar=(await call('/api/admin/reservation-calendar?period='+guest.date.slice(0,7))).data;
 assert.equal(calendar.timezone,'Asia/Bangkok');
 assert.equal(calendar.summary.days[guest.date].total,2);
 assert.equal(calendar.summary.days[guest.date].pending,1);
 assert.equal(calendar.summary.days[guest.date].confirmed,1);
 assert.equal(calendar.bookings.find(r=>r.id===guest.requestId).body.email,guest.email);
 assert.equal(calendar.bookings.find(r=>r.id===guest.requestId).body.restaurant,'gaborae');
 assert.equal(calendar.bookings.find(r=>r.id===manual.requestId).body.restaurant,'dongi');
 assert.equal((await call('/api/admin/seating?id='+manual.requestId)).status,409);
 assert.equal(calendar.bookings.find(r=>r.id===manual.requestId).body.phone,'');
 assert.equal(calendar.bookings.find(r=>r.id===manual.requestId).body.email,'');
 assert.equal((await call('/api/admin/reservation',{id:guest.requestId,action:'confirm'})).data.status,'confirmed');
 // Existing keys and queued email are inert in the manual workflow.
 await saveMailKey(f.env,'re_synthetic_fixture_mail_key_123456','fixture');
 await db.queueMail(f.env,guest.requestId,'received',guest.email,{from:site.settings.fromEmail});
 const noEmail=await call('/api/reservations',{...guest,requestId:crypto.randomUUID(),email:''});
 assert.equal(noEmail.status,200);
 assert.equal(noEmail.data.status,'pending');
 assert.equal((await call('/api/admin/reservation',{id:guest.requestId,action:'cancel'})).data.status,'cancelled');
 assert.equal((await call('/api/admin/reservation',{id:guest.requestId,action:'retry'})).status,400);
 const work=[];
 await worker.scheduled({cron:'0 8 * * *'},f.env,{waitUntil:task=>work.push(task)});
 await Promise.all(work);
 assert.equal(outbound.mock.callCount(),0);
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM mail_jobs').get().n,1);
});

test('Gmail uses the confirmed guest details and the download requires an active confirmation and an administrator',async t=>{
 const {confirmationGmail,confirmationHTML,reservationConfirmation}=await import('./dist/reservation-confirmation.mjs');
 const f=await fixture();
 t.after(()=>f.close());
 Object.assign(f.env,{APP_ORIGIN:'http://localhost',LOCAL_ADMIN:'true'});
 const staticFetch=f.env.ASSETS.fetch;
 f.env.ASSETS.fetch=async request=>{
  const path=new URL(request.url).pathname;
  if(path.startsWith('/fonts/'))return new Response(await readFile('dist'+path));
  return staticFetch(request);
 };
 const data={requestId:crypto.randomUUID(),name:'고객 <테스트>',email:'guest+booking@fixture.example',phone:'000000000',
  date:bangkokToday(new Date(Date.now()+2*86400000)),time:'18:26',guests:4,space:'room',consent:true,language:'ko'};
 const request=(path,body,env=f.env)=>worker.fetch(new Request('http://localhost'+path,{
  method:body?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,
 }),env);
 const pdfPath='/api/admin/reservation-confirmation?id='+data.requestId;
 assert.equal((await request('/api/reservations',data)).status,200);
 assert.equal((await request(pdfPath)).status,409);
 assert.equal((await request(pdfPath,null,{...f.env,LOCAL_ADMIN:'false'})).status,401);
 assert.equal((await request('/api/admin/reservation',{id:data.requestId,action:'confirm'})).status,200);
 const c=reservationConfirmation(data,data.requestId);
 assert.equal(JSON.parse((await db.getBooking(f.env,data.requestId)).body).restaurant,'myeongga');
 const alternate=reservationConfirmation({...data,restaurant:'gaborae'},data.requestId);
 assert.match(confirmationHTML(alternate),/GABORAE/);
 assert.match(confirmationGmail(alternate,data.email),/su=%5B/);
 assert.equal(alternate.subject,'[가보래] 예약 확정 안내');
 assert.equal(alternate.location,'');
 const url=new URL(confirmationGmail(c,data.email));
 assert.equal(url.origin,'https://mail.google.com');
 assert.equal(url.searchParams.get('to'),data.email);
 assert.match(url.searchParams.get('body'),/명가를 선택해 주셔서 감사합니다/);
 assert.match(url.searchParams.get('body'),/18:26.*UTC\+7/);
 assert.match(confirmationHTML(c),/&lt;테스트&gt;/);
 const pdf=await request(pdfPath);
 assert.equal(pdf.status,200);
 assert.equal(pdf.headers.get('Content-Type'),'application/pdf');
 assert.equal(pdf.headers.get('Cache-Control'),'private, no-store');
 assert.ok(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).equals(Buffer.from('%PDF-')));
 assert.equal((await request('/api/admin/reservation',{id:data.requestId,action:'cancel'})).status,200);
 assert.equal((await request(pdfPath)).status,409);
});
