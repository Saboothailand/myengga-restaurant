import {menuBoardPlans,menuBoardFonts,drawMenuBoard} from './menu-print-layout.mjs';
const images=new Map();
const loadImage=src=>{if(!images.has(src))images.set(src,new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=src}));return images.get(src)};
let generation=0;
async function showPreview({detail:{category,language,menu}}){
 const token=++generation;document.querySelectorAll('.menu-board-preview').forEach(n=>n.remove());if(!category)return;
 const plans=menuBoardPlans(menu||[category]).filter(p=>p.category===category.label);let previous=document.querySelector('.menu-caption');
 for(const plan of plans){
  const details=document.createElement('details');details.className='menu-board-preview';const summary=document.createElement('summary');
  summary.textContent=({ko:'새 메뉴판 보기',th:'ดูหนังสือเมนู',en:'View the menu board'})[language]+' · '+plan.num+' · '+plan.en;details.append(summary);previous.after(details);previous=details;
  details.addEventListener('toggle',async()=>{if(!details.open||details.querySelector('canvas')||details.dataset.loading)return;details.dataset.loading='true';try{await menuBoardFonts();const canvas=await drawMenuBoard(plan,loadImage);if(token!==generation)return;details.append(canvas);const link=document.createElement('a');link.href='/'+language+'/menu-book?section='+plan.key;link.textContent={ko:'메뉴북 · PDF 다운로드 ↗',th:'หนังสือเมนู · ดาวน์โหลด PDF ↗',en:'Menu book · Download PDF ↗'}[language];details.append(link)}finally{delete details.dataset.loading}});
 }
}
addEventListener('myeongga-menu-render',showPreview);
if(window.__MG_MENU_SELECTION)showPreview({detail:window.__MG_MENU_SELECTION});
