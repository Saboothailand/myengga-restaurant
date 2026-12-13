import {fiscalOrders,fiscalConfig,fiscalReporting} from './fiscal.mjs';
import {commissionEstimate} from '../dist/delivery-core.mjs';
import {defaultFinancePolicy,financeAmounts,payable} from '../dist/finance-math.mjs';
import {need,json,body} from './security.mjs';
import * as dal from './pos-dal.mjs';
import {bangkokToday} from '../dist/reservation-calendar.mjs';
export {financeAmounts,payable};
export async function financePolicy(env){return (await dal.get(env,'finance-policy','policy'))?.body||defaultFinancePolicy()}
export function validateFinancePolicy(p){need(p&&['included','excluded'].includes(p.vatMode)&&typeof p.serviceEnabled==='boolean'&&[p.vatRate,p.serviceRate].every(v=>Number.isFinite(v)&&v>=0&&v<=100&&Math.abs(v*100-Math.round(v*100))<1e-6),400,'세금 설정을 확인해 주세요.');return {vatMode:p.vatMode,vatRate:p.vatRate,serviceEnabled:p.serviceEnabled,serviceRate:p.serviceRate}}
export const paymentDateSQL=(alias='')=>`substr(datetime(json_extract(${alias}body,'$.payment.at'),'+7 hours'),1,10)`;
export function orderLockSQL(env,before,after){
 const changed=JSON.stringify(before?.payment)!==JSON.stringify(after.payment)||before?.paymentStatus!==after.paymentStatus||before?.paymentStatus==='confirmed'&&(before?.totalMinor!==after.totalMinor||JSON.stringify(before?.finance)!==JSON.stringify(after.finance)||before?.status!==after.status);
 if(!changed)return '';
 const dates=[before?.payment?.at,after.payment?.at].filter(Boolean).map(t=>bangkokToday(new Date(t)));if(!dates.length)return '';
 return ` AND NOT EXISTS (SELECT 1 FROM pos_records day WHERE day.company_id='${dal.company(env).replaceAll("'","''")}' AND day.site_id='myengga' AND day.kind='cash_day' AND day.deleted_at IS NULL AND json_extract(day.body,'$.status')='closed' AND json_extract(day.body,'$.date') IN (${[...new Set(dates)].map(d=>"'"+d+"'").join(',')}))`;
}
export async function assertPaymentOpen(env,order,date=bangkokToday()){
 for(const day of new Set([date,...(order?.payment?.at?[bangkokToday(new Date(order.payment.at))]:[])])){need((await dal.get(env,'cash-day-'+day,'cash_day'))?.body.status!=='closed',409,'마감된 날짜의 결제 기록은 수정할 수 없습니다.');}
}
const dailySQL=`SELECT coalesce(group_concat(id||':'||revision,','),'') AS stamp FROM (SELECT id,revision FROM pos_records WHERE company_id=? AND site_id=? AND kind='order' AND deleted_at IS NULL AND json_extract(body,'$.paymentStatus')='confirmed' AND ${paymentDateSQL()}=? ORDER BY id)`;
const fiscalDailySQL=`SELECT (${dailySQL})||'|'||coalesce((SELECT group_concat(id,',') FROM (SELECT id FROM pos_fiscal_documents WHERE company_id=? AND site_id=? AND day=? ORDER BY id)),'') AS stamp`;
export async function dailyReport(env,date){
 const rows=(await fiscalOrders(env,await dal.list(env,'order'))).filter(r=>r.body.paymentStatus==='confirmed'&&r.body.status!=='cancelled'&&r.body.payment?.at&&bangkokToday(new Date(r.body.payment.at))===date),methods={},channels={};let supplyMinor=0,serviceMinor=0,vatMinor=0,paidMinor=0,unclassifiedMinor=0,discountMinor=0,freeMinor=0,cancelledMinor=0;
 for(const {body:o}of rows){discountMinor+=o.finance?.discountMinor||0;freeMinor+=(o.finance?.appliedDiscounts||o.discounts||[]).filter(d=>d.type==='free').reduce((n,d)=>n+d.amountMinor,0);const amount=o.payment.amountMinor??payable(o),method=o.payment.method||'other';for(const leg of o.fiscalLegs||[{method,amountMinor:amount}])methods[leg.method]=(methods[leg.method]||0)+leg.amountMinor;paidMinor+=amount;if(o.finance){supplyMinor+=o.finance.supplyMinor;serviceMinor+=o.finance.serviceMinor;vatMinor+=o.finance.vatMinor}else unclassifiedMinor+=amount;const channel=o.channel?.id||'store';channels[channel]??={name:o.channel?.name||'',orders:0,totalMinor:0,feeMinor:0,depositMinor:0,unconfigured:0};const fee=o.fiscalCommission||commissionEstimate(amount,o.channel||{gpRate:0,feeVat:false});if(fee.feeMinor===null)channels[channel].unconfigured++;else{channels[channel].feeMinor+=fee.feeMinor+fee.feeVatMinor;channels[channel].depositMinor+=fee.depositMinor;}channels[channel].orders++;channels[channel].totalMinor+=amount}
 const fiscal=await fiscalReporting(env),closeSQL=fiscal?fiscalDailySQL:dailySQL;const stamp=(await env.DB.prepare(closeSQL).bind(dal.company(env),dal.site,date,...(fiscal?[dal.company(env),dal.site,date]:[])).first()).stamp;
 cancelledMinor=(await dal.orders(env,date,date)).filter(r=>r.body.status==='cancelled').reduce((n,r)=>n+payable(r.body),0);
 for(const [id,ch]of Object.entries(channels))ch.orders=new Set(rows.filter(r=>(r.body.channel?.id||'store')===id&&r.body.payment.amountMinor>=0).map(r=>r.body.fiscalSourceOrderId||r.id)).size;
 return {date,discountMinor,freeMinor,cancelledMinor,orders:new Set(rows.filter(r=>r.body.payment.amountMinor>=0).map(r=>r.body.fiscalSourceOrderId||r.id)).size,paidMinor,supplyMinor,serviceMinor,vatMinor,unclassifiedMinor,methods,channels,refundMinor:rows.filter(r=>r.body.fiscalDocument&&r.body.payment.amountMinor<0).reduce((n,r)=>n-r.body.payment.amountMinor,0),range:rows.filter(r=>r.body.fiscalDocument&&r.body.payment.amountMinor>=0).map(r=>r.body.number).sort().filter((x,i,a)=>i===0||i===a.length-1),stamp};
}
export async function financeAPI(req,env,who){
 const u=new URL(req.url),p=u.pathname.replace('/api/admin/pos/','/api/pos/');
 if(p==='/api/pos/finance-settings'){
  need(who.admin||who.role==='manager',403);const old=await dal.get(env,'finance-policy','policy');if(req.method==='GET')return json({revision:old?.revision||0,body:old?.body||defaultFinancePolicy()});const b=await body(req,2048);need(b.revision===(old?.revision||0),409);return json(await dal.saveLocal(env,who.id||who.user_id,'policy','finance-policy',validateFinancePolicy(b.body),old,'VAT·서비스차지 설정 변경 · 이후 주문부터 적용'));
 }
 if(p!=='/api/pos/daily-close')return null;
 need(['cashier','manager'].includes(who.role)||who.admin,403);const b=req.method==='POST'?await body(req,4096):null,date=b?.date||u.searchParams.get('date')||bangkokToday();need(/^20\d{2}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date+'T12:00:00Z'))&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date,400);
 const fiscal=await fiscalReporting(env),closeSQL=fiscal?fiscalDailySQL:dailySQL;need(!(await fiscalConfig(env)).enabled||env.FISCAL_INTERNAL||b?.action==='open'||!b,409,'fiscal_close_required');
 const id='cash-day-'+date,old=await dal.get(env,id,'cash_day'),report=await dailyReport(env,date);if(req.method==='GET')return json({record:old,report,canManage:who.admin||who.role==='manager'});if(old?.body.fiscalZId&&['reopen','close'].includes(b.action))need(env.FISCAL_INTERNAL,409,'fiscal_close_required');need(date<=bangkokToday(),400,'미래 날짜를 마감할 수 없습니다.');need(b.revision===(old?.revision||0),409,'마감 내용이 변경되었습니다.');let data;
 if(b.action==='open'){need(!old||old.body.status==='open',409);need(Number.isSafeInteger(b.openingMinor)&&b.openingMinor>=0&&b.openingMinor<=1e11,400);data={...old?.body,date,status:'open',openingMinor:b.openingMinor,openedBy:old?.body.openedBy||who,openedAt:old?.body.openedAt||new Date().toISOString()};}
 else if(b.action==='close'){
  need(old?.body.status==='open',409,'시작 현금을 먼저 등록하세요.');need(Number.isSafeInteger(b.actualMinor)&&b.actualMinor>=0&&b.actualMinor<=1e11,400);need(b.stamp===report.stamp,409,'매출이 변경되었습니다. 다시 확인하세요.');const expectedMinor=old.body.openingMinor+(report.methods.cash||0),differenceMinor=b.actualMinor-expectedMinor;need(!differenceMinor||typeof b.reason==='string'&&b.reason.trim().length>=2,400,'차액 사유를 입력해 주세요.');data={...old.body,status:'closed',actualMinor:b.actualMinor,expectedMinor,differenceMinor,reason:String(b.reason||'').slice(0,500),closedBy:{id:who.id,code:who.code,name:who.name},closedAt:new Date().toISOString(),report};
 }else{need(b.action==='reopen'&&(who.admin||who.role==='manager'),403);need(old?.body.status==='closed'&&typeof b.reason==='string'&&b.reason.trim().length>=2&&b.reason.length<=500,400);data={...old.body,status:'open',reopenedBy:{id:who.id,code:who.code,name:who.name},reopenedAt:new Date().toISOString(),reopenReason:b.reason.trim()}}
 if(env.FISCAL_Z_ID&&b.action==='close')data.fiscalZId=env.FISCAL_Z_ID;
 // Closure and its sales fingerprint are checked in the same SQLite transaction.
 if(b.action==='close'){
  const captured=[];await dal.saveLocal({...env,DB:{prepare:sql=>env.DB.prepare(sql),batch:async s=>{captured.push(...s)}}},who.id,'cash_day',id,data,old,'하루 마감 확정');
  // A guard statement fails via NOT NULL revision if the payment set changed.
  const guard=env.DB.prepare(`INSERT INTO gmp_record_revisions(company_id,app,record_type,record_id,revision,actor_id,recorded_at,reason,after_json) SELECT ?, 'myengga-pos','cash_day_guard',?, CASE WHEN ?=(${closeSQL}) THEN 1 ELSE NULL END,?,?,?,?`).bind(dal.company(env),crypto.randomUUID(),report.stamp,dal.company(env),dal.site,date,...(fiscal?[dal.company(env),dal.site,date]:[]),who.id,new Date().toISOString(),'마감 매출 확인','{}');
  try{await env.DB.batch([guard,...captured])}catch{need(false,409,'매출이 변경되었습니다. 다시 확인하세요.')}return json({ok:true});
 }
 return json(await dal.saveLocal(env,who.id,'cash_day',id,data,old,b.action==='reopen'?b.reason:'시작 현금 등록'));
}
