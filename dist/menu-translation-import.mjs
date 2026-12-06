import {labels4} from './menu-i18n.mjs';
// Pure translation-only merge. Never changes operational IDs, prices, images or availability.
export function previewTranslationImport(current,seed){
 const menu=structuredClone(current),changes=[],unmatched=[];
 const set=(object,key,value,id)=>{if(JSON.stringify(object[key])!==JSON.stringify(value)){changes.push({id,field:key,before:object[key]??'',after:value});object[key]=structuredClone(value)}};
 for(const c of menu){
  const sc=seed.find(s=>s.label===c.label);if(!sc){unmatched.push('category:'+c.label);continue}
  set(c,'names',labels4(sc.names),c.label);set(c,'my',sc.my||'',c.label);
  for(const m of c.items){
   const sm=sc.items.find(s=>m.commerceId&&s.commerceId===m.commerceId)||sc.items.find(s=>s.no===m.no&&s.ko===m.ko);
   if(!sm){unmatched.push('menu:'+m.no+':'+m.ko);continue}
   for(const key of ['ko','th','en','my'])set(m,key,sm[key]||'',m.no+':'+m.ko);
   const count=[...m.price.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)].length;
   if(count===sm.variantLabels?.length)set(m,'variantLabels',sm.variantLabels,m.no+':variants');else unmatched.push('variant-count:'+m.no);
   if(m.requestOptions&&sm.requestOptions){const presets=new Map(sm.requestOptions.map(x=>[x.id,x]));set(m,'requestOptions',m.requestOptions.map(x=>presets.has(x.id)?{...x,...labels4(presets.get(x.id))}:x),m.no+':requests')}
  }
 }
 return {menu,changes,unmatched};
}
