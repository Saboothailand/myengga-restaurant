import {financeAmounts} from './finance-math.mjs';
// Shared client/server validation; integer satang and millionths of quantity.
export function manualInvoiceData(input){
 const fail=()=>{throw Error('invoice_items')};
 if(!Array.isArray(input.lines)||!input.lines.length||input.lines.length>200)fail();
 const policy=input.policy;if(!policy||!['included','excluded'].includes(policy.vatMode)||!Number.isFinite(policy.vatRate)||policy.vatRate<0||policy.vatRate>100||Math.abs(policy.vatRate*100-Math.round(policy.vatRate*100))>1e-6)fail();
 const lines=input.lines.map((l,i)=>{if(typeof l.name!=='string'||!l.name.trim()||l.name.length>300||typeof(l.barcode??'')!=='string'||(l.barcode||'').length>80||!Number.isFinite(l.quantity)||l.quantity<=0||l.quantity>1000000||!Number.isSafeInteger(l.unitPriceMinor)||l.unitPriceMinor<0||l.unitPriceMinor>10000000000)fail();const q=Math.round(l.quantity*1000000);if(Math.abs(q/1000000-l.quantity)>1e-9)fail();const amountMinor=Number((BigInt(q)*BigInt(l.unitPriceMinor)+500000n)/1000000n);return {id:'manual-'+(i+1),name:l.name.trim(),barcode:(l.barcode||'').trim(),quantity:q/1000000,unitPriceMinor:l.unitPriceMinor,amountMinor,displayMinor:amountMinor}});
 const amount=lines.reduce((sum,l)=>sum+l.amountMinor,0);if(!Number.isSafeInteger(amount)||amount<=0||amount>1000000000000)fail();
 const totals=financeAmounts(amount,{vatMode:policy.vatMode,vatRate:policy.vatRate,serviceEnabled:false,serviceRate:0});return {lines,policy:totals.policy,totals};
}
export function enteredUnitPrice(value){if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(String(value)))throw Error('invoice_items');return Math.round(Number(value)*100)}
