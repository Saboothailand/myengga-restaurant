import test from 'node:test';import assert from 'node:assert/strict';import {fiscalFixture} from './test-support/fiscal-hotfix-fixture.mjs';import {fiscalAPI} from './server/fiscal.mjs';import {fiscalDocumentBoard} from './server/fiscal-document-board.mjs';import worker from './server/worker.mjs';
const list=(f,query='')=>fiscalDocumentBoard(f.env,new URLSearchParams(query));
async function documents(){const f=await fiscalFixture(),o=await f.order(),r=await f.pay(o),invoice=await f.invoice(r.document);return {...f,o,receipt:r.document,taxInvoice:invoice.document}}
test('scoped boards separate document numbers, totals and linked refund evidence',async t=>{
 const f=await documents();t.after(()=>f.close());
 const legacy={...f.taxInvoice,id:crypto.randomUUID(),number:'T1-F-00000001',parentId:null};
 const credit={...f.receipt,id:crypto.randomUUID(),type:'credit',number:'T1-C-00000001',
  parentId:f.receipt.id,operation:'refund',totals:{...f.receipt.totals,payableMinor:5350}};
 const insert=f.sqlite.prepare('INSERT INTO pos_fiscal_documents VALUES(?,?,?,?,?,?,?,?,?,?,?,?)');
 for(const d of [legacy,credit])insert.run('fixture-company','myengga',d.id,d.type,'fixture-scopes',1,d.number,d.orderId,d.parentId,d.day,crypto.randomUUID(),JSON.stringify(d));
 const receipts=await list(f,'category=receipts');
 const invoices=await list(f,'category=tax-invoices');
 assert.deepEqual(receipts.rows.map(d=>d.id).sort(),[f.receipt.id,credit.id].sort());
 assert.deepEqual(invoices.rows.map(d=>d.id),[f.taxInvoice.id]);
 assert.equal(receipts.rows.find(d=>d.id===f.receipt.id).invoiceId,f.taxInvoice.id);
 assert.equal(invoices.rows[0].parentId,f.receipt.id);
 assert.equal(receipts.summary.receipt.totalMinor,10700);
 assert.equal(receipts.summary.credit.totalMinor,5350);
 assert.equal(invoices.summary.invoice.totalMinor,10700);
 assert.equal(invoices.summary.receipt.count,0);
 assert.equal((await list(f,'category=receipts&type=invoice')).total,0);
 assert.equal((await list(f,'category=tax-invoices&q=T1-F-')).total,0);
 assert.equal((await list(f,'q=T1-F-')).total,1);
});

test('admin can issue from an existing receipt without duplicating settled revenue',async t=>{
 const {dailyReport}=await import('./server/finance.mjs');
 const f=await fiscalFixture();t.after(()=>f.close());
 const {document:receipt}=await f.pay(await f.order());
 const before=await dailyReport(f.env,receipt.day);
 const body={action:'invoice',requestId:crypto.randomUUID(),receiptId:receipt.id,terminalId:f.config.terminals[0].id,
  buyer:{name:'Fixture linked buyer',address:'Example address',taxId:'0000000000000',branch:'00000'},printLanguage:'th-en'};
 const request=()=>new Request(f.base+'/api/admin/pos/fiscal',{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}});
 await assert.rejects(()=>fiscalAPI(request(),f.env,{id:'cashier',role:'cashier'}),error=>error.status===409);
 const result=await (await fiscalAPI(request(),f.env,f.who)).json();
 assert.equal(result.document.parentId,receipt.id);
 assert.deepEqual(result.document.lines,receipt.lines);
 assert.deepEqual(result.document.totals,receipt.totals);
 assert.match(result.document.number,/^TI-/);
 const after=await dailyReport(f.env,receipt.day);
 assert.equal(after.paidMinor,before.paidMinor);
 assert.equal(after.orders,before.orders);
});
test('list shows immutable existing receipts and tax invoices with their buyer and distinct totals',async()=>{const f=await documents();try{const r=await list(f);assert.equal(r.total,2);assert.equal(r.pageSize,20);assert.equal(r.summary.receipt.totalMinor,10700);assert.equal(r.summary.invoice.totalMinor,10700);assert.equal(r.rows.find(r=>r.type==='receipt').status,'invoiced');assert.ok(r.rows.every(r=>r.buyerName==='Example buyer'));assert.equal(r.rows.find(r=>r.type==='invoice').vatMinor,700);assert.ok(!('body' in r.rows[0]));const before=f.sqlite.prepare('SELECT COUNT(*) n FROM pos_fiscal_events').get().n;await list(f);assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM pos_fiscal_events').get().n,before)}finally{f.close()}});
test('search/type/date/status filters combine and SQL wildcard characters are literal',async()=>{const f=await documents();try{assert.equal((await list(f,'type=invoice&q=Example&status=issued')).total,1);assert.equal((await list(f,'q='+encodeURIComponent(f.receipt.number))).total,1);assert.equal((await list(f,'from=2020-01-01&to=2020-01-02')).total,0);assert.equal((await list(f,'q=%25')).total,0);assert.equal((await list(f,"q='+OR+1=1--")).total,0);for(const q of ['type=bad','status=bad','from=2026-02-30','from=2026-12-31&to=2026-01-01','page=0','page=-1','page=1.2'])await assert.rejects(()=>list(f,q),e=>e.status===400)}finally{f.close()}});
test('pagination is stable, scoped, clamped, and does not include Z reports',async()=>{const f=await documents();try{const seed=f.receipt;for(let n=0;n<24;n++){const id=crypto.randomUUID(),body={...seed,id,number:'LOCAL-R-'+String(n).padStart(8,'0'),buyer:{name:'Fixture buyer '+n},at:'2026-12-20T12:00:00Z'};f.sqlite.prepare('INSERT INTO pos_fiscal_documents VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('fixture-company','myengga',id,'receipt','fixture-page',n+1,body.number,'fixture-order',null,'2026-12-20',crypto.randomUUID(),JSON.stringify(body))}const z={...seed,id:crypto.randomUUID(),type:'z',number:'LOCAL-Z-1'};f.sqlite.prepare('INSERT INTO pos_fiscal_documents VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('fixture-company','myengga',z.id,'z','fixture-z',1,z.number,null,null,seed.day,crypto.randomUUID(),JSON.stringify(z));const a=await list(f),b=await list(f,'page=2');assert.equal(a.rows.length,20);assert.equal(b.rows.length,6);assert.ok(!a.rows.some(x=>b.rows.some(y=>x.id===y.id)));assert.equal((await list(f,'page=999')).page,2);assert.equal((await fiscalDocumentBoard({...f.env,COMPANY_ID:'other-company'},new URLSearchParams())).total,0)}finally{f.close()}});
test('GET document preview is read-only, remains available when fiscal is off, and uses a copy',async()=>{const f=await documents();try{await f.settings({enabled:false});const before={events:f.sqlite.prepare('SELECT COUNT(*) n FROM pos_fiscal_events').get().n,access:f.sqlite.prepare('SELECT COUNT(*) n FROM pos_fiscal_access').get().n,counters:JSON.stringify(f.sqlite.prepare('SELECT * FROM pos_fiscal_counters').all())};for(const action of ['documents','document']){const req=new Request(f.base+'/api/pos/fiscal?'+new URLSearchParams({action,id:f.receipt.id}));const response=await fiscalAPI(req,f.env,f.who);assert.equal(response.status,200);const data=await response.json();if(action==='document'){assert.equal(data.copyOnly,true);assert.ok(data.html);assert.ok(!data.url)}}assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM pos_fiscal_events').get().n,before.events);assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM pos_fiscal_access').get().n,before.access);assert.equal(JSON.stringify(f.sqlite.prepare('SELECT * FROM pos_fiscal_counters').all()),before.counters)}finally{f.close()}});
test('refund and void status come from immutable credit documents',async()=>{const f=await documents();try{const old=f.receipt,credit={...old,id:crypto.randomUUID(),type:'credit',number:'LOCAL-C-1',parentId:old.id,operation:'refund',totals:{...old.totals,payableMinor:5350}};f.sqlite.prepare('INSERT INTO pos_fiscal_documents VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('fixture-company','myengga',credit.id,'credit','fixture-credit',1,credit.number,old.orderId,old.id,old.day,crypto.randomUUID(),JSON.stringify(credit));const r=await list(f,'status=partially_refunded');assert.equal(r.total,2);assert.ok(r.rows.every(r=>r.status==='partially_refunded'));assert.equal((await list(f,'type=credit')).summary.credit.totalMinor,5350);const voided={...credit,id:crypto.randomUUID(),number:'LOCAL-C-2',operation:'void'};f.sqlite.prepare('INSERT INTO pos_fiscal_documents VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('fixture-company','myengga',voided.id,'credit','fixture-credit',2,voided.number,old.orderId,old.id,old.day,crypto.randomUUID(),JSON.stringify(voided));assert.equal((await list(f,'status=voided')).total,2)}finally{f.close()}});
test('document API rejects anonymous and ordinary order accounts; cashier has read access only to own company',async()=>{const f=await documents();try{const p='/api/pos/fiscal?action=documents';for(const cookie of ['',f.dc+'; '+f.sc]){const r=await worker.fetch(new Request(f.base+p,{headers:{Cookie:cookie}}),f.env);assert.ok([401,403].includes(r.status))}const r=await f.call(p,undefined,f.cc);assert.equal(r.status,200);assert.equal(r.data.total,2);const d=await f.call('/api/pos/fiscal?action=document&id='+f.receipt.id,undefined,f.cc);assert.equal(d.status,200);await assert.rejects(()=>fiscalAPI(new Request(f.base+p,{method:'POST',body:'{"action":"documents"}',headers:{'Content-Type':'application/json'}}),f.env,f.who),e=>e.status===405)}finally{f.close()}});
