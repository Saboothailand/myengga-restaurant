import test from 'node:test';
import assert from 'node:assert/strict';
import {buildKitchenTicketHtml} from './dist/kitchen-ticket.mjs';
import {fiscalHTML} from './dist/fiscal-render.mjs';
test('ZY808 receipt and kitchen content remain inside 72mm when printed; A4 uses full-page sheets',()=>{
 const kitchen=buildKitchenTicketHtml({number:'FIXTURE',lines:[]});
 assert.match(kitchen,/body\{width:72mm;margin:0 auto/);assert.match(kitchen,/padding:3mm 1mm 4mm 1mm/);
 const doc={type:'receipt',number:'FIXTURE',at:'2026-12-19T00:00:00Z',seller:{nameTh:'ตัวอย่าง',language:'th'},lines:[]};
 const receipt=fiscalHTML(doc);assert.match(receipt,/body\{max-width:72mm;width:72mm/);assert.match(receipt,/@media print\{body\{max-width:72mm/);assert.ok(!receipt.includes('74mm'));
 const a4=fiscalHTML(doc,{format:'a4'});assert.match(a4,/@page\{size:A4 portrait;margin:0/);assert.match(a4,/\.a4-sheet\{width:210mm;height:296mm/);assert.match(a4,/padding:11mm/);assert.match(a4,/data-paper="a4"/);
});
