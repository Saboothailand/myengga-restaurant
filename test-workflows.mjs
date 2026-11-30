import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pbkdf2Sync} from 'node:crypto';
import {fixture} from './test-support/pos-fixture.mjs';
import {posAPI} from './server/pos-api.mjs';
import * as dal from './server/pos-dal.mjs';
import {catalog} from './server/pos-catalog.mjs';
import * as auth from './server/pos-auth.mjs';
import {passwordSignIn} from './server/auth.mjs';
import {bangkokToday} from './dist/reservation-calendar.mjs';
const profile={payType:'daily',baseMinor:0,dailyMinor:50000,cutoffDay:25,payDay:5,payMonthOffset:1,ssoStatus:'not_applicable',ssoMode:'auto',workStart:'09:00',workEnd:'18:00',hireDate:'2026-11-01'};
const admin=f=>async(path,b)=>posAPI(new Request('http://localhost'+path,{method:b?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json'},body:b?JSON.stringify(b):undefined}),{...f.env,LOCAL_ADMIN:'true'}).then(r=>r.json());
test('menu request choices belong to the selected product and preserve all three labels at checkout', async () => {
 const f=await fixture({engine:'web-v1'});
 try {
  const menu=await catalog(f.env);
  const product=menu.categories[0].items[0],option=product.requestOptions[0];
  assert.deepEqual(Object.keys(option).sort(),['id','ko','my','th']);
  const tableId=f.table.id,catalogVersion=menu.version;
  const item={menuId:product.variants[0].id,quantity:2,unit:'portion',note:''};
  const draft=items=>f.call('/api/pos/cart',{tableId,catalogVersion,revision:0,items});
  await assert.rejects(()=>draft([{...item,requestOptionIds:['no-ice']}]),e=>e.status===400);
  const items=[{...item,requestOptionIds:[option.id]}];
  const saved=(await draft(items)).data;
  assert.deepEqual(saved.items[0].requestOptionIds,[option.id]);
  const order=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId,catalogVersion,items})).data.order;
  assert.deepEqual(order.lines[0].requestOptions,[option]);
  assert.equal(order.lines[0].quantity,2);
  assert.equal(f.sqlite.prepare('SELECT status FROM m31_commerce_carts WHERE id=?').get(saved.cartId).status,'checked_out');
  const employeeOrders=id=>'/api/admin/pos/employee-orders?'+new URLSearchParams({employeeId:id,period:bangkokToday().slice(0,7)});
  await assert.rejects(()=>f.call(employeeOrders(f.staff.id)),error=>error.status===401);
  const updated=(await f.call('/api/pos/order',{action:'append',id:order.id,revision:order.revision,requestId:crypto.randomUUID(),catalogVersion,items:[{...item,quantity:1}]},f.cc)).data.order;
  const [opened]=await admin(f)(employeeOrders(f.staff.id));
  const [added]=await admin(f)(employeeOrders(f.cashier.id));
  assert.equal(opened.number,updated.number);
  assert.equal(opened.opened,true);
  assert.equal(opened.added,false);
  assert.equal(opened.lines.length,1);
  assert.deepEqual(opened.lines[0].requestOptions,[option]);
  assert.equal(added.opened,false);
  assert.equal(added.added,true);
  assert.equal(added.lines.length,1);
  assert.equal(added.lines[0].quantity,1);
 }finally{
  f.close();
 }
});
test('site administrator can enter order taking and cashier using a single session', async () => {
 const f=await fixture({engine:'web-v1'});
 try {
  const password='synthetic-admin-fixture',salt=Buffer.alloc(16,1);
  const hash=pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex');
  Object.assign(f.env,{
   APP_ORIGIN:'https://fixture.example',
   ADMIN_PASSWORD_HASH:'100000:'+salt.toString('hex')+':'+hash,
   ORDER_DEVICE_REQUIRED:'false',
  });
  const login=await passwordSignIn(new Request(f.env.APP_ORIGIN),f.env,{username:'admin',password});
  const session=login.headers.get('Set-Cookie').split(';')[0];
  const config=(await f.call('/api/pos/config',null,session)).data;
  assert.equal(config.admin,true);
  assert.equal(config.employee.code,'admin');
  assert.equal(config.staffAccess,false);
  assert.equal(config.tables[0].id,f.table.id);
  assert.equal((await f.call('/api/pos/orders',null,session)).status,200);
  assert.equal((await f.call('/api/admin/pos/roster',null,session)).status,200);

  const tableId=f.table.id,catalogVersion=config.catalog.version;
  const items=[{menuId:config.catalog.categories[0].items[0].variants[0].id,quantity:1,unit:'portion'}];
  const withCashierCookie=session+'; '+f.cc;
  await f.call('/api/pos/cart',{tableId,catalogVersion,items,revision:0},withCashierCookie);
  const draft=(await f.call('/api/pos/cart?table='+tableId,null,session)).data;
  assert.equal(draft.items.length,1);
  const order=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId,catalogVersion,items},withCashierCookie)).data.order;
  assert.equal(order.employee.id,config.employee.id);

  f.env.ORDER_DEVICE_REQUIRED='true';
  const unpaired=(await f.call('/api/pos/config',null,session)).data;
  assert.equal(unpaired.devicePaired,false);
  assert.equal(unpaired.employee.id,config.employee.id);
 }finally{
  f.close();
 }
});
test('direct employee login remembers the browser and IP and grants only order staff access',async()=>{
 const f=await fixture({engine:'web-v1'});
 try{
  f.env.ORDER_DEVICE_REQUIRED='false';
  f.env.STAFF_PASSWORD_HASH=await auth.accessHash('shared-fixture-password');
  const device=crypto.randomUUID(),ip='192.0.2.10';
  const call=(path,body,cookie='',browser=device,network=ip)=>posAPI(new Request('https://fixture.example'+path,{
   method:body?'POST':'GET',
   headers:{Origin:'https://fixture.example','Content-Type':'application/json',Cookie:cookie,'X-Myengga-Device':browser,'CF-Connecting-IP':network},
   body:body?JSON.stringify(body):undefined,
  }),f.env);
  const code=f.staff.body.code;
  const direct=password=>call('/api/pos/login',{code,password,direct:true});
  await assert.rejects(()=>direct('a101'),error=>error.status===401);
  const employee=await dal.get(f.env,f.staff.id,'employee');
  const updated=await dal.save(f.env,'fixture','employee',employee.id,{...employee.body,pin_hash:await auth.hashPassword(f.env,'A101')},employee,'Set direct login password');
  await assert.rejects(()=>direct('wrong'),error=>error.status===401);
  await assert.rejects(()=>call('/api/pos/login',{code,password:'a101',direct:true},'',''),error=>error.status===400);
  const login=await direct('a101');
  assert.equal(login.status,200);
  assert.match(login.headers.getSetCookie()[0],/Max-Age=2592000/);
  const cookie=login.headers.getSetCookie()[0].split(';')[0];
  const config=await (await call('/api/pos/config',null,cookie)).json();
  assert.equal(config.staffAccess,false);
  assert.equal(config.employee.id,employee.id);
  assert.equal(config.employee.role,'staff');
  const tablePath='/api/pos/table-order?table='+f.table.id;
  assert.equal((await call(tablePath,null,cookie)).status,200);
  for(const [browser,network]of [[crypto.randomUUID(),ip],[device,'192.0.2.11']]){
   const changed=await call('/api/pos/config',null,cookie,browser,network);
   assert.equal((await changed.json()).employee,undefined);
   assert.match(changed.headers.get('Set-Cookie'),/Max-Age=0/);
   await assert.rejects(()=>call(tablePath,null,cookie,browser,network),error=>error.status===401);
  }
  await assert.rejects(()=>call('/api/pos/orders',null,cookie),error=>error.status===403);
  await assert.rejects(()=>call('/api/admin/pos/roster',null,cookie),error=>error.status===401);

  f.env.ORDER_DEVICE_REQUIRED='true';
  await assert.rejects(()=>direct('A101'),error=>error.status===401);
  await assert.rejects(()=>call(tablePath,null,cookie),error=>error.status===401);
  f.env.ORDER_DEVICE_REQUIRED='false';
  await dal.save(f.env,'fixture','employee',employee.id,{...updated.body,active:false},updated,'Deactivate employee');
  assert.equal((await (await call('/api/pos/config',null,cookie)).json()).employee,undefined);
  await assert.rejects(()=>call(tablePath,null,cookie),error=>error.status===401);
 }finally{
  f.close();
 }
});
test('shared staff access works on unregistered devices, preserves employee identity and cannot grant cashier/admin privileges',async()=>{const f=await fixture({engine:'web-v1'});try{
 f.env.ORDER_DEVICE_REQUIRED='false';f.env.STAFF_USERNAME='staff';f.env.STAFF_PASSWORD_HASH=await auth.accessHash('workflow-only-secret');
 assert.equal((await f.call('/api/pos/config',null,'')).data.staffAccess,false);
 await assert.rejects(()=>f.call('/api/pos/login',{code:'101'},''),e=>e.status===401);
 await assert.rejects(()=>f.call('/api/pos/access',{username:'staff',password:'wrong'},''),e=>e.status===401);
 const request=(path,data,cookie='')=>new Request('https://fixture.example'+path,{method:'POST',headers:{Origin:'https://fixture.example','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(data)});
 const access=await posAPI(request('/api/pos/access',{username:'staff',password:'workflow-only-secret'}),f.env),gate=access.headers.get('Set-Cookie').split(';')[0];assert.equal(access.status,200);assert.ok(!gate.includes('workflow-only-secret'));
 const config=(await f.call('/api/pos/config',null,gate)).data;assert.equal(config.deviceRequired,false);assert.equal(config.staffAccess,true);assert.equal(config.device,null);
 const login=await posAPI(request('/api/pos/login',{code:'101'},gate),f.env),session=gate+'; '+login.headers.get('Set-Cookie').split(';')[0];assert.equal(login.status,200);
 await assert.rejects(()=>f.call('/api/pos/orders',null,session),e=>e.status===403);await assert.rejects(()=>f.call('/api/admin/pos/roster',null,session),e=>e.status===401);
 await assert.rejects(()=>f.call('/api/pos/pair',{code:'123456'},session),e=>e.status===409);
 const device=await dal.get(f.env,f.device.id,'device');await dal.save(f.env,'fixture','device',device.id,{...device.body,active:false},device,'Synthetic old device disabled');
 const c=await catalog(f.env),o=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:c.version,items:[{menuId:c.categories[0].items[0].variants[0].id,quantity:1,unit:'portion'}]},session)).data.order;assert.equal(o.employee.id,f.staff.id);
 const employee=await dal.get(f.env,f.staff.id,'employee');
 await dal.save(f.env,'fixture','employee',employee.id,{...employee.body,pin_hash:await auth.hashPassword(f.env,'personal-fixture-password')},employee,'Set personal password');
 await assert.rejects(()=>f.call('/api/pos/login',{code:'101'},gate),e=>e.status===401);
 await assert.rejects(()=>f.call('/api/pos/login',{code:'101',password:'wrong'},gate),e=>e.status===401);
 assert.equal((await f.call('/api/pos/login',{code:'101',password:'personal-fixture-password'},gate)).status,200);
 const updated=await dal.get(f.env,f.staff.id,'employee');
 await dal.save(f.env,'fixture','employee',updated.id,{...updated.body,pin_hash:await auth.hashPassword(f.env,'a101')},updated,'Set four-character employee password');
 f.env.STAFF_PASSWORD_HASH=await auth.accessHash('S000');
 const shortAccess=await posAPI(request('/api/pos/access',{username:'staff',password:'s000'}),f.env);
 const shortGate=shortAccess.headers.get('Set-Cookie').split(';')[0];
 assert.equal((await f.call('/api/pos/login',{code:'101',password:'A101'},shortGate)).status,200);
 assert.equal((await f.call('/api/pos/login',{code:'101',password:'a101'},shortGate)).status,200);
 await assert.rejects(()=>f.call('/api/pos/login',{code:'101',password:'a102'},shortGate),e=>e.status===401);
 f.env.STAFF_PASSWORD_HASH=await auth.accessHash('rotated-workflow-secret');assert.equal((await f.call('/api/pos/config',null,gate)).data.staffAccess,false);await assert.rejects(()=>f.call('/api/pos/table-order?table='+f.table.id,null,session),e=>e.status===401);
 }finally{f.close()}});
test('employee registration, photo access, daily pay/shifts, editing, number-only login, archive and restore work together',async()=>{const f=await fixture({engine:'web-v1'});try{
 const api=admin(f),id=crypto.randomUUID(),data={id,code:'QA1130',name:'Synthetic workflow employee',role:'staff',active:true,employmentStatus:'active',payroll:profile};await api('/api/admin/pos/employee',data);
 let employee=await dal.get(f.env,id,'employee');assert.equal(employee.revision,1);assert.equal(employee.body.payroll.dailyMinor,50000);assert.equal(employee.body.payroll.workEnd,'18:00');
 // A staff member can start without a photo, but only on an authenticated device.
 const login=await posAPI(new Request('https://fixture.example/api/pos/login',{method:'POST',headers:{Origin:'https://fixture.example',Cookie:f.dc,'Content-Type':'application/json'},body:JSON.stringify({code:'QA1130'})}),f.env);assert.equal(login.status,200);const staffCookie=login.headers.get('Set-Cookie').split(';')[0];assert.equal((await f.call('/api/pos/config',null,f.dc+'; '+staffCookie)).data.employee.id,id);
 const bytes=await readFile('dist/assets/menu-014-v2.jpg');const upload=await posAPI(new Request('http://localhost/api/admin/pos/photo?id='+id,{method:'POST',headers:{Origin:'http://localhost','Content-Type':'image/jpeg'},body:bytes}),{...f.env,LOCAL_ADMIN:'true'}).then(r=>r.json());
 await api('/api/admin/pos/employee',{...data,revision:1,name:'Synthetic workflow edited',photo_path:upload.photo_path,payroll:{...profile,dailyMinor:60000}});employee=await dal.get(f.env,id,'employee');assert.equal(employee.body.payroll.dailyMinor,60000);
 const photo=await posAPI(new Request('http://localhost/api/hr/employees/QA1130/photo?employeeId='+id),{...f.env,LOCAL_ADMIN:'true'});assert.equal(photo.status,200);assert.deepEqual(Buffer.from(await photo.arrayBuffer()),bytes);await assert.rejects(()=>f.call('/api/hr/employees/QA1130/photo',null,f.dc+'; '+staffCookie),e=>e.status===401);
 await assert.rejects(()=>api('/api/admin/pos/employee',{...data,revision:1}),e=>e.status===409);
 await api('/api/admin/pos/employee',{id,revision:2,remove:true});assert.equal((await f.call('/api/pos/config',null,f.dc+'; '+staffCookie)).data.employee,null);await assert.rejects(()=>f.call('/api/pos/login',{code:'QA1130'},f.dc),e=>e.status===401);
 await api('/api/admin/pos/backups/restore',{kind:'employee',id,revision:2,currentRevision:3,reason:'Synthetic workflow restoration'});employee=await dal.get(f.env,id,'employee');assert.equal(employee.revision,4);assert.equal(employee.body.payroll.dailyMinor,60000);assert.ok((await f.call('/api/pos/login',{code:'QA1130'},f.dc)).data.employee);
 }finally{f.close()}});
test('floor/table registration, duplicate detection, open-order protection, soft archive and restoration preserve table identity',async()=>{const f=await fixture({engine:'web-v1'});try{
 const api=admin(f);await api('/api/admin/pos/table',{floor:2,number:'QA-2'});let table=(await dal.list(f.env,'table')).find(r=>r.body.number==='QA-2');assert.ok(table);await assert.rejects(()=>api('/api/admin/pos/table',{floor:2,number:'QA-2'}),e=>e.status===409);
 const c=await catalog(f.env),items=[{menuId:c.categories[0].items[0].variants[0].id,quantity:1,unit:'portion'}];let order=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:table.id,catalogVersion:c.version,items})).data.order;assert.equal(order.table.floor,2);assert.equal((await api('/api/admin/pos/state')).tables.find(t=>t.id===table.id).openOrder,order.number);
 await assert.rejects(()=>api('/api/admin/pos/table',{id:table.id,revision:1,remove:true}),e=>e.status===409);order=(await f.call('/api/pos/order',{id:order.id,revision:order.revision,action:'cancel',reason:'Synthetic cancellation',approverCode:'201',password:'fixture-password'},f.cc)).data.order;assert.equal(order.status,'cancelled');
 await api('/api/admin/pos/table',{id:table.id,revision:1,remove:true});assert.equal((await f.call('/api/pos/config')).data.tables.some(t=>t.id===table.id),false);await assert.rejects(()=>f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:table.id,catalogVersion:c.version,items}),e=>e.status===400);
 await api('/api/admin/pos/backups/restore',{kind:'table',id:table.id,revision:1,currentRevision:2,reason:'Synthetic table restoration'});table=await dal.get(f.env,table.id,'table');assert.equal(table.revision,3);assert.equal(table.body.number,'QA-2');
 }finally{f.close()}});
test('multi-item order, cashier confirmation, password correction, staff addition, completion and cash ledger reconcile',async()=>{const f=await fixture({engine:'web-v1'});try{
 const c=await catalog(f.env),a=c.categories[0].items[0].variants[0],b=c.categories[0].items[1].variants[0],items=[{menuId:a.id,quantity:2,unit:'portion'},{menuId:b.id,quantity:1,unit:'piece'}],payload={requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:c.version,items};let o=(await f.call('/api/pos/orders',payload)).data.order;assert.equal(o.totalMinor,a.priceMinor*2+b.priceMinor);assert.equal((await f.call('/api/pos/orders',payload)).data.order.id,o.id);
 await assert.rejects(()=>f.call('/api/pos/order',{id:o.id,revision:o.revision,action:'confirm'}),e=>e.status===403);o=(await f.call('/api/pos/order',{id:o.id,revision:o.revision,action:'confirm'},f.cc)).data.order;
 const correction={id:o.id,revision:o.revision,action:'correct',reason:'Synthetic partial cancellation',approverCode:'201',password:'wrong',lines:o.lines.map((l,i)=>({id:l.id,quantity:i?0:1}))};await assert.rejects(()=>f.call('/api/pos/order',correction,f.cc),e=>e.status===403);o=(await f.call('/api/pos/order',{...correction,password:'fixture-password'},f.cc)).data.order;assert.equal(o.lines.length,1);assert.equal(o.totalMinor,a.priceMinor);
 const add={id:o.id,revision:o.revision,action:'append',requestId:crypto.randomUUID(),catalogVersion:c.version,items:[{menuId:b.id,quantity:3,unit:'piece'}]};o=(await f.call('/api/pos/order',add)).data.order;assert.equal(o.status,'pending');assert.equal(o.totalMinor,a.priceMinor+b.priceMinor*3);assert.equal((await f.call('/api/pos/order',add)).data.order.totalMinor,o.totalMinor);
 o=(await f.call('/api/pos/order',{id:o.id,revision:o.revision,action:'confirm'},f.cc)).data.order;o=(await f.call('/api/pos/order',{id:o.id,revision:o.revision,action:'close'},f.cc)).data.order;assert.equal(o.status,'closed');assert.equal(await dal.tableOrder(f.env,f.table.id),null);await assert.rejects(()=>f.call('/api/pos/order',{...add,revision:o.revision,requestId:crypto.randomUUID()}),e=>e.status===409);
 o=(await f.call('/api/pos/order',{id:o.id,revision:o.revision,action:'settle',paymentMethod:'cash'},f.cc)).data.order;assert.equal(o.payment.amountMinor,o.totalMinor);assert.deepEqual(o.events.map(e=>e.action),['create','confirm','correct','append','confirm','close','settle']);assert.equal(o.events[3].requestedBy.employee.id,f.staff.id);assert.equal(o.events[2].approvedBy.id,f.cashier.id);assert.equal(f.sqlite.prepare('SELECT count(*) n FROM m31_shop_payment_events').get().n,1);
 const source=f.sqlite.prepare('SELECT sum(line_total*100) total FROM m31_shop_order_items WHERE deleted_at IS NULL').get();assert.equal(source.total,o.totalMinor);
 }finally{f.close()}});
