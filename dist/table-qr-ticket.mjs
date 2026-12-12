import {escapeHtml,printFontCss} from './kitchen-ticket.mjs';
export function buildTableQrTicketHtml(session){
 const {table,serviceEmployee,printedAt,svg,url}=session;
 if(!table||!printedAt||!svg||new URL(url).protocol!=='https:')throw Error('QR 인쇄 정보를 확인해 주세요.');
 const date=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(printedAt));
 const image='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>Myeong Ga · Table QR</title><style>${printFontCss}
 @page{size:80mm auto;margin:0}*{box-sizing:border-box}body{width:72mm;margin:0 auto;padding:5mm 1mm;color:#000;font:12pt/1.4 'Noto Sans','Noto Sans KR','Noto Sans Thai','Noto Sans Myanmar',sans-serif;text-align:center}h1{font-size:16pt;margin:0 0 4mm}.time{font-size:10pt;border-bottom:1px dashed;padding-bottom:3mm}.floor{margin:3mm 0 0}h2{font-size:28pt;line-height:1.2;margin:1mm 0 3mm}.staff{overflow-wrap:anywhere;margin-bottom:3mm}img{display:block;width:58mm;height:58mm;margin:auto}.hint{font-size:10pt;margin:3mm 0}.url{font-size:10pt}a{color:inherit;text-decoration:none}</style></head><body>
 <h1>명가 · MYEONG GA</h1><div class="time">${escapeHtml(date)} · Bangkok</div><p class="floor">${escapeHtml(table.floor)}층 / Floor ${escapeHtml(table.floor)}</p><h2>Table ${escapeHtml(table.number)}</h2><div class="staff">담당 / Staff<br>${escapeHtml(serviceEmployee?.code||'—')} · ${escapeHtml(serviceEmployee?.name||'미지정 / Unassigned')}</div><a href="${encodeURI(url).replaceAll('"','%22').replaceAll('&','&amp;')}"><img src="${image}" alt="Table order QR"></a><p class="hint">QR을 스캔하여 주문하세요<br>สแกน QR เพื่อสั่งอาหาร<br>Scan to order</p><p class="url">${escapeHtml(new URL(url).host)}</p></body></html>`;
}
