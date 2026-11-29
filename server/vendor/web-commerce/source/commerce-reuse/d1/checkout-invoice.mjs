// Invoice identity is private and independent of shipping identity.
export function checkoutInvoice(input={}){
 const requested=input.taxInvoiceRequested===true||input.taxInvoiceRequested===undefined&&!!(input.taxId||input.taxInvoiceCompanyName||input.taxInvoiceAddress?.companyName);
 if(input.taxInvoiceRequested!==undefined&&typeof input.taxInvoiceRequested!=='boolean')throw Error('invalid_invoice_request');
 if(!requested)return {buyerType:'INDIVIDUAL',taxId:null,branchCode:'00000',address:null};
 const text=(v,max,required=false,multiline=false)=>{if(typeof v!=='string'||v.trim().length>max||(multiline?/[\x00-\x09\x0b-\x1f\x7f]/:/[\x00-\x1f\x7f]/).test(v)||required&&!v.trim())throw Error('invalid_invoice_details');return v.trim()};
 const raw=input.taxInvoiceAddress;if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('invalid_invoice_address');
 const name=text(input.taxInvoiceCompanyName||raw.companyName,200,true),address=text(raw.companyAddress||raw.address,1200,true,true),taxId=text(input.taxId||raw.taxId,13,true),branch=text(input.branchCode||raw.branchCode||'00000',5,true);
 if(!/^\d{13}$/.test(taxId)||!/^\d{5}$/.test(branch))throw Error('invalid_invoice_tax_id');
 const include=input.taxInvoiceIncludeInParcel??raw.includeInParcel??true;if(typeof include!=='boolean')throw Error('invalid_invoice_delivery');
 return {buyerType:input.invoiceBuyerType==='INDIVIDUAL'?'INDIVIDUAL':'COMPANY',taxId,branchCode:branch,address:{requested:true,companyName:name,companyAddress:address,taxId,branchCode:branch,contactName:raw.contactName?text(raw.contactName,200):'',includeInParcel:include}};
}
export function invoiceRequestSummary(raw){let data=raw;try{if(typeof raw==='string')data=JSON.parse(raw);}catch{return {requested:false,includeInParcel:false}}return {requested:data?.requested===true||!!data?.companyName,includeInParcel:data?.includeInParcel===true};}
