import {translated} from './settings-copy.mjs';
import {el,field,select,value,btn,money} from './pos-admin.mjs';
import {ft,fiscalLanguage,fiscalErrorMessage} from './fiscal-i18n.mjs?v=20261229-document-categories';
import {showFiscal,fiscalCall} from './fiscal-ui.mjs?v=20261228-invoice-download';
import {fiscalHTML} from './fiscal-render.mjs?v=20261229-invoice-no-payment';
import {manualInvoiceData,enteredUnitPrice} from './manual-invoice-math.mjs';
import {validFiscalLogo} from './fiscal-validation.mjs?v=20261224-paper-form';

const text=(tag,key)=>translated(el(tag),key,ft);
const label=(f,key)=>{f.node.firstChild.replaceWith(text('span',key));return f};
const input=(key,initial,type)=>label(field(ft(key),initial,type),key);
const button=(key,action,cls)=>translated(btn('',action,cls),key,ft);
const normalize=value=>value.normalize('NFKC').toLocaleLowerCase().trim();
const localized=(names,lang)=>names?.[lang]||names?.th||names?.en||names?.ko||names?.my||'';
const itemName=(item,lang)=>{
 if(lang==='th-en'){
  return [...new Set([itemName(item,'th'),itemName(item,'en')].filter(Boolean))].join(' / ');
 }
 return [localized(item.name,lang),localized(item.variant,lang)].filter(Boolean).join(' · ');
};
const foodCharge={name:{ko:'음식비',th:'ค่าอาหาร',en:'Food charge',my:'အစားအသောက်ဖိုး'},variant:null,priceMinor:null};

function menuPicker(choose){
 const wrap=el('div',undefined,'invoice-menu-picker'),search=input('invoiceMenuSearch','','search'),list=el('ul'),notice=el('p');
 let menu=[],found=[],active=-1,state='invoiceMenuLoading';
 list.id='invoice-menu-'+crypto.randomUUID();
 list.setAttribute('role','listbox');
 list.hidden=true;
 notice.setAttribute('role','status');
 search.input.autocomplete='off';
 search.input.setAttribute('role','combobox');
 search.input.setAttribute('aria-autocomplete','list');
 search.input.setAttribute('aria-controls',list.id);
 search.input.setAttribute('aria-expanded','false');
 function close(){
  list.hidden=true;
  search.input.setAttribute('aria-expanded','false');
  search.input.removeAttribute('aria-activedescendant');
 }
 function show(){
  const terms=normalize(search.input.value).split(/\s+/).filter(Boolean);
  found=[foodCharge,...menu].filter(item=>{
   const tokens=normalize([item.number,...Object.values(item.name),...Object.values(item.variant||{})].join(' '));
   return terms.every(term=>tokens.includes(term));
  }).slice(0,20);
  const lang=fiscalLanguage();
  active=-1;
  search.input.removeAttribute('aria-activedescendant');
  list.replaceChildren(...found.map((item,index)=>{
   const option=el('li');
   option.setAttribute('role','option');
   option.setAttribute('aria-selected','false');
   option.id=list.id+'-'+index;
   option.append(el('span',[item.number,itemName(item,lang)].filter(Boolean).join(' · ')));
   if(item.priceMinor!==null)option.append(el('strong',money(item.priceMinor)));
   option.addEventListener('mousedown',event=>event.preventDefault());
   option.addEventListener('click',()=>pick(item));
   return option;
  }));
  list.hidden=!found.length;
  search.input.setAttribute('aria-expanded',String(!list.hidden));
  notice.textContent=state?ft(state):found.length?'':ft('invoiceMenuEmpty');
 }
 function pick(item){
  choose(item);
  search.input.value='';
  notice.textContent=state?ft(state):'';
  close();
 }
 search.input.oninput=show;
 search.input.onfocus=show;
 search.input.onclick=show;
 search.input.onblur=()=>{close();notice.textContent=state?ft(state):''};
 search.input.onkeydown=event=>{
  if(event.key==='Escape'){close();return}
  if(event.key==='Enter'&&!list.hidden&&active>=0){event.preventDefault();pick(found[active]);return}
  if(!['ArrowDown','ArrowUp'].includes(event.key))return;
  event.preventDefault();
  if(list.hidden)show();
  if(!found.length)return;
  const next=event.key==='ArrowDown'?(active+1)%found.length:active<0?found.length-1:(active-1+found.length)%found.length;
  list.children[active]?.setAttribute('aria-selected','false');
  active=next;
  const option=list.children[active];
  option.setAttribute('aria-selected','true');
  search.input.setAttribute('aria-activedescendant',option.id);
  option.scrollIntoView({block:'nearest'});
 };
 wrap.append(search.node,list,notice);
 notice.textContent=ft(state);
 return {wrap,search:search.input,refresh(){if(!list.hidden)show();else notice.textContent=state?ft(state):''},load(data){menu=data?.items||[];state=data?'':'invoiceMenuFailed';this.refresh()}};
}

export async function mountManualInvoice(host,c,onIssued){
 const panel=el('section',undefined,'invoice-editor');
 panel.dataset.manualInvoice='';
 host.append(panel);
 let settings;
 try{settings=await c.api('/api/pos/fiscal?action=invoice-entry')}catch(e){panel.append(text('p','loadFailed'));c.error(e);return}
 if(!panel.isConnected)return;
 const menu=c.api('/api/pos/fiscal?action=invoice-menu').catch(()=>null);
 const toolbar=el('nav',undefined,'invoice-black-menu');
 toolbar.setAttribute('aria-label',ft('manualInvoiceTitle'));
 const list=button('invoiceListMenu',()=>host.parentElement.querySelector('[data-fiscal-board]')?.scrollIntoView({block:'start'}));
 const companyLink=text('a','invoiceCompanyMenu');
 companyLink.href='/admin?section=settings';
 toolbar.append(text('strong','manualInvoiceTitle'),list,companyLink);
 panel.append(toolbar,text('p','manualInvoiceHint'));
 if(!settings.enabled)panel.append(text('p','manualInvoiceDisabled'));
 const editor=el('div');
 panel.append(editor);

 function newInvoice(){
  editor.replaceChildren();
  const fields=el('fieldset',undefined,'invoice-entry-fields'),controls=el('div',undefined,'invoice-entry-grid');
  const preview=el('section',undefined,'invoice-live-preview'),feedback=el('p',undefined,'invoice-entry-feedback');
  preview.dataset.invoiceLivePreview='';
  feedback.setAttribute('role','alert');
  const buyerName=input('buyerName'),address=input('address'),taxId=input('taxId'),branch=input('branch','00000'),po=input('poNumber');
  for(const [f,max] of [[buyerName,200],[address,1000],[taxId,13],[branch,5],[po,80]])f.input.maxLength=max;
  for(const f of [buyerName,address,taxId,branch])f.input.required=true;
  taxId.input.pattern='[0-9]{13}';
  branch.input.pattern='[0-9]{5}';
  taxId.input.inputMode=branch.input.inputMode='numeric';
  const terminal=label(select(ft('terminalName'),[['',ft('chooseInvoiceTerminal')],...settings.terminals.map(t=>[t.id,t.name+' · '+t.number])],settings.terminals.length===1?settings.terminals[0].id:''),'terminalName');
  translated(terminal.input.options[0],'chooseInvoiceTerminal',ft);
  terminal.input.required=true;
  const printLanguage=label(select(ft('invoicePrintLanguage'),[['th-en','ไทย + English'],['th','ไทย'],['en','English']],'th-en'),'invoicePrintLanguage');
  printLanguage.input.setAttribute('data-admin-language-options','');
  const vatMode=label(select(ft('manualVatMode'),[['included',''],['excluded','']],settings.policy.vatMode),'manualVatMode');
  translated(vatMode.input.options[0],'manualVatIncluded',ft);
  translated(vatMode.input.options[1],'manualVatExcluded',ft);
  const vatRate=input('manualVatRate',settings.policy.vatRate,'number');
  Object.assign(vatRate.input,{required:true,min:'0',max:'100',step:'.01'});
  controls.append(buyerName.node,address.node,taxId.node,branch.node,po.node,terminal.node,vatMode.node,vatRate.node,printLanguage.node);
  const rowsHost=el('div',undefined,'invoice-entry-rows'),items=el('section',undefined,'invoice-entry-items');
  const next=button('invoiceNew',()=>{newInvoice();editor.querySelector('input')?.focus()});
  next.hidden=true;
  editor.append(fields,feedback,next,preview);
  fields.append(controls,items);
  const add=button('manualAddItem',()=>addRow()?.name.input.focus());
  const picker=menuPicker(item=>{
   const row=rows.length===1&&rows[0].item===foodCharge&&rows[0].name.input.value===rows[0].filledName&&!rows[0].price.input.value?rows[0]:addRow();
   if(!row)return;
   row.item=item;
   row.name.input.value=row.filledName=itemName(item,value(printLanguage));
   row.price.input.value=item.priceMinor===null?'':(item.priceMinor/100).toFixed(2);
   refresh();
   if(item.priceMinor===null)row.price.input.focus();else picker.search.focus();
  });
  menu.then(data=>{if(picker.wrap.isConnected)picker.load(data)});
  items.append(picker.wrap,rowsHost,add);
  let rows=[],requestId,submitted,previewController,pendingFrame;
  const readLine=row=>({name:row.item&&value(row.name)===row.filledName?itemName(row.item,value(printLanguage)):value(row.name),quantity:Number(value(row.quantity)),unitPriceMinor:enteredUnitPrice(value(row.price))});
  const snapshot=()=>({terminalId:value(terminal),printLanguage:value(printLanguage),poNumber:value(po),buyer:{name:value(buyerName),address:value(address),taxId:value(taxId),branch:value(branch)},policy:{vatMode:value(vatMode),vatRate:Number(value(vatRate))}});
  const draft={type:'invoice',source:'manual',draft:true,number:'DRAFT',at:new Date().toISOString(),seller:{...settings.company},currency:'THB'};
  if(!validFiscalLogo(draft.seller.logo))draft.seller.logo='';
  const renderDraft=()=>{
   const data=snapshot(),lines=[];
   for(const row of rows){
    try{lines.push(readLine(row))}catch{}
   }
   let amounts={lines:[],totals:{},policy:data.policy};
   try{amounts=manualInvoiceData({...data,lines})}catch{}
   const terminalInfo=settings.terminals.find(t=>t.id===data.terminalId);
   return fiscalHTML({...draft,...amounts,buyer:data.buyer,poNumber:data.poNumber,printLanguage:data.printLanguage,terminal:terminalInfo},{format:'a4'});
  };
  function refresh(){
   for(const row of rows){
    try{row.amount.textContent=money(Math.round(readLine(row).quantity*readLine(row).unitPriceMinor))}
    catch{row.amount.textContent='—'}
   }
   add.disabled=rows.length>=200;
   picker.search.disabled=rows.length>=200;
   if(!previewController)return;
   cancelAnimationFrame(pendingFrame);
   pendingFrame=requestAnimationFrame(()=>previewController.updateDraft(renderDraft()));
  }
  function addRow(item=null){
   if(rows.length>=200)return;
   const node=el('div',undefined,'invoice-entry-line'),name=input('manualItemName',item?itemName(item,value(printLanguage)):''),quantity=input('manualQuantity',1,'number'),price=input('manualUnitPrice','','number'),amount=el('output','—'),lineTotal=el('div',undefined,'invoice-entry-amount');
   node.dataset.invoiceLine='';
   Object.assign(name.input,{required:true,maxLength:300});
   Object.assign(quantity.input,{required:true,min:'.000001',max:'1000000',step:'.000001'});
   Object.assign(price.input,{required:true,min:'0',max:'100000000',step:'.01'});
   const row={node,name,quantity,price,amount,item,filledName:name.input.value};
   const remove=button('remove',()=>{
    rows=rows.filter(r=>r!==row);
    node.remove();
    if(!rows.length)addRow(foodCharge);
    refresh();
   });
   lineTotal.append(text('span','total'),amount);
   node.append(name.node,quantity.node,price.node,lineTotal,remove);
   rows.push(row);
   rowsHost.append(node);
   refresh();
   return row;
  }
  printLanguage.input.onchange=()=>{
   for(const row of rows){
    if(row.item&&row.name.input.value===row.filledName){
     row.name.input.value=row.filledName=itemName(row.item,value(printLanguage));
    }
   }
   refresh();
  };
  fields.oninput=refresh;
  fields.onchange=refresh;
  const first=addRow(foodCharge);
  first.name.input.value=first.filledName=itemName(foodCharge,fiscalLanguage());
  previewController=showFiscal({document:draft,html:renderDraft(),canIssue:()=>[...fields.querySelectorAll('input,select')].every(control=>control.reportValidity()),onFinalize:settings.enabled?async()=>{
   feedback.textContent='';
   let data;
   try{data={...snapshot(),lines:rows.map(readLine)};manualInvoiceData(data)}
   catch{feedback.textContent=ft('invoice_items');throw Error(ft('invoice_items'))}
   const packed=JSON.stringify(data);
   if(submitted!==packed){submitted=packed;requestId=crypto.randomUUID()}
   fields.disabled=true;
   try{
    const result=await fiscalCall(c,{...data,requestId,action:'manual-invoice',format:'a4'});
    next.hidden=false;
    return result;
   }catch(e){fields.disabled=false;feedback.textContent=e.message;throw e}
  }:null},c,onIssued,preview);
  const onLanguage=()=>picker.refresh();
  document.addEventListener('adminlanguagechange',onLanguage);
  const observer=new MutationObserver(()=>{
   if(!fields.isConnected){document.removeEventListener('adminlanguagechange',onLanguage);observer.disconnect()}
  });
  observer.observe(panel.closest('main')||document.body,{childList:true,subtree:true});
 }
 newInvoice();
}

export async function mountReceiptInvoice(host,c,source,onIssued){
 const endpoint='/api/admin/pos/fiscal';
 const settings=await c.api(endpoint+'?action=invoice-entry');
 if(!host.isConnected)return;
 const panel=el('section',undefined,'invoice-editor'),toolbar=el('nav',undefined,'invoice-black-menu');
 const back=text('a','invoiceBackToReceipt');
 back.href='/admin?'+new URLSearchParams({section:'receipts',document:source.id});
 toolbar.append(text('strong','invoiceFromReceipt'),el('span',source.number),back);
 panel.append(toolbar);
 host.append(panel);

 const fields=el('fieldset',undefined,'invoice-entry-fields'),controls=el('div',undefined,'invoice-entry-grid');
 const buyerName=input('buyerName'),address=input('address'),taxId=input('taxId'),branch=input('branch','00000'),po=input('poNumber');
 for(const [control,maxLength] of [[buyerName,200],[address,1000],[taxId,13],[branch,5],[po,80]])control.input.maxLength=maxLength;
 for(const control of [buyerName,address,taxId,branch])control.input.required=true;
 taxId.input.pattern='[0-9]{13}';branch.input.pattern='[0-9]{5}';
 taxId.input.inputMode=branch.input.inputMode='numeric';
 const terminals=settings.terminals.map(t=>[t.id,t.name+' · '+t.number]);
 const initialTerminal=terminals.find(([id])=>id===source.terminal?.id)?.[0]||(terminals.length===1?terminals[0][0]:'');
 const terminal=label(select(ft('terminalName'),[['',ft('chooseInvoiceTerminal')],...terminals],initialTerminal),'terminalName');
 terminal.input.required=true;
 const language=label(select(ft('invoicePrintLanguage'),[['th-en','ไทย + English'],['th','ไทย'],['en','English']],'th-en'),'invoicePrintLanguage');
 language.input.setAttribute('data-admin-language-options','');
 controls.append(buyerName.node,address.node,taxId.node,branch.node,po.node,terminal.node,language.node);
 fields.append(controls);
 if(!settings.enabled||!source.seller?.vatRegistered||source.voided||source.refundedMinor){
  panel.append(text('p','invoiceReceiptUnavailable'));fields.disabled=true;
 }
 const preview=el('section',undefined,'invoice-live-preview'),feedback=el('p');
 feedback.setAttribute('role','alert');
 panel.append(fields,feedback,preview);
 const payload=()=>({terminalId:value(terminal),printLanguage:value(language),poNumber:value(po),receiptId:source.id,
  buyer:{name:value(buyerName),address:value(address),taxId:value(taxId),branch:value(branch)}});
 const draft={...source,id:null,type:'invoice',number:'DRAFT',parentNumber:source.number,seller:settings.company,
  draft:true,at:new Date().toISOString()};
 const render=()=>{
  const data=payload();
  return fiscalHTML({...draft,buyer:data.buyer,poNumber:data.poNumber,printLanguage:data.printLanguage,
   terminal:settings.terminals.find(t=>t.id===data.terminalId)},{format:'a4'});
 };
 let previous,requestId;
 const onFinalize=fields.disabled?null:async()=>{
  const data=payload(),signature=JSON.stringify(data);
  if(previous!==signature){previous=signature;requestId=crypto.randomUUID()}
  feedback.textContent='';fields.disabled=true;
  try{return await c.post(endpoint,{...data,requestId,action:'invoice',format:'a4'})}
  catch(error){
   fields.disabled=false;
   feedback.textContent=fiscalErrorMessage(error.code||error.message,error);
   throw Error(feedback.textContent);
  }
 };
 const controller=showFiscal({document:draft,html:render(),onFinalize,
  canIssue:()=>[...fields.querySelectorAll('input,select')].every(input=>input.reportValidity())},c,onIssued,preview);
 fields.oninput=fields.onchange=()=>controller.updateDraft(render());
}
