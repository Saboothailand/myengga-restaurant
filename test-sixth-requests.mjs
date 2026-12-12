import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './test-support/pos-fixture.mjs';
import {catalog} from './server/pos-catalog.mjs';
import {requestButtonPolicy,saveRequestButtons} from './server/request-buttons.mjs';
import {defaultRequestButtons,validateRequestDetails} from './dist/request-buttons.mjs';
import {createDeliveryOrder} from './server/delivery.mjs';
import {defaultChannels} from './dist/delivery-core.mjs';
import {posAPI} from './server/pos-api.mjs';
import * as dal from './server/pos-dal.mjs';
import {kitchenOrder} from './server/pos-service.mjs';
import {buildKitchenTicketHtml} from './dist/kitchen-ticket.mjs';
const item=(c,extra={})=>({menuId:c.categories[0].items[0].variants[0].id,quantity:1,unit:'portion',...extra});
const order=(f,c,items,extra={})=>f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:c.version,items,...extra});
test('one versioned common policy supports rename, ordering, hide, additions and leaves old orders unchanged',async()=>{
 const f=await fixture({engine:'web-v1'});try{
 const c=await catalog(f.env),ids=c.categories[0].items[0].requestOptions.map(o=>o.id);assert.equal(ids.length,16);assert.ok(c.categories.every(g=>g.items.every(i=>JSON.stringify(i.requestOptions.map(o=>o.id))===JSON.stringify(ids))));
 const saved=(await order(f,c,[item(c,{requestOptionIds:['less-spicy']})])).data.order;
 const policy=await requestButtonPolicy(f.env),buttons=structuredClone(policy.buttons);buttons[0].ko='전혀 안 맵게';buttons[1].hidden=true;buttons.reverse();buttons.push({id:'custom-fixture',group:'other',ko:'시험 요청',th:'คำขอทดสอบ',en:'Test request',my:'စမ်းသပ်မှာကြားချက်',hidden:false});
 await saveRequestButtons(f.env,'fixture',{revision:policy.revision,buttons});const next=await catalog(f.env);assert.notEqual(next.version,c.version);assert.ok(next.requestButtons.every(o=>o.id!=='less-spicy'));assert.equal(next.requestButtons.at(-1).id,'custom-fixture');
 assert.equal((await dal.get(f.env,saved.id,'order')).body.lines[0].requestOptions[0].ko,'덜 맵게');
 await assert.rejects(()=>saveRequestButtons(f.env,'fixture',{revision:0,buttons}),e=>e.status===409);
 await assert.rejects(()=>saveRequestButtons(f.env,'fixture',{revision:1,buttons:buttons.filter(b=>b.id!=='allergy')}),e=>e.status===400);
 }finally{f.close()}
});
test('empty allergy, invalid types and long notes are rejected at draft and final save; requests cost zero',async()=>{
 const f=await fixture({engine:'web-v1'});try{const c=await catalog(f.env),basic=item(c),price=c.categories[0].items[0].variants[0].priceMinor;
 for(const extra of [{allergyRequested:true},{requestOptionIds:['allergy']},{note:'a'.repeat(101)},{allergy:'a'.repeat(101)},{allergy:7},{requestOptionIds:{}},{requestOptionIds:null}]){
 await assert.rejects(()=>order(f,c,[{...basic,...extra}]),e=>e.status===400);
 await assert.rejects(()=>f.call('/api/pos/cart',{tableId:f.table.id,catalogVersion:c.version,revision:0,items:[{...basic,...extra}]}),e=>e.status===400);
 }
 await assert.rejects(()=>order(f,c,[basic],{orderAllergyRequested:true}),e=>e.status===400);
 const details={allergy:'땅콩',allergyRequested:true,note:'작게 주세요',requestOptionIds:['not-spicy','without-garlic']};
 const draft=(await f.call('/api/pos/cart',{tableId:f.table.id,catalogVersion:c.version,revision:0,items:[{...basic,...details}],orderNote:'같이 주세요',orderAllergy:'계란'})).data;
 assert.equal(draft.orderAllergy,'계란');assert.equal(draft.items[0].allergy,'땅콩');
 let saved=(await order(f,c,[{...basic,...details}],{orderNote:'같이 주세요',orderAllergy:'계란'})).data.order;
 assert.equal(saved.totalMinor,price);assert.equal(saved.lines[0].unitPriceMinor,price);assert.equal(saved.lines[0].allergy,'땅콩');assert.equal(saved.kitchenTickets?.length||0,0);
 saved=(await f.call('/api/pos/order',{id:saved.id,revision:saved.revision,action:'confirm'},f.cc)).data.order;
 const ticket=kitchenOrder(saved)[0],html=buildKitchenTicketHtml(ticket);assert.ok(html.includes('allergy-alert'));assert.ok(html.includes('땅콩'));assert.ok(html.includes('계란'));assert.ok(html.includes('같이 주세요'));assert.ok(html.includes('→ 안 맵게'));
 const updated=(await f.call('/api/pos/order',{id:saved.id,revision:saved.revision,action:'correct',password:'fixture-password',reason:'Fixture request update',orderNote:'따로 주세요',orderAllergy:'우유',lines:saved.lines.map(l=>({id:l.id,quantity:l.quantity,requestOptionIds:['less-salty'],allergyRequested:true,allergy:'참깨',note:'국물 따로'}))},f.cc)).data.order;
 assert.equal(updated.totalMinor,price);assert.equal(updated.kitchenTickets.length,2);assert.equal(updated.kitchenTickets[1].lines[0].requestOnly,true);assert.equal(updated.kitchenTickets[1].lines[0].quantity,0);assert.equal(updated.kitchenTickets[0].orderAllergy,'계란');assert.equal(updated.kitchenTickets[1].orderAllergy,'우유');
 const wholeOnly=(await f.call('/api/pos/order',{id:updated.id,revision:updated.revision,action:'correct',password:'fixture-password',reason:'Fixture whole-order request update',orderNote:'아이 먼저',orderAllergy:'콩',lines:updated.lines.map(l=>({id:l.id,quantity:l.quantity}))},f.cc)).data.order;assert.equal(wholeOnly.kitchenTickets.length,3);assert.equal(wholeOnly.kitchenTickets[2].lines.length,0);assert.equal(wholeOnly.kitchenTickets[2].orderAllergy,'콩');assert.equal(wholeOnly.totalMinor,price);
 }finally{f.close()}
});
test('QR and delivery preserve line/table allergies and common requests without a surcharge',async()=>{
 const f=await fixture({engine:'web-v1'});try{
 const session=(await f.call('/api/pos/guest-sessions',{tableId:f.table.id,action:'open'},f.cc)).data,token=new URL(session.url).hash.slice(1);
 const guest=async(path,data)=>{const r=await posAPI(new Request('https://fixture.example/api/guest/'+path,{method:data?'POST':'GET',headers:{Origin:'https://fixture.example','X-Myengga-Guest':token,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined}),f.env);return r.json()};
 const c=(await guest('config')).catalog,price=c.categories[0].items[0].variants[0].priceMinor;
 const payload={requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:c.version,items:[item(c,{allergy:'새우',allergyRequested:true,requestOptionIds:['rice-on-side'],note:'아이용'})],orderAllergy:'땅콩',orderNote:'아이 먼저'};
 const qr=await guest('orders',payload);assert.deepEqual(await guest('orders',payload),qr);await assert.rejects(()=>guest('orders',{...payload,orderNote:'changed memo'}),e=>e.status===409);const stored=await dal.get(f.env,qr.order.id,'order');assert.equal(stored.body.source,'table-qr');assert.equal(stored.body.lines[0].allergy,'새우');assert.equal(stored.body.orderAllergy,'땅콩');assert.equal(qr.order.totalMinor,price);
 await assert.rejects(()=>guest('orders',{...payload,requestId:crypto.randomUUID(),orderAllergy:'',orderAllergyRequested:true}),e=>e.status===400);
 const channels=defaultChannels();channels.find(c=>c.id==='grab').enabled=true;await dal.save(f.env,'fixture','policy','delivery-channels',{channels},null,'fixture');
 const input={channelId:'grab',platformOrderId:'SIXTH-FIXTURE',catalogVersion:c.version,platformTotalMinor:price,items:[item(c,{allergy:'우유',allergyRequested:true,requestOptionIds:['takeaway']})],orderAllergy:'참깨',orderNote:'봉투 따로'};
 await assert.rejects(()=>createDeliveryOrder(f.env,{id:'fixture',admin:true,role:'manager'},{...input,orderAllergy:'',orderAllergyRequested:true}),e=>e.status===400);
 const delivery=await createDeliveryOrder(f.env,{id:'fixture',admin:true,role:'manager'},input);assert.equal(delivery.body.totalMinor,price);assert.equal(delivery.body.finance.serviceMinor,0);assert.equal(delivery.body.kitchenTickets[0].orderAllergy,'참깨');assert.equal(delivery.body.kitchenTickets[0].lines[0].allergy,'우유');assert.equal(delivery.body.kitchenTickets[0].lines[0].requestOptions[0].id,'takeaway');
 }finally{f.close()}
});
test('80mm monochrome allergy banner, raw escaped notes, language selection and legacy tickets',()=>{
 const ticket={number:'FIXTURE',orderAllergy:'땅콩',orderNote:'<raw> ไทย မြန်မာ',lines:[{quantity:1,name:{ko:'김밥',th:'คิมบับ',en:'Gimbap',my:'ထမင်းလိပ်'},allergy:'우유',note:'<script>plain</script>',requestOptions:[defaultRequestButtons[0]]}]};
 for(const language of ['ko','th','en','my']){const html=buildKitchenTicketHtml(ticket,{languages:[language]});assert.match(html,/@page \{ margin: 0; size: 80mm auto/);assert.match(html,/background:#000!important;color:#fff!important/);assert.match(html,/print-color-adjust:exact/);assert.ok(html.includes('→ '+defaultRequestButtons[0][language]));assert.ok(html.includes('&lt;script&gt;plain&lt;/script&gt;'));assert.ok(html.includes('&lt;raw&gt; ไทย မြန်မာ'))}
 const plain=buildKitchenTicketHtml({lines:[{quantity:1,name:{ko:'옛 메뉴'},note:'기존 메모'}]});assert.ok(!plain.includes('<div class=allergy-alert>'));assert.ok(plain.includes('기존 메모'));
 assert.throws(()=>validateRequestDetails({allergyRequested:true}),e=>e.status===400);
});
