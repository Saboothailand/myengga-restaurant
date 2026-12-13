import {withPrintHeader} from './print-header.mjs';
import {printFonts} from './kitchen-ticket.mjs';
export const preparePrintFrameHtml=html=>'\uFEFF'+withPrintHeader(html).replaceAll('<script type="module" src="/kitchen-autoprint.mjs"></script>','');
// Transport only. Never writes order/print state. print() means request, not physical output.
export async function waitForPrintFonts(doc,{fontTimeoutMs=5000,onWarning=()=>{}}={}){
 let timeout;const fonts=doc.fonts;
 const load=fonts?Promise.all(printFonts.flatMap(([,name,,sample])=>[400,700].map(w=>fonts.load(`${w} 12pt "${name}"`,sample)))).then(()=>fonts.ready):Promise.reject(Error('Font Loading API unavailable'));
 const completed=await Promise.race([load.then(()=>true,()=>false),new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),fontTimeoutMs)})]);clearTimeout(timeout);
 const fontVerified=!!completed&&printFonts.every(([,name,,sample])=>[400,700].every(w=>fonts.check(`${w} 12pt "${name}"`,sample)));
 if(!fontVerified)onWarning('폰트 미확인: 프린터의 언어 표시를 확인하세요.');
 return fontVerified;
}
export async function printDocument80mm(doc,options={}){
 const fontVerified=await waitForPrintFonts(doc,options);
 let imageTimer;try{await Promise.race([Promise.all(Array.from(doc.images||[],image=>image.decode())),new Promise((_,reject)=>{imageTimer=setTimeout(()=>reject(Error('인쇄 이미지를 불러오지 못했습니다. 다시 인쇄해 주세요.')),5000)})])}finally{clearTimeout(imageTimer)}
 if(options.beforePrint)await options.beforePrint();
 const win=doc.defaultView;if(!win)throw Error('인쇄 창을 열 수 없습니다.');
 win.focus();win.print();return {requestSucceeded:true,fontVerified};
}
export async function printHtml80mm(html,{cleanupTimeoutMs=60000,...options}={}){
 const frame=document.createElement('iframe');frame.title='80mm kitchen print';
 frame.style.cssText='position:fixed;left:-10000px;top:0;width:80mm;height:1px;border:0';
 let cleanupTimer;const cleanup=()=>{clearTimeout(cleanupTimer);frame.remove()};
 try{
  document.body.append(frame);const doc=frame.contentDocument,win=frame.contentWindow;
  if(!doc||!win)throw Error('인쇄 iframe을 열 수 없습니다.');
  doc.open();doc.write(preparePrintFrameHtml(html));doc.close();
  win.addEventListener('afterprint',cleanup,{once:true});cleanupTimer=setTimeout(cleanup,cleanupTimeoutMs);
  return await printDocument80mm(doc,options);
 }catch(error){cleanup();throw error}
}
