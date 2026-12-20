import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {pageFingerprints} from './design/menu-additions-20261220/preservation.mjs';
import {additions,lunch,dishes,spirits,supporting,renderAdditions} from './design/menu-additions-20261220/content.mjs';
import {menuPhoto} from './dist/menu-photo.mjs';
const json=async path=>JSON.parse(await readFile(path,'utf8'));
test('sample additions preserve all original fifteen PDF pages, photos, page order and the final booking page',async()=>{
 const config=await json('dist/menu-book-config.json'),release=await json('dist/menu-book-release.json'),baseline=await json('design/menu-additions-20261220/base-page-fingerprints.json'),pdf=await PDFDocument.load(await readFile('dist/downloads/Myeongga_Menu_15Pages.pdf'));
 assert.equal(pdf.getPageCount(),21);assert.deepEqual(pageFingerprints(pdf),baseline.pages);assert.equal(config.pages.length,22);assert.equal(config.pages.at(-1).booking_form,true);assert.equal(config.pages.at(-1).image_url,'/assets/menu-book-reservations-20261209.jpg');
 for(let i=0;i<15;i++)assert.match(config.pages[i].image_url,/^\/assets\/menu-book-20261220-no-pronunciation\//);
 for(let i=0;i<6;i++){const p=config.pages[15+i];assert.equal(p.sort_order,16+i);assert.deepEqual(p.label,{ko:additions[i].ko,en:additions[i].en,th:additions[i].th});const image=await readFile('dist'+p.image_url);assert.equal(image.readUInt16BE(0),0xffd8)}
 assert.equal(release.additions.baseCommit,'b0ad020');assert.equal(release.additions.status,'sample - owner confirmation pending');
});
test('additional-page prices come only from the current menu and undecided lunch set values stay explicit',async()=>{
 const menu=await json('dist/menu.json'),all=menu.flatMap(c=>c.items),html=await readFile('dist/menu-additions-sample.html','utf8'),verification=await json('design/menu-additions-20261220/verification.json');
 for(const {name,price} of verification.prices)assert.equal(price,all.find(m=>m.ko===name).price,name);
 assert.equal(verification.prices.length,30);for(const name of new Set([...lunch,...dishes,...spirits,...supporting]))assert.ok(html.includes('data-price-source="'+name+'"'),name);
 assert.ok(html.includes('점심 시간 <b>[사장님 확인]</b>'));assert.ok(html.includes('가격<br>[사장님 확인]'));assert.ok(html.includes('구성 [사장님 확인]'));
 assert.doesNotMatch(html,/한우|1\+\+|국내산|주간.{0,5}톤/);assert.doesNotMatch(html,/data-price-source="불고기 한상"/);
 const thumbs=Object.fromEntries([...lunch,...dishes].map(n=>[n,'existing.jpg'])),sentinel=structuredClone(menu);for(const m of sentinel.flatMap(c=>c.items))m.roman='UNWANTED_PRONUNCIATION';assert.ok(!renderAdditions(sentinel,thumbs).includes('UNWANTED_PRONUNCIATION'));
});
test('staging photos are identified as AI, all available round thumbnails reuse existing dish pictures, and Hwayo remains pending',async()=>{
 const assets=await json('design/menu-additions-20261220/generated-images.json'),verification=await json('design/menu-additions-20261220/verification.json'),menu=await json('dist/menu.json'),html=await readFile('dist/menu-additions-sample.html','utf8');
 assert.equal(assets.files.length,7);for(const f of assets.files){assert.match(f.file,/-ai\.jpg$/);assert.ok((await readFile('dist/assets/menu-book-additions/'+f.file)).length>10000)}
 assert.equal(verification.reused.length,11);for(const f of verification.reused){assert.equal(f.source,menu.flatMap(c=>c.items).find(m=>m.ko===f.name).image);assert.match(f.file,/-reused\.jpg$/)}
 assert.deepEqual(menu.flatMap(c=>c.items).filter(m=>!menuPhoto(m)).map(m=>m.ko),['갈비김밥','화요 17도','화요 25도','화요 41도']);assert.equal((html.match(/개별 사진 준비 중/g)||[]).length,3);
});
