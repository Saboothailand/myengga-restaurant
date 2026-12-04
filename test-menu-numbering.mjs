import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {correctMenuNumbers} from './scripts/menu-numbering-update.mjs';
import {menuNumber,numberedMenuName,compareMenuNumbers} from './dist/menu-number.mjs';
import {menuBoardPlans} from './dist/menu-board-pages.mjs';
import {fixture} from './test-support/pos-fixture.mjs';
import {document,save} from './server/dal.mjs';import {catalog,linesFromCatalog,total} from './server/pos-catalog.mjs';
const legacy={'치즈떡볶이':'84','활어회 (중)':'82','회덮밥':'83','보리비빔밥':'85','양념게장':'—','간장게장':'—','간장새우':'—'};

test('original seafood and sub-item numbers match the supplied menu without reusing removed oyster number 85',async()=>{
 const menu=JSON.parse(await readFile('dist/menu.json')),all=menu.flatMap(c=>c.items);
 const expected={'불고기':'12-1','떡볶이':'73','치즈떡볶이':'73-1','김밥':'79','갈비김밥':'79-1','활어회 (대)':'81','활어회 (중)':'81','회덮밥':'82','보리비빔밥':'83','연어장':'84','양념게장':'86','간장게장':'86','간장새우':'87'};
 for(const [name,number]of Object.entries(expected))assert.equal(all.find(m=>m.ko===name)?.no,number,name);
 assert.ok(!all.some(m=>['80','85'].includes(m.no)));
 const number84=all.filter(m=>m.no==='84');assert.deepEqual(number84.map(m=>m.ko),['연어장']);
 const old=structuredClone(menu);for(const m of old.flatMap(c=>c.items))if(Object.hasOwn(legacy,m.ko))m.no=legacy[m.ko];
 const next=correctMenuNumbers(old);assert.deepEqual(next,menu);assert.deepEqual(correctMenuNumbers(next),next);
 for(const m of old.flatMap(c=>c.items)){const n=next.flatMap(c=>c.items).find(n=>n.ko===m.ko);assert.deepEqual({...n,no:m.no},m)}
});

test('photo badges and rows use menu numbers rather than separate seafood overrides; grouped sizes retain their original number',async()=>{
 const menu=JSON.parse(await readFile('dist/menu.json')),plans=menuBoardPlans(menu);
 for(const plan of plans){
  for(const photo of plan.photos)assert.equal(photo.badge,undefined);
  for(const row of plan.rows){
   assert.equal(row.number,undefined);
   if(row.priceNames){const numbers=row.priceNames.map(name=>menuNumber(plan.items.find(m=>m.ko===name)));assert.equal(new Set(numbers).size,1)}
  }
 }
 assert.equal(numberedMenuName({no:'73-1'},'치즈떡볶이'),'73-1. 치즈떡볶이');
 assert.equal(numberedMenuName({number:'87'},'กุ้งดองซีอิ๊ว'),'87. กุ้งดองซีอิ๊ว');
 assert.equal(numberedMenuName({no:'—'},'소주'),'소주');
 assert.deepEqual([{no:'—'},{number:'13'},{no:'12-1'},{no:'2'},{no:'12'}].sort(compareMenuNumbers).map(menuNumber),['2','12','12-1','13','']);
});

test('confirmed menu 6 is Mak Chang and keeps its product ID, price, requests and earlier order names',async()=>{
 const f=await fixture({engine:'web-v1'});try{
  const initial=await document(f.env,'menu'),old=structuredClone(initial.body),six=old.flatMap(c=>c.items).find(m=>m.no==='6');
  Object.assign(six,{ko:'곱창',en:'Grilled beef tripe',th:'ไส้วัวย่าง'});delete six.description;delete six.my;
  await save(f.env,'menu',old,initial.revision,'fixture');const before=await catalog(f.env),oldSix=before.categories.flatMap(c=>c.items).find(m=>m.name.ko==='곱창');
  const requested=[{menuId:oldSix.variants[0].id,quantity:1,unit:'portion'}],historical=linesFromCatalog(before,requested,f.staff);
  const snapshot=await document(f.env,'menu');await save(f.env,'menu',correctMenuNumbers(snapshot.body),snapshot.revision,'fixture');
  const after=await catalog(f.env),newSix=after.categories.flatMap(c=>c.items).find(m=>m.number==='6');
  assert.equal(newSix.name.ko,'막창');assert.equal(newSix.name.th,'ไส้หมูย่าง');assert.equal(newSix.id,oldSix.id);assert.deepEqual(newSix.variants,oldSix.variants);assert.deepEqual(newSix.requestOptions,oldSix.requestOptions);
  assert.equal(total(linesFromCatalog(after,requested,f.staff)),35000);assert.equal(historical[0].name.ko,'곱창');
 }finally{f.close()}
});

test('number corrections reach staff catalog without changing order identities, prices, cart versions or historical lines',async()=>{
 const f=await fixture({engine:'web-v1'});try{
  const initial=await document(f.env,'menu'),old=structuredClone(initial.body);
  for(const m of old.flatMap(c=>c.items))if(Object.hasOwn(legacy,m.ko))m.no=legacy[m.ko];
  await save(f.env,'menu',old,initial.revision,'fixture');const before=await catalog(f.env);
  const shrimp=before.categories.flatMap(c=>c.items).find(m=>m.name.ko==='간장새우');
  const requested=[{menuId:shrimp.variants[0].id,quantity:2,unit:'portion'}],historical=linesFromCatalog(before,requested,f.staff),copy=structuredClone(historical);
  const snapshot=await document(f.env,'menu');await save(f.env,'menu',correctMenuNumbers(snapshot.body),snapshot.revision,'fixture');
  const after=await catalog(f.env),current=after.categories.flatMap(c=>c.items).find(m=>m.name.ko==='간장새우');
  assert.equal(current.number,'87');assert.equal(current.id,shrimp.id);assert.deepEqual(current.variants,shrimp.variants);assert.equal(after.version,before.version);
  assert.equal(total(linesFromCatalog(after,requested,f.staff)),78000);assert.deepEqual(historical,copy);
 }finally{f.close()}
});
