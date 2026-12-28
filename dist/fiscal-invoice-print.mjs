import {printFontCss} from './kitchen-ticket.mjs';
import {waitForPrintFonts} from './print-80mm.mjs';

const rootId='fiscal-invoice-print-root';
const previews=new Set();
let prepared,fontsReady,watchingPrint=false;

function prepareFonts(){
 if(!fontsReady){
  const style=document.createElement('style');
  style.textContent=printFontCss.replaceAll('font-display:block','font-display:swap');
  document.head.append(style);
  fontsReady=waitForPrintFonts(document);
 }
 return fontsReady;
}

function clearPrint(){
 prepared?.root.remove();
 prepared?.style.remove();
 prepared=null;
}

function stageInvoice(html){
 clearPrint();
 prepareFonts();
 const source=new DOMParser().parseFromString(html,'text/html');
 const root=document.createElement('div'),style=document.createElement('style');
 const shadow=root.attachShadow({mode:'open'});
 const paper=document.createElement('div'),sheetStyle=document.createElement('style');
 const a4=source.documentElement.dataset.paper==='a4';
 root.id=rootId;
 root.lang=source.documentElement.lang;
 paper.className='invoice-print-paper';
 sheetStyle.textContent=Array.from(source.querySelectorAll('style'),node=>node.textContent).join('\n')
  .replace(/@(?:page|font-face)\s*\{[^}]*\}/g,'')
  .replace(/\b(?:html|body)\b/g,'.invoice-print-paper');
 paper.append(...source.body.childNodes);
 shadow.append(sheetStyle,paper);
 document.head.append(style);
 document.body.append(root);
 prepared={root,style,paper,a4};
 updatePrintStyle(prepared);
 return prepared;
}

function updatePrintStyle({style,paper,a4}){
 const copies=[...paper.querySelectorAll('.thermal-invoice-copy')];
 const height=a4||!copies.length?297:Math.ceil(Math.max(...copies.map(copy=>copy.getBoundingClientRect().height))/96*25.4)+8;
 style.textContent=`
  @media screen{
   #${rootId}{position:fixed;top:0;left:-200vw;visibility:hidden;pointer-events:none}
  }
  @media print{
   @page{size:${a4?'A4 portrait':'80mm '+height+'mm'};margin:0}
   html,body{display:block!important;position:static!important;margin:0!important;padding:0!important;
    width:auto!important;height:auto!important;min-width:0!important;min-height:0!important;max-width:none!important;
    overflow:visible!important;background:white!important}
   body > :not(#${rootId}){display:none!important}
   dialog::backdrop{display:none!important}
  }
 `;
}

function watchPrint(){
 if(watchingPrint)return;
 watchingPrint=true;
 window.addEventListener('beforeprint',()=>{
  if(prepared)return;
  const frontDialog=[...document.querySelectorAll('dialog[open]')].at(-1);
  const preview=[...previews].reverse().find(frame=>frame.isConnected&&frame.closest('dialog')===(frontDialog||null));
  if(preview?.srcdoc)stageInvoice(preview.srcdoc);
 });
 window.addEventListener('afterprint',clearPrint);
}

export function registerInvoicePreview(frame){
 watchPrint();
 prepareFonts();
 previews.add(frame);
 return ()=>previews.delete(frame);
}

export async function printInvoiceDocument(html){
 watchPrint();
 const job=stageInvoice(html);
 try{
  await Promise.all([prepareFonts(),...Array.from(job.paper.querySelectorAll('img'),image=>image.decode().catch(()=>{}))]);
  if(prepared!==job)return;
  updatePrintStyle(job);
  window.print();
 }catch(error){clearPrint();throw error}
}
