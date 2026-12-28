import test from 'node:test';import assert from 'node:assert/strict';import {fiscalFixture} from './test-support/fiscal-hotfix-fixture.mjs';import {fiscalAPI} from './server/fiscal.mjs';import {manualInvoiceData} from './dist/manual-invoice-math.mjs';import {dailyReport} from './server/finance.mjs';import {bangkokToday} from './dist/reservation-calendar.mjs';
const input=f=>({terminalId:f.config.terminals[0].id,requestId:crypto.randomUUID(),buyer:{name:'LOCAL manual buyer',address:'LOCAL buyer address',taxId:'0000000000000',branch:'00000'},poNumber:'LOCAL-PO',policy:{vatMode:'excluded',vatRate:7},lines:[{name:'LOCAL item',quantity:2,unitPriceMinor:10000,barcode:'LOCAL-1'}]});
test('manual item math reconciles included/excluded VAT, decimal quantities and integer satang',()=>{const b={policy:{vatMode:'excluded',vatRate:7},lines:[{name:' A ',quantity:1.25,unitPriceMinor:101}]},d=manualInvoiceData(b);assert.equal(d.lines[0].amountMinor,126);assert.equal(d.lines[0].name,'A');assert.equal(d.totals.payableMinor,d.totals.supplyMinor+d.totals.vatMinor);const included=manualInvoiceData({...b,policy:{vatMode:'included',vatRate:7},lines:[{name:'B',quantity:1,unitPriceMinor:10700}]});assert.equal(included.totals.supplyMinor,10000);assert.equal(included.totals.vatMinor,700);assert.equal(included.totals.payableMinor,10700);for(const lines of [[],[{name:'',quantity:1,unitPriceMinor:100}],[{name:'bad',quantity:-1,unitPriceMinor:100}],[{name:'bad',quantity:1,unitPriceMinor:100.5}],[{name:'bad',quantity:.0000001,unitPriceMinor:100}],Array(201).fill(b.lines[0])])assert.throws(()=>manualInvoiceData({...b,lines}));assert.throws(()=>manualInvoiceData({...b,policy:{vatMode:'excluded',vatRate:-1}}))});
test('top-form preview never saves an invoice or reserves a number; server checks all fields',async()=>{const f=await fiscalFixture();try{const b=input(f),r=await f.invoke({...b,action:'manual-invoice-preview'});assert.equal(r.document.source,'manual');assert.equal(r.document.draft,true);assert.equal(r.document.id,null);assert.match(r.html,/LOCAL item/);assert.equal(f.sqlite.prepare('SELECT count(*) n FROM pos_fiscal_documents').get().n,0);assert.equal(f.sqlite.prepare('SELECT count(*) n FROM pos_fiscal_counters').get().n,0);assert.equal(f.sqlite.prepare('SELECT count(*) n FROM pos_fiscal_events').get().n,0);for(const change of [{lines:[]},{lines:[{name:'bad',quantity:0,unitPriceMinor:1}]},{buyer:{...b.buyer,taxId:'bad'}},{terminalId:'other-company-terminal'},{policy:{vatRate:1000,vatMode:'included'}}])await assert.rejects(()=>f.invoke({...b,...change,action:'manual-invoice-preview'}),e=>[400,409].includes(e.status));await f.settings({enabled:false});await assert.rejects(()=>f.invoke({...b,action:'manual-invoice'}),e=>e.status===409)}finally{f.close()}});
test('manual issue locks stand-alone invoices, retries are idempotent and VOID preserves money and numbering',async()=>{const f=await fiscalFixture();try{const before=await dailyReport(f.env,bangkokToday()),b={...input(f),action:'manual-invoice',format:'a4'},r=await Promise.all([f.invoke(b),f.invoke(b)]);assert.equal(r[0].document.id,r[1].document.id);assert.equal(r.filter(x=>x.html.includes('data-copy="original"')).length,2);const d=r[0].document;assert.equal(d.orderId,null);assert.equal(d.parentId,null);assert.equal(d.totals.payableMinor,21400);assert.equal(d.seller.taxId,f.config.taxId);assert.equal(d.payments.length,0);assert.equal(f.sqlite.prepare("SELECT count(*) n FROM pos_records WHERE kind='order'").get().n,0);assert.equal((await dailyReport(f.env,d.day)).paidMinor,before.paidMinor);const snapshot=f.sqlite.prepare('SELECT body FROM pos_fiscal_documents WHERE id=?').get(d.id).body;await f.invoke({action:'void-invoice',id:d.id,requestId:crypto.randomUUID(),reason:'LOCAL entry cancelled'});assert.equal(f.sqlite.prepare('SELECT body FROM pos_fiscal_documents WHERE id=?').get(d.id).body,snapshot);const second=await f.invoke({...b,requestId:crypto.randomUUID(),lines:[{name:'Second LOCAL item',quantity:1,unitPriceMinor:1000}]});assert.equal(second.document.sequence,d.sequence+1);assert.equal((await dailyReport(f.env,d.day)).paidMinor,before.paidMinor);assert.throws(()=>f.sqlite.prepare("UPDATE pos_fiscal_documents SET body='{}' WHERE id=?").run(d.id),/Immutable/);await assert.rejects(()=>fiscalAPI(new Request(f.base+'/api/pos/fiscal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}),f.env,{id:'order-user',role:'staff'}),e=>e.status===403)}finally{f.close()}});

test('the fiscal menu picker reads current menu names and price variants without writing catalog changes',async()=>{
 const {document,save}=await import('./server/dal.mjs');
 const f=await fiscalFixture();
 try{
  const menu=await document(f.env,'menu');
  const item=menu.body[0].items[0];
  Object.assign(item,{ko:'메뉴 검색 테스트',th:'เมนูทดสอบ',en:'Picker test',price:'S 250 / L 400',variantLabels:[{ko:'소',en:'Small'},{ko:'대',en:'Large'}]});
  await save(f.env,'menu',menu.body,menu.revision,f.who.id,'Test menu prices');
  const before=await document(f.env,'menu');
  const request=()=>new Request(f.base+'/api/pos/fiscal?action=invoice-menu');
  const data=await (await fiscalAPI(request(),f.env,f.who)).json();
  assert.deepEqual(data.items.filter(row=>row.name.ko==='메뉴 검색 테스트').map(row=>[row.name.th,row.variant.en,row.priceMinor]),[['เมนูทดสอบ','Small',25000],['เมนูทดสอบ','Large',40000]]);
  assert.deepEqual(await document(f.env,'menu'),before);
  await assert.rejects(()=>fiscalAPI(request(),f.env,{id:'order-staff',role:'staff'}),e=>e.status===403);
 }finally{f.close()}
});

test('selected invoice language and manual price are preserved through issue and reprint',async()=>{
 const f=await fiscalFixture();
 try{
  for(const [printLanguage,heading,name] of [['en','Tax invoice','Food charge'],['th','ใบกำกับภาษี','ค่าอาหาร']]){
   const b={...input(f),action:'manual-invoice',printLanguage,policy:{vatMode:'included',vatRate:7},lines:[{name,quantity:2,unitPriceMinor:12345}]};
   const issued=await f.invoke(b);
   assert.equal(issued.document.printLanguage,printLanguage);
   assert.equal(issued.document.lines[0].unitPriceMinor,12345);
   assert.equal(issued.document.totals.payableMinor,24690);
   assert.ok(issued.html.includes('lang="'+printLanguage+'"'));
   assert.ok(issued.html.includes(heading));
   assert.ok(issued.html.includes(name));
   const copy=await f.invoke({action:'invoice-print',id:issued.document.id,format:'80',edition:'copy'});
   assert.ok(copy.html.includes(heading));
   assert.ok(copy.html.includes(name));
  }
  await assert.rejects(()=>f.invoke({...input(f),action:'manual-invoice',printLanguage:'ko'}),e=>e.status===400);
 }finally{f.close()}
});

test('manual invoices default to inclusive prices and show VAT only in the A4 totals',async()=>{
 const {saveLocal}=await import('./server/pos-dal.mjs');
 const f=await fiscalFixture();
 try{
  await saveLocal(f.env,f.who.id,'policy','finance-policy',{vatMode:'excluded',vatRate:7},null,'Test POS policy');
  const response=await fiscalAPI(new Request(f.base+'/api/pos/fiscal?action=invoice-entry'),f.env,f.who);
  assert.deepEqual((await response.json()).policy,{vatMode:'included',vatRate:7});
  for(const [vatMode,unitPriceMinor] of [['included',10700],['excluded',10000]]){
   const b={...input(f),format:'a4',printLanguage:'en',policy:{vatMode,vatRate:7},lines:[{name:'Food charge',quantity:1,unitPriceMinor}]};
   const preview=await f.invoke({...b,action:'manual-invoice-preview'});
   const issued=await f.invoke({...b,action:'manual-invoice'});
   const reprinted=await f.invoke({action:'invoice-print',id:issued.document.id,format:'a4',edition:'copy'});
   for(const doc of [preview,issued,reprinted]){
    assert.match(doc.html,/<thead><tr><th>Product Name<\/th><th>Qty<\/th><th>Total<\/th><\/tr><\/thead>/);
    assert.match(doc.html,new RegExp('data-line-amount="'+unitPriceMinor+'">'+(unitPriceMinor/100).toFixed(2)));
    assert.match(doc.html,/<b>Excl\. VAT<\/b><strong>100\.00<\/strong>/);
    assert.match(doc.html,/<b>Vat 7%<\/b><strong>7\.00<\/strong>/);
    assert.match(doc.html,/<div class="grand-total"><b>Total<\/b><strong>107\.00<\/strong>/);
   }
  }
 }finally{f.close()}
});

test('invoice print navigation returns standalone HTML and keeps edition and void controls',async t=>{
 const f=await fiscalFixture();
 t.after(()=>f.close());
 const {document:issued}=await f.invoke({...input(f),action:'manual-invoice',printLanguage:'en'});
 const url=f.base+'/api/admin/pos/fiscal?action=invoice-print-page';
 const print=(edition,format='a4')=>fiscalAPI(new Request(url,{method:'POST',body:new URLSearchParams({
  id:issued.id,edition,format,language:'ko',
 })}),f.env,f.who);
 for(const [edition,original,copy] of [['both',true,true],['original',true,false],['copy',false,true]]){
  const response=await print(edition);
  assert.match(response.headers.get('Content-Type'),/^text\/html/);
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  assert.match(response.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
  const html=await response.text();
  assert.match(html,/data-invoice-print-controls/);
  assert.match(html,/invoice-print-page\.mjs/);
  assert.doesNotMatch(html,/admin\.js|fiscal-board|<iframe/);
  assert.equal(html.includes('data-copy="original"'),original);
  assert.equal(html.includes('data-copy="copy"'),copy);
  assert.match(html,/Vat 7%/);
 }
 const thermal=await (await print('both','80')).text();
 assert.match(thermal,/data-format="80"/);
 assert.match(thermal,/<meta name="viewport" content="width=device-width, initial-scale=1">/);
 assert.equal(f.sqlite.prepare("SELECT count(*) n FROM pos_fiscal_events WHERE action='invoice_print'").get().n,4);
 await assert.rejects(()=>fiscalAPI(new Request(url),f.env,f.who),e=>e.status===405);
 await f.invoke({action:'void-invoice',id:issued.id,requestId:crypto.randomUUID(),reason:'LOCAL cancellation'});
 await assert.rejects(()=>print('original'),e=>e.status===409);
 assert.match(await (await print('copy')).text(),/VOID/);
});

test('standalone printing uses the authenticated admin route and rejects cross-origin submits',async t=>{
 const {default:worker}=await import('./server/worker.mjs');
 const f=await fiscalFixture();
 t.after(()=>f.close());
 const payload={...input(f),action:'manual-invoice'};
 const {document:issued}=await f.invoke(payload);
 const base='http://localhost';
 const request=origin=>new Request(base+'/api/admin/pos/fiscal?action=invoice-print-page',{
  method:'POST',headers:{Origin:origin},body:new URLSearchParams({id:issued.id,edition:'original',format:'a4'}),
 });
 const env={...f.env,APP_ORIGIN:base,LOCAL_ADMIN:'true'};
 assert.equal((await worker.fetch(request('https://other.example'),env)).status,403);
 assert.equal((await worker.fetch(request(base),{...env,LOCAL_ADMIN:'false'})).status,401);
 assert.equal(f.sqlite.prepare("SELECT count(*) n FROM pos_fiscal_events WHERE action='invoice_print'").get().n,0);
 const response=await worker.fetch(request(base),env);
 assert.equal(response.status,200);
 const html=await response.text();
 assert.match(html,/data-copy="original"/);
 assert.doesNotMatch(html,/data-copy="copy"|admin\.js|<iframe/);
 assert.equal(f.sqlite.prepare("SELECT count(*) n FROM pos_fiscal_events WHERE action='invoice_print'").get().n,1);
});

test('the sample bilingual format is consistent from draft through both printed copies',async t=>{
 const f=await fiscalFixture();
 t.after(()=>f.close());
 const b={...input(f),format:'a4',printLanguage:'th-en',policy:{vatMode:'included',vatRate:7},lines:[
  {name:'อาหารและเครื่องดื่ม / Food and Beverage',quantity:1,unitPriceMinor:107000}
 ]};
 const draft=await f.invoke({...b,action:'manual-invoice-preview'});
 const issued=await f.invoke({...b,action:'manual-invoice'});
 const printed=await f.invoke({action:'invoice-print',id:issued.document.id,format:'a4',edition:'both'});
 assert.equal(issued.document.printLanguage,'th-en');
 assert.match(draft.html,/ร่าง \/ DRAFT/);
 assert.match(printed.html,/ต้นฉบับ \/ ORIGINAL/);
 assert.match(printed.html,/สำเนา \/ COPY/);
 for(const result of [draft,issued,printed]){
  assert.match(result.html,/ร้านตัวอย่าง<small>Example restaurant<\/small>/);
  assert.ok(result.html.includes('src="/assets/myeongga-calligraphy-gold.svg"'));
  assert.match(result.html,/ชื่อสินค้า<small>Product Name<\/small>/);
  assert.match(result.html,/อาหารและเครื่องดื่ม \/ Food and Beverage/);
  assert.match(result.html,/Vat 7% \/ ภาษีมูลค่าเพิ่ม<\/b><strong>70\.00<\/strong>/);
 }
});
