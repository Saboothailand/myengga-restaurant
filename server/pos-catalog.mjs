import {labels4,priceVariants} from '../dist/menu-i18n.mjs';
import {menuCopy,myCategories} from './menu-copy.mjs';
import {document,save} from './dal.mjs';
import {digest} from './vendor/gmp/accounts-security.mjs';
import {need} from './security.mjs';
import {requestButtonPolicy} from './request-buttons.mjs';
import {validateRequestDetails} from './request-buttons.mjs';
import {maxRequestOptions} from '../dist/menu-requests.mjs';
export async function catalog(env,{english=false}={}){
 let snapshot=await document(env,'menu');if(snapshot.body.some(c=>c.items.some(m=>!m.commerceId))){const next=structuredClone(snapshot.body);for(const c of next)for(const m of c.items)m.commerceId||=crypto.randomUUID();try{await save(env,'menu',next,snapshot.revision,'commerce-catalog-initialization')}catch(e){if(e.status!==409)throw e}snapshot=await document(env,'menu')}const menu=snapshot.body,copy=await menuCopy(env),policy=await requestButtonPolicy(env),common=policy.buttons.filter(b=>!b.hidden);
 const messages=await env.ASSETS.fetch(new Request('https://assets.local/locales.json')).then(r=>r.json());
 const categories=menu.map((c,ci)=>({id:String(ci),name:{ko:c.label,th:c.names?.th||messages[c.label]?.th||c.label,my:c.names?.my||c.my||myCategories[c.label]||c.label},items:c.items.map(m=>{
  const amounts=[...m.price.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)].map(x=>Math.round(Number(x[0].replaceAll(',',''))*100));need(amounts.length&&amounts.every(n=>Number.isSafeInteger(n)&&n>=0),503,'메뉴 가격을 확인해 주세요.');
  const variantLabels=amounts.length===2&&/S\s*\d/.test(m.price)?['S','L']:amounts.map(n=>(n/100).toLocaleString('en')+' ฿');
  return {id:m.commerceId,number:m.no,name:{ko:m.ko,th:m.th,my:m.my||copy[m.ko]?.my||m.ko},nameSnapshot:labels4({...m,my:m.my||copy[m.ko]?.my||''}),description:{...copy[m.ko]?.description,...m.description},image:m.image,requestOptions:common.map(({id,ko,th,en,my})=>({id,ko,th,en,my})),variants:amounts.map((price,i)=>({id:m.commerceId+'-'+i,label:amounts.length===1?'':variantLabels[i],priceMinor:price,labelI18n:priceVariants(m)[i].names}))}
 })}));
 const orderingData=categories.map(c=>({...c,items:c.items.map(({description,number,...item})=>item)}));
 const version=await digest(JSON.stringify(orderingData));
 if(english)categories.forEach((category,index)=>{
  category.name.en=menu[index].names?.en||messages[menu[index].label]?.en||category.name.th;
  category.items.forEach((item,itemIndex)=>{item.name.en=menu[index].items[itemIndex].en||item.name.th;});
 });
 return {categories,version,requestButtons:common};
}
export function orderLineRequests(product,ids=[]){
 const error='Choose available requests for this menu item.';
 need(Array.isArray(ids)&&ids.length<=maxRequestOptions,400,error);
 const options=new Map(product.requestOptions.map(option=>[option.id,option]));
 need(new Set(ids).size===ids.length&&ids.every(id=>options.has(id)),400,error);
 return ids.map(id=>({id,...labels4(options.get(id))}));
}
export function linesFromCatalog(catalog,items,employee){
 need(Array.isArray(items)&&items.length>0&&items.length<=100,400,'메뉴를 선택해 주세요.');
 const variants=new Map(catalog.categories.flatMap(c=>c.items.flatMap(m=>m.variants.map(v=>[v.id,{...v,item:m}]))));
 return items.map(x=>{const v=variants.get(x.menuId);need(v&&Number.isInteger(x.quantity)&&x.quantity>=1&&x.quantity<=99&&['portion','piece'].includes(x.unit)&&typeof(x.note||'')==='string'&&(x.note||'').length<=100,400,'메뉴·수량을 확인해 주세요.');const details=validateRequestDetails({...x,allergyRequested:x.allergyRequested||(Array.isArray(x.requestOptionIds)&&x.requestOptionIds.includes('allergy'))});const requestOptions=orderLineRequests(v.item,x.requestOptionIds).filter(o=>o.id!=='allergy');return {id:crypto.randomUUID(),menuId:v.id,productId:v.item.id,name:labels4(v.item.nameSnapshot||v.item.name),variant:v.label,variantNames:labels4(v.labelI18n),quantity:x.quantity,unit:x.unit,...details,...(requestOptions.length?{requestOptions}:{}),unitPriceMinor:v.priceMinor,addedBy:employee.id,...(employee.orderAccount?{addedByEmployeeId:employee.employeeId,addedByCode:employee.code}:{}),addedAt:new Date().toISOString()}})
}
export function total(lines){const n=lines.reduce((s,l)=>s+l.unitPriceMinor*l.quantity,0);need(Number.isSafeInteger(n)&&n>=0&&n<=100000000000,400,'주문 합계를 확인해 주세요.');return n}
