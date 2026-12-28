import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {fixture} from './test-support/pos-fixture.mjs';
import {bangkokToday} from './dist/reservation-calendar.mjs';
import worker from './server/worker.mjs';

test('the Drive archive lists confirmed bookings and acknowledges each file with a scoped credential',async t=>{
 const f=await fixture();
 t.after(()=>f.close());
 Object.assign(f.env,{APP_ORIGIN:'http://localhost',LOCAL_ADMIN:'true',RESERVATION_DRIVE_FOLDER_ID:'fixture-folder-id'});
 const settings='/api/admin/reservation-drive',archive='/api/integrations/reservation-drive';
 const request=(path,{data,bearer,env=f.env}={})=>worker.fetch(new Request('http://localhost'+path,{
  method:data?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},body:data?JSON.stringify(data):undefined,
 }),env);
 const b={requestId:crypto.randomUUID(),name:'Fixture booking',email:'fixture@example.invalid',phone:'000000000',
  date:bangkokToday(new Date(Date.now()+86400000)),time:'18:00',guests:2,space:'any',consent:true};
 assert.equal((await request(settings,{env:{...f.env,LOCAL_ADMIN:'false'}})).status,401);
 assert.equal((await request(archive)).status,401);
 const initial=await request(settings,{data:{replace:false}});
 assert.equal(initial.status,200);
 const {script}=await initial.json();
 const key=script.match(/ARCHIVE_KEY = "([a-f0-9]+)"/)[1];
 assert.equal(key.length,64);
 assert.ok(!JSON.stringify(await (await request(settings)).json()).includes(key));
 assert.equal((await request(settings,{data:{replace:false}})).status,409);
 assert.equal((await request('/api/reservations',{data:b})).status,200);
 assert.deepEqual((await (await request(archive,{bearer:key})).json()).items,[]);
 assert.equal((await request(archive+'?id='+b.requestId,{bearer:key})).status,409);
 assert.equal((await request('/api/admin/reservation',{data:{id:b.requestId,action:'confirm'}})).status,200);
 const results=(await (await request(archive,{bearer:key})).json()).items;
 assert.deepEqual(results,[{id:b.requestId,date:b.date,filename:'myeongga-reservation-'+b.date+'-'+b.requestId+'.pdf'}]);
 const ack={bearer:key,data:{id:b.requestId,fileId:'fixture-pdf-id'}};
 assert.equal((await request(archive,ack)).status,200);
 assert.equal((await request(archive,ack)).status,200);
 assert.deepEqual((await (await request(archive,{bearer:key})).json()).items,[]);
 assert.ok((await (await request(settings)).json()).lastSaved);
 assert.equal((await request(settings,{data:{replace:true}})).status,200);
 assert.equal((await request(archive,{bearer:key})).status,401);
});

test('the Apps Script installer creates visit-year and month folders, retries acknowledgement, and avoids duplicate files',async()=>{
 const {reservationDriveScript}=await import('./server/reservation-drive-script.mjs');
 const item={id:'booking-1',date:'2027-01-14',filename:'confirmed.pdf'};
 const folders=new Map(),files=new Map(),triggers=[];
 let downloads=0,acknowledged=false,failOnce=true,pdfRequests=0;
 const properties=new Map();
 const calendar={isOwnedByMe:()=>true,getDescription:()=> 'Myeong Ga · reservation calendar · https://fixture.example/admin?',getId:()=> 'separate-calendar',getEvents:()=>[]};
 const iterator=entry=>({hasNext:()=>!!entry,next:()=>entry});
 function folder(path){return {
  getName:()=>path, getFoldersByName:n=>iterator(folders.get(path+'/'+n)),
  createFolder:n=>{const created=folder(path+'/'+n);folders.set(path+'/'+n,created);return created},
  getFilesByName:n=>iterator(files.get(path+'/'+n)),
  createFile:blob=>{const added={getId:()=> 'drive-pdf-file'};downloads++;files.set(path+'/'+blob.name,added);return added},
 }}
 const response=(value,blob=null)=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify(value),getBlob:()=>blob});
 const sandbox={
  DriveApp:{getFolderById:()=>folder('예약관리')},
  CalendarApp:{getDefaultCalendar:()=>({getId:()=> 'primary'}),getOwnedCalendarsByName:()=>[],createCalendar:()=>calendar,getCalendarById:()=>calendar},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties.get(k),setProperty:(k,v)=>properties.set(k,v)})},
  ScriptApp:{getProjectTriggers:()=>triggers,newTrigger:handler=>({timeBased:()=>({everyMinutes:()=>({create:()=>triggers.push({getHandlerFunction:()=>handler})})})})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
  UrlFetchApp:{fetch:(url,options)=>{
   assert.equal(options.headers.Authorization,'Bearer test-only');
   if(url.includes('/reservation-calendar'))return response(options.payload?{ok:true}:{events:[],from:'2026-12-28',timezone:'Asia/Bangkok'});
   if(options.payload){if(failOnce){failOnce=false;throw Error('Temporary acknowledgement failure')}
    assert.deepEqual(JSON.parse(options.payload),{id:'booking-1',fileId:'drive-pdf-file'});acknowledged=true;return response({ok:true})}
   if(url.includes('?id=')){pdfRequests++;return response(null,{getContentType:()=> 'application/pdf',setName:name=>({name})})}
   return response({items:acknowledged?[]:[item]});
  }},
 };
 vm.createContext(sandbox);
 vm.runInContext(reservationDriveScript({origin:'https://fixture.example',folder:'fixture-root',key:'test-only'}),sandbox);
 assert.throws(()=>vm.runInContext('setupReservationArchive()',sandbox),/Drive PDF sync failed/);
 vm.runInContext('setupReservationArchive()',sandbox);
 assert.equal(triggers.length,1);
 assert.equal(downloads,1);
 assert.equal(pdfRequests,1);
 assert.ok(files.has('예약관리/2027/01/confirmed.pdf'));
 assert.equal(acknowledged,true);
});
