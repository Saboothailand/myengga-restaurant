import {document,save} from './dal.mjs';
import {digest} from './vendor/gmp/accounts-security.mjs';
import {need} from './security.mjs';
export async function catalog(env){
 let snapshot=await document(env,'menu');if(snapshot.body.some(c=>c.items.some(m=>!m.commerceId))){const next=structuredClone(snapshot.body);for(const c of next)for(const m of c.items)m.commerceId||=crypto.randomUUID();try{await save(env,'menu',next,snapshot.revision,'commerce-catalog-initialization')}catch(e){if(e.status!==409)throw e}snapshot=await document(env,'menu')}const menu=snapshot.body,my=await env.ASSETS.fetch(new Request('https://assets.local/menu-my.json')).then(r=>r.ok?r.json():{}).catch(()=>({}));
 const messages=await env.ASSETS.fetch(new Request('https://assets.local/locales.json')).then(r=>r.json());const myCategories=['အမဲသား','ဝက်သား','အကင်','ဟင်းရည်','ဟင်းအိုး','ခေါက်ဆွဲ','ထမင်းနှင့်ဟင်းရည်','ဟင်းလျာနှင့်မုန့်ကြော်','အဆာပြေ','ပင်လယ်စာ','အချိုရည်နှင့်အရက်'];
 const categories=menu.map((c,ci)=>({id:String(ci),name:{ko:c.label,th:messages[c.label]?.th||c.label,my:myCategories[ci]||c.label},items:c.items.map((m,mi)=>{
  const amounts=[...m.price.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)].map(x=>Math.round(Number(x[0].replaceAll(',',''))*100));need(amounts.length&&amounts.every(n=>Number.isSafeInteger(n)&&n>=0),503,'메뉴 가격을 확인해 주세요.');
  const variantLabels=amounts.length===2&&/S\s*\d/.test(m.price)?['S','L']:amounts.map(n=>(n/100).toLocaleString('en')+' ฿');
  return {id:m.commerceId,name:{ko:m.ko,th:m.th,my:m.my||my[m.ko]||m.en},image:m.image,variants:amounts.map((price,i)=>({id:m.commerceId+'-'+i,label:amounts.length===1?'':variantLabels[i],priceMinor:price}))}
 })}));
 return {categories,version:await digest(JSON.stringify(categories))};
}
export function linesFromCatalog(catalog,items,employee){
 need(Array.isArray(items)&&items.length>0&&items.length<=100,400,'메뉴를 선택해 주세요.');
 const variants=new Map(catalog.categories.flatMap(c=>c.items.flatMap(m=>m.variants.map(v=>[v.id,{...v,item:m}]))));
 return items.map(x=>{const v=variants.get(x.menuId);need(v&&Number.isInteger(x.quantity)&&x.quantity>=1&&x.quantity<=99&&['portion','piece'].includes(x.unit)&&typeof(x.note||'')==='string'&&(x.note||'').length<=200,400,'메뉴·수량을 확인해 주세요.');return {id:crypto.randomUUID(),menuId:v.id,productId:v.item.id,name:v.item.name,variant:v.label,quantity:x.quantity,unit:x.unit,note:(x.note||'').trim(),unitPriceMinor:v.priceMinor,addedBy:employee.id,addedAt:new Date().toISOString()}})
}
export function total(lines){const n=lines.reduce((s,l)=>s+l.unitPriceMinor*l.quantity,0);need(Number.isSafeInteger(n)&&n>=0&&n<=100000000000,400,'주문 합계를 확인해 주세요.');return n}
