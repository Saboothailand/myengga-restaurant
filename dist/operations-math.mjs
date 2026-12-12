import {financeAmounts} from './finance-math.mjs';
export function discountAmounts(order,input){
 const lines=order.lines,base=lines.reduce((n,l)=>n+l.quantity*l.unitPriceMinor,0),eligible=input.lineId?lines.find(l=>l.id===input.lineId):null;
 if(input.lineId&&!eligible)throw Error('Select a menu line.');const scope=input.lineId?eligible.quantity*eligible.unitPriceMinor:base;
 if(!['fixed','percent','free'].includes(input.type)||!Number.isFinite(input.value??0)||(input.value??0)<0)throw Error('Invalid discount.');
 const discountMinor=input.type==='free'?scope:input.type==='percent'?Math.round(scope*input.value/100):input.value;
 if(!Number.isSafeInteger(discountMinor)||discountMinor<0||discountMinor>scope||input.type==='percent'&&input.value>100)throw Error('Invalid discount.');
 const finance=financeAmounts(base-discountMinor,order.finance?.policy);return {...finance,menuMinor:base,discountMinor,discountedMenuMinor:base-discountMinor};
}
export function labourCost(profile,summary,policy={}){
 const days=policy.standard_work_days_per_month||30,hours=policy.standard_work_hours_per_day||8,daily=profile.payType==='daily'?profile.dailyMinor:profile.baseMinor/days;
 const base=Math.round(daily*summary.daysWorked),hourly=daily/hours;
 return base+Math.round(hourly*((summary.weekdayOT||0)*(policy.ot_weekday_multiplier||policy.weekday_rate||1.5)+(summary.offdayOT||0)*(policy.ot_weekend_multiplier||policy.offday_rate||2)+(summary.holidayOT||0)*(policy.ot_holiday_multiplier||policy.holiday_rate||3)));
}
export function menuQuadrants(rows){if(!rows.length)return [];const quantity=rows.reduce((n,r)=>n+r.quantity,0)/rows.length,known=rows.filter(r=>r.costMinor!==null),profit=known.length?known.reduce((n,r)=>n+r.profitPerItemMinor,0)/known.length:0;return rows.map(r=>({...r,quadrant:r.costMinor===null?'unknown':r.quantity>=quantity?(r.profitPerItemMinor>=profit?'star':'thin'):(r.profitPerItemMinor>=profit?'gem':'review')}))}
export function repriceDiscounts(order){
 const base=order.lines.reduce((n,l)=>n+l.quantity*l.unitPriceMinor,0),applied=[],allocations=Object.fromEntries(order.lines.map(l=>[l.id,0]));
 for(const d of (order.discounts||[]).filter(d=>d.lineId)){const line=order.lines.find(l=>l.id===d.lineId);if(!line)continue;const gross=line.quantity*line.unitPriceMinor,amount=Math.min(gross,d.type==='free'?gross:d.type==='percent'?Math.round(gross*d.value/100):d.value);allocations[line.id]+=amount;applied.push({...d,amountMinor:amount})}
 const rowTotal=Object.values(allocations).reduce((n,x)=>n+x,0),remaining=base-rowTotal,whole=(order.discounts||[]).find(d=>!d.lineId);let wholeAmount=0;if(whole){wholeAmount=Math.min(remaining,whole.type==='free'?remaining:whole.type==='percent'?Math.round(remaining*whole.value/100):whole.value);applied.push({...whole,amountMinor:wholeAmount});let assigned=0,weight=0;for(const line of order.lines){weight+=line.quantity*line.unitPriceMinor-allocations[line.id];const cumulative=remaining?Math.round(wholeAmount*weight/remaining):0;allocations[line.id]+=cumulative-assigned;assigned=cumulative}}
 const discountMinor=rowTotal+wholeAmount;return {...financeAmounts(base-discountMinor,order.finance?.policy),menuMinor:base,discountedMenuMinor:base-discountMinor,discountMinor,discountAllocations:allocations,appliedDiscounts:applied};
}
