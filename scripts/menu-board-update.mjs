import {validate} from '../server/validation.mjs';

export const soupEntries=[
 ['30','삼계탕','Samgyetang','Ginseng chicken soup','S 350 · L 420','ซัมเกทัง','ကြက်သားဂျင်ဆင်းဟင်းရည်','인삼과 닭을 푹 고아 낸 삼계탕','ซุปไก่ตุ๋นโสม','ဂျင်ဆင်းနှင့် ကြက်သားပြုတ်ဟင်းရည်'],
 ['31','갈비탕','Galbi Tang','Beef short rib soup','380','คัลบีทัง','အမဲနံရိုးဟင်းရည်','소갈비를 푹 고아 낸 맑은 탕','ซุปซี่โครงเนื้อ','အမဲနံရိုးပြုတ်ဟင်းရည်'],
 ['32','꼬리곰탕','Kkori Gom Tang','Korean oxtail soup','350','ซุปหางวัว','အမဲအမြီးဟင်းရည်','소꼬리를 푹 고아 낸 곰탕','ซุปหางวัวตุ๋น','အမဲအမြီးပြုတ်ဟင်းရည်'],
 ['33','설렁탕','Seolleongtang','Milky ox bone soup','350','ซุปกระดูกวัว','အမဲအရိုးဟင်းရည်','소뼈를 오래 고아 낸 뽀얀 국물','ซุปกระดูกวัวน้ำขาว','အမဲအရိုးကို အချိန်ကြာကြာပြုတ်ထားသော ဟင်းရည်'],
 ['34','육개장','Yukgaejang','Spicy shredded beef soup','350','ซุปเนื้อรสเผ็ด','အစပ်အမဲသားဟင်းရည်','소고기와 채소를 넣은 얼큰한 탕','ซุปเนื้อฉีกและผักรสเผ็ด','အမဲသားနှင့် ဟင်းသီးဟင်းရွက် အစပ်ဟင်းရည်'],
 ['35','국밥','Gukbap','Korean-style beef soup with rice','300','ซุปเนื้อพร้อมข้าว','ထမင်းနှင့်အမဲသားဟင်းရည်','소고기 국물에 밥을 곁들인 국밥','ซุปเนื้อสไตล์เกาหลีเสิร์ฟพร้อมข้าว','ကိုရီးယားအမဲသားဟင်းရည်နှင့် ထမင်း'],
];
export function patchMenuForBoards(menu){
 const next=structuredClone(menu),soups=next.find(c=>c.slug==='soups'||c.label==='탕');
 if(!soups)throw Error('Soup category missing');
 for(const [no,ko,roman,en,price,th,my,descKo,descTh,descMy] of soupEntries){
  const current=next.flatMap(c=>c.items).find(m=>m.ko===ko);
  const values={no,ko,roman,en,price,th,my,image:no==='31'?'assets/soup-31-nolid-20261204.jpg':`assets/soup-${no}-20261204.jpg`,description:{ko:descKo,en,th:descTh,my:descMy}};
  if(current)Object.assign(current,values,{commerceId:current.commerceId||`8a202612-0400-4000-8000-0000000000${no}`});
  else{if(next.flatMap(c=>c.items).some(m=>m.no===no))throw Error('Menu number conflict '+no);soups.items.push({...values,commerceId:`8a202612-0400-4000-8000-0000000000${no}`})}
 }
 soups.items.sort((a,b)=>Number(a.no)-Number(b.no));
 for(const c of next)for(const m of c.items){if(m.ko==='칡냉면')m.price='380';if(m.ko==='복분자')m.price='800';}
 validate('menu',next);return next;
}
