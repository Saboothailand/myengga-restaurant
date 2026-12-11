export {drawMenuBoard,menuBoardFonts} from './menu-board-renderer.mjs?v=20261211-yukhoe-original';
export {menuBoardPlans,menuBoardSpecs} from './menu-board-pages.mjs?v=20261211-yukhoe-original';
import {menuBoardPlans} from './menu-board-pages.mjs?v=20261211-yukhoe-original';
export function menuBoardPlan(category,menu=[category]){
 const plans=menuBoardPlans(menu),board=plans.find(p=>p.category===category.label);if(!board)return null;
 const own=new Set(category.items);const selected=board.items.filter(m=>own.has(m));
 return {...board,items:board.items,remaining:category.items.filter(m=>!selected.includes(m))};
}
