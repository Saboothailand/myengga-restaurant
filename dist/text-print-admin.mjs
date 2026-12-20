import {mountPosPrinterConnection} from './pos-printer-client.mjs?v=20261220-pos-bridge-1';
import {slipPageCss} from './slip-print.mjs?v=20261220-pos-bridge-1';
import {escapeHtml,printFontCss} from './kitchen-ticket.mjs';
import {openSlip,localizeInput} from './translate-admin.mjs?v=20261220-pos-bridge-1';
// Like the ERP page, history stays in this browser: these are throwaway notes, not shop records.
const key='myeongga-text-print-history',limit=100,maxLength=3000;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(text,fn,cls)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b};
// Paper length follows the text: no fixed height. 80mm receipt printers usually print 72mm across, so stay inside that.
export function textSlipHtml(text){
 return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Print</title><style>${printFontCss}
 ${slipPageCss}*{margin:0;padding:0;box-sizing:border-box;color:#000}
 body{width:72mm;margin:0 auto;padding:4mm 1mm;font-family:'Noto Sans','Noto Sans KR','Noto Sans Thai','Noto Sans Myanmar',sans-serif;font-size:13pt;font-weight:700;line-height:1.6;overflow-wrap:anywhere}
 </style></head><body>${escapeHtml(text)}</body></html>`;
}
export function readHistory(storage){try{const rows=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(r=>typeof r?.text==='string'&&!Number.isNaN(Date.parse(r.at))):[]}catch{return []}}
function write(storage,rows){try{storage.setItem(key,JSON.stringify(rows));return true}catch{return false}}
// Printing the same text again moves it to the top instead of adding a copy.
export const remember=(storage,text,at=new Date().toISOString())=>write(storage,[{text,at},...readHistory(storage).filter(r=>r.text!==text)].slice(0,limit));
export const forget=(storage,text)=>write(storage,readHistory(storage).filter(r=>r.text!==text));
export function mountTextPrint({host,storage}){
 const notify=(message,error)=>window.MGAdmin.notify(message,error);
 const input=el('textarea');input.rows=6;input.maxLength=maxLength;localizeInput(input,'인쇄할 문구','인쇄할 문구를 입력하세요');
 const history=el('div','translate-history');
 function printText(value){
  const text=value.trim();if(!text){notify('인쇄할 문구를 입력해 주세요.',true);return}
  if(!openSlip(textSlipHtml(text),notify))return;
  if(!remember(storage,text))notify('인쇄 기록을 이 기기에 저장하지 못했습니다.',true);
  draw();
 }
 input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();printText(input.value)}};
 function draw(){
  const rows=readHistory(storage);history.replaceChildren(el('h2',null,'최근 인쇄'));
  if(!rows.length)history.append(el('p','muted','아직 인쇄 기록이 없습니다.'));
  for(const row of rows){
   const card=el('article','translate-item'),text=el('div');text.setAttribute('data-admin-data','');
   text.append(el('small','muted',new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',dateStyle:'short',timeStyle:'short'}).format(new Date(row.at))),el('p','translate-result',row.text));
   const actions=el('div','actions');
   actions.append(button('다시 열기',()=>{input.value=row.text;input.scrollIntoView({block:'center'})}),button('인쇄하기',()=>printText(row.text)),
    button('삭제',async()=>{if(!await window.MGAdmin.confirm('이 인쇄 기록을 삭제하시겠습니까?',{danger:true}))return;if(forget(storage,row.text))notify('인쇄 기록을 삭제했습니다.');else notify('인쇄 기록을 이 기기에 저장하지 못했습니다.',true);draw()},'danger'));
   card.append(text,actions);history.append(card);
  }
 }
 const actions=el('div','actions');actions.append(button('인쇄하기',()=>printText(input.value),'primary'),button('지우기',()=>{input.value='';input.focus()}));
 const box=el('div','translate-desk text-print-desk');
 box.append(input,actions,history);
 const connection=el('div','pos-print-connection');box.append(connection);mountPosPrinterConnection(connection,notify);
 draw();host.replaceChildren(box);
}
