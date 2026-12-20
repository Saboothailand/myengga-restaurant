import {withSignatureLayout} from './test-support/menu-layout-edition.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {pageFingerprints} from './design/menu-additions-20261220/preservation.mjs';
import {expandedAdditions} from './design/menu-additions-20261220/expanded.mjs';
import {crabFeatures,renderCrabFeatures} from './design/menu-additions-20261220/crab-features.mjs';
const additions=[...expandedAdditions,...crabFeatures];
import {lunch,dishes,spirits,supporting,renderAdditions} from './design/menu-additions-20261220/content.mjs';
import {menuPhoto} from './dist/menu-photo.mjs';
const json=async path=>JSON.parse(await readFile(path,'utf8'));
test('sample additions preserve all original fifteen PDF pages, photos, page order and the final booking page',async()=>{
 const config=await json('dist/menu-book-config.json'),release=await json('dist/menu-book-release.json'),baseline=await json('design/menu-additions-20261220/base-page-fingerprints.json'),pdf=await PDFDocument.load(await readFile('dist/downloads/Myeongga_Menu_15Pages.pdf'));
 assert.equal(pdf.getPageCount(),26);assert.equal(config.pages.length,27);assert.equal(config.pages.at(-1).booking_form,true);assert.equal(config.pages.at(-1).image_url,'/assets/menu-book-reservations-20261209.jpg');
 const order=release.collectedEdition?.pages.map(p=>p.sourcePage)||Array.from({length:26},(_,i)=>i+1),fingerprints=pageFingerprints(pdf,26);let previous=-1;
 const oldPages=Array(26).fill(null);baseline.pages.forEach((p,i)=>{oldPages[order.indexOf(i+1)]=p});const expected=await withSignatureLayout(oldPages,release);
 for(let i=0;i<15;i++){const index=order.indexOf(i+1);assert.ok(index>previous);previous=index;const preview=release.originalPhotoEdition?.previews.find(p=>p.page===index+1);assert.match(preview?.sourceImage||config.pages[index].image_url,/^\/assets\/menu-book-20261220-no-pronunciation\//);assert.deepEqual(fingerprints[index],expected[index])}
 for(let i=0;i<11;i++){const entry=release.additions.pages.find(p=>p.id===additions[i].id),index=config.pages.findIndex(p=>p.image_url===entry.image),p=config.pages[index];assert.equal(p.sort_order,index+1);assert.deepEqual(p.label,{ko:additions[i].ko,en:additions[i].en,th:additions[i].th});const image=await readFile('dist'+p.image_url);assert.equal(image.readUInt16BE(0),0xffd8)}
 assert.equal(release.additions.baseCommit,'b0ad020');assert.equal(release.additions.status,'published - owner confirmation placeholders retained');
});
test('additional-page prices come only from the current menu and undecided lunch set values stay explicit',async()=>{
 const menu=await json('dist/menu.json'),all=menu.flatMap(c=>c.items),html=await readFile('dist/menu-additions-sample.html','utf8'),verification=await json('design/menu-additions-20261220/crab-verification.json');
 for(const {name,price} of verification.prices)assert.equal(price,all.find(m=>m.ko===name).price,name);
 assert.equal(verification.prices.length,32);for(const name of new Set([...lunch,...dishes,...spirits,...supporting]))assert.ok(html.includes('data-price-source="'+name+'"'),name);
 assert.ok(html.includes('점심 시간 <b>[사장님 확인]</b>'));assert.ok(html.includes('가격<br>[사장님 확인]'));assert.ok(html.includes('구성 [사장님 확인]'));
 assert.doesNotMatch(html,/한우|1\+\+|국내산|주간.{0,5}톤/);assert.doesNotMatch(html,/data-price-source="불고기 한상"/);
 const thumbs=Object.fromEntries([...lunch,...dishes].map(n=>[n,'existing.jpg'])),sentinel=structuredClone(menu);for(const m of sentinel.flatMap(c=>c.items))m.roman='UNWANTED_PRONUNCIATION';assert.ok(!renderAdditions(sentinel,thumbs).includes('UNWANTED_PRONUNCIATION'));
});
test('staging photos are identified as AI, all available round thumbnails reuse existing dish pictures, and Hwayo remains pending',async()=>{
 const assets=await json('design/menu-additions-20261220/generated-images.json'),verification=await json('design/menu-additions-20261220/crab-verification.json'),menu=await json('dist/menu.json'),html=await readFile('dist/menu-additions-sample.html','utf8');
 assert.equal(assets.files.length,7);for(const f of assets.files){assert.match(f.file,/-ai\.jpg$/);assert.ok((await readFile('dist/assets/menu-book-additions/'+f.file)).length>10000)}
 assert.equal(verification.reused.length,11);for(const f of verification.reused){assert.equal(f.source,menu.flatMap(c=>c.items).find(m=>m.ko===f.name).image);assert.match(f.file,/-reused\.jpg$/)}
 assert.deepEqual(menu.flatMap(c=>c.items).filter(m=>!menuPhoto(m)).map(m=>m.ko),['갈비김밥','화요 17도','화요 25도','화요 41도']);assert.equal((html.match(/개별 사진 준비 중/g)||[]).length,3);
});

test('the original nine sample pages retain their menu lists before the two crab features',async()=>{
 const html=await readFile('dist/menu-additions-sample.html','utf8'),pages=html.split(/<article\b/).slice(1),names=i=>[...pages[i].matchAll(/data-menu="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(pages.length,11);assert.deepEqual(names(4),lunch);assert.deepEqual(names(5),dishes.slice(0,3));assert.deepEqual(names(6),dishes.slice(3));assert.deepEqual(names(7),spirits.slice(0,3));assert.deepEqual(names(8),spirits.slice(3));
 assert.ok(pages[3].includes('불고기 한상'));assert.ok(pages[3].includes('[사장님 확인]'));assert.ok(!pages[3].includes('data-price-source='));
 const old=await PDFDocument.load(await readFile('design/menu-additions-20261220/sample-6-pages.pdf'));assert.equal(old.getPageCount(),6);
});

test('owner-approved recommendation crowns show 3 for saenggalbi, 2 for sirloin and 1 for braised ribs above the intended menu locations',async()=>{
 const release=await json('dist/menu-book-release.json'),v=await json('design/menu-additions-20261220/crab-verification.json'),html=await readFile('dist/menu-additions-sample.html','utf8');
 assert.deepEqual(release.additions.recommendations,{'생갈비':3,'등심':2,'갈비찜':1});assert.equal(v.recommendations.length,4);
 assert.deepEqual(v.recommendations.map(({menu,crowns,icons})=>({menu,crowns,icons})),[{menu:'생갈비',crowns:3,icons:3},{menu:'등심',crowns:2,icons:2},{menu:'생갈비',crowns:3,icons:3},{menu:'갈비찜',crowns:1,icons:1}]);
 assert.match(v.recommendations[0].kind,/hero/);assert.match(v.recommendations[1].kind,/micro/);assert.match(v.recommendations[3].kind,/thumbnail/);assert.ok(html.includes('Recommended'));assert.ok(html.includes('แนะนำ'));assert.ok(!html.includes('👑'));assert.equal(v.prices.length,32);
});


test('both crab features reuse current menu names, three-language text, original photos and prices without inventing new recommendations',async()=>{
 const menu=await json('dist/menu.json'),v=await json('design/menu-additions-20261220/crab-verification.json'),html=await readFile('dist/menu-additions-sample.html','utf8'),pages=html.split(/<article\b/).slice(1);
 assert.deepEqual(crabFeatures.map(p=>p.ko),['양념게장','간장게장']);
 for(const [i,p]of crabFeatures.entries()){const m=menu.flatMap(c=>c.items).find(m=>m.ko===p.ko),page=pages[9+i];assert.ok(page.includes(p.id));for(const text of [m.ko,m.en,m.th,'data-price-value="'+m.price+'"','src="/'+m.image+'"'])assert.ok(page.includes(text),text);assert.ok(!page.includes('data-recommendation-menu'));assert.equal(v.prices.filter(item=>item.name===m.ko).length,2)}
 const changed=structuredClone(menu);changed.flatMap(c=>c.items).find(m=>m.ko==='양념게장').price='123';assert.ok(renderCrabFeatures(changed).includes('data-price-value="123"'));
 const old=await PDFDocument.load(await readFile('design/menu-additions-20261220/sample-9-pages.pdf'));assert.equal(old.getPageCount(),9);
 const sample=await PDFDocument.load(await readFile('design/menu-additions-20261220/sample-11-pages.pdf'));assert.equal(sample.getPageCount(),11);assert.deepEqual(pageFingerprints(sample,9),pageFingerprints(old,9));const crab=await PDFDocument.load(await readFile('design/menu-additions-20261220/crab-feature-pages.pdf'));assert.equal(crab.getPageCount(),2);
});
