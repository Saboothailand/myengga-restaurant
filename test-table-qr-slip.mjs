import test from 'node:test';import assert from 'node:assert/strict';
import {fixture} from './test-support/pos-fixture.mjs';import * as dal from './server/pos-dal.mjs';import * as auth from './server/pos-auth.mjs';import {posAPI} from './server/pos-api.mjs';import {buildTableQrTicketHtml} from './dist/table-qr-ticket.mjs';
test('table QR slips derive staff and Bangkok time on the server, preserve ownership and attribute QR orders without granting staff privileges',async()=>{
 const f=await fixture({engine:'web-v1'});f.env.PUBLIC_ORIGIN='https://myeong-ga.com';
 try{
  await assert.rejects(()=>f.call('/api/pos/table-qr',{tableId:f.table.id,action:'open'},''),{status:401});
  const {data:slip}=await f.call('/api/pos/table-qr',{tableId:f.table.id,action:'open',employeeCode:'201',printedAt:'fake'});
  assert.equal(slip.serviceEmployee.id,f.staff.id);assert.equal(slip.serviceEmployee.code,'101');assert.equal(slip.serviceEmployee.name,'Fixture 101');assert.equal(slip.table.number,'1');assert.ok(Math.abs(Date.now()-Date.parse(slip.printedAt))<5000);assert.equal(new URL(slip.url).origin,f.env.PUBLIC_ORIGIN);
  const {data:reprint}=await f.call('/api/pos/table-qr',{tableId:f.table.id,action:'open'});assert.equal(reprint.url,slip.url);assert.equal(reprint.openedAt,slip.openedAt);
  const other=await dal.save(f.env,'fixture','employee',crypto.randomUUID(),{code:'102',name:'Other staff',role:'staff',active:true},null,'fixture');const cookie=(await auth.loginCookie(new Request('https://fixture.example'),f.env,other,'staff',f.device.id)).split(';')[0];
  await assert.rejects(()=>f.call('/api/pos/table-qr',{tableId:f.table.id,action:'open'},f.dc+'; '+cookie),{status:409});
  const token=new URL(slip.url).hash.slice(1);const guest=async(path,input)=>{const r=await posAPI(new Request('https://fixture.example/api/guest/'+path,{method:input?'POST':'GET',headers:{Origin:'https://fixture.example','Content-Type':'application/json','X-Myengga-Guest':token},...(input?{body:JSON.stringify(input)}:{})}),f.env);return r.json()};
  const config=await guest('config');assert.equal(config.employee.role,'guest');assert.equal(config.serviceEmployee,undefined);const v=config.catalog.categories[0].items[0].variants[0];
  const result=await guest('orders',{tableId:f.table.id,requestId:crypto.randomUUID(),catalogVersion:config.catalog.version,items:[{menuId:v.id,quantity:1,unit:'portion'}]});const saved=await dal.get(f.env,result.order.id,'order');assert.equal(saved.body.serviceEmployee.id,f.staff.id);assert.ok(saved.body.employee.id.startsWith('guest-'));
  await f.call('/api/pos/order',{id:saved.id,revision:saved.revision,action:'confirm'},f.cc);const tickets=(await f.call('/api/pos/kitchen',null,f.cc)).data;assert.equal(tickets[0].employee.code,'101');
  await assert.rejects(()=>f.call('/api/pos/kitchen',null,f.dc+'; '+f.sc),{status:403});
 }finally{f.close()}
});
test('cashier can assign a real employee and cannot print a forged or foreign employee identity',async()=>{
 const f=await fixture();try{await assert.rejects(()=>f.call('/api/pos/guest-sessions',{tableId:f.table.id,action:'open',employeeCode:'not-found'},f.cc),{status:400});const {data}=await f.call('/api/pos/guest-sessions',{tableId:f.table.id,action:'open',employeeCode:'101'},f.cc);assert.equal(data.serviceEmployee.name,'Fixture 101');assert.equal(data.serviceEmployee.id,f.staff.id);assert.ok((await f.call('/api/pos/guest-sessions',null,f.cc)).data.serviceEmployees.some(e=>e.code==='101'));}finally{f.close()}
});
test('80mm slip displays a server timestamp in Bangkok time, staff, table and an encoded QR image safely',()=>{
 const s={table:{floor:2,number:'4<script>'},serviceEmployee:{code:'0001',name:'홍길동 <img>'},printedAt:'2026-12-12T07:52:00Z',svg:'<svg xmlns="http://www.w3.org/2000/svg"></svg>',url:'https://myeong-ga.com/table-order#token'};const html=buildTableQrTicketHtml(s);assert.match(html,/80mm auto/);assert.match(html,/12\/12\/2026, 14:52:00/);assert.match(html,/0001/);assert.match(html,/홍길동 &lt;img&gt;/);assert.match(html,/Table 4&lt;script&gt;/);assert.ok(html.includes(encodeURIComponent(s.svg)));assert.throws(()=>buildTableQrTicketHtml({...s,url:'javascript:alert(1)'}));
});
