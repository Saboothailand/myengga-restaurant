import {printFonts} from './kitchen-ticket.mjs';
// Browser-local raster printing: keep the selected Windows queue/port untouched.
// A print request is not proof that the spooler or physical printer completed it.
export const slipPageCss='@page{margin:0;size:auto}';
const dpi=203,contentMm=70,pixels=Math.round(contentMm*dpi/25.4);
const families='"Noto Sans KR","Noto Sans Thai","Noto Sans Myanmar","Noto Sans",sans-serif';
export function wrapPrintText(text,measure,width){
 const segment=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
 const rows=[];for(const paragraph of String(text).replace(/\r\n?/g,'\n').split('\n')){
  let line='';for(const item of segment?[...segment.segment(paragraph)].map(x=>x.segment):Array.from(paragraph)){
   if(line&&measure(line+item)>width){rows.push(line);line=item}else line+=item;
  }rows.push(line);
 }return rows;
}
async function fontsReady(doc){
 let timer;try{
  const loaded=Promise.all(printFonts.map(([,name,,sample])=>doc.fonts.load(`700 14pt "${name}"`,sample)));
  await Promise.race([loaded,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('인쇄 글꼴을 불러오지 못했습니다. 다시 시도해 주세요.')),15000)})]);
  if(!printFonts.every(([,name,,sample])=>doc.fonts.check(`700 14pt "${name}"`,sample)))throw Error('인쇄 글꼴을 확인하지 못했습니다. 다시 시도해 주세요.');
 }finally{clearTimeout(timer)}
}
const textOf=node=>node.innerText??node.textContent??'';
export async function rasterizeSlip(doc){
 await fontsReady(doc);
 const blocks=doc.querySelectorAll('.input,.output');
 const values=blocks.length?Array.from(blocks,node=>({text:textOf(node),points:node.classList.contains('input')?11:14,divider:node.classList.contains('input')})):[{text:textOf(doc.body),points:13}];
 const fragment=doc.createDocumentFragment();let rowCount=0;
 for(const block of values){
  const fontPx=block.points*dpi/72,lineHeight=Math.ceil(fontPx*1.85),canvas=doc.createElement('canvas');canvas.width=pixels;canvas.height=lineHeight;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('인쇄 이미지를 만들 수 없습니다.');
  ctx.font=`700 ${fontPx}px ${families}`;
  for(const line of wrapPrintText(block.text,s=>ctx.measureText(s).width,pixels-4)){
   ctx.fillStyle='#fff';ctx.fillRect(0,0,pixels,lineHeight);ctx.fillStyle='#000';ctx.textBaseline='alphabetic';ctx.fillText(line,2,Math.ceil(fontPx*1.18));
   const img=doc.createElement('img');img.src=canvas.toDataURL('image/png');img.alt=line||' ';img.width=pixels;img.height=lineHeight;img.style.cssText='display:block;width:100%;height:auto;break-inside:avoid;';fragment.append(img);rowCount++;
  }
  if(block.divider){const rule=doc.createElement('hr');rule.style.cssText='border:0;border-top:2px solid #000;margin:3mm 0';fragment.append(rule)}
 }
 const sheet=doc.createElement('div');sheet.className='slip-raster';sheet.setAttribute('aria-label',values.map(b=>b.text).join('\n'));sheet.append(fragment);
 doc.body.replaceChildren(sheet);
 const css=doc.createElement('style');css.textContent=slipPageCss+'html{background:#fff}body{width:72mm;max-width:100%;margin:0;padding:4mm 1mm;box-sizing:border-box}.slip-raster{width:100%}@media screen{body{margin:0 auto}.slip-raster{padding-bottom:12mm}}@media print{.slip-tools{display:none!important}}';doc.head.append(css);
 await Promise.all(Array.from(sheet.querySelectorAll('img'),img=>img.decode()));
 return {rowCount,widthMm:72};
}
export function openRasterSlip(html,notify){
 const w=window.open('','_blank','width=420,height=640');
 if(!w){notify('인쇄 창이 차단되었습니다. 팝업을 허용해 주세요.',true);return false}
 const frame=document.createElement('iframe');frame.title='Print preparation';frame.style.cssText='position:fixed;left:-10000px;top:0;width:80mm;height:1px;border:0';document.body.append(frame);
 const doc=frame.contentDocument;
 if(!doc){frame.remove();w.close();notify('인쇄 준비에 실패했습니다. 다시 시도해 주세요.',true);return false}
 const base=document.createElement('base');base.href=window.location.href;
 doc.open();doc.write(html.replace('<head>','<head>'+base.outerHTML));doc.close();
 // Render in the opener's frame; only finished PNG rows go to the print window.
 w.document.open();w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Print</title></head><body></body></html>');w.document.close();
 rasterizeSlip(doc).then(async()=>{
  if(w.closed)return;
  const css=w.document.createElement('style');css.textContent=doc.head.lastElementChild.textContent;w.document.head.append(css);
  w.document.body.replaceChildren(w.document.importNode(doc.querySelector('.slip-raster'),true));
  await Promise.all(Array.from(w.document.images,img=>img.decode()));
  if(w.closed)return;
  // Keep the preview available for retries; cancelling a dialog is not a successful print.
  const tools=w.document.createElement('div');tools.className='slip-tools';tools.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#fff;padding:8px;text-align:center;border-top:1px solid #aaa';
  const retry=w.document.createElement('button');retry.textContent=window.MGAdminLanguage?.t('인쇄하기')||'인쇄하기';retry.style.cssText='padding:10px 18px';retry.onclick=()=>{w.focus();w.print()};tools.append(retry);w.document.body.append(tools);
  w.focus();w.print();
 }).catch(error=>{notify(error.message||'인쇄 준비에 실패했습니다. 다시 시도해 주세요.',true);if(!w.closed)w.close()}).finally(()=>frame.remove());
 return true;
}
