export function csvText(headers,rows){
 const cell=value=>{let text=String(value??'');if(/^[\s\uFEFF]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'};
 return '\uFEFF'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
export function downloadCSV(filename,headers,rows){
 const url=URL.createObjectURL(new Blob([csvText(headers,rows)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function bookingStatistics(rows){
 const groups={dates:{},times:{},spaces:{}};
 for(const r of rows)for(const [group,key]of [[groups.dates,r.body.date],[groups.times,r.body.time],[groups.spaces,r.body.space]]){
  const value=group[key]??={key,total:0,pending:0,confirmed:0,cancelled:0,guests:0};
  value.total++;value[r.status]++;if(r.status!=='cancelled')value.guests+=Number(r.body.guests)||0;
 }
 return Object.fromEntries(Object.entries(groups).map(([name,values])=>[name,Object.values(values).sort((a,b)=>a.key.localeCompare(b.key))]));
}
