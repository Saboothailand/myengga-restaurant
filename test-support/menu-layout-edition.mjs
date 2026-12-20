import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
export async function withSignatureLayout(pages,release){
 const edition=release.signatureLayoutEdition;if(!edition)return pages;
 assert.equal(edition.page,17);assert.equal(edition.pagePdf,'design/menu-signature-layout-20261220/page-17.pdf');
 const page=await PDFDocument.load(await readFile(edition.pagePdf));assert.equal(page.getPageCount(),1);
 const expected=[...pages];expected[16]=pageFingerprints(page,1)[0];return expected;
}
