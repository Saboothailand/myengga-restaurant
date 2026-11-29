import {orderInvoiceColumns,orderInvoiceJoin} from './order-invoice-confirmation.mjs';
import {HttpError} from './validation.mjs';
export const VAT_POLICIES=Object.freeze({TH:{rate:7,offset:7,zone:'Asia/Bangkok'},KR:{rate:10,offset:9,zone:'Asia/Seoul'}});
export function vatAmounts(value,rate,currency){const digits=currency==='KRW'?0:2,factor=10**digits,gross=Math.round(Number(value)*factor);if(!Number.isSafeInteger(gross)||gross<0)throw new HttpError('Invalid order amount.');const net=Math.round(gross*100/(100+rate));return {gross:gross/factor,net:net/factor,vat:(gross-net)/factor};}
export function reportOptions(url){const p=url.searchParams,country=p.get('country')||'TH',policy=VAT_POLICIES[country];if(!policy)throw new HttpError('Choose TH or KR.');const today=new Date(Date.now()+policy.offset*3600000).toISOString().slice(0,10),from=p.get('from')||today.slice(0,4)+'-01-01',to=p.get('to')||today,grain=p.get('grain')||'day',q=(p.get('q')||'').trim();for(const d of [from,to])if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)throw new HttpError('Invalid date.');if(to<from||(Date.parse(to)-Date.parse(from))/86400000>3660||!['day','month','year'].includes(grain)||q.length>80||/[\x00-\x1f\x7f]/.test(q))throw new HttpError('Invalid reporting range.');return {country,...policy,from,to,grain,q,start:new Date(Date.parse(from)-policy.offset*3600000).toISOString(),end:new Date(Date.parse(to)+86400000-policy.offset*3600000).toISOString()};}
export function buildOrderReport(rows,options){const groups=new Map(),totals=new Map();const orders=rows.map(row=>{const amounts=vatAmounts(row.grand_total,options.rate,row.currency),included=['paid','confirmed'].includes(row.payment_status)&&!['cancelled','canceled','refunded'].includes(row.status),date=new Date(Date.parse(row.created_at)+(options.offset*3600000)).toISOString().slice(0,10),period=date.slice(0,options.grain==='year'?4:options.grain==='month'?7:10);if(included){for(const [map,key] of [[groups,period+'|'+row.currency],[totals,row.currency]]){const item=map.get(key)||{period,currency:row.currency,count:0,gross:0,net:0,vat:0};item.count++;for(const k of ['gross','net','vat'])item[k]=Math.round((item[k]+amounts[k])*100)/100;map.set(key,item);}}return {...row,...amounts,vat_rate:options.rate,included,local_date:date};});return {options,orders,summary:[...groups.values()].sort((a,b)=>b.period.localeCompare(a.period)||a.currency.localeCompare(b.currency)),totals:[...totals.values()]};}
export async function orderReport(request,env,company,site){
 const options=reportOptions(new URL(request.url)),pattern='%'+options.q.replace(/[\\%_]/g,c=>'\\'+c)+'%';
 const result=await env.SITE_DB.prepare(`
  SELECT o.id,order_number,status,payment_status,currency,grand_total,o.created_at,${orderInvoiceColumns}
  FROM m31_shop_orders o ${orderInvoiceJoin}
  WHERE o.company_id=? AND o.site_id=? AND julianday(o.created_at)>=julianday(?) AND julianday(o.created_at)<julianday(?)
  ${options.q?"AND order_number LIKE ? ESCAPE '\\'":''}
  ORDER BY o.created_at DESC,o.id LIMIT 10001
 `).bind(company.id,site.site_id,options.start,options.end,...(options.q?[pattern]:[])).all();
 if(result.results.length>10000)throw new HttpError('More than 10,000 orders. Choose a shorter date range.',422);
 return Response.json(buildOrderReport(result.results,options),{headers:{'Cache-Control':'no-store'}});
}
