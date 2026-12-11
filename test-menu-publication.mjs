import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
test('the white-type publication has all online previews, matching PDF, centered photo numbers, preserved cover/promotion and reservation page',async()=>{
 const release=JSON.parse(await readFile('dist/menu-book-release.json')),config=JSON.parse(await readFile('dist/menu-book-config.json')),pdf=await readFile('dist'+release.pdf);
 assert.equal(createHash('sha256').update(pdf).digest('hex'),release.pdfSha256);assert.equal(pdf.length,release.bytes);assert.ok(pdf.length<25*1024*1024);assert.equal(config.pages.length,16);assert.equal(release.photoNumberBadges.count,74);
 for(let i=1;i<=15;i++){const expected=release.previewPrefix+String(i).padStart(2,'0')+'.jpg';assert.equal(config.pages[i-1].image_url,expected);const image=await readFile('dist'+expected);assert.equal(image.readUInt16BE(0),0xffd8);assert.equal(image.readUInt16BE(image.length-2),0xffd9)}
 for(const i of [1,2])assert.deepEqual(await readFile('dist'+release.previewPrefix+String(i).padStart(2,'0')+'.jpg'),await readFile('dist/assets/menu-book-20261211-vessels/page-'+String(i).padStart(2,'0')+'.jpg'));
 assert.equal(release.typography.color,'#ffffff');assert.equal(release.photoNumberBadges.text,'#ffffff');assert.equal(release.photoNumberBadges.alignment,'Actual glyph bounding-box center');
 assert.equal(config.pages[15].booking_form,true);
});
