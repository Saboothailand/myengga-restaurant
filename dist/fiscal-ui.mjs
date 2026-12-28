import {translated} from './settings-copy.mjs';
import {fiscalFieldErrors,requiredFiscalFields,validFiscalLogo} from './fiscal-validation.mjs?v=20261224-paper-form';
import {cw} from './cashier-copy.mjs';
import {el,field,select,value,btn,modal as baseModal,table,money} from './pos-admin.mjs';
import {protectApproval,approvalPayload} from './approval-security.mjs';
import {ft,fiscalLanguage,fiscalErrorMessage,fiscalLineName,invoiceStatus} from './fiscal-i18n.mjs?v=20261228-invoice-download';
import {printHtml80mm} from './print-80mm.mjs';
import {registerInvoicePreview} from './fiscal-invoice-print.mjs?v=20261228-invoice-standalone';
import {allocate} from './fiscal-math.mjs';
const modal=title=>{const m=baseModal(title);m.h.querySelector('button').textContent=ft('close');return m};
const minor=f=>Math.round(Number(value(f))*100);
const checked=(key,v)=>select(ft(key),[['false',ft('no')],['true',ft('yes')]],String(v));
export async function fiscalCall(c,b){try{return await c.post('/api/pos/fiscal',b)}catch(e){const error=Error(fiscalErrorMessage(e.code||e.message,e));Object.assign(error,{code:e.code||e.message,invoiceNumber:e.invoiceNumber,refunded:e.refunded});throw error}}
function openInvoicePrint(id,format,edition){
 const form=el('form');
 form.method='POST';
 form.action=(location.pathname.startsWith('/admin')?'/api/admin/pos/fiscal':'/api/pos/fiscal')+'?action=invoice-print-page';
 form.hidden=true;
 for(const [name,value] of Object.entries({id,format,edition,language:fiscalLanguage()})){
  const input=el('input');input.type='hidden';input.name=name;input.value=value;form.append(input);
 }
 document.body.append(form);
 form.submit();
}
export function showFiscal(result,c,onChanged=async()=>{},host){
 const title=result.renderPreview?ft('fiscalReceiptPreview'):result.document.number;
 const {h,d}=host?{h:host}:modal(title),frame=el('iframe'),viewport=el('div'),canvas=el('div');
 if(host)h.append(translated(el('h2'),'invoicePreview',ft));frame.title=title;frame.setAttribute('sandbox','allow-same-origin allow-modals');viewport.style.cssText='width:100%;max-height:70vh;overflow:auto;background:#e7e7e7';canvas.style.cssText='position:relative;width:100%;overflow:hidden';viewport.append(canvas);canvas.append(frame);
 async function fit(){
  if(!frame.isConnected)return;try{await frame.contentDocument.fonts.ready}catch{}if(!frame.isConnected)return;
  const a4=frame.contentDocument?.documentElement?.dataset.paper==='a4';
  if(a4){const width=794,scale=Math.min(1,viewport.clientWidth/width);frame.style.cssText='position:absolute;left:0;top:0;border:0;background:white;width:'+width+'px;height:1123px;transform-origin:top left';const height=Math.max(1123,frame.contentDocument.documentElement.scrollHeight);frame.style.height=height+'px';frame.style.transform='scale('+scale+')';canvas.style.height=Math.ceil(height*scale)+'px';}
  else{frame.style.cssText='position:relative;width:100%;height:70vh;border:0;background:white';canvas.style.height='70vh'}
 }
 const invoice=result.document.type==='invoice';
 const unregister=invoice?registerInvoicePreview(frame):null;
 frame.addEventListener('load',fit);
 const observer=new ResizeObserver(fit);observer.observe(viewport);
 new MutationObserver((_,watcher)=>{if(!frame.isConnected){observer.disconnect();watcher.disconnect();unregister?.()}}).observe(host?host.closest('main')||document.body:h.parentElement.parentElement,{childList:true,subtree:!!host});
 const loadHTML=html=>new Promise(resolve=>{frame.addEventListener('load',resolve,{once:true});frame.srcdoc=html});
 let busy=false;
 const actions=el('div',undefined,'actions'),lifecycle=el('p'),printButtons=[];
 const close=d?.querySelector('button');
 d?.addEventListener('cancel',event=>{if(busy)event.preventDefault()});
 const paper=select(ft('previewSize'),[['a4','A4'],['80','80mm']],'a4');
 if(invoice){
  actions.classList.add('fiscal-print-actions');
  if(d&&close){
   const header=el('div',undefined,'fiscal-invoice-dialog-heading');
   const heading=h.querySelector('h2');
   h.prepend(header);header.append(heading,close);
  }
 }
 const run=async fn=>{
  if(busy)return;
  busy=true;if(close)close.disabled=true;paper.input.disabled=true;issueButton.disabled=true;savePDF.disabled=true;
  for(const [button] of printButtons)button.disabled=true;
  try{await fn()}finally{
   busy=false;if(close)close.disabled=false;paper.input.disabled=false;issueButton.disabled=!result.onFinalize;savePDF.disabled=false;
   for(const [button] of printButtons)button.disabled=false;
  }
 };
 const issueButton=btn(ft('issue'),c?.run(()=>{
  if(!result.onFinalize||result.canIssue?.()===false||!confirm(ft('confirmIssueInvoice')))return;
  return run(async()=>{
   const finalized=await result.onFinalize();
   Object.assign(result,finalized,{onFinalize:null});
   h.querySelector('h2').textContent=result.document.number;
   frame.title=result.document.number;
   sync();
   await loadHTML(result.html);
   try{await onChanged()}catch(e){c.error(e)}
  });
 }),'primary');
 const sync=()=>{
  lifecycle.hidden=!result.renderPreview&&!invoice;
  lifecycle.textContent=result.renderPreview?ft('fiscalReceiptPreviewNote'):result.document.draft?ft('invoiceDraftNote'):result.document.voided?ft('invoiceVoidNote'):ft('invoiceLockedNote');
  issueButton.hidden=!result.onFinalize&&!(host&&result.document.draft);
  issueButton.disabled=!result.onFinalize;
  if(invoice)paper.node.hidden=!!result.document.draft;
  for(const [button,key] of printButtons)button.hidden=invoice&&(result.document.draft||result.document.voided&&key!=='copy');
  savePDF.hidden=!c||!invoice||result.document.draft;
  voidButton.hidden=!c||!invoice||result.document.draft||result.document.voided;
 };
 const print=(format,edition)=>run(async()=>{
  let html=result.html;
  if(result.renderPreview)html=result.renderPreview(format);
  else if(c&&result.document.type!=='x')html=(await fiscalCall(c,{action:result.copyOnly?'copy':'print',id:result.document.id,format})).html;
  else html=html.replace(/@page\{size:(?:80mm auto|A4);margin:[^}]+}/,'@page{size:'+(format==='a4'?'A4':'80mm auto')+';margin:'+(format==='a4'?'14mm':'3mm')+'}');
  if(format==='80')return await printHtml80mm(html);
  await loadHTML(html);
  await Promise.all([frame.contentDocument.fonts.ready,...Array.from(frame.contentDocument.images,image=>image.decode().catch(()=>{}))]);
  frame.contentWindow.print();
 });
 if(result.renderPreview||c&&(result.copyOnly||invoice)){
  paper.input.onchange=result.renderPreview?()=>loadHTML(result.renderPreview(value(paper))):c.run(()=>run(async()=>{
   const preview=await c.api('/api/pos/fiscal?'+new URLSearchParams({action:'document',id:result.document.id,format:value(paper)}));
   Object.assign(result,preview);sync();await loadHTML(preview.html);
  }));
  actions.append(paper.node);
 }
 if(invoice){
  actions.append(issueButton);
  for(const [edition,label] of [['both','printInvoiceBoth'],['original','printInvoiceOriginal'],['copy','printInvoiceCopy']]){
   const button=btn(ft(label),()=>openInvoicePrint(result.document.id,value(paper),edition),edition==='both'?'primary':'');
   printButtons.push([button,edition]);actions.append(button);
  }
 }else for(const [format,label] of [['80','print80'],['a4','printA4']]){
  const button=btn(ft(label),c?c.run(()=>print(format)):()=>print(format));
  printButtons.push([button,format]);actions.append(button);
 }
 const savePDF=btn(ft('saveInvoicePDF'),c?.run(()=>run(async()=>{
  const path=location.pathname.startsWith('/admin')?'/api/admin/pos/fiscal':'/api/pos/fiscal';
  const params=new URLSearchParams({action:'invoice-pdf',id:result.document.id,format:value(paper)});
  const response=await fetch(path+'?'+params);
  if(!response.ok||response.headers.get('Content-Type')?.split(';')[0]!=='application/pdf'){
   throw Error(ft('invoice_pdf_unavailable'));
  }
  const url=URL.createObjectURL(await response.blob());
  const link=el('a');
  link.href=url;
  link.download=result.document.number+(result.document.voided?'-copy':'-original-copy')+'.pdf';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 })));
 if(invoice)actions.append(savePDF);
 const voidButton=btn(ft('voidInvoice'),c?.run(()=>{
  const {h:form,d:warning}=modal(ft('voidInvoice')+' · '+result.document.number);
  const keep=form.querySelector('button');
  keep.textContent=ft('keepInvoice');
  const message=el('p',ft('confirmVoidInvoice'));
  const reason=field(ft('reason')),code=field(ft('approver')),password=field(ft('password'),'','password');
  protectApproval(code,password);
  const requestId=crypto.randomUUID();
  reason.input.required=true;
  const approve=btn(ft('approveInvoiceVoid'),c.run(async()=>{
   reason.input.value=value(reason).trim();
   if(!reason.input.reportValidity())return;
   keep.disabled=true;
   try{
    await fiscalCall(c,{action:'void-invoice',id:result.document.id,requestId,reason:value(reason),...approvalPayload(code,password)});
    result.document.voided=true;
    sync();
    viewport.hidden=true;
    warning.close();
    paper.input.value='a4';
    const updated=await c.api('/api/pos/fiscal?'+new URLSearchParams({action:'document',id:result.document.id,format:'a4'}));
    Object.assign(result,updated);
    await loadHTML(result.html);
    viewport.hidden=false;
    await onChanged();
   }finally{keep.disabled=false}
  }),'danger');
  warning.addEventListener('cancel',event=>{if(keep.disabled)event.preventDefault()});
  form.append(message,reason.node,code.node,password.node,el('p',ft('invoiceVoidNote')));
  const choices=el('div',undefined,'actions');
  choices.append(keep,approve);
  form.append(choices);
  keep.focus();
 }),'danger');
 actions.append(voidButton);sync();h.append(lifecycle,actions,viewport);frame.srcdoc=result.html;
 if(result.url){const link=el('a',result.url);link.href=result.url;link.target='_blank';link.rel='noreferrer';link.style.overflowWrap='anywhere';h.append(link)}
 return {updateDraft(html){if(result.document.draft&&!busy&&frame.srcdoc!==html)frame.srcdoc=html;}};
}
export async function mountFiscalSettings(host,api,status,{saved=false}={}){
 const box=el('section',undefined,'card settings-card'),feedback=el('p');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');host.append(box);
 const r=await api('/api/admin/pos/fiscal?action=settings'),config=structuredClone(r.body),fields={},bindings=new Map(),read=[];
 box.append(translated(el('h2'),'companyFiscalSettings',ft),translated(el('p'),'companyManualNote',ft),translated(el('p'),'approvalNote',ft),feedback);if(saved)translated(feedback,'saved',cw);
 const bind=(path,f,key)=>{const error=el('strong'),id='fiscal-field-'+crypto.randomUUID();error.id=id;error.setAttribute('role','alert');error.hidden=true;f.input.setAttribute('aria-describedby',id);const label=el('span');f.node.firstChild.replaceWith(label);f.node.append(error);bindings.set(path,{f,key,error,label});if(['enabled','vatRegistered','showLogo'].includes(key))for(const option of f.input.options)translated(option,option.value==='true'?'yes':'no',ft);return f};
 for(const k of ['enabled','vatRegistered','showLogo']){fields[k]=bind(k,checked(k,config[k]),k);box.append(fields[k].node)}
 for(const k of ['nameTh','nameEn','address','taxId','branch','phone','promptPayId','header','footer','logo']){
  const f=field(ft(k),config[k]);
  if(k==='address'){
   const input=el('textarea');input.rows=3;input.maxLength=1000;input.value=config.address||'';
   f.input.replaceWith(input);f.input=input;
  }
  fields[k]=bind(k,f,k);box.append(f.node);
 }
 const logoPreview=el('img'),logoUpload=field(ft('uploadCompanyLogo'),'','file'),logoFeedback=el('p');logoUpload.input.accept='image/jpeg,image/png,image/webp';logoFeedback.setAttribute('role','status');logoPreview.alt=ft('logo');logoPreview.style.cssText='max-width:220px;max-height:100px;object-fit:contain;display:block';const previewLogo=()=>{const path=value(fields.logo);logoPreview.hidden=!path||!validFiscalLogo(path);if(!logoPreview.hidden)logoPreview.src=path;else logoPreview.removeAttribute('src')};fields.logo.input.oninput=previewLogo;previewLogo();logoUpload.input.onchange=async()=>{const file=logoUpload.input.files?.[0];if(!file)return;logoUpload.input.disabled=true;try{if(file.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error(ft('logoUploadInvalid'));const uploaded=await api('/api/admin/upload',{method:'POST',body:new Uint8Array(await file.arrayBuffer())});if(!uploaded.url||!validFiscalLogo(uploaded.url))throw Error(ft('logoUploadInvalid'));fields.logo.input.value=uploaded.url;fields.showLogo.input.value='true';previewLogo();markers();logoFeedback.textContent=ft('logoUploadReady')}catch(e){logoFeedback.textContent=e.message}finally{logoUpload.input.disabled=false;logoUpload.input.value=''}};box.append(logoUpload.node,logoPreview,logoFeedback);
 fields.language=bind('language',select(ft('language'),[['th','ไทย'],['th-en','ไทย + English']],config.language),'language');fields.language.input.setAttribute('data-admin-language-options','');box.append(fields.language.node);
 const terminals=el('div'),terminalError=el('strong');terminalError.setAttribute('role','alert');terminalError.hidden=true;box.append(translated(el('h3'),'terminals',ft),terminalError,terminals);
 const readConfig=()=>{for(const [k,f]of Object.entries(fields))config[k]=['enabled','vatRegistered','showLogo'].includes(k)?value(f)==='true':value(f);config.terminals.forEach((t,i)=>Object.assign(t,read[i]()));return config};
 const preview=translated(btn(ft('fiscalReceiptPreview'),async()=>{
  preview.disabled=true;
  try{
   const {fiscalHTML}=await import('./fiscal-render.mjs?v=20261228-invoice-page-fill');
   if(!box.isConnected)return;
   const seller={...readConfig()};
   if(!validFiscalLogo(seller.logo))seller.logo='';
   const document={type:'receipt',draft:true,number:'—',at:new Date().toISOString(),seller,lines:[],totals:{}};
   const renderPreview=format=>fiscalHTML(document,{format,copy:true});
   showFiscal({document,html:renderPreview('a4'),renderPreview});
  }catch(e){feedback.setAttribute('role','alert');feedback.textContent=e.message}
  finally{preview.disabled=false}
 }),'fiscalReceiptPreview',ft);
 feedback.after(preview);
 const markers=()=>{const required=new Set(requiredFiscalFields(readConfig()));for(const [path,{f,key,label}]of bindings){translated(label,key,ft,required.has(path)?' *':'');f.input.setAttribute('aria-required',String(required.has(path)))}};
 const clearErrors=()=>{feedback.textContent='';terminalError.hidden=true;for(const {f,error}of bindings.values()){error.hidden=true;error.textContent='';f.input.removeAttribute('aria-invalid')}};
 const errors=()=>{const found=fiscalFieldErrors(readConfig());for(const [path,key]of Object.entries(found)){if(path==='terminals'){terminalError.hidden=false;translated(terminalError,'required',cw);continue}const target=bindings.get(path);if(target){target.f.input.setAttribute('aria-invalid','true');target.error.hidden=false;translated(target.error,key,cw)}}return Object.keys(found).length};
 function terminal(t){const i=read.length,card=el('section',undefined,'card'),f={};for(const [k,key]of [['name','terminalName'],['number','terminalNumber'],['approvalNumber','approvalNumber'],['rdCode','rdCode']]){f[k]=bind('terminals.'+i+'.'+k,field(ft(key),t[k]),key);card.append(f[k].node)}const bound=translated(el('p'),'device',ft,': '+t.devices.join(', '));card.append(bound,translated(btn(ft('bind'),()=>{const id=window.__MG_DEVICE?.id;if(!id)return;for(const x of config.terminals)x.devices=x.devices.filter(d=>d!==id);t.devices=[id];translated(bound,'device',ft,': '+id)}),'bind',ft));terminals.append(card);read.push(()=>Object.fromEntries(['name','number','approvalNumber','rdCode'].map(k=>[k,value(f[k])])))}
 config.terminals.forEach(terminal);const save=btn(ft('save'),async()=>{clearErrors();try{if(errors()){feedback.setAttribute('role','alert');translated(feedback,'failed',cw);box.querySelector('[aria-invalid=true]')?.focus();return}const result=await api('/api/admin/pos/fiscal',{method:'POST',body:JSON.stringify({action:'settings',revision:r.revision,body:readConfig()})});r.revision=result.revision;feedback.setAttribute('role','status');translated(feedback,'saved',cw);status.textContent=cw('saved')}catch(e){errors();feedback.setAttribute('role','alert');translated(feedback,e.code||e.message,ft);status.textContent=ft(e.message)}},'primary');translated(save,'save',ft);
 box.append(translated(btn(ft('addTerminal'),()=>{const t={id:crypto.randomUUID(),name:'',number:'',approvalNumber:'',rdCode:'',devices:[]};config.terminals.push(t);terminal(t);markers()}),'addTerminal',ft),save,feedback);fields.enabled.input.onchange=markers;fields.vatRegistered.input.onchange=markers;fields.showLogo.input.onchange=markers;markers();return box;
}

export async function fiscalOrder(c,o,h,refresh){let state;try{state=await c.api('/api/pos/fiscal?'+new URLSearchParams({orderId:o.id}))}catch{const error=el('p',ft('loadFailed'));error.setAttribute('role','alert');error.setAttribute('data-fiscal-load-error','');h.append(error);return true;}if(!state.enabled&&!state.documents.length)return false;if(!state.enabled)h.append(el('p',ft('fiscal_disabled')));const actions=el('div',undefined,'actions');h.append(el('p',ft('balance')+': '+money(Math.max(0,(o.finance?.payableMinor??o.totalMinor)-(o.fiscalPaidMinor||0)))));h.append(actions);if(!location.pathname.startsWith('/admin')){const language=select(ft('posLanguage'),[['ko','한국어'],['th','ไทย'],['en','English'],['my','မြန်မာ']],fiscalLanguage());language.input.setAttribute('data-admin-language-options','');language.input.onchange=async()=>{localStorage.setItem('myengga-fiscal-language',value(language));await refresh()};h.prepend(language.node)}if(state.enabled&&!state.terminal)h.append(el('p',ft('terminal_unbound')));
 if(state.enabled&&['confirmed','closed'].includes(o.status)&&o.paymentStatus!=='confirmed')actions.append(btn(ft('checkout'),c.run(async()=>{const {h,d}=modal(ft('checkout')),mode=select(ft('mode'),[['all',ft('all')],['equal',ft('equal')],['items',ft('items')]],'all'),people=field(ft('people'),2,'number'),list=el('div'),items=o.lines.map(l=>{const q=field(fiscalLineName(l),0,'number');q.input.min=0;q.input.max=l.quantity;q.input.step='any';list.append(q.node);return {id:l.id,q}}),amount=el('p'),legs=el('div'),qr=el('div'),qrHint=el('p',ft('promptpay_setup')),confirm=checked('qrConfirm',false);let preview,rows=[];people.input.min=1;people.input.max=100;
 const advanced=el('details'),advancedTitle=el('summary',ft('splitOptions')),qrArea=el('section');advanced.append(advancedTitle);
 const input=()=>({orderId:o.id,revision:o.revision,mode:value(mode),people:Number(value(people)),items:items.filter(x=>Number(value(x.q))>0).map(x=>({id:x.id,quantity:Number(value(x.q))}))});
 const updateVisibility=()=>{people.node.hidden=value(mode)!=='equal';list.hidden=value(mode)!=='items';preview=null;amount.textContent='';rows=[];legs.replaceChildren();pay.disabled=true};mode.input.onchange=updateVisibility;people.input.oninput=()=>{preview=null;pay.disabled=true};items.forEach(x=>x.q.input.oninput=()=>{preview=null;pay.disabled=true});
 const paymentVisibility=()=>{if(rows.length===1&&preview)rows[0].amount.input.value=preview.totals.payableMinor/100;for(const r of rows){r.remove.hidden=rows.length===1;r.amount.node.hidden=rows.length===1;r.tendered.node.hidden=value(r.method)!=='cash';r.change.hidden=value(r.method)!=='cash'}qrArea.hidden=!rows.some(r=>value(r.method)==='qr');qrHint.hidden=state.promptPayAvailable;qr.replaceChildren();confirm.input.value='false'};
 const leg=(n=0)=>{const row=el('div',undefined,'filters'),method=select(ft('payment'),(o.delivery?['platform']:['cash','qr','card']).map(k=>[k,ft(k)]),o.delivery?'platform':'cash'),valueField=field(ft('amount'),n/100,'number'),tendered=field(ft('tendered'),n/100,'number'),change=el('span'),x={method,amount:valueField,tendered,change};x.remove=btn(ft('remove'),()=>{rows=rows.filter(r=>r!==x);row.remove();paymentVisibility()});rows.push(x);const cashChange=()=>{change.textContent=ft('change')+': '+money(Math.max(0,minor(tendered)-minor(valueField)))};for(const f of [valueField,tendered]){f.input.min=0;f.input.step='.01';f.input.oninput=()=>{paymentVisibility();cashChange()}}method.input.onchange=()=>{paymentVisibility();cashChange()};row.append(method.node,valueField.node,tendered.node,change,x.remove);legs.append(row);paymentVisibility();cashChange()};
 const pay=btn(ft('pay'),c.run(async()=>{if(!preview)return;if(rows.some(r=>value(r.method)==='qr')){if(!state.promptPayAvailable)throw Error(ft('promptpay_setup'));if(!qr.childElementCount||value(confirm)!=='true')throw Error(ft('qr_confirm'));}const result=await fiscalCall(c,{...input(),action:'pay',requestId:crypto.randomUUID(),qrConfirmed:value(confirm)==='true',payments:rows.map(r=>({method:value(r.method),amountMinor:minor(r.amount),tenderedMinor:minor(r.tendered)}))});d.close();showFiscal(result,c);await refresh()}),'primary');pay.disabled=true;
 const loadPreview=async()=>{preview=await fiscalCall(c,{...input(),action:'preview'});amount.textContent=ft('total')+': '+money(preview.totals.payableMinor);rows=[];legs.replaceChildren();leg(preview.totals.payableMinor);pay.disabled=false};
 const review=btn(ft('preview'),c.run(loadPreview));
 mode.input.onchange=c.run(async()=>{updateVisibility();if(value(mode)!=='items')await loadPreview()});
 advanced.append(mode.node,people.node,list,review,btn(ft('addPayment'),()=>leg()));
 qrArea.append(qrHint,btn(ft('qrShow'),c.run(async()=>{if(!state.promptPayAvailable)throw Error(ft('promptpay_setup'));const n=rows.filter(r=>value(r.method)==='qr').reduce((n,r)=>n+minor(r.amount),0),r=await fiscalCall(c,{action:'promptpay',amountMinor:n});qr.innerHTML=r.svg})),qr,confirm.node);
 h.append(amount,legs,qrArea,pay,advanced);updateVisibility();await loadPreview();})));
 for(const doc of state.documents){
 const row=el('section',undefined,'card'),invoice=doc.type==='invoice';
 const open=c.run(async()=>{
  const result=invoice?await c.api('/api/pos/fiscal?'+new URLSearchParams({action:'document',id:doc.id})):await fiscalCall(c,{action:'copy',id:doc.id});
  showFiscal(result,c,refresh);
 });
 row.append(el('strong',doc.number+' · '+money(doc.totals?.payableMinor||0)),btn(ft(invoice?'invoicePreview':'copy'),open));if(doc.type==='receipt'){
 const more=el('details');more.append(el('summary',ft('receiptOptions')));row.append(more);const invoiceState=invoiceStatus(doc,state.documents);if(invoiceState.invoice)more.append(el('p',ft('invoiceIssued')+': '+invoiceState.invoice.number));else if(invoiceState.refunded)more.append(el('p',ft('invoice_refunded')));if(state.enabled&&!invoiceState.invoice&&!invoiceState.refunded&&doc.seller.vatRegistered)more.append(btn(ft('invoice'),()=>{const {h,d}=modal(ft('invoice')),name=field(ft('buyerName')),address=field(ft('address')),taxId=field(ft('taxId')),branch=field(ft('branch'),'00000'),po=field(ft('poNumber'));h.append(el('p',ft('invoiceDraftNote')),name.node,address.node,taxId.node,branch.node,po.node,btn(ft('invoicePreview'),c.run(async()=>{const payload={requestId:crypto.randomUUID(),receiptId:doc.id,poNumber:value(po),buyer:{name:value(name),address:value(address),taxId:value(taxId),branch:value(branch)}};const result=await fiscalCall(c,{...payload,action:'invoice-preview'});showFiscal({...result,onFinalize:async()=>{const finalized=await fiscalCall(c,{...payload,action:'invoice',format:'a4'});d.close();return finalized}},c,refresh)})))}));
 for(const action of ['refund','void'])more.append(btn(ft(action),()=>{const {h,d}=modal(ft(action)),reason=field(ft('reason')),code=field(ft('approver')),password=field(ft('password'),'','password'),method=select(ft('payment'),(o.delivery?['platform']:['cash','qr','card']).map(k=>[k,ft(k)]),o.delivery?'platform':'cash'),credits=state.documents.filter(x=>x.type==='credit'&&x.parentId===doc.id),left=doc.lines.map(l=>({...l,quantity:l.quantity-credits.flatMap(c=>c.lines).filter(x=>x.id===l.id).reduce((n,x)=>n+x.quantity,0),amountMinor:l.amountMinor-credits.flatMap(c=>c.lines).filter(x=>x.id===l.id).reduce((n,x)=>n+x.amountMinor,0)})),selected=left.map(l=>({line:l,q:field(fiscalLineName(l)+' · '+ft('refundQuantity'),action==='void'?l.quantity:0,'number')})),sum=el('p');protectApproval(code,password);const calculation=()=>selected.reduce((n,x)=>n+(x.line.quantity?Math.round(x.line.amountMinor*Number(value(x.q))/x.line.quantity):0),0);selected.forEach(x=>{x.q.input.min=0;x.q.input.max=x.line.quantity;x.q.input.step='any';x.q.input.disabled=action==='void';x.q.input.oninput=()=>sum.textContent=ft('total')+': '+money(calculation());h.append(x.q.node)});sum.textContent=ft('total')+': '+money(calculation());h.append(sum,method.node,reason.node,code.node,password.node,btn(ft('issue'),c.run(async()=>{const result=await fiscalCall(c,{action,requestId:crypto.randomUUID(),receiptId:doc.id,revision:o.revision,items:selected.filter(x=>Number(value(x.q))>0).map(x=>({id:x.line.id,quantity:Number(value(x.q))})),payments:[{method:value(method),amountMinor:calculation()}],reason:value(reason),...approvalPayload(code,password)});d.close();showFiscal(result,c);await refresh()}),'danger'))}));}h.append(row)}
 const tableOptions=el('details');tableOptions.append(el('summary',ft('tableOptions')));if(state.enabled&&!o.delivery&&!o.fiscalPayments?.length&&['pending','confirmed'].includes(o.status)){h.append(tableOptions);for(const action of ['move','merge'])tableOptions.append(btn(ft(action),c.run(async()=>{const tables=state.tables||[],{h,d}=modal(ft(action)),target=select(ft('tableId'),tables.filter(t=>t.id!==o.tableId).map(t=>[t.id,t.floor+' · '+t.number]),'');h.append(target.node,btn(ft('save'),c.run(async()=>{await fiscalCall(c,{action,orderId:o.id,revision:o.revision,tableId:value(target)});d.close();await refresh()})))})));}
 return true;
}
export async function fiscalClose(c,current,date,action,extra={}){if(action==='reopen'){const {h,d}=modal(ft('reopen')),reason=field(ft('reason')),code=field(ft('approver')),password=field(ft('password'),'','password');protectApproval(code,password);h.append(reason.node,code.node,password.node,btn(ft('reopen'),c.run(async()=>{await fiscalCall(c,{action,date,revision:current.record.revision,reason:value(reason),...approvalPayload(code,password)});d.close();await extra.refresh()})));return}return fiscalCall(c,{action,date,requestId:crypto.randomUUID(),revision:current.record?.revision||0,stamp:current.report.stamp,...extra})}
