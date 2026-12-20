import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {PDFDocument} from 'pdf-lib';
import {baseCommit,completeOrder,originalLabels} from './design/menu-complete-20261220/order.mjs';
import {pageFingerprints} from './design/menu-additions-20261220/preservation.mjs';
test('the complete menu includes every approved page exactly once, preserves original content and keeps PDF, artwork and online navigation in the same order',async()=>{
 const source=file=>execFileSync('git',['show',baseCommit+':'+file],{maxBuffer:40*1024*1024}),baseConfig=JSON.parse(source('dist/menu-book-config.json')),config=JSON.parse(await readFile('dist/menu-book-config.json')),release=JSON.parse(await readFile('dist/menu-book-release.json')),before=await PDFDocument.load(source('dist/downloads/Myeongga_Menu_15Pages.pdf')),after=await PDFDocument.load(await readFile('dist/downloads/Myeongga_Menu_15Pages.pdf'));
 assert.deepEqual([...completeOrder].sort((a,b)=>a-b),Array.from({length:26},(_,i)=>i+1));assert.deepEqual(completeOrder.filter(n=>n<=15),Array.from({length:15},(_,i)=>i+1));assert.equal(after.getPageCount(),26);assert.equal(config.pages.length,27);
 const fingerprints=pageFingerprints(before,26),front=await PDFDocument.load(await readFile('design/menu-front-cover-20261220/front-cover.pdf')),publishedOrder=[completeOrder[1],completeOrder[0],...completeOrder.slice(2)],replaced=new Map((release.vesselEdition?.photoStreams||[]).map(p=>[p.oldSha256,p.newSha256]));assert.deepEqual(pageFingerprints(after,26),publishedOrder.map((n,i)=>i===0?pageFingerprints(front,1)[0]:({...fingerprints[n-1],images:fingerprints[n-1].images.map(p=>({...p,sha256:replaced.get(p.sha256)||p.sha256}))})));
 for(const [i,n]of publishedOrder.entries()){const p=config.pages[i],base=baseConfig.pages[n-1],preview=release.vesselEdition?.previews.find(p=>p.page===completeOrder.indexOf(n)+1);assert.equal(p.sort_order,i+1);assert.deepEqual(p.label,base.label||Object.fromEntries(Object.entries(originalLabels).map(([lang,labels])=>[lang,labels[n-1]])));assert.equal(p.image_url,i===0?release.frontCoverEdition.preview:preview?.image||base.image_url);if(preview&&i!==0){assert.equal(preview.source,base.image_url);assert.equal(createHash('sha256').update(await readFile('dist'+p.image_url)).digest('hex'),preview.sha256)}assert.deepEqual(await readFile('dist'+base.image_url),source('dist'+base.image_url));assert.equal(release.collectedEdition.pages[i].sourcePage,n)}
 assert.equal(config.pages[1].image_url,baseConfig.pages[0].image_url);assert.deepEqual(config.pages.at(-1),baseConfig.pages.at(-1));assert.deepEqual(await readFile('dist/menu.json'),source('dist/menu.json'));assert.deepEqual(release.additions.pending,JSON.parse(source('dist/menu-book-release.json')).additions.pending.filter(p=>p!=='최종 삽입 위치'));
 for(const p of release.additions.pages)assert.equal(config.pages[p.number-1].image_url,p.image);
 for(const file of ['sample-6-pages.pdf','sample-9-pages.pdf','sample-11-pages.pdf','crab-feature-pages.pdf']){const path='design/menu-additions-20261220/'+file;assert.deepEqual(await readFile(path),source(path))}
});
