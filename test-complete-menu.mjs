import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {patchMenuForCompleteBoards} from './scripts/menu-complete-update.mjs';
import {menuBoardPlans} from './dist/menu-print-layout.mjs';
import {fixture} from './test-support/pos-fixture.mjs';import {document,save} from './server/dal.mjs';import {catalog,linesFromCatalog,total} from './server/pos-catalog.mjs';

test('remaining menu update adds the two requested products, excludes oysters and retains other product identities',async()=>{
 const current=JSON.parse(await readFile('dist/menu.json','utf8')),old=structuredClone(current);
 old.forEach(c=>c.items=c.items.filter(m=>!['갈비김밥','연어장'].includes(m.ko)));
 old.flatMap(c=>c.items).forEach(m=>m.commerceId||=crypto.randomUUID());old.flatMap(c=>c.items).find(m=>m.ko==='해물된장').price='350';
 const next=patchMenuForCompleteBoards(old),all=next.flatMap(c=>c.items);assert.equal(all.length,old.flatMap(c=>c.items).length+2);assert.deepEqual(patchMenuForCompleteBoards(next),next);
 for(const m of old.flatMap(c=>c.items)){const found=all.find(i=>i.commerceId===m.commerceId);assert.ok(found);if(m.ko!=='해물된장')assert.deepEqual(found,m)}
 assert.equal(all.find(m=>m.ko==='해물된장').price,'380');assert.equal(all.find(m=>m.ko==='갈비김밥').price,'250');assert.equal(all.find(m=>m.ko==='연어장').price,'500');assert.ok(!all.some(m=>m.ko==='석화'));
});
test('thirteen menu boards include cross-category dishes and variants without losing the three existing extra products',async()=>{
 const menu=JSON.parse(await readFile('dist/menu.json','utf8')),plans=menuBoardPlans(menu);assert.equal(plans.length,13);
 const names=key=>plans.find(p=>p.key===key).items.map(m=>m.ko);
 assert.ok(names('stews').includes('도가니탕'));assert.ok(names('stews').includes('생선구이'));assert.ok(names('snacks').includes('구절판'));assert.ok(names('snacks').includes('갈비김밥'));
 assert.ok(names('sashimi').includes('활어회 (대)'));assert.ok(names('sashimi').includes('활어회 (중)'));assert.ok(!names('sashimi').includes('석화'));
 const used=new Set(plans.flatMap(p=>p.items));assert.deepEqual(menu.flatMap(c=>c.items).filter(m=>!used.has(m)).map(m=>m.ko).sort(),['반계탕','카스','아이스크림'].sort());
 const live=menu.flatMap(c=>c.items).find(m=>m.ko==='해물된장');live.price='999';assert.equal(menuBoardPlans(menu).find(p=>p.key==='stews').items.find(m=>m.ko==='해물된장').price,'999');
});
test('new salmon and Galbi Gimbap prices enter real server quotes with the revised seafood stew price',async()=>{
 const f=await fixture({engine:'web-v1'});try{const old=await document(f.env,'menu');await save(f.env,'menu',patchMenuForCompleteBoards(old.body),old.revision,'fixture');const c=await catalog(f.env),all=c.categories.flatMap(c=>c.items);
 const chosen=[['갈비김밥',2],['연어장',1],['해물된장',1]].map(([ko,quantity])=>({menuId:all.find(m=>m.name.ko===ko).variants[0].id,quantity,unit:'portion'}));assert.equal(total(linesFromCatalog(c,chosen,f.staff)),138000);
 assert.ok(all.find(m=>m.name.ko==='연어장').name.my);assert.ok(all.find(m=>m.name.ko==='갈비김밥').name.th);
 }finally{f.close()}
});
