import {company,site} from './pos-dal.mjs';
import {need} from './security.mjs';
const types=['receipt','invoice','credit'],states=['issued','invoiced','partially_refunded','refunded','voided'];
const validDate=s=>/^20\d{2}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
// Read immutable snapshots only. Invoice and receipt amounts remain separate document groups.
export async function fiscalDocumentBoard(env,params){
 const type=params.get('type')||'',category=params.get('category')||'',status=params.get('status')||'',from=params.get('from')||'',to=params.get('to')||'',q=(params.get('q')||'').trim(),pageText=params.get('page')||'1';
 need(!category||['receipts','tax-invoices'].includes(category),400,'document_filter');
 need(!type||types.includes(type),400,'document_filter');need(!status||states.includes(status),400,'document_filter');need((!from||validDate(from))&&(!to||validDate(to))&&(!from||!to||from<=to),400,'document_dates');need(q.length<=120&&!/[\u0000-\u001f]/.test(q)&&/^[1-9]\d{0,6}$/.test(pageText),400,'document_filter');
 const scope=[company(env),site],where=[],values=[];
 if(category){where.push('category=?');values.push(category)}if(type){where.push('type=?');values.push(type)}if(status){where.push('status=?');values.push(status)}if(from){where.push('day>=?');values.push(from)}if(to){where.push('day<=?');values.push(to)}
 if(q){const like='%'+q.replace(/[\\%_]/g,'\\$&')+'%';where.push("(number LIKE ? ESCAPE '\\' OR orderNumber LIKE ? ESCAPE '\\' OR buyerName LIKE ? ESCAPE '\\' OR buyerTaxId LIKE ? ESCAPE '\\')");values.push(like,like,like,like)}
 const cte=`WITH scoped AS (SELECT * FROM pos_fiscal_documents WHERE company_id=? AND site_id=?),
 refunds AS (SELECT parent_id,SUM(json_extract(body,'$.totals.payableMinor')) refunded,MAX(CASE WHEN json_extract(body,'$.operation')='void' THEN 1 ELSE 0 END) voided FROM scoped WHERE type='credit' GROUP BY parent_id),
 invoices AS (SELECT parent_id,id invoiceId,number invoiceNumber,json_extract(body,'$.buyer.name') buyerName,json_extract(body,'$.buyer.taxId') buyerTaxId FROM scoped WHERE type='invoice'),
 documents AS (SELECT d.id,d.number,d.type,d.day,json_extract(d.body,'$.at') issuedAt,json_extract(d.body,'$.orderNumber') orderNumber,d.parent_id parentId,
 COALESCE(json_extract(d.body,'$.buyer.name'),i.buyerName,'') buyerName,COALESCE(json_extract(d.body,'$.buyer.taxId'),i.buyerTaxId,'') buyerTaxId,
 json_extract(d.body,'$.totals.supplyMinor') supplyMinor,json_extract(d.body,'$.totals.vatMinor') vatMinor,json_extract(d.body,'$.totals.payableMinor') totalMinor,
 CASE WHEN d.type='invoice' AND EXISTS(SELECT 1 FROM pos_fiscal_events e WHERE e.company_id=d.company_id AND e.site_id=d.site_id AND e.document_id=d.id AND e.action='invoice_void') THEN 'voided' WHEN d.type='credit' THEN 'issued' WHEN r.voided=1 THEN 'voided' WHEN r.refunded>=COALESCE(json_extract(p.body,'$.totals.payableMinor'),json_extract(d.body,'$.totals.payableMinor')) THEN 'refunded' WHEN r.refunded>0 THEN 'partially_refunded' WHEN d.type='receipt' AND i.invoiceNumber IS NOT NULL THEN 'invoiced' ELSE 'issued' END status,
 COALESCE(r.refunded,0) refundedMinor,COALESCE(i.invoiceNumber,'') invoiceNumber,i.invoiceId,p.number parentNumber,p.type parentType,
 json_extract(d.body,'$.seller.vatRegistered') vatRegistered,json_extract(d.body,'$.operation') operation,
 CASE WHEN (d.type='receipt' AND d.number NOT LIKE 'TI-%') OR (d.type='credit' AND p.type='receipt') THEN 'receipts'
      WHEN (d.type='invoice' AND d.number LIKE 'TI-%') OR (d.type='credit' AND p.type='invoice' AND p.number LIKE 'TI-%') THEN 'tax-invoices' END category
 FROM scoped d LEFT JOIN scoped p ON p.id=d.parent_id LEFT JOIN refunds r ON r.parent_id=CASE WHEN d.type='receipt' THEN d.id ELSE d.parent_id END LEFT JOIN invoices i ON i.parent_id=CASE WHEN d.type='receipt' THEN d.id ELSE d.parent_id END WHERE d.type IN('receipt','invoice','credit')),
 filtered AS (SELECT * FROM documents ${where.length?'WHERE '+where.join(' AND '):''}) `;
 const groups=(await env.DB.prepare(cte+'SELECT type,COUNT(*) count,COALESCE(SUM(supplyMinor),0) supplyMinor,COALESCE(SUM(vatMinor),0) vatMinor,COALESCE(SUM(totalMinor),0) totalMinor FROM filtered GROUP BY type').bind(...scope,...values).all()).results||[];
 const total=groups.reduce((n,g)=>n+g.count,0),pageSize=20,pages=Math.max(1,Math.ceil(total/pageSize)),page=Math.min(Number(pageText),pages);
 const rows=(await env.DB.prepare(cte+'SELECT * FROM filtered ORDER BY day DESC,issuedAt DESC,number DESC,id DESC LIMIT ? OFFSET ?').bind(...scope,...values,pageSize,(page-1)*pageSize).all()).results||[];
 return {rows,total,page,pageSize,pages,timezone:'Asia/Bangkok',summary:Object.fromEntries(types.map(type=>[type,groups.find(g=>g.type===type)||{type,count:0,supplyMinor:0,vatMinor:0,totalMinor:0}]))};
}
