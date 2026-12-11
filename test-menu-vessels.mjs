import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {VESSEL_UPDATES,patchMenuVessels} from './scripts/menu-vessels-update.mjs';
import {fixture} from './test-support/pos-fixture.mjs';
import {document,save} from './server/dal.mjs';
import {catalog,linesFromCatalog,total} from './server/pos-catalog.mjs';
test('the 13 vessel references change only image URLs and preserve all menu fields and source data',async()=>{
 const before=JSON.parse(await readFile('dist/menu.json')),original=JSON.stringify(before);for(const m of before.flatMap(c=>c.items))if(VESSEL_UPDATES.some(u=>u.number===m.no))m.image='assets/previous-'+m.no+'.jpg';const snapshot=JSON.stringify(before),after=patchMenuVessels(before),restored=structuredClone(after);
 assert.equal(JSON.stringify(before),snapshot);assert.deepEqual(patchMenuVessels(after),after);let count=0;for(let c=0;c<before.length;c++)for(let i=0;i<before[c].items.length;i++){const a=before[c].items[i],b=after[c].items[i];if(a.image!==b.image){count++;restored[c].items[i].image=a.image}}
 assert.equal(count,13);const bossamOnly=patchMenuVessels(before,['19']);for(let c=0;c<before.length;c++)for(let i=0;i<before[c].items.length;i++){const old=before[c].items[i];if(old.no==='19')assert.equal(bossamOnly[c].items[i].image,'assets/bossam-original-20261211.jpg');else assert.deepEqual(bossamOnly[c].items[i],old)}const only=patchMenuVessels(before,['14']);for(let c=0;c<before.length;c++)for(let i=0;i<before[c].items.length;i++){const old=before[c].items[i];if(old.no==='14')assert.equal(only[c].items[i].image,'assets/yukhoe-selected-v2-20261211.jpg');else assert.deepEqual(only[c].items[i],old)}assert.deepEqual(restored,before);assert.equal(JSON.stringify(after),original);const invalid=structuredClone(before);invalid.flatMap(c=>c.items).find(m=>m.no==='63').ko='다른 메뉴';assert.throws(()=>patchMenuVessels(invalid),/mismatch/);
});
test('new vessel images and thumbnails are the reviewed files recorded in the manifest',async()=>{
 const manifest=JSON.parse(await readFile('docs/design/menu-vessels-20261211.json'));assert.equal(manifest.tool,'built-in image_gen plus user originals');assert.equal(manifest.images.length,13);assert.equal(new Set(manifest.images.map(i=>i.sha256)).size,13);for(const entry of manifest.images){const image=await readFile('dist/'+entry.image);assert.equal(createHash('sha256').update(image).digest('hex'),entry.sha256);assert.equal(image.readUInt16BE(0),0xffd8);if(['11','14','19','22'].includes(entry.number)){assert.equal(entry.tool,'user supplied (unchanged JPEG)');assert.equal(entry.sha256,entry.sourceSHA256)}else{assert.equal(entry.width,1536);assert.equal(entry.height,1024)}const thumb=await readFile('dist/'+entry.image.replace(/\.jpg$/,'.thumb.webp'));assert.equal(thumb.toString('ascii',0,4),'RIFF');assert.equal(thumb.toString('ascii',8,12),'WEBP')}
});
test('image-only menu revision preserves commerce IDs, prices and historical order lines',async()=>{
 const f=await fixture({engine:'web-v1'});try{await catalog(f.env);let doc=await document(f.env,'menu'),before=structuredClone(doc.body);for(const m of before.flatMap(c=>c.items))if(VESSEL_UPDATES.some(u=>u.number===m.no))m.image='assets/previous-'+m.no+'.jpg';await save(f.env,'menu',before,doc.revision,'fixture');const first=await catalog(f.env),item=first.categories.flatMap(c=>c.items).find(m=>m.number==='11'),requested=[{menuId:item.variants[0].id,quantity:2,unit:'portion'}],historical=linesFromCatalog(first,requested,f.staff),copy=structuredClone(historical);
 doc=await document(f.env,'menu');await save(f.env,'menu',patchMenuVessels(doc.body),doc.revision,'fixture');const after=await catalog(f.env),updated=after.categories.flatMap(c=>c.items).find(m=>m.number==='11');assert.equal(item.id,updated.id);assert.deepEqual(item.variants,updated.variants);assert.equal(total(linesFromCatalog(after,requested,f.staff)),total(historical));assert.deepEqual(historical,copy);assert.equal(updated.image,VESSEL_UPDATES.find(u=>u.number==='11').image);
 }finally{f.close()}
});
