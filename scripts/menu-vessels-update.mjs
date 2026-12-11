// User-specified photo/vessel changes only. Do not touch product IDs or prices.
export const VESSEL_UPDATES=[
 ['11','떡갈비','oval cast iron / wood'],['14','육회','deep white ceramic bowl'],
 ['19','보쌈','white three-compartment platter'],['22','아롱사태 수육','oval cast iron / wood'],
 ['26','새우구이','oval cast iron / wood'],['27','시사모구이','oval cast iron / wood'],
 ['40','해물탕','stainless two-handle shallow hot pot'],
 ['50','물냉면','wide silver stainless noodle bowl'],['51','비빔냉면','wide silver stainless noodle bowl'],
 ['52','회냉면','wide silver stainless noodle bowl'],['53','칡냉면','wide silver stainless noodle bowl'],
 ['63','오징어비빔밥','black stone bowl / heat-resistant tray'],['66','두부김치','oval cast iron / wood']
].map(([number,name,vessel])=>({number,name,vessel,image:({'14':'assets/yukhoe-selected-v2-20261211.jpg','19':'assets/bossam-original-20261211.jpg','22':'assets/arong-suyuk-selected-20261211.jpg','11':'assets/ddeokgalbi-selected-20261211.jpg'})[number]||'assets/menu-vessels-20261211/menu-'+number+'.jpg'}));
export function patchMenuVessels(menu,numbers=null){
 const next=structuredClone(menu),items=next.flatMap(c=>c.items);
 for(const update of VESSEL_UPDATES.filter(u=>!numbers||numbers.includes(u.number))){const matches=items.filter(m=>String(m.no??m.number)===update.number&&m.ko===update.name);if(matches.length!==1)throw Error('Menu number/name mismatch: '+update.number+' '+update.name);matches[0].image=update.image}
 return next;
}
