import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {periodRange,monthCells,shiftPeriod,bangkokToday,bookingSummary} from './dist/reservation-calendar.mjs';
import {reservationCalendar} from './server/reservation-calendar.mjs';
import worker from './server/worker.mjs';
const awaitSchema=await readFile('migrations/0003_pos_engine.sql','utf8');
function fixture(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(awaitSchema);
 sqlite.exec("CREATE TABLE reservations(id TEXT PRIMARY KEY,site_id TEXT,body TEXT,status TEXT,created_at TEXT,updated_at TEXT,deleted_at TEXT)");
 const db={prepare:sql=>({bind:(...values)=>({all:async()=>({results:sqlite.prepare(sql).all(...values)}),first:async()=>sqlite.prepare(sql).get(...values),run:async()=>sqlite.prepare(sql).run(...values)})})};
 const insert=(id,date,time,status='pending',site='myengga',deleted=null)=>sqlite.prepare('INSERT INTO reservations VALUES(?,?,?,?,?,?,?)').run(id,site,JSON.stringify({requestId:id,name:'예약 테스트',email:'fixture@example.com',phone:'000000000',date,time,guests:2,space:'hall',notes:'테스트'}),status,'2026-11-01','2026-11-01',deleted);
 return {sqlite,db,insert};
}
test('Bangkok calendar handles midnight, leap years and year transitions',()=>{
 assert.equal(bangkokToday(new Date('2026-11-29T18:00:00Z')),'2026-11-30');
 assert.deepEqual(periodRange('2028-02'),{from:'2028-02-01',to:'2028-02-29',year:2028,month:2});
 assert.equal(periodRange('2027-02').to,'2027-02-28');assert.equal(periodRange('2026').to,'2026-12-31');
 assert.equal(shiftPeriod('2026-12',1),'2027-01');assert.equal(shiftPeriod('2026-01',-1),'2025-12');assert.equal(shiftPeriod('2026',1),'2027');
 assert.equal(monthCells('2028-02').filter(Boolean).length,29);
 for(const value of ['2026-13','2026-00','2026-2','2026-11-29',"2026' OR 1=1"])assert.throws(()=>periodRange(value));
});
test('calendar returns every reservation for the selected month in time order and isolates site/deletions',async()=>{
 const f=fixture();try{
 for(let i=0;i<310;i++)f.insert('row-'+String(i).padStart(3,'0'),'2026-11-29',i%2?'18:30':'12:00',i%3?'pending':'confirmed');
 f.insert('cancelled','2026-11-29','19:00','cancelled');f.insert('other-site','2026-11-29','10:00','pending','another-site');f.insert('deleted','2026-11-29','10:00','pending','myengga','2026-11-02');f.insert('next-month','2026-12-01','12:00');
 const r=await reservationCalendar({DB:f.db,COMPANY_ID:'fixture-company'},'2026-11');assert.equal(r.bookings.length,311);assert.equal(r.timezone,'Asia/Bangkok');assert.equal(r.model,'table');
 assert.equal(r.summary.cancelled,1);assert.equal(r.summary.guests,620);assert.equal(r.summary.days['2026-11-29'].total,311);
 assert.equal(r.bookings[0].body.time,'12:00');assert.equal(r.bookings.at(-1).status,'cancelled');assert.ok(!r.bookings.some(x=>['other-site','deleted','next-month'].includes(x.id)));
 const year=await reservationCalendar({DB:f.db,COMPANY_ID:'fixture-company'},'2026');assert.equal(year.summary.months['2026-12'].total,1);
 }finally{f.sqlite.close()}
});
test('invalid calendar period fails before querying private data',async()=>{
 await assert.rejects(()=>reservationCalendar({DB:{prepare:()=>{throw Error('must not query')}}},'2026-99'),e=>e.status===400);
});
test('calendar endpoint requires administrator authentication',async()=>{
 const r=await worker.fetch(new Request('https://myengga.m31.app/api/admin/reservation-calendar?period=2026'),{});assert.equal(r.status,401);
});
test('summary preserves multiple parties in a time slot and does not count cancelled guests',()=>{
 const rows=[{status:'confirmed',body:{date:'2026-11-29',time:'18:00',guests:4}},{status:'pending',body:{date:'2026-11-29',time:'18:00',guests:3}},{status:'cancelled',body:{date:'2026-11-29',time:'18:00',guests:6}}];
 const s=bookingSummary(rows);assert.equal(s.total,3);assert.equal(s.days['2026-11-29'].guests,7);
});
test('existing booking submission persists before queuing email',async()=>{
 const source=await readFile(new URL('./server/worker.mjs',import.meta.url),'utf8');const route=source.slice(source.indexOf("if(p==='/api/reservations')"),source.indexOf("if(p==='/api/visit-stats')"));
 assert.ok(route.indexOf('await db.insertBooking(env,b)')<route.indexOf("await notify(env,s.settings,b,'received')"));
});
