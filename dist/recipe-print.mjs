import {recipeReading} from './recipe-reading.mjs?v=20261211-input-languages';
// Print from the chosen saved snapshot; never translate or rewrite recipe records here.
// Additional output languages can be enabled when the translation service is connected.
export const PRINT_LANGUAGES=[['ko','한국어'],['en','English']];
export function recipePrintButton(data,options={}){
 const button=document.createElement('button');button.type='button';button.textContent='인쇄 언어 선택';
 button.onclick=()=>{
  const previous=document.querySelector('#recipe-print-root');previous?.close();
  const dialog=document.createElement('dialog');dialog.id='recipe-print-root';
  const style=document.createElement('style');style.textContent=`
#recipe-print-root{width:min(900px,94vw);max-width:94vw;max-height:90vh;overflow:auto;background:#fff;color:#222;border:1px solid #aaa;border-radius:10px;padding:24px;font:16px/1.6 system-ui,sans-serif}
#recipe-print-root *{box-sizing:border-box}#recipe-print-root img{max-width:100%;max-height:280px;object-fit:contain}#recipe-print-root p{white-space:pre-wrap}#recipe-print-root li{break-inside:avoid}#recipe-print-root .recipe-tastes{display:grid;grid-template-columns:1fr auto}#recipe-print-root dd{margin:0}
.recipe-print-tools{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:16px}.recipe-print-tools select,.recipe-print-tools button{font:inherit;padding:8px 12px}.recipe-print-tools p{flex-basis:100%;margin:0;color:#555}
@media print{body:has(#recipe-print-root[open]){background:white!important;color:black!important}body:has(#recipe-print-root[open])>*:not(#recipe-print-root){display:none!important}#recipe-print-root[open]{display:block!important;position:static!important;inset:auto!important;width:100%!important;max-width:none!important;max-height:none!important;height:auto!important;overflow:visible!important;margin:0!important;padding:0!important;border:0!important;box-shadow:none!important}#recipe-print-root::backdrop{display:none}#recipe-print-root .recipe-print-tools{display:none!important}}
`;
  const tools=document.createElement('div');tools.className='recipe-print-tools';
  const heading=document.createElement('h2');heading.textContent='레시피 인쇄';heading.id='recipe-print-heading';dialog.setAttribute('aria-labelledby',heading.id);
  const label=document.createElement('label');label.textContent='인쇄 언어 ';const select=document.createElement('select');
  for(const [code,name] of PRINT_LANGUAGES){const option=document.createElement('option');option.value=code;option.textContent=name;select.append(option)}
  select.value=PRINT_LANGUAGES.some(([code])=>code===options.language)?options.language:'ko';label.append(select);
  const print=document.createElement('button');print.type='button';print.textContent='인쇄';print.onclick=async()=>{print.disabled=true;try{await document.fonts?.ready;await Promise.all([...preview.querySelectorAll('img')].map(i=>i.decode?.().catch(()=>{})));window.print()}finally{print.disabled=false}};
  const close=document.createElement('button');close.type='button';close.textContent='닫기';close.onclick=()=>dialog.close();
  const help=document.createElement('p');help.textContent='선택한 언어로 미리 보고 인쇄합니다. 해당 언어가 비어 있으면 원문과 [원문] 표시를 출력합니다.';
  tools.append(heading,label,print,close,help);const preview=document.createElement('div');
  const render=()=>{preview.replaceChildren(recipeReading(data,{...options,language:select.value}));preview.lang=select.value};select.onchange=render;
  dialog.append(style,tools,preview);dialog.addEventListener('close',()=>{dialog.remove();button.focus()},{once:true});document.body.append(dialog);render();dialog.showModal();
 };
 return button;
}
