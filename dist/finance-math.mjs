export const defaultFinancePolicy=()=>({vatMode:'included',vatRate:7,serviceEnabled:false,serviceRate:0});
export function financeAmounts(menuMinor,policy=defaultFinancePolicy()){
 if(!Number.isSafeInteger(menuMinor)||menuMinor<0)throw Error('Invalid amount');
 const vatBps=Math.round(policy.vatRate*100),serviceBps=policy.serviceEnabled?Math.round(policy.serviceRate*100):0;
 const supplyMinor=policy.vatMode==='included'?Math.round(menuMinor*10000/(10000+vatBps)):menuMinor;
 const serviceMinor=Math.round(supplyMinor*serviceBps/10000),vatMinor=policy.vatMode==='included'?menuMinor-supplyMinor+Math.round(serviceMinor*vatBps/10000):Math.round((supplyMinor+serviceMinor)*vatBps/10000);
 const payableMinor=supplyMinor+serviceMinor+vatMinor;if(!Number.isSafeInteger(payableMinor))throw Error('Invalid amount');
 return {policy:{...policy},menuMinor,supplyMinor,serviceMinor,vatMinor,payableMinor,discountMinor:0};
}
export const payable=o=>o.finance?.payableMinor??o.totalMinor;
