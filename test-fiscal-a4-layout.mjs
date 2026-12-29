import test from 'node:test';import assert from 'node:assert/strict';import {fiscalHTML} from './dist/fiscal-render.mjs';import {a4InvoiceLines,a4InvoicePages} from './dist/fiscal-a4.mjs';import {fiscalFixture} from './test-support/fiscal-hotfix-fixture.mjs';
const doc={type:'invoice',id:'sample',number:'LOCAL-F-0001',poNumber:'LOCAL-PO-1',at:'2026-12-24T03:00:00Z',seller:{nameTh:'ร้านทดสอบ',nameEn:'Layout Sample',address:'LOCAL SAMPLE',phone:'000000000',taxId:'0000000000000',branch:'00000',vatRegistered:true,language:'th-en',showLogo:true},buyer:{name:'Sample buyer',address:'Sample address',taxId:'0000000000000',branch:'00000'},policy:{vatRate:7},totals:{supplyMinor:10000,vatMinor:700,payableMinor:10700},lines:[{name:{th:'รายการทดสอบ',en:'Sample item'},quantity:3,unitPriceMinor:3567,displayMinor:10700,barcode:'LOCAL-ITEM'}]};
test('A4 matches the reference sections and produces an original/copy pair without changing saved data',()=>{const before=JSON.stringify(doc),html=fiscalHTML(doc,{format:'a4'});assert.match(html,/data-paper="a4"/);assert.equal((html.match(/class="a4-sheet"/g)||[]).length,2);assert.match(html,/data-copy="original"/);assert.match(html,/data-copy="copy"/);for(const text of ['เลขที่ PO:','LOCAL-PO-1','Product Name','Total Quantity','Authorized Signature','Receiver','EX Vat'])assert.ok(html.includes(text),text);assert.equal(JSON.stringify(doc),before);assert.ok(!html.includes('สบู่'))});
test('reprints contain only copies; thermal format retains the existing 80mm output',()=>{const copy=fiscalHTML(doc,{format:'a4',copy:true});assert.equal((copy.match(/class="a4-sheet"/g)||[]).length,1);assert.ok(!copy.includes('data-copy="original"'));const thermal=fiscalHTML(doc,{format:'80'});assert.match(thermal,/80mm 297mm/);assert.ok(!thermal.includes('class="a4-sheet"'))});
test('tax invoices omit tender information even when issued against a paid receipt',()=>{
 const paid={...doc,printLanguage:'en',payments:[{method:'cash',amountMinor:10700,tenderedMinor:15000,changeMinor:4300}]};
 for(const format of ['a4','80']){
  const invoice=fiscalHTML(paid,{format,edition:'both'});
  assert.doesNotMatch(invoice,/<td>(Cash|Received|Change)<\/td>/);
  assert.match(invoice,/107\.00/);
 }
 assert.match(fiscalHTML({...paid,type:'receipt'},{format:'80'}),/<td>Cash<\/td>/);
});
test('line taxable amounts reconcile exactly with the saved supply total; prices support fractional rounding',()=>{const lines=a4InvoiceLines({...doc,lines:[...doc.lines,{...doc.lines[0],quantity:.25,displayMinor:1}]});assert.equal(lines.reduce((n,l)=>n+l.a4SupplyMinor,0),doc.totals.supplyMinor);assert.equal(a4InvoiceLines(doc)[0].a4SupplyMinor,10000);assert.match(fiscalHTML(doc,{format:'a4'}),/33\.333/)});
test('long multilingual lists paginate with no missing/repeated line numbers in each set',()=>{const d={...doc,lines:Array.from({length:45},(_,i)=>({...doc.lines[0],name:{th:'รายการทดสอบ '+i,en:'Very long example item description '.repeat(4)+i}}))},pages=a4InvoicePages(d);assert.ok(pages.length>2);assert.deepEqual(pages.flat().map(l=>l.rowNumber),Array.from({length:45},(_,i)=>i+1));assert.equal((fiscalHTML(d,{format:'a4'}).match(/class="a4-sheet"/g)||[]).length,pages.length*2)});
test('HTML fields are escaped and an empty PO stays blank',()=>{const html=fiscalHTML({...doc,poNumber:'',buyer:{name:'<script>alert(1)</script>'},lines:doc.lines},{format:'a4'});assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);assert.ok(!html.includes('LOCAL-PO-1'));assert.ok(!html.includes('LOCAL-ITEM'))});
test('new invoice accepts optional PO, persists it once, and rejects malformed values',async()=>{const f=await fiscalFixture();try{const receipt=(await f.pay(await f.order())).document;await assert.rejects(()=>f.invoke({action:'invoice',receiptId:receipt.id,requestId:crypto.randomUUID(),poNumber:'bad\nPO',buyer:{name:'Fixture',address:'LOCAL',taxId:'0000000000000',branch:'00000'}}),e=>e.status===400);const result=await f.invoke({action:'invoice',receiptId:receipt.id,requestId:crypto.randomUUID(),poNumber:'  LOCAL-PO-2  ',buyer:{name:'Fixture',address:'LOCAL',taxId:'0000000000000',branch:'00000'}});assert.equal(result.document.poNumber,'LOCAL-PO-2');assert.equal((result.html.match(/class="a4-sheet"/g)||[]).length,2)}finally{f.close()}});
test('A4 hides saved barcodes and prints ruled blanks in an empty items table',()=>{
 const populated=fiscalHTML(doc,{format:'a4',copy:true});
 assert.doesNotMatch(populated,/Barcode|บาร์โค้ด|LOCAL-ITEM/);
 const empty=fiscalHTML({...doc,lines:[],totals:{}},{format:'a4',copy:true});
 const body=empty.match(/<tbody>(.*?)<\/tbody>/)[1];
 const rows=[...body.matchAll(/<tr data-empty-line aria-hidden="true">((?:<td><\/td>){5})<\/tr>/g)];
 assert.equal(rows.length,16);
 assert.equal(body,rows.map(row=>row[0]).join(''));
 assert.equal((populated.match(/<tr data-item=/g)||[]).length,1);
 assert.ok(populated.includes('data-empty-line'));
});

test('a long buyer address reserves room for VAT and totals on the last printed sheet',()=>{
 const d={...doc,buyer:{...doc.buyer,address:Array.from({length:15},(_,i)=>'Address line '+i).join('\n')},lines:Array.from({length:20},()=>doc.lines[0])};
 const pages=a4InvoicePages(d);
 assert.ok(pages.length>1);
 assert.equal(pages.flat().length,d.lines.length);
 const html=fiscalHTML(d,{format:'a4',edition:'both'});
 assert.equal((html.match(/class="grand-total"/g)||[]).length,2);
 assert.equal((html.match(/data-item=/g)||[]).length,40);
});

test('A4 fills earlier invoice pages before continuing and leaves items beside the final totals',()=>{
 const d={...doc,source:'manual',printLanguage:'en',lines:Array.from({length:48},(_,i)=>({
  ...doc.lines[0],name:'Item '+(i+1)
 }))};
 const pages=a4InvoicePages(d);
 assert.deepEqual(pages.map(page=>page.length),[28,20]);
 assert.deepEqual(pages.flat().map(line=>line.rowNumber),Array.from({length:48},(_,i)=>i+1));
 const both=fiscalHTML(d,{format:'a4',edition:'both'});
 assert.deepEqual([...both.matchAll(/<section class="a4-sheet" data-copy="([^"]+)".*?<\/section>(?=<section class="a4-sheet"|<\/body>)/gs)]
  .map(([sheet,edition])=>[edition,(sheet.match(/data-item=/g)||[]).length,sheet.includes('class="grand-total"')]),
  [['original',28,false],['original',20,true],['copy',28,false],['copy',20,true]]);
 assert.deepEqual(a4InvoicePages({...d,lines:d.lines.slice(0,21)}).map(page=>page.length),[20,1]);
});
