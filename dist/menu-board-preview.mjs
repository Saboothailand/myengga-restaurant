import {menuBoardPlan,menuBoardFonts,drawMenuBoard} from './menu-print-layout.mjs';
const images=new Map();
const loadImage=src=>{if(!images.has(src))images.set(src,new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=src}));return images.get(src)};
let generation=0;
async function showPreview({detail:{category,language}}){
 const token=++generation;document.querySelector('.menu-board-preview')?.remove();if(!category)return;
 const plan=menuBoardPlan(category);if(!plan)return;
 const details=document.createElement('details');details.className='menu-board-preview';const summary=document.createElement('summary');
 summary.textContent={ko:'새 메뉴판 보기 · 한글 / English',th:'ดูหนังสือเมนู · 한국어 / English',en:'View the menu board · 한국어 / English'}[language];details.append(summary);
 document.querySelector('.menu-caption').after(details);
 details.addEventListener('toggle',async()=>{if(!details.open||details.querySelector('canvas'))return;await menuBoardFonts();const canvas=await drawMenuBoard(plan,loadImage);if(token!==generation)return;details.append(canvas);const link=document.createElement('a');link.href='/'+language+'/menu-book?section='+plan.key;link.textContent={ko:'메뉴북 · PDF 다운로드 ↗',th:'หนังสือเมนู · ดาวน์โหลด PDF ↗',en:'Menu book · Download PDF ↗'}[language];details.append(link)},{once:false});
}
addEventListener('myeongga-menu-render',showPreview);
if(window.__MG_MENU_SELECTION)showPreview({detail:window.__MG_MENU_SELECTION});
