/** Per-parcel carrier tariffs. Only saved company configuration is authoritative. */
export function quoteCarrierTariff(shipping,packing,countryId,regionId=''){
 const country=shipping?.countries?.find(c=>c.id===countryId&&c.enabled!==false);
 if(!country?.weightCarrierKey)return {status:'disabled'};
 const carrier=shipping.carriers?.find(c=>c.key===country.weightCarrierKey&&c.enabled===true);
 if(!carrier)return {status:'carrier_unavailable'};
 if(packing?.status!=='ready'||!packing.boxes?.length)return {status:'packing_required'};
 const rates=(carrier.weightRates||[]).filter(r=>r.countryId===countryId);
 const regionRates=rates.filter(r=>r.regionId&&r.regionId===regionId);
 // A regional schedule replaces the country schedule, including its maximum weight.
 const schedule=(regionRates.length?regionRates:rates.filter(r=>!r.regionId)).slice().sort((a,b)=>a.maxWeightG-b.maxWeightG);
 const parcels=[];
 for(const box of packing.boxes){
  const weight=box.chargeableWeightG;
  if(!Number.isFinite(weight)||weight<=0)return {status:'packing_required'};
  const rate=schedule.find(r=>Number.isFinite(r.maxWeightG)&&r.maxWeightG>=weight&&Number.isFinite(r.amount)&&r.amount>=0);
  if(!rate)return {status:'weight_rate_missing',carrierKey:carrier.key,chargeableWeightG:weight};
  parcels.push({packageKey:box.packageKey,chargeableWeightG:weight,maxWeightG:rate.maxWeightG,amount:rate.amount});
 }
 return {status:'ready',currency:'THB',carrierKey:carrier.key,carrierLabel:carrier.label,countryId,regionId:regionId||null,amount:Math.round(parcels.reduce((n,p)=>n+p.amount,0)*100)/100,parcels};
}
