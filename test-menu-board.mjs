import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {patchMenuForBoards} from './scripts/menu-board-update.mjs';
import {menuBoardPlan} from './dist/menu-print-layout.mjs';
import {fixture} from './test-support/pos-fixture.mjs';
import {catalog,linesFromCatalog,total} from './server/pos-catalog.mjs';
import {document,save} from './server/dal.mjs';

test('menu board update preserves commerce identities and unrelated menus and is idempotent',async()=>{
 const current=JSON.parse(await readFile('dist/menu.json','utf8'));
 const before=structuredClone(current);before.find(c=>c.label==='탕').items=before.find(c=>c.label==='탕').items.filter(m=>Number(m.no)>35);
 const all=before.flatMap(c=>c.items);all.forEach(m=>m.commerceId||=crypto.randomUUID());all.find(m=>m.ko==='칡냉면').price='350';all.find(m=>m.ko==='복분자').price='700 / 800';
 const next=patchMenuForBoards(before),after=next.flatMap(c=>c.items);
 assert.equal(after.length,all.length+6);assert.deepEqual(patchMenuForBoards(next),next);
 for(const item of all){const updated=after.find(m=>m.commerceId===item.commerceId);assert.ok(updated);assert.equal(updated.commerceId,item.commerceId);if(!['칡냉면','복분자'].includes(item.ko))assert.deepEqual(updated,item)}
 assert.equal(after.find(m=>m.ko==='칡냉면').price,'380');assert.equal(after.find(m=>m.ko==='복분자').price,'800');
 for(const category of next){const plan=menuBoardPlan(category);if(!plan)continue;assert.equal(new Set([...plan.items,...plan.remaining]).size,category.items.length);assert.equal(plan.items.length+plan.remaining.length,category.items.length)}
 assert.equal(new Set(after.map(m=>m.commerceId)).size,after.length);
});

test('new soups and corrected menu prices feed server quotes without rewriting earlier order lines',async()=>{
 const f=await fixture({engine:'web-v1'});try{
  const doc=await document(f.env,'menu'),old=structuredClone(doc.body);old.flatMap(c=>c.items).find(m=>m.ko==='칡냉면').price='350';await save(f.env,'menu',old,doc.revision,'fixture');
  const first=await catalog(f.env),chik=first.categories.flatMap(c=>c.items).find(m=>m.name.ko==='칡냉면');
  const historical=linesFromCatalog(first,[{menuId:chik.variants[0].id,quantity:1,unit:'portion'}],f.staff);
  const before=await document(f.env,'menu');await save(f.env,'menu',patchMenuForBoards(before.body),before.revision,'fixture');const fresh=await catalog(f.env),items=fresh.categories.flatMap(c=>c.items),chicken=items.find(m=>m.name.ko==='삼계탕');
  assert.deepEqual(chicken.variants.map(v=>[v.label,v.priceMinor]),[['S',35000],['L',42000]]);
  assert.equal(items.find(m=>m.name.ko==='칡냉면').variants[0].priceMinor,38000);
  assert.deepEqual(items.find(m=>m.name.ko==='복분자').variants.map(v=>v.priceMinor),[80000]);
  const lines=linesFromCatalog(fresh,[{menuId:chicken.variants[0].id,quantity:2,unit:'portion'},{menuId:chicken.variants[1].id,quantity:1,unit:'portion'}],f.staff);assert.equal(total(lines),112000);
  assert.equal(historical[0].unitPriceMinor,35000);assert.equal(chik.variants[0].id,items.find(m=>m.name.ko==='칡냉면').variants[0].id);
  assert.notEqual(first.version,fresh.version);
 }finally{f.close()}
});
