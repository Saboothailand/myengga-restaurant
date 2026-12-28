import {allocate} from './fiscal-math.mjs';
import {printFontCss} from './kitchen-ticket.mjs';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const amount=n=>new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format((n||0)/100);
const quantity=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:6}).format(n||0);
const date=value=>{const d=new Date(value);return Number.isFinite(+d)?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',day:'2-digit',month:'2-digit',year:'numeric'}).format(d):''};
const printName=doc=>doc.printLanguage==='en'?'en':'th';
const bilingualNames=doc=>doc.printLanguage==='th-en'||(!doc.printLanguage&&doc.seller?.language!=='th');
function names(line,both,lang){const name=line.name,primary=typeof name==='string'?name:name?.[lang]||name?.th||name?.en||name?.ko||name?.my||'';return {primary,secondary:both&&typeof name==='object'&&name?.en&&name.en!==primary?name.en:''}}
// The saved supply total is allocated in satang for display. No VAT rate or original financial snapshot is recalculated.
export function a4InvoiceLines(doc){const lines=doc.lines||[],weights=lines.map(l=>Math.max(0,Math.round(l.displayMinor??l.amountMinor??((l.unitPriceMinor||0)*(l.quantity||0))))),supply=Number.isSafeInteger(doc.totals?.supplyMinor)?doc.totals.supplyMinor:0,allocated=allocate(supply,weights);return lines.map((line,i)=>({...line,rowNumber:i+1,a4SupplyMinor:allocated[i]}))}
function unitPrice(line){if(!line.quantity)return '—';const unit=line.a4SupplyMinor/line.quantity/100;let digits=2;while(digits<6&&Math.round(Number(unit.toFixed(digits))*line.quantity*100)!==line.a4SupplyMinor)digits++;return new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:digits}).format(unit)}
function lineUnits(line,both,lang){
 const {primary,secondary}=names(line,both,lang);
 return Math.max(1,Math.ceil(primary.length/50))+(secondary?Math.max(1,Math.ceil(secondary.length/50)):0);
}
function extraHeaderRows(doc){
 const seller=doc.seller||{},buyer=doc.buyer||{};
 const rows=(value,width)=>String(value??'').split(/\r?\n/).reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/width)),0);
 const sellerExtra=Math.max(0,rows(seller.address,46)-2)+Math.max(0,rows(seller.header,46)-1);
 const buyerExtra=Math.max(0,rows(buyer.address,80)-2)+Math.max(0,rows(buyer.name,80)-1);
 return Math.ceil((sellerExtra+buyerExtra+Math.max(0,rows(doc.voidReason||doc.reason,80)-1)+Math.max(0,rows(seller.footer,90)-1))*.72);
}
export function a4InvoicePages(doc){
 const both=bilingualNames(doc),lang=printName(doc),pages=[];
 const lines=a4InvoiceLines(doc);
 if(!lines.length)return [[]];
 const units=lines.map(line=>lineUnits(line,both,lang)),headerRows=extraHeaderRows(doc);
 const lastRows=Math.max(1,20-headerRows),lastUnits=Math.max(1,24-headerRows);
 // Earlier invoice pages have room where the final page shows totals and signatures.
 const extra=doc.type==='invoice'?8:0;
 const nextRows=lastRows+extra,nextUnits=lastUnits+extra;
 let start=0,remainingUnits=units.reduce((sum,size)=>sum+size,0);
 while(start<lines.length){
  const remainingRows=lines.length-start;
  if((remainingRows<=lastRows&&remainingUnits<=lastUnits)||remainingRows===1){
   pages.push(lines.slice(start));
   break;
  }
  // Leave at least one item for the page with the invoice totals.
  let end=start+1,used=units[start];
  while(end<lines.length-1&&end-start<nextRows&&used+units[end]<=nextUnits){
   used+=units[end];
   end++;
  }
  pages.push(lines.slice(start,end));
  start=end;
  remainingUnits-=used;
 }
 return pages;
}
export function fiscalA4HTML(doc,{copy=false,edition,operatorName=''}={}){
 const s=doc.seller||{},buyer=doc.buyer||{},lang=printName(doc),both=bilingualNames(doc),pages=a4InvoicePages(doc),t=doc.totals||{},title=doc.type==='invoice'?(lang==='en'?'Tax invoice':'ใบกำกับภาษี'):doc.type==='credit'?'ใบลดหนี้':s.vatRegistered?'ใบเสร็จรับเงิน / ใบกำกับภาษีอย่างย่อ':'ใบเสร็จรับเงิน',copies=doc.draft||doc.voided||edition==='copy'||(!edition&&copy)?[true]:edition==='original'?[false]:[false,true];
 const singleLanguage=doc.printLanguage==='th'||doc.printLanguage==='en';
 const label=(th,en,original=th+' / '+en)=>singleLanguage?(lang==='en'?en:th):original;
 const bilingual=(th,en)=>singleLanguage?escape(label(th,en)):escape(th)+'<small>'+escape(en)+'</small>';
 const branch=value=>value?value==='00000'?label('สำนักงานใหญ่','Head office','สำนักงานใหญ่'):label('สาขาที่ '+value,'Branch '+value,'สาขาที่ '+value):'',paragraph=value=>value?'<p>'+escape(value)+'</p>':'',reference=[doc.parentNumber,doc.invoiceNumber].filter(Boolean).join(' / ');
 const html=copies.flatMap(isCopy=>pages.map((lines,pageIndex)=>{
  const last=pageIndex===pages.length-1,totalQty=lines.reduce((n,l)=>n+(l.quantity||0),0),grandQty=(doc.lines||[]).reduce((n,l)=>n+(l.quantity||0),0);
  const manual=doc.type==='invoice'&&doc.source==='manual';
  const columns=manual
   ? [[74,'ชื่อสินค้า','Product Name'],[9,'จำนวน','Qty'],[17,'รวม','Total']]
   : [[6,'ลำดับ','No.'],[62,'ชื่อสินค้า','Product Name'],[8,'จำนวน','Qty'],[11,'ราคา','Price'],[13,'รวม','Total']];
  const columnLayout=columns.map(([width])=>'<col style="width:'+width+'%">').join('');
  const headers=columns.map(([,th,en])=>'<th>'+bilingual(th,en)+'</th>').join('');
  const rows=lines.map(line=>{
   const n=names(line,both,lang);
   const product='<td class="product">'+escape(n.primary)+(n.secondary?'<small>'+escape(n.secondary)+'</small>':'')+'</td>';
   const qty='<td class="number">'+quantity(line.quantity)+'</td>';
   const prices=manual
    ? '<td class="number" data-line-amount="'+line.amountMinor+'">'+amount(line.amountMinor)+'</td>'
    : '<td class="number">'+unitPrice(line)+'</td><td class="number" data-line-supply="'+line.a4SupplyMinor+'">'+amount(line.a4SupplyMinor)+'</td>';
   return '<tr data-item="'+line.rowNumber+'">'+(manual?'':'<td class="center">'+line.rowNumber+'</td>')+product+qty+prices+'</tr>';
  }).join('');
  const blankCount=last?Math.max(0,16-extraHeaderRows(doc)-lines.reduce((used,line)=>used+lineUnits(line,both,lang),0)):0;
  const blanks=('<tr data-empty-line aria-hidden="true">'+'<td></td>'.repeat(columns.length)+'</tr>').repeat(blankCount);
  const summarySpan=manual?1:2;
  const totals=last?'<div class="totals"><div><b>'+(label('มูลค่าก่อนภาษี','Excl. VAT','EX Vat / มูลค่าก่อนภาษี'))+'</b><strong>'+amount(t.supplyMinor)+'</strong></div>'+(t.serviceMinor?'<div><b>'+(label('ค่าบริการ','Service','Service / ค่าบริการ'))+'</b><strong>'+amount(t.serviceMinor)+'</strong></div>':'')+'<div><b>'+(Number.isFinite(doc.policy?.vatRate)?'Vat '+escape(doc.policy.vatRate)+'%':'VAT')+(singleLanguage?'':' / ภาษีมูลค่าเพิ่ม')+'</b><strong>'+amount(t.vatMinor)+'</strong></div><div class="grand-total"><b>'+(label('ยอดรวม','Total','Total / ยอดรวม'))+'</b><strong>'+amount(t.payableMinor)+'</strong></div></div>':'<p class="continued">'+(label('รายการต่อหน้าถัดไป','Continued on next page'))+'</p>';
  const signatures=[label('ผู้รับของ (ตัวบรรจง)','Receiver','ผู้รับของ/Receiver (ตัวบรรจง)'),label('ผู้ตรวจสอบ','Checked by','ผู้ตรวจสอบ/Checked by'),label('ผู้อนุมัติ','Authorized Signature','ผู้อนุมัติ/Authorized Signature')].map(caption=>'<div class="signature"><b>'+escape(caption)+'</b><div class="signature-box"><div class="sign-line"></div><p>(<span></span>)</p><p>'+(label('วันที่','Date','วันที่/Date'))+' <span class="date-line"></span></p></div></div>').join('');
  return '<section class="a4-sheet" data-copy="'+(isCopy?'copy':'original')+'" data-compact="'+(!!s.footer||(doc.terminal?.rdCode||'').length>30)+'"><header class="a4-header"><div class="seller">'+(s.showLogo&&s.logo?'<img src="'+escape(s.logo)+'" alt="'+escape(s.nameEn||s.nameTh||'Logo')+'">':'')+'<h1>'+escape(lang==='en'?s.nameEn||s.nameTh||'':s.nameTh||s.nameEn||'')+(s.nameTh&&s.nameEn&&both?'<small>'+escape(s.nameEn)+'</small>':'')+'</h1>'+paragraph(s.address)+paragraph(s.phone?'Tel: '+s.phone:'')+paragraph(s.taxId?label('เลขประจำตัวผู้เสียภาษี','Tax ID')+': '+s.taxId+(s.branch?' ('+branch(s.branch)+')':''):'')+paragraph(s.header)+'</div><div class="document-meta"><strong class="copy-label">'+(doc.draft?label('ร่าง','DRAFT'):isCopy?label('สำเนา','COPY',both?'สำเนา / COPY':'สำเนา'):label('ต้นฉบับ','ORIGINAL',both?'ต้นฉบับ / ORIGINAL':'ต้นฉบับ'))+'</strong><h2>'+escape(title)+'</h2><dl><div><dt>'+(label('เลขที่','No.','เลขที่')+':')+'</dt><dd>'+escape(doc.number)+'</dd></div><div><dt>'+(label('เลขที่ PO','PO No.','เลขที่ PO')+':')+'</dt><dd>'+escape(doc.poNumber||'—')+'</dd></div><div><dt>'+(label('วันที่','Date','วันที่')+':')+'</dt><dd>'+escape(date(doc.at))+'</dd></div></dl></div></header><section class="customer"><b>'+(label('ลูกค้า','Customer'))+'</b>'+paragraph(buyer.name)+paragraph(buyer.address)+paragraph(buyer.taxId?label('เลขประจำตัวผู้เสียภาษี','Tax ID','Tax ID')+' '+buyer.taxId+(buyer.branch?' ('+branch(buyer.branch)+')':''):'')+(reference?'<p>'+label('อ้างอิง','Reference')+': '+escape(reference)+'</p>':'')+'</section>'+(doc.voided?'<p class="notice">'+(label('ยกเลิก','VOID'))+'</p>':doc.refundedMinor?'<p class="notice">'+label('คืนเงินแล้ว','Refunded')+': '+amount(doc.refundedMinor)+'</p>':'')+paragraph(doc.voidReason||doc.reason)+'<div class="items-space"><b class="items-heading">'+(label('รายละเอียดสินค้า','Items','รายละเอียดสินค้า')+':')+'</b><table class="items"><colgroup>'+columnLayout+'</colgroup><thead><tr>'+headers+'</tr></thead><tbody>'+rows+blanks+'</tbody><tfoot><tr><td colspan="'+summarySpan+'" class="quantity-label">'+(last?label('จำนวนรวม','Total Quantity'):label('จำนวนหน้านี้','Page Quantity'))+'</td><td class="number">'+quantity(last?grandQty:totalQty)+'</td><td colspan="'+summarySpan+'"></td></tr></tfoot></table></div><div class="bottom">'+(last&&t.discountMinor?'<p class="adjustment">'+label('ส่วนลดรวมในมูลค่าสินค้าแล้ว','Discount already included')+': '+amount(t.discountMinor)+'</p>':'')+(last&&doc.originalTotals?'<p class="adjustment">'+label('มูลค่าเดิม','Original total')+': '+amount(doc.originalTotals.payableMinor)+'</p>':'')+totals+(last?'<div class="signatures">'+signatures+'</div>':'')+(last&&s.footer?'<p class="document-footer">'+escape(s.footer)+'</p>':'')+'<div class="page-footer"><span>'+escape([operatorName?label('ผู้พิมพ์','Operator')+': '+operatorName:'',doc.terminal?.rdCode?'POS '+(doc.terminal.number||'')+' · '+doc.terminal.rdCode:''].filter(Boolean).join(' · '))+'</span><b>'+label('หน้า','Page','หน้า')+' '+(pageIndex+1)+' '+label('จาก','of','จาก')+' '+pages.length+'</b><span>'+escape(doc.currency||'THB')+'</span></div></div></section>';
 })).join('');
 return '<!doctype html><html lang="'+lang+'" data-paper="a4"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+escape(title+' '+doc.number)+'</title><style>'+printFontCss+`
 @page{size:A4 portrait;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#e7e7e7;color:#000;font-family:'Noto Sans Thai','Noto Sans','Noto Sans KR','Noto Sans Myanmar',sans-serif;font-size:9pt;line-height:1.3}.a4-sheet{width:210mm;min-height:296mm;margin:10px auto;padding:11mm;display:flex;flex-direction:column;background:white;break-after:page;page-break-after:always;overflow-wrap:anywhere}.a4-sheet:last-child{break-after:auto;page-break-after:auto}p{margin:1.2mm 0;white-space:pre-wrap}small{display:block;font-size:8pt;font-weight:400}.seller h1{font-size:17pt;margin:1.5mm 0 1mm;line-height:1.15}.seller h1 small{font-size:13pt;font-weight:700}.seller p{font-size:9pt}h2{font-size:18pt;margin:0 0 2mm;line-height:1.15}.a4-header{display:grid;grid-template-columns:60% 40%;gap:0;min-height:35mm}.seller{padding-right:4mm}.seller img{display:block;width:43mm;height:13mm;object-fit:contain;object-position:left;filter:grayscale(1) brightness(0)}.document-meta{border-left:1px solid;padding-left:3mm;text-align:right}.copy-label{font-size:15pt}dl{margin:0}dl div{display:grid;grid-template-columns:35% 65%;border-block-end:1px solid;padding:1mm 0}dt{font-weight:700}dd{margin:0;padding-left:1.5mm;white-space:normal;overflow-wrap:anywhere}.customer{border-top:1px solid;border-bottom:1.5px solid;padding:2mm 2.5mm;margin:2.5mm 0;min-height:22mm}.customer p{margin:.7mm 0}.items-heading{display:block;margin:0 2.5mm 1.5mm}.items-space{flex:1 0 auto}.items{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9pt}.items tr{break-inside:avoid}.items td,.items th{border:1px solid;padding:.8mm 1mm;line-height:1.2;vertical-align:top;height:5.9mm}[data-compact=true] .items td{height:5.5mm;padding:.6mm 1mm}.items th{height:10mm;background:#eee;text-align:center;font-weight:700;padding:1.2mm .5mm}.items th small{font-size:7.5pt}.items .product small{font-size:7.5pt}.number{text-align:right;white-space:nowrap}.center{text-align:center}.quantity-label{text-align:right}.bottom{padding-top:2mm;flex-shrink:0;break-inside:avoid}.totals{border-top:1px solid;padding-top:1mm;display:grid;justify-items:end}.totals>div{display:grid;grid-template-columns:1fr 27mm;width:82mm;border-bottom:1px solid;padding:1.1mm 1mm;gap:2mm;align-items:center}.totals b{font-size:9pt}.totals strong{text-align:right;font-size:10pt}.totals .grand-total strong{font-size:12pt}.signatures{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2.5mm;border-top:1.5px solid;margin-top:3mm;padding-top:1.5mm}.signature>b{font-size:8pt;display:block;text-align:center;margin-bottom:1mm;white-space:nowrap}.signature-box{border:1px solid;border-radius:2mm;padding:3mm 4mm 2mm;height:30mm;display:flex;flex-direction:column;justify-content:end;font-size:8pt}.sign-line{height:12mm;border-bottom:1px dotted}.signature-box p{margin:1mm 0}.signature-box p:first-of-type{display:flex;justify-content:space-between}.date-line{display:inline-block;width:22mm;border-bottom:1px solid}.page-footer{display:flex;justify-content:space-between;align-items:center;gap:3mm;padding-top:1mm;font-size:6pt}.page-footer>span{flex:1}.page-footer>span:last-child{text-align:right}.adjustment,.document-footer{font-size:7pt}.notice{font-weight:700;border:1px solid;text-align:center}.continued{text-align:right;border-top:1px solid;padding:3mm 0}@media print{html,body{background:white}.a4-sheet{margin:0 auto;box-shadow:none}}
 </style></head><body>`+html+'</body></html>';
}
