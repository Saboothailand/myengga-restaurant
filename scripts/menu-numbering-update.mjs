import {validate} from '../server/validation.mjs';
// Original supplied menu: sizes share 81, crab preparations share 86.
// 80 was not supplied; 85 (oysters) was removed. Neither is reassigned.
export const correctedMenuNumbers={
 '치즈떡볶이':'73-1','활어회 (중)':'81','회덮밥':'82','보리비빔밥':'83',
 '간장게장':'86','양념게장':'86','간장새우':'87',
};
export function correctMenuNumbers(menu){
 const next=structuredClone(menu);
 for(const category of next)for(const item of category.items){
  if(item.no==='6'&&item.ko==='곱창')Object.assign(item,{
   ko:'막창',roman:'Mak Chang',en:'Grilled pork intestines',th:'ไส้หมูย่าง',my:'ဝက်အူကင်',
   description:{ko:'숯불에 노릇하게 구워 즐기는 고소한 막창',en:'Pork intestines grilled over charcoal',th:'ไส้หมูย่างถ่านหอมกรุ่น',my:'မီးသွေးဖြင့် ကင်ထားသော ဝက်အူကင်'},
  });
  if(Object.hasOwn(correctedMenuNumbers,item.ko))item.no=correctedMenuNumbers[item.ko];
 }
 validate('menu',next);return next;
}
