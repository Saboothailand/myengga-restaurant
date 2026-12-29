import {mountInvoiceDrive} from './invoice-drive-admin.mjs?v=20261228-invoice-drive';
import {mountManualInvoice,mountReceiptInvoice} from './manual-invoice-ui.mjs?v=20261229-document-categories';
import {boardCopy} from './fiscal-board-copy.mjs?v=20261229-document-categories';
import {el,context,money} from './pos-admin.mjs';
import {showFiscal} from './fiscal-ui.mjs?v=20261228-invoice-download';
import {downloadCSV} from './admin-export.mjs';

const types=['receipt','invoice','credit'];
const statuses=['issued','invoiced','partially_refunded','refunded','voided'];
const emptyFilters=()=>({q:'',from:'',to:'',type:'',status:'',page:1});
const documentId=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function mountFiscalBoard(options){
 const {host,api,status,isCurrent=()=>true,category=''}=options;
 const c=context(options),root=el('section',undefined,'fiscal-document-board'),entryHost=el('div');
 root.dataset.fiscalBoard=category;
 c.box.append(entryHost,root);
 document.body.classList.add('fiscal-workspace');
 const admin=location.pathname.startsWith('/admin');
 const prefix=admin?'/api/admin/pos/fiscal':'/api/pos/fiscal';
 const receiptPage=category==='receipts',invoicePage=category==='tax-invoices';
 const visibleTypes=receiptPage?['receipt','credit']:invoicePage?['invoice','credit']:types;
 const current=()=>isCurrent()&&root.isConnected;
 const text=()=>boardCopy(localStorage.getItem('myengga-admin-language')||'ko');
 let generation=0,filters=emptyFilters();
 const button=(label,fn)=>{const node=el('button',label);node.type='button';node.onclick=fn;return node};
 const link=(label,section,params)=>{
  const node=el('a',label);
  node.href='/admin?'+new URLSearchParams({section,...params});
  return node;
 };
 const fetchDocument=id=>api(prefix+'?'+new URLSearchParams({action:'document',id}));
 const openDocument=id=>c.run(async()=>{
  const result=await fetchDocument(id);
  if(current())showFiscal(result,c,load);
 })();

 async function load(){
  const ticket=++generation,t=text();
  root.setAttribute('aria-busy','true');root.replaceChildren(el('p',t.loading));
  try{
   const params=new URLSearchParams({action:'documents',category,...filters});
   const data=await api(prefix+'?'+params);
   if(ticket!==generation||!current())return;
   filters.page=data.page;render(data);
  }catch(error){
   if(ticket!==generation||!current())return;
   root.replaceChildren(el('p',t.failed),button(t.retry,load));status.textContent=error.message;
  }finally{if(ticket===generation)root.setAttribute('aria-busy','false')}
 }

 function render(data){
  const t=text(),title=receiptPage?t.receiptTitle:invoicePage?t.invoiceTitle:t.title;
  root.replaceChildren();
  const heading=el('div',undefined,'fiscal-board-heading');
  const ownerTitle=document.getElementById(admin?'title':'desk-title');
  if(ownerTitle)ownerTitle.textContent=title;else heading.append(el('h2',title));
  heading.append(el('p',t.hint));root.append(heading);

  const summary=el('div',undefined,'fiscal-board-summary');
  for(const type of visibleTypes){
   const record=data.summary[type],cell=el('div');
   cell.append(el('span',t[type]),el('strong',money(record.totalMinor)),el('small',record.count+' '+t.count));
   if(invoicePage&&type==='invoice'){
    cell.append(el('small',t.supply+' '+money(record.supplyMinor)),el('small',t.vat+' '+money(record.vatMinor)));
   }
   summary.append(cell);
  }
  root.append(summary);
  if(!category)root.append(el('p',t.note,'fiscal-board-note'));

  const form=el('form',undefined,'fiscal-board-filters');
  form.setAttribute('aria-label',t.search);
  function field(key,label,type='text',choices){
   const wrapper=el('label'),input=el(choices?'select':'input');
   if(choices){for(const [val,caption] of choices){const option=el('option',caption);option.value=val;input.append(option)}}
   else input.type=type;
   input.name=key;input.value=filters[key];
   if(key==='q'){input.maxLength=120;input.placeholder=t.search}
   input.oninput=()=>{filters[key]=input.value};
   wrapper.append(el('span',label),input);form.append(wrapper);
  }
  field('q',t.search,'search');field('from',t.from,'date');field('to',t.to,'date');
  field('type',t.type,'text',[['',t.all],...visibleTypes.map(key=>[key,t[key]])]);
  field('status',t.state,'text',[['',t.all],...statuses.map(key=>[key,t[key]])]);
  const apply=el('button',t.apply),filterActions=el('div',undefined,'fiscal-board-filter-actions');apply.type='submit';
  filterActions.append(apply,button(t.clear,()=>{filters=emptyFilters();load()}));
  form.append(filterActions);
  form.onsubmit=event=>{event.preventDefault();filters.page=1;load()};
  root.append(form);

  const labels=[t.number,t.type,t.buyer,t.date,t.supply,t.vat,t.total,t.state];
  const controls=el('div',undefined,'fiscal-board-tools');
  const csv=button(t.csv,()=>downloadCSV('Myeongga_'+(category||'documents')+'_page_'+data.page+'.csv',labels,
   data.rows.map(row=>[row.number,t[row.type],row.buyerName,row.day,(row.supplyMinor||0)/100,(row.vatMinor||0)/100,(row.totalMinor||0)/100,t[row.status]])));
  csv.disabled=!data.rows.length;
  controls.append(el('p',data.total+' '+t.count),csv);root.append(controls);
  if(!data.rows.length){root.append(el('p',t.empty,'fiscal-board-empty'));return}

  const wrap=el('div',undefined,'fiscal-board-table-wrap'),table=el('table'),head=el('thead'),header=el('tr'),body=el('tbody');
  const columns=[...labels,t.view];
  for(const label of columns){const cell=el('th',label);cell.scope='col';header.append(cell)}
  head.append(header);table.append(head,body);
  for(const row of data.rows){
   const tr=el('tr');tr.dataset.documentId=row.id;
   const open=()=>openDocument(row.id);
   const number=button(row.number,open);number.className='fiscal-document-number';
   const customer=el('div');
   customer.append(el('span',row.buyerName||t.unknown));
   if(row.buyerTaxId)customer.append(el('small',row.buyerTaxId));
   const date=el('div',row.day);
   if(row.issuedAt&&Number.isFinite(Date.parse(row.issuedAt)))date.append(el('small',new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit'}).format(new Date(row.issuedAt))+' Bangkok'));
   const state=el('span',t[row.status],'fiscal-document-status '+row.status);
   const actions=el('div',undefined,'fiscal-board-row-actions');
   actions.append(button(t.view,open));
   if(category){
    if(row.type!=='invoice'&&row.invoiceId)actions.append(link(row.invoiceNumber,'tax-invoices',{document:row.invoiceId}));
    if(row.parentId&&row.parentNumber)actions.append(link(row.parentNumber,row.parentType==='invoice'?'tax-invoices':'receipts',{document:row.parentId}));
    if(receiptPage&&row.type==='receipt'&&row.status==='issued'&&row.vatRegistered){
     actions.append(link(t.issueInvoice,'tax-invoices',{receipt:row.id}));
    }
   }
   const cells=[number,t[row.type],customer,date,money(row.supplyMinor),money(row.vatMinor),money(row.totalMinor),state,actions];
   cells.forEach((value,index)=>{
    const td=el('td');td.dataset.label=columns[index];
    if(value instanceof Node)td.append(value);else td.textContent=value;
    if(index>=4&&index<=6)td.className='fiscal-board-amount';
    tr.append(td);
   });
   body.append(tr);
  }
  wrap.append(table);root.append(wrap);
  const pages=el('nav',undefined,'fiscal-board-pages');pages.setAttribute('aria-label',t.page);
  const prev=button(t.previous,()=>{filters.page--;load()}),next=button(t.next,()=>{filters.page++;load()});
  prev.disabled=data.page<=1;next.disabled=data.page>=data.pages;
  pages.append(prev,el('span',t.page+' '+data.page+' / '+data.pages),next);root.append(pages);
 }

 const onLanguage=()=>{if(current())load()};
 document.addEventListener('adminlanguagechange',onLanguage);
 const observer=new MutationObserver(()=>{
  if(root.isConnected)return;
  if(!document.querySelector('[data-fiscal-board]'))document.body.classList.remove('fiscal-workspace');
  document.removeEventListener('adminlanguagechange',onLanguage);observer.disconnect();
 });
 observer.observe(host,{childList:true});

 const params=new URLSearchParams(location.search),receiptId=params.get('receipt')||'',selectedId=params.get('document')||'';
 if(admin&&!receiptPage)mountInvoiceDrive(c.box,api);
 if(invoicePage&&documentId.test(receiptId)){
  await c.run(async()=>{
   const {document:source}=await fetchDocument(receiptId);
   if(current()&&source.type==='receipt')await mountReceiptInvoice(entryHost,c,source,load);
  })();
 }else if(!receiptPage)await mountManualInvoice(entryHost,c,load);
 await load();
 if(category&&documentId.test(selectedId)&&current())await openDocument(selectedId);
}
