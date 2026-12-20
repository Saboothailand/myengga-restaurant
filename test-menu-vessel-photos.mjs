import {patchMenuOriginals} from './scripts/menu-originals-update.mjs';
import {withSignatureLayout} from './test-support/menu-layout-edition.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {PDFDocument} from 'pdf-lib';
import {pageFingerprints} from './design/menu-additions-20261220/preservation.mjs';
const json=async file=>JSON.parse(await readFile(file,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
test('the reference-tableware edition changes only the nine approved photo streams and leaves every text/layout stream, original page and menu price intact',async()=>{
 const source=file=>execFileSync('git',['show','94d1155:'+file],{maxBuffer:40*1024*1024}),before=await PDFDocument.load(source('dist/downloads/Myeongga_Menu_15Pages.pdf')),after=await PDFDocument.load(await readFile('dist/downloads/Myeongga_Menu_15Pages.pdf')),release=await json('dist/menu-book-release.json'),v=release.vesselEdition;
 assert.equal(v.baseCommit,'94d1155');assert.equal(v.editedPhotos,7);assert.equal(v.photoStreams.length,9);assert.deepEqual(v.changedPages,[2,3,5,10,11,17,20,21,22]);
 const replaced=new Map(v.photoStreams.map(p=>[p.oldSha256,p.newSha256])),expected=pageFingerprints(before,26).map(p=>({...p,images:p.images.map(image=>({...image,sha256:replaced.get(image.sha256)||image.sha256}))}));const front=await PDFDocument.load(await readFile('design/menu-front-cover-20261220/front-cover.pdf'));assert.deepEqual(pageFingerprints(after,26),await withSignatureLayout([expected[0],pageFingerprints(front,1)[0],...expected.slice(2)],release));
 assert.deepEqual(JSON.parse(await readFile('dist/menu.json')),patchMenuOriginals(JSON.parse(source('dist/menu.json'))));assert.deepEqual(release.additions.pending,JSON.parse(source('dist/menu-book-release.json')).additions.pending.filter(p=>p!=='최종 삽입 위치'));assert.deepEqual(release.additions.recommendations,{'생갈비':3,'등심':2,'갈비찜':1});
 for(const page of release.collectedEdition.pages.filter(p=>p.sourcePage<=15)){const originalNumber=page.sourcePage===1?1:page.number;assert.ok(!v.changedPages.includes(originalNumber));}
});
test('the seven reviewed AI photo edits retain original files and use the same edited crab photos in both features and small thumbnails',async()=>{
 const plan=await json('design/menu-vessels-20261220/photo-edits.json'),images=await json('design/menu-vessels-20261220/images.json'),html=await readFile('dist/menu-vessels-sample.html','utf8');assert.equal(plan.tool,'built-in image_gen');assert.equal(plan.files.length,7);assert.equal(images.images.length,7);
 for(const p of images.replacements){const source=await readFile(p.source),edited=await readFile(p.output);assert.equal(sha(source),p.oldSha256);assert.equal(sha(edited),p.newSha256);assert.notEqual(p.oldSha256,p.newSha256);assert.match(p.output,/-ai\.jpg$/);assert.equal(edited.readUInt16BE(0),0xffd8);assert.ok(html.includes('/'+p.output.slice(5)))}
 assert.deepEqual(images.replacements.filter(p=>p.id.endsWith('-thumbnail')).map(p=>p.id),['ganjang-thumbnail','yangnyeom-thumbnail']);
 const original=await readFile('dist/menu-additions-sample.html','utf8');for(const p of images.replacements)assert.ok(original.includes('/'+p.source.slice(5)));
});
