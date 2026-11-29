import test from 'node:test';
import assert from 'node:assert/strict';
import {csvText,bookingStatistics} from './dist/admin-export.mjs';
test('CSV preserves Korean and Thai text, commas, quotes and multiline requests',()=>{
 const csv=csvText(['이름','요청'],[['มยองกา','창가, "조용한 자리"\n요청'],['명가','']]);
 assert.equal(csv,'\uFEFF"이름","요청"\r\n"มยองกา","창가, ""조용한 자리""\n요청"\r\n"명가",""\r\n');
});
test('CSV neutralizes spreadsheet formulas in user supplied names and requests',()=>{
 const csv=csvText(['예약자'],[['=1+1'],['  @SUM(A1)'],['+66000'],['-1+2']]);
 assert.ok(csv.includes("\"'=1+1\""));assert.ok(csv.includes("\"'  @SUM(A1)\""));assert.ok(csv.includes("\"'+66000\""));assert.ok(csv.includes("\"'-1+2\""));
});
test('reservation statistics group real rows by date, time and seat without counting cancelled guests',()=>{
 const rows=[{status:'confirmed',body:{date:'2026-11-29',time:'12:00',space:'room',guests:4}},{status:'pending',body:{date:'2026-11-29',time:'18:30',space:'hall',guests:3}},{status:'cancelled',body:{date:'2026-11-30',time:'18:30',space:'hall',guests:9}}];
 const stats=bookingStatistics(rows);assert.equal(stats.dates.length,2);assert.equal(stats.dates[0].guests,7);assert.equal(stats.dates[1].guests,0);
 const evening=stats.times.find(r=>r.key==='18:30');assert.equal(evening.total,2);assert.equal(evening.pending,1);assert.equal(evening.cancelled,1);assert.equal(evening.guests,3);
 assert.equal(stats.spaces.find(r=>r.key==='room').confirmed,1);assert.deepEqual(bookingStatistics([]),{dates:[],times:[],spaces:[]});
});
