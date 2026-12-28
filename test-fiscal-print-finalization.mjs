import test from 'node:test';
import assert from 'node:assert/strict';
import {fiscalFixture} from './test-support/fiscal-hotfix-fixture.mjs';
import {fiscalAPI} from './server/fiscal.mjs';
import {fiscalDocumentBoard} from './server/fiscal-document-board.mjs';
import {dailyReport} from './server/finance.mjs';
const buyer={name:'LOCAL buyer',address:'LOCAL address',taxId:'0000000000000',branch:'00000'};
const counts=f=>({docs:f.sqlite.prepare('SELECT count(*) n FROM pos_fiscal_documents').get().n,events:f.sqlite.prepare('SELECT count(*) n FROM pos_fiscal_events').get().n,access:f.sqlite.prepare('SELECT count(*) n FROM pos_fiscal_access').get().n,counters:JSON.stringify(f.sqlite.prepare('SELECT * FROM pos_fiscal_counters').all())});
const preview=async(f,id)=> (await fiscalAPI(new Request(f.base+'/api/pos/fiscal?action=document&id='+id),f.env,f.who)).json();
test('invoice previews are editable drafts with no persisted document, number or print event',async()=>{const f=await fiscalFixture();try{const receipt=(await f.pay(await f.order())).document,before=counts(f),payload={action:'invoice-preview',receiptId:receipt.id,requestId:crypto.randomUUID(),buyer};for(const format of ['a4','80']){const r=await f.invoke({...payload,format});assert.equal(r.draft,true);assert.equal(r.document.id,null);assert.equal(r.document.number,'DRAFT');assert.match(r.html,/ร่าง \/ DRAFT/);assert.ok(!r.html.includes('data-copy="original"'));assert.deepEqual(counts(f),before)}const edited=await f.invoke({...payload,buyer:{...buyer,name:'Updated LOCAL buyer'}});assert.equal(edited.document.buyer.name,'Updated LOCAL buyer');assert.deepEqual(counts(f),before);await assert.rejects(()=>f.invoke({...payload,buyer:{...buyer,taxId:'bad'}}),e=>e.status===400);assert.deepEqual(counts(f),before)}finally{f.close()}});
test('issue locks a single invoice, with printing tracked independently for each edition',async()=>{
 const f=await fiscalFixture();
 try{
  const receipt=(await f.pay(await f.order())).document;
  const b={action:'invoice',receiptId:receipt.id,requestId:crypto.randomUUID(),buyer};
  const [first,replay]=await Promise.all([f.invoke(b),f.invoke(b)]);
  const {id,number}=first.document;
  assert.equal(replay.document.id,id);
  assert.match(number,/^TI-\d{2}-\d{2}-\d{4}$/);
  assert.deepEqual(replay,first);
  assert.equal(f.sqlite.prepare("SELECT count(*) n FROM pos_fiscal_documents WHERE type='invoice'").get().n,1);
  const actions=()=>f.sqlite.prepare('SELECT action,body FROM pos_fiscal_events WHERE document_id=? ORDER BY rowid').all(id);
  assert.deepEqual(actions().map(r=>r.action),['issue']);
  for(const [edition,modes] of [[undefined,['original','copy']],['original',['original']],['copy',['copy']]]){
   const print=await f.invoke({action:'invoice-print',id,edition});
   assert.deepEqual([...print.html.matchAll(/data-copy="(original|copy)"/g)].map(x=>x[1]),modes);
   assert.equal(print.document.number,number);
  }
  const roll=await f.invoke({action:'invoice-print',id,format:'80'});
  assert.match(roll.html,/ORIGINAL[\s\S]*COPY/);
  assert.deepEqual(actions().slice(1).map(r=>[r.action,JSON.parse(r.body).edition]),[['invoice_print','both'],['invoice_print','original'],['invoice_print','copy'],['invoice_print','both']]);
  await assert.rejects(()=>f.invoke({...b,buyer:{...buyer,name:'Changed after issue'}}),e=>e.status===409);
  await assert.rejects(()=>f.invoke({action:'delete',id,terminalId:first.document.terminal.id}),e=>e.status===400);
  assert.throws(()=>f.sqlite.prepare("UPDATE pos_fiscal_documents SET body='{}' WHERE id=?").run(id),/Immutable/);
  assert.throws(()=>f.sqlite.prepare('DELETE FROM pos_fiscal_documents WHERE id=?').run(id),/Immutable/);
 }finally{f.close()}
});
test('invoice VOID preserves number and snapshot, records manager/reason/time, never refunds or changes the receipt',async()=>{const f=await fiscalFixture();try{const receipt=(await f.pay(await f.order())).document,invoice=(await f.invoice(receipt)).document,snapshot=f.sqlite.prepare('SELECT body FROM pos_fiscal_documents WHERE id=?').get(invoice.id).body,report=await dailyReport(f.env,receipt.day),b={action:'void-invoice',id:invoice.id,reason:'LOCAL cancellation',requestId:crypto.randomUUID()};await assert.rejects(()=>f.invoke({...b,reason:''}),e=>e.status===400);await assert.rejects(()=>f.invoke(b,async()=>({id:'ordinary',role:'cashier'})),e=>e.status===403);assert.equal((await preview(f,invoice.id)).document.voided,false);await f.settings({enabled:false});const [a,z]=await Promise.all([f.invoke(b),f.invoke(b)]);assert.equal(a.document.number,invoice.number);assert.equal(z.document.voided,true);assert.equal(a.document.voidReason,b.reason);assert.equal(a.document.voidedBy.id,f.who.id);assert.ok(a.document.voidedAt);assert.equal(f.sqlite.prepare('SELECT body FROM pos_fiscal_documents WHERE id=?').get(invoice.id).body,snapshot);assert.equal(f.sqlite.prepare("SELECT count(*) n FROM pos_fiscal_events WHERE document_id=? AND action='invoice_void'").get(invoice.id).n,1);const cancellation=f.sqlite.prepare("SELECT body FROM pos_fiscal_events WHERE document_id=? AND action='invoice_void'").get(invoice.id);assert.equal(JSON.parse(cancellation.body).approvedBy.id,f.who.id);assert.equal((await preview(f,receipt.id)).document.voided,false);assert.equal(f.sqlite.prepare("SELECT count(*) n FROM pos_fiscal_documents WHERE type='credit'").get().n,0);assert.equal((await dailyReport(f.env,receipt.day)).paidMinor,report.paidMinor);const board=await fiscalDocumentBoard(f.env,new URLSearchParams('status=voided'));assert.equal(board.total,1);assert.equal(board.rows[0].id,invoice.id);await assert.rejects(()=>f.invoke({action:'invoice-print',id:invoice.id,edition:'original'}),e=>e.status===409);assert.match((await f.invoke({action:'invoice-print',id:invoice.id,edition:'copy'})).html,/LOCAL cancellation/);for(const format of ['80','a4']){const r=await f.invoke({action:'print',id:invoice.id,format});assert.match(r.html,/ยกเลิก \/ VOID/);assert.ok(!r.html.includes('data-copy="original"'));assert.match(r.html,/LOCAL cancellation/)}await assert.rejects(()=>f.invoke({...b,requestId:crypto.randomUUID(),reason:'Different cancellation'}),e=>e.status===409)}finally{f.close()}});
test('ordinary accounts and other companies cannot cancel or preview invoices',async()=>{const f=await fiscalFixture();try{const invoice=(await f.invoice((await f.pay(await f.order())).document)).document,b={action:'void-invoice',id:invoice.id,reason:'LOCAL cancellation',requestId:crypto.randomUUID()},req=()=>new Request(f.base+'/api/pos/fiscal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});await assert.rejects(()=>fiscalAPI(req(),f.env,{id:'order-only',role:'staff'},async()=>f.who),e=>e.status===403);await assert.rejects(()=>fiscalAPI(req(),{...f.env,COMPANY_ID:'other-company'},f.who,async()=>f.who),e=>[404,409].includes(e.status));assert.equal((await preview(f,invoice.id)).document.voided,false)}finally{f.close()}});
