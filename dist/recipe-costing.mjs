// Cost summary uses current registry unit costs; recipe source records are untouched.
export function recipeCostSummary(lines,resolve){
 const groups=new Map();
 for(const line of lines){
  const key=line.type+':'+line.refId,source=resolve(line),quantity=Number(line.quantity),valid=Number.isFinite(quantity)&&quantity>0;
  let row=groups.get(key);if(!row){const cost=source?.unitCostMinor;row={type:line.type,refId:line.refId,name:source?.name||null,unit:source?.unit||'',quantity:0,unitCostMinor:Number.isFinite(cost)&&cost>=0?cost:null,valid:true,parts:[]};groups.set(key,row)}
  if(valid)row.quantity+=quantity;else row.valid=false;
  if(line.part&&!row.parts.includes(line.part))row.parts.push(line.part);
 }
 const rows=[...groups.values()].map(row=>({...row,totalMinor:row.valid&&row.unitCostMinor!==null?row.quantity*row.unitCostMinor:null}));
 const complete=rows.length>0&&rows.every(r=>r.totalMinor!==null);
 return {rows,complete,totalMinor:complete?rows.reduce((n,r)=>n+r.totalMinor,0):null,knownSubtotalMinor:rows.reduce((n,r)=>n+(r.totalMinor||0),0)};
}
