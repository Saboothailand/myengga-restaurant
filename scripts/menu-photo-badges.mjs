// Positions share the original 1600 × 2500 artwork coordinate system.
import {readFile} from 'node:fs/promises';
import {menuBoardPlans} from '../dist/menu-board-pages.mjs';
import {menuNumber} from '../dist/menu-number.mjs';
const menu=JSON.parse(await readFile(new URL('../dist/menu.json',import.meta.url),'utf8'));
const pages=menuBoardPlans(menu).map((plan,index)=>({page:index+3,key:plan.key,badges:plan.photos.flatMap(box=>{
 const item=plan.items.find(item=>item.ko===box.name),number=menuNumber(item);
 return number?[{name:box.name,number,x:box.x+box.w-48,y:box.y+box.h-48,radius:44}]:[];
})}));
console.log(JSON.stringify(pages));
