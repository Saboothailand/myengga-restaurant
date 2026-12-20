import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const json=async f=>JSON.parse(await readFile(f,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
test('the signature menu uses the original numbered-menu style, current dishes/prices and large individual photos',async()=>{
 const release=await json('dist/menu-book-release.json'),config=await json('dist/menu-book-config.json'),v=await json('design/menu-signature-layout-20261220/verification.json'),menu=(await json('dist/menu.json')).flatMap(c=>c.items);
 assert.equal(release.signatureLayoutEdition.page,17);assert.equal(config.pages[16].image_url,release.signatureLayoutEdition.image);
 assert.deepEqual(v.menus,menu.filter(m=>['갈비찜','육회','구절판'].includes(m.ko)).map(m=>({number:m.no,name:m.ko,price:m.price,image:m.image})));
 assert.deepEqual(v.menus.map(m=>m.number),['5','14','75']);assert.equal(v.photoNumberCount,3);assert.deepEqual(v.recommendations,{갈비찜:1});
 assert.deepEqual(v.warnings,[]);assert.ok(v.fullPageCollageRemoved);assert.ok(v.textBounds.every(b=>b.color==='#ffffff'));
 assert.ok(v.plan.photos.every(p=>p.w*p.h>300000&&p.fit==='contain'));
 for(const p of v.photos)assert.equal(sha(await readFile('dist/'+p.path)),p.sha256);
 assert.equal(sha(await readFile('dist'+v.image)),v.imageSha256);assert.equal(sha(await readFile(v.artwork)),v.artworkSha256);
 assert.equal(config.pages[0].label.ko,'표지');assert.equal(config.pages[1].label.ko,'숯불 위에 담은 명가의 정성');assert.equal(config.pages.at(-1).booking_form,true);
});
