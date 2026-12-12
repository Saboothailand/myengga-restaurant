import test from 'node:test';
import assert from 'node:assert/strict';
import {kitchenPrintAPI} from './server/kitchen-print.mjs';
import {posAPI} from './server/pos-api.mjs';
import * as dal from './server/pos-dal.mjs';
import {fixture} from './test-support/pos-fixture.mjs';

test('table QR stays scoped, follows cashier approval, and records kitchen receipt and print',async()=>{
 const f=await fixture({engine:'web-v1'});
 const base='https://fixture.example';
 f.env.PUBLIC_ORIGIN='https://myeong-ga.com';
 let key='';
 const guest=async(path,input,token=key)=>{
  const init={headers:{Origin:base,'Content-Type':'application/json','X-Myengga-Guest':token}};
  if(input)Object.assign(init,{method:'POST',body:JSON.stringify(input)});
  return (await posAPI(new Request(base+'/api/guest/'+path,init),f.env)).json();
 };
 const cashier=async(path,input)=>(await f.call('/api/pos/'+path,input,f.cc)).data;
 try{
  await assert.rejects(()=>guest('config'),{status:401});
  await assert.rejects(()=>f.call('/api/pos/guest-sessions',{tableId:f.table.id,action:'open'}),{status:403});
  await assert.rejects(()=>f.call('/api/pos/kitchen'),{status:403});
  const another=await dal.save(f.env,'fixture','table',crypto.randomUUID(),{floor:1,number:'2',active:true},null,'fixture');
  const open=await cashier('guest-sessions',{tableId:f.table.id,action:'open'});
  assert.equal(new URL(open.url).origin,'https://myeong-ga.com');
  key=new URL(open.url).hash.slice(1);
  assert.match(open.svg,/<svg/);
  assert.equal(open.url,(await cashier('guest-sessions',{tableId:f.table.id,action:'show'})).url);
  assert.equal((await cashier('guest-sessions')).tables.find(t=>t.id===f.table.id).session.expires,open.expires);
  await assert.rejects(()=>guest('config',null,key.slice(0,-1)+'!'),{status:401});
  await assert.rejects(()=>guest('orders'),{status:405});
  await assert.rejects(()=>guest('table-order?table='+another.id),{status:403});
  const config=await guest('config');
  assert.equal(config.table.id,f.table.id);
  assert.ok(config.catalog.categories[0].items[0].name.en);
  const variant=config.catalog.categories[0].items[0].variants[0];
  const items=[{menuId:variant.id,quantity:2,unit:'portion'}];
  const orderPayload={requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:config.catalog.version,items};
  await assert.rejects(()=>guest('orders',{...orderPayload,tableId:another.id}),{status:403});
  let {order}=await guest('orders',orderPayload);
  assert.deepEqual(Object.keys(order).sort(),['finance','id','menuTotalMinor','number','revision','totalMinor']);
  assert.deepEqual((await guest('orders',orderPayload)).order,order);
  assert.deepEqual(await cashier('kitchen'),[]);
  await assert.rejects(()=>guest('order',{id:order.id,revision:order.revision,action:'confirm'}),{status:403});

  ({order}=await cashier('order',{id:order.id,revision:order.revision,action:'confirm'}));
  assert.equal(order.source,'table-qr');
  const [ticket]=await cashier('kitchen');
  assert.equal(ticket.status,'queued');
  assert.equal(ticket.lines[0].quantity,2);
  const update={orderId:order.id,ticketId:ticket.id};
  await assert.rejects(()=>cashier('kitchen',{...update,action:'print'}),{status:409});
  assert.deepEqual(await cashier('kitchen',{...update,action:'receive'}),{status:'received'});
  assert.deepEqual(await cashier('kitchen',{...update,action:'print'}),{status:'printed'});
  assert.deepEqual(await cashier('kitchen',{...update,action:'print'}),{status:'printed'});

  ({order}=await guest('table-order?table='+f.table.id));
  const addPayload={id:order.id,revision:order.revision,action:'append',requestId:crypto.randomUUID(),catalogVersion:config.catalog.version,items:[{...items[0],quantity:1}]};
  ({order}=await guest('order',addPayload));
  assert.equal((await cashier('kitchen')).length,1);
  f.env.KITCHEN_PRINT_DEVICE_KEY='synthetic-fixture-print-key-01234567';
  ({order}=await cashier('order',{id:order.id,revision:order.revision,action:'confirm'}));
  const updated=await cashier('kitchen');
  assert.equal(updated.length,2);
  const added=updated.find(t=>t.id!==ticket.id);
  assert.equal(added.kind,'Additional order');
  assert.equal(added.status,'queued');
  assert.equal(added.printState,undefined);
  assert.deepEqual(added.lines.map(l=>l.quantity),[1]);

  const print=async(path,result,auth=true)=>{
   const init={headers:auth?{Authorization:'Device '+f.env.KITCHEN_PRINT_DEVICE_KEY}:{}};
   if(result)Object.assign(init,{method:'POST',body:JSON.stringify(result)});
   return kitchenPrintAPI(new Request(new URL(path,base),init),f.env);
  };
  await assert.rejects(()=>print('/api/print-queue',null,false),{status:401});
  assert.deepEqual(await (await print('/api/device/ping')).json(),{company_name:'Myeongga',modes:['print']});
  assert.deepEqual((await (await print('/api/print-queue')).json()).jobs,[]);
  assert.deepEqual(await cashier('kitchen',{orderId:order.id,ticketId:added.id,action:'queue-print'}),{status:'received'});
  assert.equal((await cashier('kitchen')).find(t=>t.id===added.id).receivedBy,f.cashier.body.name);
  await assert.rejects(()=>cashier('kitchen',{orderId:order.id,ticketId:added.id,action:'print'}),{status:409});
  const {jobs}=await (await print('/api/print-queue')).json();
  assert.equal(jobs.length,1);
  assert.equal(jobs[0].paper,'80mm');
  const secondPoll=(await (await print('/api/print-queue')).json()).jobs[0];
  assert.notEqual(jobs[0].id,secondPoll.id);
  await assert.rejects(()=>print(jobs[0].print_url+'x',null,false),{status:401});
  const attempts=await Promise.allSettled([jobs[0],secondPoll].map(job=>print(job.print_url,null,false)));
  assert.equal(attempts.filter(attempt=>attempt.status==='fulfilled').length,1);
  const winner=attempts.findIndex(attempt=>attempt.status==='fulfilled');
  const [accepted,rejected]=winner===0?[jobs[0],secondPoll]:[secondPoll,jobs[0]];
  const receiptHTML=await attempts[winner].value.text();
  assert.match(receiptHTML,/Table 1/);
  assert.match(receiptHTML,/주문 \/ Order/);
  assert.match(receiptHTML,/@page \{ margin: 0; size: 80mm auto;/);
  assert.equal(attempts[1-winner].reason.status,409);
  assert.equal((await cashier('kitchen')).find(t=>t.id===added.id).status,'received');
  assert.deepEqual(await (await print('/api/print-queue/'+rejected.id+'/done',{status:'failed'})).json(),{status:'ignored'});
  await assert.rejects(()=>cashier('kitchen',{orderId:order.id,ticketId:added.id,action:'release-print'}),{status:409});
  for(let retry=0;retry<2;retry++){
   assert.deepEqual(await (await print('/api/print-queue/'+accepted.id+'/done',{status:'printed'})).json(),{status:'printed'});
  }
  assert.deepEqual((await (await print('/api/print-queue')).json()).jobs,[]);
  ({order}=await guest('table-order?table='+f.table.id));
  ({order}=await guest('order',{...addPayload,revision:order.revision,requestId:crypto.randomUUID()}));
  ({order}=await cashier('order',{id:order.id,revision:order.revision,action:'confirm'}));
  const manual=order.kitchenTickets.at(-1);
  const manualUpdate={orderId:order.id,ticketId:manual.id};
  await cashier('kitchen',{...manualUpdate,action:'queue-print'});
  const released=(await (await print('/api/print-queue')).json()).jobs[0];
  await cashier('kitchen',{...manualUpdate,action:'release-print'});
  await assert.rejects(()=>print(released.print_url,null,false),{status:409});
  await cashier('kitchen',{...manualUpdate,action:'receive'});
  assert.deepEqual(await cashier('kitchen',{...manualUpdate,action:'print'}),{status:'printed'});

  ({order}=await guest('table-order?table='+f.table.id));
  ({order}=await cashier('order',{id:order.id,revision:order.revision,action:'close'}));
  assert.equal(order.status,'closed');
  await assert.rejects(()=>guest('config'),{status:401});
  const next=await cashier('guest-sessions',{tableId:f.table.id,action:'open'});
  assert.notEqual(next.url,open.url);
  const nextKey=new URL(next.url).hash.slice(1);
  assert.equal((await guest('config',null,nextKey)).table.id,f.table.id);
  await cashier('guest-sessions',{tableId:f.table.id,action:'close'});
  await assert.rejects(()=>guest('config',null,nextKey),{status:401});
 }finally{f.close();}
});
