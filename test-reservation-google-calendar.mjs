import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {fixture} from './test-support/pos-fixture.mjs';
import {bangkokToday,shiftBookingDate} from './dist/reservation-calendar.mjs';
import {reservationDriveScript} from './server/reservation-drive-script.mjs';
import worker from './server/worker.mjs';

test('the calendar feed follows admin add, time change, confirmation, no-show and cancellation',async t=>{
 const f=await fixture();
 t.after(()=>f.close());
 Object.assign(f.env,{APP_ORIGIN:'http://localhost',LOCAL_ADMIN:'true',RESERVATION_DRIVE_FOLDER_ID:'calendar-fixture-root'});
 const calendar='/api/integrations/reservation-calendar',admin='/api/admin/reservation',settings='/api/admin/reservation-drive';
 const call=(path,{body,bearer,env=f.env}={})=>worker.fetch(new Request('http://localhost'+path,{
  method:body?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},body:body?JSON.stringify(body):undefined,
 }),env);
 const key=(await (await call(settings,{body:{replace:false}})).json()).script.match(/ARCHIVE_KEY = "([a-f0-9]+)"/)[1];
 assert.equal((await call(calendar)).status,401);
 const feed=async()=>{const r=await call(calendar,{bearer:key});assert.equal(r.status,200);return (await r.json()).events};
 const date=shiftBookingDate(bangkokToday(),2),newDate=shiftBookingDate(date,1),id=crypto.randomUUID();
 const guest={requestId:id,name:'김민수',date,time:'18:30',guests:4,space:'room',phone:'0812345678',email:'guest@fixture.example',specialNotes:'비공개 직원 메모',notes:'창가 요청. 연락처 081-234-5678, guest@fixture.example',status:'pending'};
 assert.equal((await call('/api/admin/reservations',{body:guest})).status,200);
 const [added]=await feed();
 assert.equal(added.title,'[대기] 18:30 김민수 4명 · 독립룸');
 assert.equal(added.color,'YELLOW');
 assert.equal(Date.parse(added.end)-Date.parse(added.start),120*60000);
 assert.match(added.description,/창가 요청/);
 assert.match(added.description,/section=bookings.*reservation=/);
 assert.doesNotMatch(added.description,/081|guest@|비공개/);
 const bookings=await (await call('/api/admin/reservations')).json();
 const updated_at=bookings.find(r=>r.id===id).updated_at;
 const edit={id,action:'schedule',updated_at,date:newDate,time:'19:15',durationMinutes:90,specialNotes:'수정한 내부 메모'};
 assert.equal((await call(admin,{body:edit,env:{...f.env,LOCAL_ADMIN:'false'}})).status,401);
 assert.equal((await call(admin,{body:edit})).status,200);
 assert.equal((await call(admin,{body:edit})).status,409);
 assert.equal((await call(admin,{body:{id,action:'confirm'}})).status,200);
 const [changed]=await feed();
 assert.equal(changed.id,added.id);
 assert.equal(changed.start,newDate+'T12:15:00.000Z');
 assert.equal(Date.parse(changed.end)-Date.parse(changed.start),90*60000);
 assert.equal(changed.title,'[확정] 19:15 김민수 4명 · 독립룸');
 assert.equal(changed.color,'GREEN');
 const disabledEnv={...f.env,RESERVATION_GOOGLE_CALENDAR_ENABLED:'false'};
 const disabledFeed=await (await call(calendar,{bearer:key,env:disabledEnv})).json();
 assert.equal(disabledFeed.disabled,true);
 assert.deepEqual(disabledFeed.events,[]);
 const drive=await (await call('/api/integrations/reservation-drive',{bearer:key,env:disabledEnv})).json();
 assert.deepEqual(drive.items.map(item=>item.id),[id]);
 assert.equal((await call(admin,{body:{id,action:'no_show'}})).status,200);
 assert.equal((await feed())[0].color,'RED');
 assert.equal((await call(admin,{body:{id,action:'cancel'}})).status,200);
 assert.deepEqual(await feed(),[]);
 assert.equal((await call(calendar,{bearer:key,body:{}})).status,200);
 assert.equal((await call(calendar,{bearer:key,body:{error:'write'}})).status,200);
 const status=(await (await call(settings)).json()).calendar;
 assert.ok(status.lastSynced);
 assert.equal(status.lastError,'write');
 assert.deepEqual(await (await call(calendar,{bearer:key,body:{},env:disabledEnv})).json(),{ok:true,disabled:true});
 assert.deepEqual((await (await call(settings)).json()).calendar,status);
 const disabledSettings=await (await call(settings,{env:disabledEnv})).json();
 assert.equal(disabledSettings.calendarAvailable,false);
 assert.equal(disabledSettings.calendarEnabled,false);
 const {script}=await (await call(settings,{body:{replace:true},env:disabledEnv})).json();
 assert.doesNotMatch(script,/CalendarApp|reservation-calendar/);
});

test('Apps Script creates a separate calendar, updates a booking in place, removes cancelled events, and isolates PDF sync',()=>{
 const source=[],stored=[],properties=new Map(),reports=[],primary={getId:()=> 'primary'};
 const script=reservationDriveScript({origin:'https://fixture.example',folder:'drive-folder',key:'test-key'});
 const from='2026-12-28';
 let createdCalendars=0, calendar, driveRuns=0, failCalendar=false, failDrive=false, serial=0;
 const unrelated={getTag:()=>null,getDescription:()=> 'unrelated event',deleteEvent:()=>assert.fail('unmanaged event deleted')};
 const calendarApp={
  EventColor:{YELLOW:'5',GREEN:'10',RED:'11'},
  getDefaultCalendar:()=>primary,getCalendarById:id=>id==='isolated'?calendar:null,
  getOwnedCalendarsByName:name=>{assert.equal(name,'명가 예약');return calendar?[calendar]:[]},
  createCalendar:(name,options)=>{
   createdCalendars++;assert.equal(name,'명가 예약');assert.equal(options.timeZone,'Asia/Bangkok');
   calendar={
    isOwnedByMe:()=>true,getId:()=> 'isolated',getDescription:()=>options.description,
    getEvents:()=>[unrelated,...stored.filter(event=>!event.deleted)],
    createEvent:(title,start,end,{description})=>{
     const event={serial:++serial,title,start,end,description,
      getTag(){return this.tag},setTag(key,value){assert.equal(key,'myeonggaReservation');this.tag=value},
      getTitle(){return this.title},setTitle(value){this.title=value},
      getStartTime(){return this.start},getEndTime(){return this.end},setTime(a,b){this.start=a;this.end=b},
      getDescription(){return this.description},setDescription(value){this.description=value},
      getColor(){return this.color},setColor(value){this.color=value},deleteEvent(){this.deleted=true},
     };
     stored.push(event);
     return event;
    },
   };return calendar;
  },
 };
 const response=(data,status=200)=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify(data)});
 const context=vm.createContext({
  CalendarApp:calendarApp,
  DriveApp:{getFolderById:()=>{driveRuns++;if(failDrive)throw Error('Drive denied');return {}}},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties.get(k),setProperty:(k,v)=>properties.set(k,v)})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
  UrlFetchApp:{fetch:(url,options)=>{
   if(url.includes('reservation-drive'))return response({items:[]});
   if(options.payload){reports.push(JSON.parse(options.payload));return response({ok:true})}
   return failCalendar?response({},503):response({timezone:'Asia/Bangkok',from,events:source});
  }},
 });
 vm.runInContext(script,context);
 const id='11111111-1111-1111-1111-111111111111';
 const item={id,title:'[대기] 18:30 김민수 4명 · 독립룸',start:'2026-12-28T11:30:00Z',end:'2026-12-28T13:30:00Z',
  description:'https://fixture.example/admin?section=bookings&date=2026-12-28&reservation='+id,color:'YELLOW'};
 const sync=()=>vm.runInContext('syncReservationArchive()',context);
 source.push(item);sync();sync();
 assert.equal(createdCalendars,1);
 assert.equal(stored.length,1);
 assert.equal(stored[0].serial,1);
 assert.equal(stored[0].color,'5');
 delete stored[0].tag; // Interrupted after creation but before tagging.
 sync();
 assert.equal(stored.length,1);
 assert.equal(stored[0].tag,id);
 source[0]={...item,title:'[확정] 19:00 김민수 4명 · 독립룸',start:'2026-12-29T12:00:00Z',end:'2026-12-29T13:30:00Z',color:'GREEN'};
 failDrive=true;
 assert.throws(sync,/Drive PDF/);
 assert.equal(stored[0].serial,1);
 assert.equal(stored[0].start.toISOString(),'2026-12-29T12:00:00.000Z');
 assert.equal(stored[0].color,'10');
 failDrive=false;failCalendar=true;
 const before=driveRuns;
 assert.throws(sync,/Google Calendar/);
 assert.equal(driveRuns,before+1);
 assert.equal(reports.at(-1).error,'source');
 assert.ok(!stored[0].deleted);
 failCalendar=false;source.length=0;sync();
 assert.ok(stored[0].deleted);
});
