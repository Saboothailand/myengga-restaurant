// Publish the reviewed artwork with the black cover first and charcoal opening second.
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';

const baseCommit='d6c7bc9',source=file=>execFileSync('git',['show',baseCommit+':'+file],{maxBuffer:40*1024*1024});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const review=JSON.parse(await fs.readFile('design/menu-front-cover-20261220/verification.json','utf8'));
let bytes;try{bytes=await fs.readFile(review.pdf)}catch(e){if(e.code!=='ENOENT')throw e;bytes=execFileSync('git',['show','4f367d8:dist/downloads/Myeongga_Menu_15Pages.pdf'],{maxBuffer:40*1024*1024})}
assert.equal(sha(bytes),review.pdfSha256,'Use the exact PDF sent for review.');
assert.equal(bytes.length,review.pdfBytes);assert.ok(bytes.length<25*1024*1024);
const pdf=await PDFDocument.load(bytes),old=await PDFDocument.load(source('dist/downloads/Myeongga_Menu_15Pages.pdf'));
const front=await PDFDocument.load(await fs.readFile('design/menu-front-cover-20261220/front-cover.pdf'));
assert.equal(pdf.getPageCount(),26);
const actual=pageFingerprints(pdf,26),previous=pageFingerprints(old,26);
assert.deepEqual(actual[0],pageFingerprints(front,1)[0]);
assert.deepEqual(actual[1],previous[0]);assert.deepEqual(actual.slice(2),previous.slice(2));
assert.deepEqual(await fs.readFile('dist/menu.json'),source('dist/menu.json'));

const config=JSON.parse(source('dist/menu-book-config.json')),release=JSON.parse(source('dist/menu-book-release.json'));
const preview='/assets/menu-book-20261220-front-cover/page-01.jpg',folder='dist/assets/menu-book-20261220-front-cover';
await fs.mkdir(folder,{recursive:true});
await fs.copyFile('docs/previews/menu-front-cover-20261220/page-01.jpg','dist'+preview);
config.pages[1].image_url=preview;
release.version='20261220-black-cover-first';
release.originalCoverPreview=release.coverPreview;release.coverQr.page=1;
release.cover='Original black-and-gold QR cover first; charcoal photograph opening second';
const reordered=await PDFDocument.create(),order=[1,0,...Array.from({length:24},(_,i)=>i+2)];
for(const page of await reordered.copyPages(pdf,order))reordered.addPage(page);
reordered.setTitle('Myeong Ga - Korean Barbecue Menu - 26 Pages');reordered.setAuthor('Myeong Ga');
const published=await reordered.save();
assert.deepEqual(pageFingerprints(await PDFDocument.load(published),26),order.map(i=>actual[i]));
assert.ok(published.length<25*1024*1024);
release.bytes=published.length;release.pdfSha256=sha(published);
release.collectedEdition.pages[1].image=preview;
release.additions.pages=release.additions.pages.map(p=>p.id==='charcoal-story'?{...p,number:2,image:preview}:p);
release.additions.pending=release.additions.pending.filter(p=>p!=='최종 삽입 위치');
release.additions.status='published - owner confirmation placeholders retained';
release.collectedEdition.status='published';release.vesselEdition.status='published';
release.frontCoverEdition={baseCommit,reviewPdfSha256:review.pdfSha256,reviewPdfBytes:review.pdfBytes,
 frontCoverPage:2,blackCoverPage:1,preview,previewSha256:sha(await fs.readFile('dist'+preview)),
 unchangedOriginalPages:25,oldOpeningReplacedWithoutDuplication:true,
 reviewedPagesUnchanged:26,orderFromReviewedPdf:order.map(i=>i+1)};
release.publication={status:'published',authorizedOn:'2026-12-20',approval:'순서를 바꿔',
 pending:release.additions.pending,source:'Reviewed 26-page PDF with its first two pages exchanged'};
assert.equal(config.pages.length,27);assert.equal(config.pages.at(-1).booking_form,true);
assert.equal(new Set(config.pages.map(p=>p.image_url)).size,27);
for(const p of config.pages)await fs.access('dist'+p.image_url);
await fs.mkdir('output/pdf',{recursive:true});
await fs.writeFile('output/pdf/명가_메뉴북_표지순서수정_26쪽.pdf',published);
await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',published);
await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');
await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');
console.log(JSON.stringify({pdfPages:26,onlinePages:27,firstTwoPagesSwapped:true,pdfSha256:sha(published),preview,reviewedPagesUnchanged:26},null,2));
