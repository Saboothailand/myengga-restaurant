// Publish the exact reviewed PDF; preserve the original artwork and all 25 other pages.
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';

const baseCommit='d6c7bc9',source=file=>execFileSync('git',['show',baseCommit+':'+file],{maxBuffer:40*1024*1024});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const review=JSON.parse(await fs.readFile('design/menu-front-cover-20261220/verification.json','utf8'));
let bytes;try{bytes=await fs.readFile(review.pdf)}catch(e){if(e.code!=='ENOENT')throw e;bytes=await fs.readFile('dist/downloads/Myeongga_Menu_15Pages.pdf')}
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
const oldBlack=config.pages[0],oldOpening=config.pages[1];
config.pages.splice(0,2,{...oldOpening,sort_order:1,image_url:preview},{...oldBlack,sort_order:2});
release.version='20261220-charcoal-front-cover-published';
release.originalCoverPreview=release.coverPreview;release.coverPreview=preview;release.coverQr.page=2;
release.cover='Charcoal photograph front cover; original black-and-gold QR cover preserved as page 2';
release.bytes=bytes.length;release.pdfSha256=sha(bytes);
release.collectedEdition.pages.splice(0,2,
 {...release.collectedEdition.pages[1],number:1,image:preview},
 {...release.collectedEdition.pages[0],number:2});
release.additions.pages=release.additions.pages.map(p=>p.id==='charcoal-story'?{...p,number:1,image:preview}:p);
release.additions.pending=release.additions.pending.filter(p=>p!=='최종 삽입 위치');
release.additions.status='published - owner confirmation placeholders retained';
release.collectedEdition.status='published';release.vesselEdition.status='published';
release.frontCoverEdition={baseCommit,reviewPdfSha256:review.pdfSha256,reviewPdfBytes:review.pdfBytes,
 frontCoverPage:1,blackCoverPage:2,preview,previewSha256:sha(await fs.readFile('dist'+preview)),
 unchangedOriginalPages:25,oldOpeningReplacedWithoutDuplication:true};
release.publication={status:'published',authorizedOn:'2026-12-20',approval:'적용 사이트 메뉴',
 pending:release.additions.pending,source:'Latest reviewed 26-page charcoal-front-cover PDF'};
assert.equal(config.pages.length,27);assert.equal(config.pages.at(-1).booking_form,true);
assert.equal(new Set(config.pages.map(p=>p.image_url)).size,27);
for(const p of config.pages)await fs.access('dist'+p.image_url);
await fs.writeFile('dist/downloads/Myeongga_Menu_15Pages.pdf',bytes);
await fs.writeFile('dist/menu-book-config.json',JSON.stringify(config,null,2)+'\n');
await fs.writeFile('dist/menu-book-release.json',JSON.stringify(release,null,2)+'\n');
console.log(JSON.stringify({pdfPages:26,onlinePages:27,exactReviewedPdf:true,pdfSha256:sha(bytes),preview,unchangedPages:25},null,2));
