// Pure shared menu translation helpers. Prices and legacy display labels stay compatible.
export const menuLocales=['ko','th','en','my'];
export const labels4=value=>Object.fromEntries(menuLocales.map(lang=>[lang,typeof value?.[lang]==='string'?value[lang]:'']));
export function priceVariants(item){
 const amounts=[...String(item.price).matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)].map(x=>Math.round(Number(x[0].replaceAll(',',''))*100));
 const sizes=amounts.length===2&&/S\s*\d/.test(item.price);
 return amounts.map((priceMinor,i)=>({priceMinor,label:amounts.length===1?'':sizes?['S','L'][i]:(priceMinor/100).toLocaleString('en')+' ฿',names:labels4(item.variantLabels?.[i]||(sizes?[
 {ko:'소',th:'เล็ก',en:'Small',my:'အသေး'},
 {ko:'대',th:'ใหญ่',en:'Large',my:'အကြီး'},
 ][i]:amounts.length===1?{ko:'기본',th:'ปกติ',en:'Standard',my:'ပုံမှန်'}:{ko:'옵션 '+(i+1),th:'ตัวเลือก '+(i+1),en:'Option '+(i+1),my:'ရွေးချယ်မှု '+(i+1)}))}));
}
export function migrateMenuTranslations(source,dictionary,messages,myCategories){
 const menu=structuredClone(source),unmatched=[],copied=[];
 for(const c of menu){
  c.names={ko:c.label,th:messages[c.label]?.th||'',en:messages[c.label]?.en||'',my:c.my||myCategories[c.label]||'',...c.names};
  c.my=c.names.my;
  for(const m of c.items){
   if(!m.my){if(dictionary[m.ko]){m.my=dictionary[m.ko];copied.push(m.no)}else unmatched.push({no:m.no,ko:m.ko});}
   m.variantLabels=priceVariants(m).map(v=>v.names);
  }
 }
 return {menu,unmatched,copied};
}
