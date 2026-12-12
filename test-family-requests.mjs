import {defaultRequestButtons} from './dist/request-buttons.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {familyRequests,orderRequestOptions,menuRequestOptions,requestLanguages} from './dist/menu-requests.mjs';
import {fixture} from './test-support/pos-fixture.mjs';
import {catalog} from './server/pos-catalog.mjs';
import {buildKitchenTicketHtml} from './dist/kitchen-ticket.mjs';
test('family requests retain custom menu options, avoid duplicates and exclude food preparation on drinks',()=>{
 const item={ko:'김밥',requestOptions:[{id:'child-first',ko:'아이 메뉴 먼저',th:'ก่อน',en:'First',my:'အရင်'}]},before=structuredClone(item);
 const food=orderRequestOptions(item),drinks=orderRequestOptions(item,{food:false});
 assert.equal(food.length,6);assert.equal(food.filter(x=>x.id==='child-first').length,1);assert.equal(food.find(x=>x.id==='child-first').ko,'아이 메뉴 먼저');
 assert.deepEqual(drinks.map(x=>x.id),['child-first','child-chair','child-tableware']);assert.deepEqual(item,before);assert.equal(menuRequestOptions(item).length,1);
 for(const option of familyRequests)for(const lang of requestLanguages)assert.ok(option[lang]?.trim());
});
test('family requests survive checkout and appear in the kitchen ticket in all four languages',async()=>{
 const f=await fixture({engine:'web-v1'});
 try{
 const menu=await catalog(f.env),product=menu.categories[0].items[0],ids=defaultRequestButtons.filter(x=>x.id!=='allergy').map(x=>x.id);
 assert.ok(ids.every(id=>product.requestOptions.some(x=>x.id===id)));
 const order=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:f.table.id,catalogVersion:menu.version,items:[{menuId:product.variants[0].id,quantity:1,unit:'portion',requestOptionIds:ids}]})).data.order;
 assert.deepEqual(order.lines[0].requestOptions.map(x=>x.id),ids);
 const html=buildKitchenTicketHtml({...order,orderedAt:order.date+' '+order.time});
 for(const option of defaultRequestButtons.filter(x=>x.id!=='allergy'))for(const lang of requestLanguages)assert.ok(html.includes(option[lang]),lang+' '+option.id);
 }finally{f.close()}
});
