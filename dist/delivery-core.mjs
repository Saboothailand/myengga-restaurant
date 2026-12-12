export const channelIds=['store','grab','lineman','shopee','phone','other'];
export const defaultChannels=()=>channelIds.map((id,i)=>({id,name:['매장','GrabFood','LINE MAN','ShopeeFood','전화·포장','기타'][i],enabled:id==='store',color:['#68552e','#137b45','#247c35','#d84d12','#345b88','#555555'][i],gpRate:null,feeVat:null,priceMode:'store',menu:{}}));
export function commissionEstimate(totalMinor,channel){if(channel.gpRate==null||channel.feeVat==null)return {feeMinor:null,feeVatMinor:null,depositMinor:null};const feeMinor=Math.round(totalMinor*channel.gpRate/100),feeVatMinor=channel.feeVat?Math.round(feeMinor*7/100):0;return {feeMinor,feeVatMinor,depositMinor:totalMinor-feeMinor-feeVatMinor}}
export function reconcileStatement(system,rows,mapping){
 const used=new Set(),seen=new Set(),out=[];
 for(const row of rows){const id=String(row[mapping.order]||'').trim(),amount=Number(String(row[mapping.amount]??'').replaceAll(',','')),fee=mapping.fee===''||mapping.fee==null?null:Number(String(row[mapping.fee]??'').replaceAll(',',''));const key=system.find(o=>o.platformOrderId===id);
  if(!id||!String(row[mapping.amount]??'').trim()||mapping.fee!==''&&mapping.fee!=null&&!String(row[mapping.fee]??'').trim()||seen.has(id)||!Number.isFinite(amount)||amount<0||fee!==null&&(!Number.isFinite(fee)||fee<0)){out.push({id,status:'invalid',amount,fee});continue}seen.add(id);if(key)used.add(id);
  const amountMinor=Math.round(amount*100),feeMinor=fee===null?null:Math.round(fee*100);out.push({id,status:!key?'missing_system':key.totalMinor!==amountMinor||(feeMinor!==null&&key.feeMinor!==null&&key.feeMinor!==feeMinor)?'difference':'match',statementMinor:amountMinor,systemMinor:key?.totalMinor??null,feeMinor,systemFeeMinor:key?.feeMinor??null,feeUnconfigured:!!key&&feeMinor!==null&&key.feeMinor==null});
 }
 for(const o of system)if(!used.has(o.platformOrderId))out.push({id:o.platformOrderId,status:'missing_statement',systemMinor:o.totalMinor});return out;
}
