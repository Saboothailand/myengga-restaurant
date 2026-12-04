import {validate} from '../server/validation.mjs';
const additions=[
 {no:'79-1',commerceId:'f4d12026-1204-4000-8000-000000000079',ko:'갈비김밥',en:'Seaweed rice rolls with marinated beef',roman:'Galbi Gimbap',th:'คิมบับเนื้อคัลบี',my:'အမဲနံရိုးသားကင် ကင်မ်ဘပ်',price:'250',image:'assets/gimbap-v2.jpg',description:{ko:'갈비 양념 소고기를 넣은 김밥',en:'Gimbap filled with marinated beef',th:'คิมบับไส้เนื้อหมักซอสคัลบี',my:'အရသာနှပ်ထားသော အမဲသားပါ ကင်မ်ဘပ်'}},
 {no:'84',commerceId:'f4d12026-1204-4000-8000-000000000084',ko:'연어장',en:'Soy-marinated salmon',roman:'Yeoneo Jang',th:'แซลมอนดองซีอิ๊ว',my:'ပဲငံပြာရည်စိမ် ဆော်လမွန်',price:'500',image:'assets/salmon-jang-natural-20261204.jpg',description:{ko:'간장 양념에 담근 연어',en:'Fresh salmon marinated in soy sauce',th:'แซลมอนหมักซีอิ๊วสไตล์เกาหลี',my:'ကိုရီးယားပဲငံပြာရည်ဖြင့် အရသာနှပ်ထားသော ဆော်လမွန်'}},
];
export function patchMenuForCompleteBoards(menu){
 const next=structuredClone(menu),all=()=>next.flatMap(c=>c.items);
 for(const item of additions){
  const existing=all().find(m=>m.ko===item.ko);if(existing){existing.roman||=item.roman;continue}
  const category=next.find(c=>c.label===(item.ko==='갈비김밥'?'분식':'회 · 별미'));if(!category)throw Error('Category missing');category.items.push(structuredClone(item));
 }
 const stew=all().find(m=>m.ko==='해물된장');if(!stew)throw Error('Seafood soybean stew missing');stew.price='380';
 // Removal is saved as a new document revision; historical orders remain untouched.
 for(const category of next)category.items=category.items.filter(m=>!['석화','생굴'].includes(m.ko.trim()));
 validate('menu',next);return next;
}
