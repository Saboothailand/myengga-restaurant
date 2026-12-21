import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {pageFingerprints} from '../design/menu-additions-20261220/preservation.mjs';
export async function withSignatureLayout(pages,release){
 const expected=[...pages],edition=release.signatureLayoutEdition;
 if(edition){assert.equal(edition.page,17);assert.equal(edition.pagePdf,'design/menu-signature-layout-20261220/page-17.pdf');
  const page=await PDFDocument.load(await readFile(edition.pagePdf));assert.equal(page.getPageCount(),1);expected[16]=pageFingerprints(page,1)[0];}
 if(release.originalPhotoEdition){
  assert.deepEqual(release.originalPhotoEdition.pages,[5,6]);assert.equal(release.originalPhotoEdition.unchangedPages,24);
  for(const n of [5,6]){const page=await PDFDocument.load(await readFile('design/menu-originals-20261220/page-'+String(n).padStart(2,'0')+'.pdf'));assert.equal(page.getPageCount(),1);expected[n-1]=pageFingerprints(page,1)[0];}
 }
 if(release.grillEdition&&expected[1]){
  assert.deepEqual(release.grillEdition.pages,[2]);assert.equal(release.grillEdition.unchangedPages,25);
  expected[1]=structuredClone(expected[1]);
  expected[1].images=expected[1].images.map(image=>({...image,sha256:release.grillEdition.photoStreams.find(p=>p.oldSha256===image.sha256)?.newSha256||image.sha256}));
 }
 if(release.bulgogiPanEdition){assert.deepEqual(release.bulgogiPanEdition.pages,[10,11]);assert.equal(release.bulgogiPanEdition.unchangedPages,24);const changes=new Map(release.bulgogiPanEdition.photoStreams.map(p=>[p.oldSha256,p.newSha256]));for(const index of [9,10])if(expected[index])expected[index]={...expected[index],images:expected[index].images.map(i=>({...i,sha256:changes.get(i.sha256)||i.sha256}))};}
 if(release.bulgogiBannerEdition){const edition=release.bulgogiBannerEdition;assert.equal(edition.page,10);if(release.bulgogiPropEdition){assert.deepEqual(release.bulgogiPropEdition.pages,[10,11]);assert.equal(release.bulgogiPropEdition.unchangedOtherPages,24);}assert.equal(edition.unchangedOtherPages,release.bulgogiPropEdition?24:25);const page=await PDFDocument.load(await readFile(edition.pagePdf));assert.equal(page.getPageCount(),1);expected[9]=pageFingerprints(page,1)[0];}
 return expected;
}
export const originalPhotoPreview=(image,release)=>release.originalPhotoEdition?.previews.find(p=>p.sourceImage===image)?.image||image;
