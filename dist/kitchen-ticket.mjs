import {printHeader,printHeaderCss,printActor} from './print-header.mjs';
import {allergyEntries,allergyText} from './request-buttons.mjs';
// DB-free renderer shared directly by the browser and Worker (no build/copy step).
export const printFonts=[
 ['ko','Noto Sans KR','noto-sans-kr-korean','한글'],
 ['th','Noto Sans Thai','noto-sans-thai-thai','ภาษาไทย'],
 ['en','Noto Sans','noto-sans-latin','Kitchen'],
 ['my','Noto Sans Myanmar','noto-sans-myanmar-myanmar','မြန်မာ'],
];
export const escapeHtml=text=>String(text??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/\r\n?|\n/g,'<br>');
export const printFontCss=printFonts.flatMap(([,family,file])=>[400,700].map(weight=>`@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:block;src:url('/fonts/print/${file}-${weight}-normal.woff2') format('woff2')}`)).join('');
const langs=['ko','th','en','my'];
const labels=value=>typeof value==='string'?{ko:value}:value||{};
function languageLines(value,cls='',languages=langs){
 return languages.filter(lang=>typeof value?.[lang]==='string'&&value[lang].trim()).map(lang=>`<div lang="${lang}" class="${cls}">${escapeHtml(value[lang])}</div>`).join('');
}
export function formatTicketTime(value){
 if(!value)return '';
 if(typeof value==='string'&&!/(?:Z|[+-]\d{2}:?\d{2})$/.test(value))return value;
 const d=new Date(value);
 return !Number.isNaN(d.valueOf())?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(d):String(value);
}
export function buildKitchenTicketHtml(ticket,options={}){
 const languages=(options.languages||ticket.printLanguages||langs).filter(l=>langs.includes(l)),allergies=allergyEntries(ticket,languages);
 const kind=ticket.kind||'Order',danger=/cancel|correct|취소|정정/i.test(kind);
 const type=({Order:'신규 / New','Additional order':'추가 / Additional',Correction:'정정 / Correction',Cancellation:'취소 / Cancellation'})[kind]||kind;
 const nameOf=l=>l.name||Object.fromEntries(langs.map(k=>[k,l['name_'+k]||'']));
 const rows=(ticket.lines||[]).map(line=>{
  const options=languageLines(labels(line.variantNames||line.variant));
  const requests=(line.requestOptions||[]).filter(x=>x.id!=='allergy').map(x=>languageLines(Object.fromEntries(Object.entries(labels(x)).map(([l,text])=>[l,'→ '+text])),'request',languages)).join('');
  return `<section class="item"><div class="qty">${line.requestOnly?'↳':escapeHtml(line.quantity??line.qty??'')}</div><div class="detail">${line.allergy?'<strong class=allergy-marker>⚠</strong>':''}${languageLines(nameOf(line),'menu-name',languages)}${line.requestOnly?'<div>요청 변경 / Request update / แก้ไขคำขอ / မှာကြားချက်ပြင်ဆင်မှု</div>':''}${options?'<div class="options">'+options+'</div>':''}${requests?'<div class="requests">'+requests+'</div>':''}${line.allergy?'<div class=allergy-detail>⚠ '+escapeHtml([...new Set(languages.map(l=>allergyText(line.allergy,l)))].join(' / '))+'</div>':''}${line.note?'<div class="note" lang="ko">메모 / Note<br>'+escapeHtml(line.note)+'</div>':''}</div></section>`;
 }).join('');
 const reprint=Number.isInteger(options.reprintCount)?options.reprintCount:ticket.reprintCount||0;
 const printed=options.printedAt||ticket.printedAt||new Date().toISOString();
 const auto=options.autoPrint?'<script type="module" src="/kitchen-autoprint.mjs"></script>':'';
 return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kitchen ticket</title><style>${printFontCss}
 @page { margin: 0; size: 80mm auto; }
 *{margin:0;padding:0;box-sizing:border-box;color:#000}
 html{width:80mm;background:#fff;color:#000}body{width:72mm;margin:0 auto;background:#fff;color:#000}
 body{padding:3mm 1mm 4mm 1mm;text-align:left;font-family:'Noto Sans KR','Noto Sans Thai','Noto Sans Myanmar','Noto Sans',sans-serif;word-break:break-word;font-size:11pt;line-height:1.4;font-weight:700}
 [lang=ko]{font-family:'Noto Sans KR','Noto Sans',sans-serif}[lang=th]{font-family:'Noto Sans Thai','Noto Sans',sans-serif}[lang=en]{font-family:'Noto Sans',sans-serif}[lang=my]{font-family:'Noto Sans Myanmar','Noto Sans',sans-serif}
 header{border-bottom:2px solid #000;padding-bottom:2mm}h1{font-size:24pt;font-weight:700}h2{font-size:15pt;font-weight:700}.kind{border:1px solid #000;padding:1mm;margin:2mm 0;font-weight:700}.urgent{border:3px solid #000;font-size:17pt}.item{display:flex;gap:2mm;border-bottom:1px dashed #000;padding:2mm 0;break-inside:avoid}.qty{flex:0 0 11mm;font-size:26pt;font-weight:700;line-height:1.2}.detail{min-width:0;flex:1}.menu-name{font-size:11pt;line-height:1.45;font-weight:700}.menu-name[lang=ko]{font-size:15pt}.options,.requests{margin-top:1.5mm;font-size:11pt;line-height:1.45;font-weight:700}.note{white-space:pre-wrap;border:1px solid #000;padding:1mm;margin-top:2mm;font-weight:700;font-family:'Noto Sans KR','Noto Sans Thai','Noto Sans Myanmar','Noto Sans',sans-serif}.allergy-alert{background:#000!important;color:#fff!important;font-size:16pt;font-weight:700;padding:3mm;margin-bottom:3mm;print-color-adjust:exact;-webkit-print-color-adjust:exact;border:3px solid #000;overflow-wrap:anywhere}.allergy-alert *{color:#fff!important}.allergy-marker{font-size:20pt}.allergy-detail{border:2px solid #000;padding:1mm}footer{padding-top:2mm;font-size:10pt;font-weight:700}
 ${printHeaderCss}</style></head><body>${printHeader({title:/packing|포장/i.test(kind)?'포장 라벨 / Packing label / ฉลากบรรจุ / ထုပ်ပိုးတံဆိပ်':ticket.delivery?'배달 / Delivery / จัดส่ง / ပို့ဆောင်ရန်':'주방 주문 / Kitchen order / ออเดอร์ครัว / မီးဖိုအမှာစာ',at:printed,actor:options.printedBy||ticket.printedBy||printActor()})}${allergies.length?'<div class=allergy-alert>⚠ 알레르기 ALLERGY แพ้อาหาร ဓာတ်မတည့်မှု<br>'+allergies.map(escapeHtml).join(' / ')+'</div>':''}<header>${ticket.delivery?'<h1>'+escapeHtml(ticket.channel?.name)+'<br>'+escapeHtml(ticket.delivery.platformOrderId)+'</h1>'+languageLines({ko:'배달',th:'จัดส่ง',en:'DELIVERY',my:'ပို့ဆောင်ရန်'})+'<hr>':''}<h1>${escapeHtml(ticket.number||ticket.orderNo)}</h1><h2>${escapeHtml(ticket.tableLabel||('테이블 / Table '+(ticket.table?.number||'')+' · '+(ticket.table?.floor||'')+'층 / Floor'))}</h2><p>주문 / Order ${escapeHtml(formatTicketTime(ticket.orderedAt||ticket.at))}</p>${ticket.orderedAt&&ticket.at?'<p>티켓 / Ticket '+escapeHtml(formatTicketTime(ticket.at))+'</p>':''}${ticket.employee?'<p>'+escapeHtml(ticket.employee.name||ticket.employee.code||'')+'</p>':''}</header><div class="kind ${danger?'urgent':''}">${escapeHtml(type)}</div>${ticket.orderNote?'<div class=note>'+escapeHtml(ticket.orderNote)+'</div>':''}${rows}${ticket.note?'<div class="note">'+escapeHtml(ticket.note)+'</div>':''}<footer>인쇄 / Printed ${escapeHtml(formatTicketTime(printed))}${reprint?'<br>재인쇄 '+escapeHtml(reprint)+'회차':''}</footer>${auto}</body></html>`;
}
