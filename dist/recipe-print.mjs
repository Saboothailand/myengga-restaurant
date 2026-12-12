import {recipeBook} from './recipe-book-layout.mjs?v=20261211-clear-codes';
import {loadBookAssets,bookMeasure} from './recipe-book-assets.mjs?v=20261211-clear-codes';
export const PRINT_LANGUAGES=[['ko','한국어'],['th','ไทย'],['en','English'],['my','မြန်မာ']];
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
export function renderBookPages(book,assets,host,{scaled=false}={}){
 host.replaceChildren();const width=host.clientWidth||794,scale=scaled?Math.min(1,Math.max(200,width-36)/794):1;
 for(const [index,page] of book.pages.entries()){
  const sheet=node('article','rb-sheet');sheet.setAttribute('aria-label',(index+1)+' / '+book.pages.length);sheet.lang=book.language;
  for(const item of page.items){let el;
   if(item.type==='text'){el=node('p','rb-text',item.text);Object.assign(el.style,{fontSize:item.size+'pt',color:item.color})}
   if(item.type==='rect'){el=node('div','rb-rect');el.style.background=item.color;el.style.height=item.h+'pt'}
   if(item.type==='line'){el=node('div','rb-rule');el.style.borderColor=item.color}
   if(item.type==='image'){if(assets?.images.has(item.src)){el=node('img','rb-photo');el.src=assets.images.get(item.src).dataURL||item.src;el.alt=book.language==='en'?'Recipe photo':'레시피 사진'}else el=node('div','rb-photo rb-missing-photo',book.language==='en'?'Photo unavailable':'사진을 불러오지 못했습니다.');el.style.height=item.h+'pt'}
   if(!el)continue;Object.assign(el.style,{left:item.x+'pt',top:item.y+'pt'});if(item.w)el.style.width=item.w+'pt';sheet.append(el);
  }
  if(scaled){const frame=node('div','rb-frame');frame.style.width=794*scale+'px';frame.style.height=1123*scale+'px';sheet.style.transform='scale('+scale+')';frame.append(sheet);host.append(frame)}else host.append(sheet);
 }
}
export function recipePrintButton(data,options={}){
 const trigger=node('button',null,options.buttonLabel||'인쇄 · PDF');trigger.type='button';
 trigger.onclick=()=>{
  document.querySelector('#recipe-print-root')?.close();const snapshot=structuredClone(data),settings={...options};
  const dialog=node('dialog','recipe-book-dialog');dialog.id='recipe-print-root';dialog.setAttribute('aria-labelledby','recipe-print-heading');
  const tools=node('div','recipe-book-tools'),heading=node('div','recipe-book-heading'),title=node('h2',null,'레시피 책자');title.id='recipe-print-heading';const count=node('p',null,'A4 · 210 × 297mm');heading.append(title,count);
  const controls=node('div','recipe-book-options'),langLabel=node('label',null,'인쇄 언어 '),language=node('select');for(const [value,label] of PRINT_LANGUAGES){const o=node('option',null,label);o.value=value;language.append(o)}language.value=PRINT_LANGUAGES.some(([l])=>l===options.language)?options.language:'ko';langLabel.append(language);
  const coverLabel=node('label'),cover=node('input');cover.type='checkbox';cover.checked=true;coverLabel.append(cover,'표지 포함');const zoom=node('button',null,'확대 보기');zoom.type='button';controls.append(langLabel,coverLabel,zoom);
  const actions=node('div','recipe-book-actions'),download=node('button','rb-primary','PDF 저장'),print=node('button',null,'인쇄'),close=node('button',null,'닫기');for(const b of [download,print,close])b.type='button';actions.append(download,print,close);
  const help=node('p','recipe-book-help','저장한 버전 그대로 A4 책자로 만듭니다. 선택한 언어가 없으면 원문 표시가 붙습니다. 왼쪽 여백은 제본용으로 넓게 둡니다.'),status=node('p','recipe-book-status');status.setAttribute('role','status');tools.append(heading,controls,actions,help,status);
  const preview=node('div','recipe-book-preview');dialog.append(tools,preview);document.body.append(dialog);dialog.showModal();
  let assets=null,book=null,closed=false,busy=false,enlarged=false,resizeObserver,printCleanup;
  const reflow=()=>{book=recipeBook(snapshot,{...settings,language:language.value,cover:cover.checked,measure:bookMeasure()});renderBookPages(book,assets,preview,{scaled:!enlarged});count.textContent='A4 · 210 × 297mm · '+book.pages.length+'쪽'};
  reflow();
  const prepare=(async()=>{download.disabled=print.disabled=true;status.textContent='인쇄용 글꼴과 사진을 준비하고 있습니다…';try{book=recipeBook(snapshot,{...settings,language:language.value});assets=await loadBookAssets(book);if(closed)return;reflow();status.textContent=assets.warnings.length?'불러오지 못한 사진 '+assets.warnings.length+'장: 인터넷 연결을 확인하고 다시 열어 주세요.':''}catch(e){status.textContent=e.message}finally{if(!closed)download.disabled=print.disabled=!assets}})();
  language.onchange=cover.onchange=()=>reflow();zoom.onclick=()=>{enlarged=!enlarged;preview.className='recipe-book-preview'+(enlarged?' rb-fullsize':'');zoom.textContent=enlarged?'화면 맞춤':'확대 보기';reflow()};
  if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(()=>{if(assets&&!closed)reflow()});resizeObserver.observe(preview)}
  close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{closed=true;printCleanup?.();resizeObserver?.disconnect();dialog.remove();trigger.focus()},{once:true});
  print.onclick=async()=>{if(busy)return;await prepare;if(!assets)return;busy=true;print.disabled=true;try{
   printCleanup?.();document.querySelector('#recipe-book-print-area')?.remove();const area=node('div');area.id='recipe-book-print-area';renderBookPages(book,assets,area);document.body.append(area);await document.fonts?.ready;await Promise.all([...area.querySelectorAll('img')].map(i=>i.decode?.().catch(()=>{})));const previousTitle=document.title;document.title=book.filename.replace(/\.pdf$/,'');
   const cleanup=()=>{area.remove();document.title=previousTitle;window.removeEventListener?.('afterprint',cleanup);printCleanup=null};printCleanup=cleanup;window.addEventListener('afterprint',cleanup,{once:true});window.print();
  }catch(e){printCleanup?.();document.querySelector('#recipe-book-print-area')?.remove();status.textContent='인쇄 창을 열지 못했습니다. '+e.message}finally{busy=false;print.disabled=false}};
  download.onclick=async()=>{if(busy)return;await prepare;if(!assets)return;busy=true;download.disabled=true;status.textContent='PDF를 만들고 있습니다…';try{
   const {createBookPDF}=await import('./recipe-pdf-export.mjs?v=20261211-clear-codes'),bytes=await createBookPDF(book,assets.fontBytes,assets.images,assets.scriptFonts),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),link=node('a');link.href=url;link.download=book.filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='PDF 저장을 요청했습니다. 기기의 다운로드 또는 파일 앱에서 확인하세요.';
  }catch(e){status.textContent='PDF를 저장하지 못했습니다. '+e.message}finally{busy=false;download.disabled=false}};
 };
 return trigger;
}
