import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './test-support/pos-fixture.mjs';
import {customersAPI,customerProfile,rememberCustomer,customerFor} from './server/customers.mjs';
const req=b=>new Request('https://fixture.example/api/admin/customers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
test('customer profile validates points and optional demographic fields',()=>{
 assert.deepEqual(customerProfile({}),{country:'',gender:'',mileage:0});
 for(const mileage of [-1,1.5,Infinity,100000001,'20'])assert.throws(()=>customerProfile({mileage}),e=>e.status===400);
 assert.throws(()=>customerProfile({gender:'invalid'}),e=>e.status===400);
 assert.throws(()=>customerProfile({country:'x'.repeat(81)}),e=>e.status===400);
});
test('customer profile persists across reservation updates; point changes require reason and revision',async()=>{
 const f=await fixture({engine:'web-v1'}),who={user_id:'fixture'};
 try{
  const created=await(await customersAPI(req({action:'create',name:'Fixture',phone:'0812345678',contactRetentionConsent:true,country:'Thailand',gender:'female',mileage:120}),f.env,who)).json();
  assert.equal(created.body.mileage,120);
  await rememberCustomer(f.env,{name:'Fixture',phone:'0812345678',contactRetentionConsent:true});
  const current=await customerFor(f.env,'0812345678');assert.equal(current.body.country,'Thailand');assert.equal(current.body.mileage,120);
  const change={id:current.id,revision:current.revision,country:'Korea',gender:'',mileage:150,memo:'service note',allergy:''};
  await assert.rejects(()=>customersAPI(req(change),f.env,who),e=>e.status===400);
  const updated=await(await customersAPI(req({...change,mileageReason:'Owner-approved adjustment'}),f.env,who)).json();
  assert.equal(updated.body.mileage,150);assert.equal(updated.revision,current.revision+1);
  await assert.rejects(()=>customersAPI(req({...change,mileageReason:'stale update'}),f.env,who),e=>e.status===409);
 }finally{f.close()}
});
