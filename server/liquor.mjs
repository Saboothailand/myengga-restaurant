import * as dal from './pos-dal.mjs';
import {body,json,need} from './security.mjs';
import {bangkokToday} from '../dist/reservation-calendar.mjs';
import {liquorCatalog} from '../dist/liquor-catalog.mjs';
export const validDate=v=>typeof v==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const text=(v,n=500)=>{need(typeof v==='string'&&v.length<=n,400,'문자 입력을 확인하세요.');return v.trim()};
const quantity=v=>{need(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e6&&Number.isSafeInteger(Math.round(v*1000))&&Math.abs(v*1000-Math.round(v*1000))<1e-5,400,'수량은 0 이상, 소수 셋째 자리까지 입력하세요.');return Math.round(v*1000)};
const delta=e=>e.stockEffect===false?0:(['sale','use','waste'].includes(e.type)?-1:1)*e.quantityMilli;
const liquorCode=number=>'LQ-'+String(number).padStart(4,'0');
const catalogCodes=new Map(liquorCatalog.map((p,i)=>[p.id,liquorCode(i+1)]));
export async function liquorState(env){
 const [items,entries,sources]=await Promise.all([dal.list(env,'liquor_item'),dal.list(env,'liquor_entry'),dal.list(env,'liquor_source')]);
 const products=new Map(liquorCatalog.map(p=>[p.id,p]));
 for(const p of items)products.set(p.id,p);
 const used=new Set([...catalogCodes.values(),...items.map(p=>p.body.code)]);
 let sequence=liquorCatalog.length+1;
 const coded=[...products.values()].map(p=>{
  let code=catalogCodes.get(p.id)||p.body.code;
  if(!code){
   while(used.has(liquorCode(sequence)))sequence++;
   code=liquorCode(sequence++);
   used.add(code);
  }
  return {...p,body:{...p.body,code}};
 });
 const imported=sources.flatMap(source=>source.body.rows.flatMap(row=>row.values.flatMap((q,i)=>q>0?[{id:source.id+'-'+row.day+'-'+i,revision:source.revision,created_at:source.created_at,body:{itemId:liquorCatalog[i].id,date:String(source.body.year)+'-'+String(source.body.month).padStart(2,'0')+'-'+String(row.day).padStart(2,'0'),type:'sale',quantityMilli:q*1000,unit:'countUnit',stockEffect:false,sourceId:source.id,note:source.body.sourceName,recordedBy:source.body.recordedBy,void:false}}]:[])));
 return {products:coded,entries:[...entries,...imported],sources};
}

function validBalances(entries){const balances=new Map(),initialized=new Set();for(const r of entries.filter(r=>!r.body.void&&r.body.stockEffect!==false).sort((a,b)=>a.body.date.localeCompare(b.body.date)||a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id))){const e=r.body;if(e.type==='opening'){need(!initialized.has(e.itemId),409,'초기 재고는 한 번만 등록하세요.');initialized.add(e.itemId)}else need(initialized.has(e.itemId),409,'해당 주류의 초기 재고를 먼저 등록하세요.');const q=(balances.get(e.itemId)||0)+delta(e);need(q>=0,409,'해당 날짜의 재고보다 많이 사용할 수 없습니다. 입고·사용일을 확인하세요.');balances.set(e.itemId,q)}}
const shiftDate=(date,days)=>new Date(Date.parse(date+'T12:00:00Z')+days*864e5).toISOString().slice(0,10);
export function liquorSalesTrend(state,id,from,to){
 const count=Math.round((Date.parse(to+'T12:00Z')-Date.parse(from+'T12:00Z'))/864e5)+1,previousTo=shiftDate(from,-1),previousFrom=shiftDate(from,-count),entries=state.entries.filter(r=>!r.body.void&&r.body.itemId===id),started=entries.filter(r=>r.body.type==='opening').map(r=>r.body.date).sort()[0];
 const covered=(a,b)=>{for(let d=a;d<=b;d=shiftDate(d,1)){if(started&&started<=d)continue;const source=(state.sources||[]).some(s=>s.body.rows?.some(row=>String(s.body.year)+'-'+String(s.body.month).padStart(2,'0')+'-'+String(row.day).padStart(2,'0')===d&&Number.isInteger(row.values?.[liquorCatalog.findIndex(p=>p.id===id)])));if(!source)return false}return true};
 const sum=(a,b)=>entries.filter(r=>r.body.type==='sale'&&r.body.date>=a&&r.body.date<=b).reduce((n,r)=>n+r.body.quantityMilli,0),currentMilli=sum(from,to),previousMilli=sum(previousFrom,previousTo),comparable=covered(from,to)&&covered(previousFrom,previousTo),differenceMilli=currentMilli-previousMilli;
 return {previousFrom,previousTo,comparable,previousMilli:comparable?previousMilli:null,differenceMilli:comparable?differenceMilli:null,percent:comparable&&previousMilli>0?differenceMilli/previousMilli*100:null,direction:!comparable?'unknown':differenceMilli>0?'up':differenceMilli<0?'down':'flat'};
}
export function liquorReport(state,from,to,itemId='',now=bangkokToday(),filters={}){
 need(validDate(from)&&validDate(to)&&from<=to,400,'조회 기간을 확인하세요.');const category=filters.category||'',q=(filters.q||'').trim().toLowerCase();need(!category||['soju','beer','rice','other'].includes(category),400);const products=state.products.filter(p=>(!itemId||p.id===itemId)&&(!category||p.body.category===category)&&(!q||p.body.code?.toLowerCase().includes(q)||Object.values(p.body.name).some(n=>n.toLowerCase().includes(q)))),valid=state.entries.filter(r=>!r.body.void),dayCount=Math.max(0,Math.round((Date.parse(to+'T00:00Z')-Date.parse(from+'T00:00Z'))/864e5)+1),days=new Map(),months=new Map();
 const rows=products.map(p=>{const all=valid.filter(r=>r.body.itemId===p.id),period=all.filter(r=>r.body.date>=from&&r.body.date<=to),sum=kind=>period.filter(r=>r.body.type===kind).reduce((s,r)=>s+r.body.quantityMilli,0),known=all.some(r=>r.body.type==='opening'&&r.body.date<=now),movements=all.filter(r=>r.body.date<=now),used=all.filter(r=>['sale','use','waste'].includes(r.body.type)&&r.body.date<=now).map(r=>r.body.date).sort();for(const r of period){if(r.body.type!=='sale')continue;const e=r.body;const d=days.get(e.date)||{};d[p.id]=(d[p.id]||0)+e.quantityMilli;days.set(e.date,d);const month=e.date.slice(0,7);months.set(month,(months.get(month)||0)+e.quantityMilli)}return {id:p.id,...p.body,revision:p.revision,trend:liquorSalesTrend(state,p.id,from,to),known,currentMilli:known?movements.reduce((s,r)=>s+delta(r.body),0):null,openingMilli:all.filter(r=>r.body.date<from).reduce((s,r)=>s+delta(r.body),0),closingMilli:all.some(r=>r.body.type==='opening'&&r.body.date<=to)?all.filter(r=>r.body.date<=to).reduce((s,r)=>s+delta(r.body),0):null,receiptMilli:sum('receipt'),saleMilli:sum('sale'),useMilli:sum('use'),wasteMilli:sum('waste'),lastUsed:used.at(-1)||null,averageMilli:dayCount?sum('sale')/dayCount:0}});
 const saleMilli=rows.reduce((s,r)=>s+r.saleMilli,0),ranks=[...rows].sort((a,b)=>b.saleMilli-a.saleMilli||a.id.localeCompare(b.id));let prior=-1,rank=0;for(let i=0;i<ranks.length;i++){if(ranks[i].saleMilli!==prior)rank=i+1;prior=ranks[i].saleMilli;ranks[i].rank=rank;ranks[i].share=saleMilli?ranks[i].saleMilli/saleMilli*100:0}
 const histories=new Map(),running=new Map(),initialized=new Set();for(const r of [...state.entries].sort((a,b)=>a.body.date.localeCompare(b.body.date)||a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id))){const e=r.body,before=initialized.has(e.itemId)?running.get(e.itemId)||0:null;if(!e.void&&e.stockEffect!==false){if(e.type==='opening')initialized.add(e.itemId);running.set(e.itemId,(running.get(e.itemId)||0)+delta(e))}histories.set(r.id,{beforeMilli:before,afterMilli:initialized.has(e.itemId)?running.get(e.itemId)||0:null})}const sort=filters.sort||'name';rows.sort(sort==='sales'?((a,b)=>b.saleMilli-a.saleMilli):sort==='stock'?((a,b)=>(a.currentMilli??Infinity)-(b.currentMilli??Infinity)):sort==='recent'?((a,b)=>(b.lastUsed||'').localeCompare(a.lastUsed||'')):((a,b)=>a.name.ko.localeCompare(b.name.ko)));return {from,to,asOf:now,dayCount,rows,sources:(state.sources||[]).filter(s=>{const month=String(s.body.year)+'-'+String(s.body.month).padStart(2,'0');return month>=from.slice(0,7)&&month<=to.slice(0,7)}).map(s=>({id:s.id,sourceName:s.body.sourceName,year:s.body.year,month:s.body.month,calculatedTotal:s.body.calculatedTotal,statedTotal:s.body.statedTotal,statedSummaryTotal:s.body.statedSummaryTotal,dailyDiscrepancies:s.body.dailyDiscrepancies,sha256:s.body.sha256})),saleMilli,averageMilli:dayCount?saleMilli/dayCount:0,days:[...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,items])=>({date,items,totalMilli:Object.values(items).reduce((a,b)=>a+b,0)})),months:[...months].sort(([a],[b])=>a.localeCompare(b)).map(([month,quantityMilli])=>({month,quantityMilli})),ranks,entries:state.entries.filter(r=>products.some(p=>p.id===r.body.itemId)&&r.body.date>=from&&r.body.date<=to).sort((a,b)=>b.body.date.localeCompare(a.body.date)||b.created_at.localeCompare(a.created_at)).map(r=>({...r,history:histories.get(r.id)}))};
}
const revisionStampSQL="SELECT coalesce(group_concat(id||':'||revision,','),'') FROM (SELECT id,revision FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND deleted_at IS NULL ORDER BY id)";
async function stamp(env,kind='liquor_entry'){
 return (await env.DB.prepare('SELECT ('+revisionStampSQL+') AS stamp').bind(dal.company(env),dal.site,kind).first()).stamp;
}
async function guarded(env,actor,initial,fn,kind='liquor_entry'){
 const statements=[],fake={...env,DB:{prepare:s=>env.DB.prepare(s),batch:async s=>statements.push(...s)}},result=await fn(fake),id=crypto.randomUUID();
 const guard=env.DB.prepare("INSERT INTO gmp_record_revisions(company_id,app,record_type,record_id,revision,actor_id,recorded_at,reason,after_json) SELECT ?,'myengga-pos','liquor_guard',?,CASE WHEN ?=("+revisionStampSQL+") THEN 1 ELSE NULL END,?,?,?,?")
  .bind(dal.company(env),id,initial,dal.company(env),dal.site,kind,actor,new Date().toISOString(),'주류 동시 변경 확인','{}');
 try{await env.DB.batch([guard,...statements])}
 catch{need(false,409,kind==='liquor_item'?'주류 목록이 변경되었습니다. 다시 조회한 뒤 저장하세요.':'주류 재고가 변경되었습니다. 다시 조회한 뒤 저장하세요.')}
 return result;
}
export async function liquorAPI(req,env,who){const u=new URL(req.url);if(u.pathname!=='/api/admin/liquor')return null;need(who?.user_id,401);if(req.method==='GET'){const state=await liquorState(env),from=u.searchParams.get('from')||bangkokToday(),to=u.searchParams.get('to')||from;return json({...liquorReport(state,from,to,u.searchParams.get('item')||'',bangkokToday(),{category:u.searchParams.get('category')||'',q:u.searchParams.get('q')||'',sort:u.searchParams.get('sort')||'name'}),products:state.products})}need(req.method==='POST',405);const b=await body(req,20000),actor=who.user_id;
 if(b.action==='import-source'){need(Number.isInteger(b.year)&&b.year>=2000&&b.year<=2099&&Number.isInteger(b.month)&&b.month>=1&&b.month<=12&&Array.isArray(b.rows),400);const days=new Date(Date.UTC(b.year,b.month,0)).getUTCDate();need(b.rows.length===days,400,'모든 날짜가 필요합니다.');for(let i=0;i<days;i++)need(b.rows[i].day===i+1&&Array.isArray(b.rows[i].values)&&b.rows[i].values.length===liquorCatalog.length&&b.rows[i].values.every(q=>Number.isInteger(q)&&q>=0&&q<=1e6)&&Number.isInteger(b.rows[i].statedTotal),400,'원본 행을 확인하세요.');need(/^[a-f0-9]{64}$/.test(b.sha256||''),400);const id='liquor-source-'+b.year+'-'+String(b.month).padStart(2,'0'),old=await dal.get(env,id,'liquor_source');if(old){need(old.body.sha256===b.sha256,409,'이미 다른 원본이 등록된 월입니다.');return json(old)}const calculatedTotal=b.rows.reduce((s,r)=>s+r.values.reduce((a,v)=>a+v,0),0),dailyDiscrepancies=b.rows.filter(r=>r.statedTotal!==r.values.reduce((a,v)=>a+v,0)).map(r=>({day:r.day,stated:r.statedTotal,calculated:r.values.reduce((a,v)=>a+v,0)}));const data={year:b.year,month:b.month,rows:b.rows,sourceName:text(b.sourceName||'',240),sha256:b.sha256,statedTotal:b.statedTotal,statedSummaryTotal:b.statedSummaryTotal,calculatedTotal,dailyDiscrepancies,recordedBy:actor,stockEffect:false};return json(await dal.saveLocal(env,actor,'liquor_source',id,data,null,'승인된 주류 판매 원본 등록 · 재고 수량 추정 없음'))}
 if(b.action==='item'){
  const id=b.id||'liquor-'+crypto.randomUUID();
  need(/^liquor-[a-z0-9-]{1,60}$/.test(id),400);
  const initial=await stamp(env,'liquor_item'),old=await dal.get(env,id,'liquor_item');
  need((old?.revision||0)===(b.revision||0),409,'주류 정보가 변경되었습니다.');
  const name={ko:text(b.name?.ko||'',120),en:text(b.name?.en||'',120),th:text(b.name?.th||'',120)};
  need(name.ko&&['soju','beer','rice','other'].includes(b.category)&&['bottle','can'].includes(b.unit)&&typeof b.active==='boolean',400,'주류명·분류·단위를 확인하세요.');
  quantity(b.minimum);
  const state=await liquorState(env),previous=state.products.find(p=>p.id===id);
  need(!previous||previous.body.unit===b.unit||!state.entries.some(r=>r.body.itemId===id),409,'사용 이력이 있는 주류의 단위는 바꿀 수 없습니다.');
  let code=previous?.body.code;
  if(!code){
   const next=1+state.products.reduce((max,p)=>Math.max(max,Number(p.body.code.slice(3))),0);
   need(next<=9999,409,'주류 코드 번호를 모두 사용했습니다.');
   code=liquorCode(next);
  }
  const data={name,code,category:b.category,unit:b.unit,minimum:b.minimum,active:b.active};
  return json(await guarded(env,actor,initial,fake=>dal.saveLocal(fake,actor,'liquor_item',id,data,old,'주류 추가·수정'),'liquor_item'));
 }
 const initial=await stamp(env),state=await liquorState(env);
 if(b.action==='entry'){need(typeof b.requestId==='string'&&/^[a-f0-9-]{36}$/.test(b.requestId),400);need(validDate(b.date)&&b.date<=bangkokToday(),400,'실제 입고·사용일을 입력하세요. 미래 날짜는 입력할 수 없습니다.');const product=state.products.find(p=>p.id===b.itemId);need(product?.body.active,400,'사용 중인 주류를 선택하세요.');need(['opening','receipt','sale','use','waste'].includes(b.type),400);const quantityMilli=quantity(b.quantity);need(b.type==='opening'||quantityMilli>0,400,'수량은 0보다 커야 합니다.');const data={itemId:b.itemId,date:b.date,type:b.type,quantityMilli,unit:product.body.unit,note:text(b.note||''),recordedBy:actor,void:false},id='liquor-entry-'+b.requestId,old=await dal.get(env,id,'liquor_entry');if(old){need(JSON.stringify(old.body)===JSON.stringify(data),409,'이미 사용한 접수 번호입니다.');return json(old)}validBalances([...state.entries,{id,created_at:new Date().toISOString(),body:data}]);return json(await guarded(env,actor,initial,fake=>dal.saveLocal(fake,actor,'liquor_entry',id,data,null,'주류 '+b.type+' 등록')))}
 if(b.action==='void'){const old=await dal.get(env,b.id,'liquor_entry');need(old&&!old.body.void&&old.revision===b.revision,409,'이미 취소했거나 변경된 기록입니다.');const reason=text(b.reason||'');need(reason,400,'취소 사유를 입력하세요.');const data={...old.body,void:true,voidReason:reason,voidBy:actor,voidAt:new Date().toISOString()};validBalances(state.entries.map(r=>r.id===old.id?{...r,body:data}:r));return json(await guarded(env,actor,initial,fake=>dal.saveLocal(fake,actor,'liquor_entry',old.id,data,old,'주류 기록 취소: '+reason)))}
 need(false,400,'주류 작업을 선택하세요.');
}
