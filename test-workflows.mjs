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
import {requestedAccounts,prepareOrderAccounts} from './scripts/prepare-order-accounts.mjs';
import {translateAdminText} from './dist/admin-translations.mjs';
const profile={payType:'daily',baseMinor:0,dailyMinor:50000,cutoffDay:25,payDay:5,payMonthOffset:1,ssoStatus:'not_applicable',ssoMode:'auto',workStart:'09:00',workEnd:'18:00',hireDate:'2026-11-01'};
const admin=f=>async(path,b)=>posAPI(new Request('http://localhost'+path,{method:b?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json'},body:b?JSON.stringify(b):undefined}),{...f.env,LOCAL_ADMIN:'true'}).then(r=>r.json());
test('order account works with no HR employees and remains separate from cashier/admin and employment status',async()=>{const f=await fixture({engine:'web-v1'});try{
 f.env.ORDER_DEVICE_REQUIRED='false';f.env.ORDER_LOGIN_MODE='account';f.env.STAFF_USERNAME='staff';f.env.STAFF_PASSWORD_HASH=await auth.accessHash('order-only-test-password');
 for(const employee of await dal.list(f.env,'employee'))await dal.save(f.env,'fixture','employee',employee.id,{...employee.body,active:false,employmentStatus:'terminated'},employee,'Archive synthetic HR employee',true);
 assert.equal((await dal.list(f.env,'employee')).length,0);
 await assert.rejects(()=>f.call('/api/pos/login',{code:'0001',password:'order-only-test-password'},''),e=>e.status===401&&!e.message.includes('재직'));
 await assert.rejects(()=>f.call('/api/pos/login',{code:'staff',password:'wrong'},''),e=>e.status===401);
 const response=await posAPI(new Request('https://fixture.example/api/pos/login',{method:'POST',headers:{Origin:'https://fixture.example','Content-Type':'application/json'},body:JSON.stringify({code:' StAfF ',password:'order-only-test-password'})}),f.env);
 assert.equal(response.status,200);const cookie=response.headers.get('Set-Cookie').split(';')[0];
 let config=(await f.call('/api/pos/config',null,cookie)).data;assert.equal(config.employee.code,'staff');assert.equal(config.employee.orderAccount,true);assert.equal(config.orderLoginMode,'account');
 const c=config.catalog,variant=c.categories[0].items[0].variants[0];const order=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:c.version,items:[{menuId:variant.id,quantity:2,unit:'portion'}]},cookie)).data.order;
 assert.equal(order.employee.code,'staff');assert.equal(order.totalMinor,variant.priceMinor*2);assert.equal(order.receivedBy.employee.code,'staff');
 await assert.rejects(()=>f.call('/api/pos/order',{id:order.id,revision:order.revision,action:'confirm'},cookie),e=>e.status===403);
 await assert.rejects(()=>f.call('/api/admin/pos/roster',null,cookie),e=>e.status===401);
 f.env.STAFF_PASSWORD_HASH=await auth.accessHash('rotated-order-test-password');config=(await f.call('/api/pos/config',null,cookie)).data;assert.equal(config.employee,undefined);
 }finally{f.close()}});
test('501 numbered order accounts authenticate independently of HR and retain order-only privileges',async()=>{
 const f=await fixture({engine:'web-v1'});
 try{
  f.env.ORDER_DEVICE_REQUIRED='false';f.env.ORDER_LOGIN_MODE='numbered';
  const accounts=requestedAccounts();assert.equal(accounts.length,501);assert.equal(new Set(accounts.map(a=>a.code)).size,501);
  assert.deepEqual(accounts[1],{code:'0001',password:'A001'});assert.deepEqual(accounts[100],{code:'0100',password:'V100'});assert.deepEqual(accounts[500],{code:'0500',password:'F500'});
  await prepareOrderAccounts(f.env);
  const req=new Request('https://fixture.example');
  for(const a of accounts){const login=await auth.numberedAccountLogin(req,f.env,a.code,a.password);assert.equal(login.account.code,a.code);assert.equal(login.account.role,'staff')}
  const archived=f.staff;await dal.save(f.env,'fixture','employee',archived.id,{...archived.body,code:'0001',active:false,employmentStatus:'terminated'},archived,'Synthetic terminated HR employee');
  const signIn=async(code,password)=>posAPI(new Request('https://fixture.example/api/pos/login',{method:'POST',headers:{Origin:'https://fixture.example','Content-Type':'application/json'},body:JSON.stringify({code,password})}),f.env);
  for(const [code,password] of [['0000','Z000'],['0501','G501'],['1','A001'],['0001','B001'],['staff','mg1234']])await assert.rejects(()=>signIn(code,password),e=>e.status===401);
  const login=await signIn('0001','a001'),cookie=login.headers.get('Set-Cookie').split(';')[0];
  const config=(await f.call('/api/pos/config',null,cookie)).data;assert.equal(config.employee.code,'0001');assert.equal(config.employee.role,'staff');
  const c=config.catalog,v=c.categories[0].items[0].variants[0];
  const order=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:c.version,items:[{menuId:v.id,quantity:2,unit:'portion'}]},cookie)).data.order;
  assert.equal(order.employee.code,'0001');assert.equal(order.receivedBy.employee.code,'0001');assert.equal(order.totalMinor,2*v.priceMinor);
  for(const path of ['/api/admin/pos/roster','/api/admin/pos/state'])await assert.rejects(()=>f.call(path,null,cookie),e=>e.status===401);
  await assert.rejects(()=>f.call('/api/pos/orders',null,cookie),e=>e.status===403);
  await assert.rejects(()=>f.call('/api/pos/order',{id:order.id,revision:order.revision,action:'confirm'},cookie),e=>e.status===403);
  await assert.rejects(()=>signIn('0001','A001').then(async r=>{const data=await r.json();return f.call('/api/pos/login',{code:data.employee.code,password:'A001',desk:true},'')}),e=>e.status===401||e.status===403);
  const account=await dal.get(f.env,'order-account-0001','order_account');await dal.save(f.env,'fixture','order_account',account.id,{...account.body,active:false},account,'Disable synthetic order login');
  assert.equal((await f.call('/api/pos/config',null,cookie)).data.employee,undefined);
  await assert.rejects(()=>signIn('0001','A001'),e=>e.status===401);
  const foreign={...f.env,COMPANY_ID:'other-company'};await assert.rejects(()=>auth.numberedAccountLogin(req,foreign,'0002','B002'),e=>e.status===401);
  assert.equal((await dal.history(f.env,'fixture','order_account','order-account-0500')).revisions.length,1);
 }finally{f.close()}
});
test('order codes link to HR cards without sharing HR credentials or cashier privileges',async()=>{
 const f=await fixture({engine:'web-v1'});try{
  f.env.ORDER_DEVICE_REQUIRED='false';f.env.ORDER_LOGIN_MODE='numbered';
  const a=await dal.save(f.env,'fixture','order_account','order-account-0001',{code:'0001',name:'Staff 0001',active:true,pin_hash:await auth.hashPassword(f.env,'A001')},null,'Synthetic order login');
  const login=await auth.numberedAccountLogin(new Request('https://fixture.example'),f.env,'0001','A001'),cookie=login.cookie.split(';')[0];
  assert.equal(login.account.hasEmployeeCard,false);
  const config=(await f.call('/api/pos/config',null,cookie)).data,c=config.catalog,v=c.categories[0].items[0].variants[0];
  let order=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:c.version,items:[{menuId:v.id,quantity:1,unit:'portion'}]},cookie)).data.order;
  const e=await dal.save(f.env,'fixture','employee',crypto.randomUUID(),{code:'0001',name:'HR Employee One',role:'manager',active:false,employmentStatus:'terminated',pin_hash:await auth.hashPassword(f.env,'different-HR-secret'),photo_path:'private-photo',payroll:profile},null,'Synthetic HR card');
  const linked=(await f.call('/api/pos/config',null,cookie)).data.employee;
  assert.equal(linked.employeeId,e.id);assert.equal(linked.name,e.body.name);assert.equal(linked.role,'staff');assert.equal(linked.hasEmployeeCard,true);assert.equal(linked.id,a.id);assert.equal(linked.payroll,undefined);
  const api=admin(f),links=await api('/api/admin/pos/order-accounts');assert.deepEqual(links,[{code:'0001',active:true,employeeId:e.id,employeeName:e.body.name}]);assert.equal(JSON.stringify(links).includes('pin_hash'),false);
  let history=await api('/api/admin/pos/employee-orders?'+new URLSearchParams({employeeId:e.id,period:bangkokToday().slice(0,7)}));assert.equal(history.length,1);assert.equal(history[0].opened,true);assert.equal(history[0].lines.length,1);
  order=(await f.call('/api/pos/order',{id:order.id,revision:order.revision,action:'append',requestId:crypto.randomUUID(),catalogVersion:c.version,items:[{menuId:v.id,quantity:2,unit:'portion'}]},cookie)).data.order;
  assert.equal(order.events.at(-1).requestedBy.employee.employeeId,e.id);assert.equal(order.events.at(-1).requestedBy.employee.name,e.body.name);assert.equal(order.lines.at(-1).addedByEmployeeId,e.id);
  history=await api('/api/admin/pos/employee-orders?'+new URLSearchParams({employeeId:e.id,period:bangkokToday().slice(0,7)}));assert.equal(history[0].added,true);assert.equal(history[0].lines.length,2);
  await assert.rejects(()=>f.call('/api/pos/order',{id:order.id,revision:order.revision,action:'confirm'},cookie),e=>e.status===403);
  await assert.rejects(()=>f.call('/api/admin/pos/order-accounts',null,cookie),e=>e.status===401);
  await assert.rejects(()=>auth.numberedAccountLogin(new Request('https://fixture.example'),f.env,'0001','different-HR-secret'),e=>e.status===401);
  const renamed=await dal.save(f.env,'fixture','employee',e.id,{...e.body,name:'Updated HR Name'},e,'Synthetic name edit');
  assert.equal((await f.call('/api/pos/config',null,cookie)).data.employee.name,'Updated HR Name');
  await dal.save(f.env,'fixture','employee',e.id,renamed.body,renamed,'Synthetic HR archive',true);
  assert.equal((await f.call('/api/pos/config',null,cookie)).data.employee.hasEmployeeCard,false);
  assert.equal((await dal.get(f.env,order.id,'order')).body.events.at(-1).requestedBy.employee.employeeId,e.id);
 }finally{f.close()}
});
test('administrator copy supports live locales, dynamic labels and personal text',()=>{
 assert.equal(translateAdminText('달력 보기','ko'),'달력 보기');
 assert.equal(translateAdminText('달력 보기','th'),'ดูปฏิทิน');
 assert.equal(translateAdminText('달력 보기','en'),'Calendar view');
 assert.equal(translateAdminText('New orders','ko'),'새 주문');
 assert.equal(translateAdminText('2026년 11월 예약 달력','en'),'Reservation calendar · 2026-11');
 assert.equal(translateAdminText('주문 확정\n이 내용을 저장·처리하시겠습니까?','en'),'Confirm order\nSave and proceed?');
 assert.equal(translateAdminText('직원 · $& QA','th'),'พนักงาน · $& QA');
 assert.equal(translateAdminText('김윤일','en'),'김윤일');
});
test('menu request choices belong to the selected product and preserve all four labels at checkout', async () => {
 const f=await fixture({engine:'web-v1'});
 try {
  const menu=await catalog(f.env);
  const product=menu.categories[0].items[0],option=product.requestOptions[0];
  assert.deepEqual(Object.keys(option).sort(),['en','id','ko','my','th']);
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
test('admin cookies authorize only the admin order board while cashier cookies authorize the cashier board',async()=>{
 const f=await fixture({engine:'web-v1'});
 try{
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
  assert.equal(config.employee,undefined);
  assert.equal(config.catalog,undefined);
  await assert.rejects(()=>f.call('/api/pos/orders',null,session),error=>error.status===401);
  await assert.rejects(()=>f.call('/api/pos/orders',{tableId:f.table.id},session),error=>error.status===401);
  await assert.rejects(()=>f.call('/api/pos/cart?table='+f.table.id,null,session),error=>error.status===401);
  assert.equal((await f.call('/api/admin/pos/orders',null,session)).status,200);
  assert.equal((await f.call('/api/admin/pos/statistics',null,session)).status,200);
  assert.equal((await f.call('/api/admin/pos/roster',null,session)).status,200);
  assert.equal((await f.call('/api/pos/orders',null,session+'; '+f.cc)).status,200);
  await assert.rejects(()=>f.call('/api/admin/pos/orders',null,f.cc),error=>error.status===401);
  await assert.rejects(()=>f.call('/api/admin/pos/new-orders',null,f.cc),error=>error.status===401);
  assert.deepEqual((await f.call('/api/admin/pos/new-orders',null,session)).data,{count:0,orders:[]});
  const insert=f.sqlite.prepare("INSERT INTO pos_records (company_id,site_id,id,kind,body,revision,created_at,updated_at,deleted_at) VALUES (?,'myengga',?,'order',?,1,?,?,?)");
  for(let i=1;i<=9;i++){
   const stamp='2026-10-31T00:00:0'+i+'Z';
   insert.run(i===9?'foreign':f.env.COMPANY_ID,'order-fixture-'+i,JSON.stringify({
    status:i===7?'confirmed':'pending',number:'MG-'+i,date:'2026-10-31',table:{floor:2,number:'A'},employee:{name:'Private fixture'}
   }),stamp,stamp,i===8?stamp:null);
  }
  const summary=(await f.call('/api/admin/pos/new-orders',null,session)).data;
  assert.equal(summary.count,6);
  assert.deepEqual(summary.orders.map(order=>order.number),['MG-6','MG-5','MG-4','MG-3','MG-2']);
  assert.deepEqual(summary.orders[0],{
   id:'order-fixture-6',number:'MG-6',date:'2026-10-31',floor:2,tableNumber:'A',updatedAt:'2026-10-31T00:00:06Z',
  });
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
test('legacy shared access cannot enter public orders without a personal password',async()=>{
 const f=await fixture({engine:'web-v1'});
 try{
  f.env.ORDER_DEVICE_REQUIRED='false';
  f.env.STAFF_PASSWORD_HASH=await auth.accessHash('workflow-only-secret');
  await assert.rejects(()=>f.call('/api/pos/access',{username:'staff',password:'workflow-only-secret'},''),error=>error.status===410);
  await assert.rejects(()=>f.call('/api/pos/login',{code:'101'},''),error=>error.status===401);
  const config=(await f.call('/api/pos/config',null,f.sc)).data;
  assert.equal(config.employee,undefined);
  await assert.rejects(()=>f.call('/api/pos/table-order?table='+f.table.id,null,f.sc),error=>error.status===401);
 }finally{
  f.close();
 }
});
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
test('administrator floors drive table registration and ordering with protected soft deletion and restoration',async()=>{
 const f=await fixture({engine:'web-v1'});try{
  const api=admin(f);let state=await api('/api/admin/pos/state');assert.deepEqual(state.floors.map(f=>f.number),[1,2]);assert.equal((await dal.list(f.env,'floor')).length,0);
  await assert.rejects(()=>f.call('/api/admin/pos/floor',{number:3}),e=>e.status===401);
  for(const number of [0,-1,1.5,1000,'abc'])await assert.rejects(()=>api('/api/admin/pos/floor',{number}),e=>e.status===400);
  await assert.rejects(()=>api('/api/admin/pos/table',{floor:3,number:'A'}),e=>e.status===400);
  await api('/api/admin/pos/floor',{number:3});await assert.rejects(()=>api('/api/admin/pos/floor',{number:3}),e=>e.status===409);
  assert.deepEqual((await f.call('/api/pos/config')).data.floors.map(f=>f.number),[1,2,3]);
  await api('/api/admin/pos/table',{floor:3,number:'A'});let t=(await dal.list(f.env,'table')).find(t=>t.body.floor===3);
  await assert.rejects(()=>api('/api/admin/pos/floor',{number:3,revision:0,remove:true}),e=>e.status===409);
  await assert.rejects(()=>api('/api/admin/pos/floor',{number:3,revision:1,remove:true}),e=>e.status===409);
  const c=await catalog(f.env),items=[{menuId:c.categories[0].items[0].variants[0].id,quantity:1,unit:'portion'}];
  const o=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:t.id,catalogVersion:c.version,items})).data.order;assert.equal(o.table.floor,3);
  await assert.rejects(()=>api('/api/admin/pos/table',{id:t.id,revision:1,remove:true}),e=>e.status===409);
  await f.call('/api/pos/order',{id:o.id,revision:o.revision,action:'cancel',approverCode:'201',password:'fixture-password',reason:'Synthetic floor test cancellation'},f.cc);
  await api('/api/admin/pos/table',{id:t.id,revision:1,remove:true});await api('/api/admin/pos/floor',{number:3,revision:1,remove:true});
  assert.deepEqual((await f.call('/api/pos/config')).data.floors.map(f=>f.number),[1,2]);
  await assert.rejects(()=>api('/api/admin/pos/table',{floor:3,number:'B'}),e=>e.status===400);
  await assert.rejects(()=>api('/api/admin/pos/backups/restore',{kind:'table',id:t.id,revision:1,currentRevision:2,reason:'Synthetic blocked restore'}),e=>e.status===400);
  assert.ok((await api('/api/admin/pos/backups')).archived.some(r=>r.kind==='floor'&&r.id==='floor-3'));
  assert.equal((await api('/api/admin/pos/backups/history?kind=floor&id=floor-3')).length,2);
  await api('/api/admin/pos/backups/restore',{kind:'floor',id:'floor-3',revision:1,currentRevision:2,reason:'Synthetic floor restoration'});
  await api('/api/admin/pos/backups/restore',{kind:'table',id:t.id,revision:1,currentRevision:2,reason:'Synthetic table restoration'});
  assert.equal((await api('/api/admin/pos/state')).tables.find(x=>x.id===t.id).floor,3);
  await api('/api/admin/pos/floor',{number:2,revision:0,remove:true});assert.deepEqual((await f.call('/api/pos/config')).data.floors.map(f=>f.number),[1,3]);
  await assert.rejects(()=>api('/api/admin/pos/floor',{number:2}),e=>e.status===409);
  await api('/api/admin/pos/backups/restore',{kind:'floor',id:'floor-2',revision:1,currentRevision:1,reason:'Synthetic default floor restoration'});
  assert.deepEqual((await f.call('/api/pos/config')).data.floors.map(f=>f.number),[1,2,3]);
  assert.equal((await dal.get(f.env,o.id,'order')).body.table.floor,3);
 }finally{f.close()}
});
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
