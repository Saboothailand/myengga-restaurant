/** Copy-only shipping administration contract; never accepts money, stock or identity fields. */
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const num=v=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=10000000;
export function shippingSettingsAllowed(body){
 if(!plain(body)||Object.keys(body).some(k=>!['expectedVersion','shipping'].includes(k))||!Number.isInteger(body.expectedVersion)||body.expectedVersion<1||!plain(body.shipping))return false;
 const s=body.shipping;if(new TextEncoder().encode(JSON.stringify(s)).length>100000)return false;
 if(!Array.isArray(s.countries)||s.countries.length>100||!Array.isArray(s.carriers)||s.carriers.length>50||!Array.isArray(s.packages)||s.packages.length>100)return false;
 const ids=new Set();
 for(const c of s.countries){if(!plain(c)||typeof c.id!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(c.id)||ids.has(c.id)||typeof c.enabled!=='boolean'||!plain(c.fee)||!num(c.fee.flatAmount)||!num(c.fee.freeThreshold))return false;ids.add(c.id);if(c.zones!==undefined&&(!Array.isArray(c.zones)||c.zones.length>200||c.zones.some(z=>!plain(z)||typeof z.regionId!=='string'||!z.regionId.trim()||z.regionId.length>100||!num(z.flatAmount))))return false;}
 const unique=rows=>new Set(rows.map(r=>r.key)).size===rows.length;
 if(!unique(s.carriers)||s.carriers.some(c=>!plain(c)||typeof c.key!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(c.key)||typeof c.label!=='string'||!c.label.trim()||c.label.length>120||typeof c.enabled!=='boolean'))return false;
 if(!unique(s.packages)||s.packages.some(p=>!plain(p)||typeof p.key!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(p.key)||typeof p.label!=='string'||!p.label.trim()||p.label.length>120||['widthCm','lengthCm','heightCm','weightG'].some(k=>!num(p[k])||p[k]===null||p[k]<=0)||(p.maxWeightG!=null&&(!num(p.maxWeightG)||p.maxWeightG<=p.weightG))||(p.enabled!==undefined&&typeof p.enabled!=='boolean')))return false;
 for(const carrier of s.carriers){
  if(carrier.weightRates===undefined)continue;
  if(!Array.isArray(carrier.weightRates)||carrier.weightRates.length>300)return false;
  const seen=new Set();
  for(const rate of carrier.weightRates){
   if(!plain(rate)||Object.keys(rate).some(k=>!['countryId','regionId','maxWeightG','amount'].includes(k))||!ids.has(rate.countryId)||typeof rate.regionId!=='string'||rate.regionId.length>100||!num(rate.maxWeightG)||!rate.maxWeightG||!num(rate.amount)||rate.amount===null)return false;
   const key=JSON.stringify([rate.countryId,rate.regionId,rate.maxWeightG]);if(seen.has(key))return false;seen.add(key);
  }
 }
 for(const country of s.countries)if(country.weightCarrierKey!=null&&country.weightCarrierKey!==''&&(!s.packages.some(p=>p.enabled!==false)||!s.carriers.some(c=>c.key===country.weightCarrierKey&&c.enabled&&c.weightRates?.some(r=>r.countryId===country.id&&!r.regionId))))return false;
 return true;
}
