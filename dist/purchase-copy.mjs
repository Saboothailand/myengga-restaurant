import {p13} from './thirteenth-copy.mjs';
import {unitLabel} from './ninth-ui.mjs';
const number=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:3}).format(n);
export const packHint=(ingredient,language='ko')=>{const b=ingredient.body||ingredient,q=Number(b.packQuantity);return q>0?p13('packHint',language,number(q),unitLabel(b.unit,language)):p13('unknownPack',language)};
export const missingThaiNames=(purchase,ingredients)=>purchase.body.lines.map(l=>ingredients.find(i=>i.id===l.ingredientId)).filter(i=>i&&!i.body.name.th?.trim());
export function thaiPurchaseText(purchase,ingredients,suppliers,contact={}){
 const p=purchase.body,supplier=suppliers.find(s=>s.id===p.supplierId),closing=contact.politeness==='ค่ะ'?'ค่ะ':'ครับ';
 const lines=p.lines.map(l=>{const i=ingredients.find(i=>i.id===l.ingredientId),b=i?.body,name=b?.name.th?.trim()||((b?.name.ko||l.ingredientId)+' (ต้องระบุชื่อภาษาไทย)'),size=Number(b?.packQuantity),total=size>0?number(l.quantity*size)+' '+(b?.unit==='ea'?'ชิ้น':b?.unit||''):'ต้องระบุปริมาณต่อแพ็ก';return name+' '+number(l.quantity)+' แพ็ก ('+total+')'});
 return 'เรียน '+(supplier?.body.name||'ผู้จำหน่าย')+'\nขอสั่งซื้อสินค้าดังนี้\n'+lines.join('\n')+(p.note?'\nหมายเหตุ: '+p.note:'')+(contact.name?.trim()?'\nผู้สั่งซื้อ: '+contact.name.trim():'')+'\nขอบคุณ'+closing;
}
