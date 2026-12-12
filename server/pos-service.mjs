import {kitchenDelta,applyBrowserPrintAction} from '../dist/kitchen-print-state.mjs';
import qrCode from 'qrcode-generator';
import * as dal from './pos-dal.mjs';
import {hex,need} from './security.mjs';
import {equal} from './vendor/gmp/accounts-security.mjs';

const sessionId=tableId=>'guest-table-'+tableId;
const sessionDuration=3*60*60*1000;
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const isOpen=entry=>!!entry?.body.open&&entry.body.expires>Date.now();
async function isCurrentSession(env,entry){
 if(!isOpen(entry))return false;
 const {tableId,openedAt}=entry.body;
 const closed=await env.DB.prepare(`
  SELECT 1 AS found FROM pos_records
  WHERE company_id=? AND site_id=? AND kind='order' AND deleted_at IS NULL
    AND json_extract(body,'$.tableId')=? AND json_extract(body,'$.serviceClosedAt')>=?
  LIMIT 1
 `).bind(dal.company(env),dal.site,tableId,openedAt).first();
 return !closed;
}

const encoder=new TextEncoder();

async function signature(env,tableId,nonce){
 need(env.ACCOUNTS_SESSION_WRAP_KEY,503,'Table ordering is unavailable.');
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.ACCOUNTS_SESSION_WRAP_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(['guest-table-v1',dal.company(env),dal.site,tableId,nonce].join('|')))));
}

export async function guestTable(req,env){
 const token=req.headers.get('X-Myengga-Guest')||'';
 const [tableId,nonce,mac,extra]=token.split('.');
 need(!extra&&token.length===138&&uuid(tableId)&&uuid(nonce)&&/^[a-f0-9]{64}$/.test(mac),401,'Scan an active table QR code to order.');
 need(equal(mac,await signature(env,tableId,nonce)),401,'Scan an active table QR code to order.');
 const [session,table]=await Promise.all([dal.get(env,sessionId(tableId),'guest_session'),dal.get(env,tableId,'table')]);
 need(table?.body.active&&session?.body.nonce===nonce&&await isCurrentSession(env,session),401,'This table session has ended. Ask the cashier for a new QR code.');
 return {table,serviceEmployee:session.body.serviceEmployee||null,who:{id:'guest-'+nonce,code:'guest',name:'Table guest',role:'guest'}};
}

export async function guestSessions(env){
 const {results=[]}=await env.DB.prepare(`
  SELECT s.body FROM pos_records s
  WHERE s.company_id=? AND s.site_id=? AND s.kind='guest_session' AND s.deleted_at IS NULL
    AND json_extract(s.body,'$.open')=1 AND json_extract(s.body,'$.expires')>?
    AND NOT EXISTS (
      SELECT 1 FROM pos_records o
      WHERE o.company_id=s.company_id AND o.site_id=s.site_id AND o.kind='order' AND o.deleted_at IS NULL
        AND json_extract(o.body,'$.tableId')=json_extract(s.body,'$.tableId')
        AND json_extract(o.body,'$.serviceClosedAt')>=json_extract(s.body,'$.openedAt')
    )
 `).bind(dal.company(env),dal.site,Date.now()).all();
 return Object.fromEntries(results.map(row=>{const {tableId,expires,openedAt,serviceEmployee}=JSON.parse(row.body);return [tableId,{expires,openedAt,serviceEmployee:serviceEmployee||null}];}));
}

export async function setGuestSession(env,origin,actor,{tableId,action},serviceEmployee=null){
 need(uuid(tableId)&&['open','close','show'].includes(action),400,'Choose a table and an action.');
 const [table,old]=await Promise.all([dal.get(env,tableId,'table'),dal.get(env,sessionId(tableId),'guest_session')]);
 need(table?.body.active,404,'This table is unavailable.');
 if(action==='close'){
  if(old?.body.open)await dal.save(env,actor,'guest_session',sessionId(tableId),{...old.body,open:false},old,'Close table QR session');
  return {open:false};
 }
 let session=old;
 if(!await isCurrentSession(env,session)){
  need(action==='open',409,'Open a table QR session first.');
  session=await dal.save(env,actor,'guest_session',sessionId(tableId),{tableId,serviceEmployee,nonce:crypto.randomUUID(),open:true,openedAt:new Date().toISOString(),expires:Date.now()+sessionDuration},old,'Open table QR session');
 }
 if(!session.body.serviceEmployee&&serviceEmployee)session=await dal.save(env,actor,'guest_session',session.id,{...session.body,serviceEmployee},session,'Assign table service employee');
 const {nonce,expires}=session.body;
 const url=new URL('/table-order',env.PUBLIC_ORIGIN||origin);
 url.hash=[tableId,nonce,await signature(env,tableId,nonce)].join('.');
 const qr=qrCode(0,'M');
 qr.addData(url.href);
 qr.make();
 return {open:true,expires,openedAt:session.body.openedAt,printedAt:new Date().toISOString(),table:{id:table.id,floor:table.body.floor,number:table.body.number},serviceEmployee:session.body.serviceEmployee||null,url:url.href,svg:qr.createSvgTag(4,16)};
}

const kitchenLine=({id,menuId,productId,name,variant,variantNames,quantity,note,requestOptions,allergy})=>({id,menuId,productId,name,variant,variantNames,quantity,note,requestOptions,allergy});
export function preserveKitchenBaseline(order){
 if(order.status==='confirmed'&&!order.kitchenSent)order.kitchenSent=order.lines.map(kitchenLine);
}
const kitchenAction=action=>({confirm:'Order',correct:'Correction',cancel:'Cancellation'})[action];

export function queueKitchen(order,previous,action,at,employee=order.employee){
 if(!kitchenAction(action))return;
 if(action==='correct'&&order.status!=='confirmed'&&!previous.kitchenSent?.length)return;
 const sent=previous.kitchenSent||[];
 if(action!=='confirm'&&!sent.length)return;
 const next=action==='cancel'?[]:order.lines.map(kitchenLine);
 const lines=kitchenDelta(sent,next);
 const requestsChanged=action==='correct'&&(order.orderNote!==previous.orderNote||order.orderAllergy!==previous.orderAllergy);if(!lines.length&&!requestsChanged)return;
 order.kitchenSent=next;
 const tickets=order.kitchenTickets??=[];
 tickets.push({id:crypto.randomUUID(),kind:action==='confirm'&&sent.length?'Additional order':kitchenAction(action),status:'queued',at,lines,orderNote:order.orderNote||'',orderAllergy:order.orderAllergy||'',...(employee?{employee:{id:employee.id,code:employee.code||'',name:employee.name||''}}:{})});
}

export function kitchenOrder(order){
 const {number,table,date,time,kitchenTickets,employee}=order;
 return kitchenTickets?.map(ticket=>({...ticket,...(order.delivery?{channel:order.channel,delivery:order.delivery}:{}),number,table,employee:ticket.employee||employee,orderedAt:[date,time].filter(Boolean).join(' ')}))||[];
}

export async function listKitchen(env){
 const {results=[]}=await env.DB.prepare(`
  SELECT id, body FROM pos_records WHERE company_id=? AND site_id=? AND kind='order'
    AND deleted_at IS NULL AND json_type(body,'$.kitchenTickets')='array'
    AND (updated_at>=? OR EXISTS (
      SELECT 1 FROM json_each(body,'$.kitchenTickets') WHERE json_extract(value,'$.status')!='printed' OR json_extract(value,'$.printState') IN ('queued','printing','failed','unknown')
    )) ORDER BY updated_at DESC
 `).bind(dal.company(env),dal.site,new Date(Date.now()-2*86400000).toISOString()).all();
 return results.flatMap(({id,body})=>kitchenOrder(JSON.parse(body)).map(ticket=>({...ticket,orderId:id}))).sort((a,b)=>a.at.localeCompare(b.at));
}

export const printBridgeEnabled=env=>typeof env.KITCHEN_PRINT_DEVICE_KEY==='string'&&env.KITCHEN_PRINT_DEVICE_KEY.length>=32;

export async function advanceKitchen(env,who,{orderId,ticketId,action,result,jobId},bridge=false){
 const actions=bridge?['claim-print','print-result']:['receive','print','queue-print','release-print','reprint'];
 need(typeof orderId==='string'&&orderId.length<=80&&uuid(ticketId)&&actions.includes(action),400,'Choose an order ticket and an action.');
 const old=await dal.get(env,orderId,'order');
 const order=old&&structuredClone(old.body);
 const ticket=order?.kitchenTickets?.find(item=>item.id===ticketId);
 need(ticket,404,'Kitchen ticket not found.');
 if(action==='reprint'){
  need(ticket.status==='printed'&&!['queued','printing'].includes(ticket.printState),409,'인쇄 중인 작업을 먼저 확인하세요.');
  ticket.reprintCount=(ticket.reprintCount||0)+1;
  const event={action:'kitchen_reprint',ticketId,at:new Date().toISOString(),by:who.id,changes:[]};order.lastAction=event;order.events=[...(order.events||[]),event];
  await dal.save(env,who.id,'order',orderId,order,old,'Kitchen manual reprint request');return {status:ticket.status,reprintCount:ticket.reprintCount};
 }
 if(action!=='claim-print'&&(ticket.status==='printed'||(action==='receive'&&ticket.status==='received')))return {status:ticket.status};
 const at=new Date().toISOString(),actor={id:who.id,code:who.code,name:who.name,role:who.role};
 if(action==='receive'){
  if(ticket.status==='queued'&&ticket.printState==='queued')delete ticket.printState;
  ticket.status='received';ticket.receivedAt=at;ticket.receivedBy=actor.name;
 }else{
  need(ticket.status==='received'||(['queue-print','release-print'].includes(action)&&ticket.status==='queued'),409,'Receive the ticket before printing.');
  if(action==='queue-print'){
   need(printBridgeEnabled(env),503,'The M31 printer is not connected.');
   if(ticket.printState==='queued'&&ticket.status==='received')return {status:ticket.status};
   need(!ticket.printState||(ticket.status==='queued'&&ticket.printState==='queued'),409,'Check the previous print result and use manual printing if needed.');
   if(ticket.status==='queued'){
    ticket.status='received';ticket.receivedAt=at;ticket.receivedBy=actor.name;
   }
   ticket.printState='queued';
  }else if(action==='claim-print'){
   need(uuid(jobId)&&ticket.printState==='queued',409,'This print job has already been taken.');
   ticket.printState='printing';
   ticket.printJobId=jobId;
   ticket.printStartedAt=at;
  }else if(action==='release-print'){
   need(['queued','printing'].includes(ticket.printState),409,'This print job is not waiting.');
   need(ticket.printState==='queued'||Date.now()-Date.parse(ticket.printStartedAt)>=120000,409,'Wait two minutes before releasing an unconfirmed print job.');
   ticket.printState='unknown';
  }else if(action==='print-result'){
   need(['printed','failed','unknown'].includes(result),400,'Choose a valid print result.');
   if(ticket.printState===result)return {status:ticket.status};
   need(ticket.printJobId===jobId&&ticket.printState==='printing',409,'This print job is no longer active.');
   ticket.printState=result;
  }else{
   need(!['queued','printing'].includes(ticket.printState),409,'The M31 printer is already processing this ticket.');
  }
  if(action==='print'||(bridge&&result==='printed')){
   ticket.status='printed';ticket.printedAt=at;ticket.printedBy=actor.name;
  }
 }
 const event={action:'kitchen_'+action,ticketId,at,requestedBy:{employee:actor},changes:[],...(action==='print-result'?{result}:{})};
 order.lastAction={...event,by:actor.id};
 order.events=[...(order.events||[]),event];
 await dal.save(env,actor.id,'order',orderId,order,old,'Kitchen ticket '+action);
 return {status:ticket.status};
}

export async function browserKitchenAction(env,who,input){
 const {orderId,ticketId}=input;
 need(typeof orderId==='string'&&orderId.length<=80&&uuid(ticketId),400,'주문서 번호를 확인하세요.');
 const old=await dal.get(env,orderId,'order');need(old,404,'주문을 찾을 수 없습니다.');
 const order=structuredClone(old.body),index=order.kitchenTickets?.findIndex(t=>t.id===ticketId);need(index>=0,404,'티켓을 찾을 수 없습니다.');
 const at=new Date().toISOString();
 let ticket;try{ticket=applyBrowserPrintAction(order.kitchenTickets[index],{...input,owner:who.id,at})}catch(error){if(error.status===409)need(false,409,error.message);throw error}
 if(input.action==='browser-claim'){ticket.receivedAt??=at;ticket.receivedBy??=who.name}
 if(input.action==='browser-result'&&input.result==='printed')ticket.printedBy=who.name;
 order.kitchenTickets[index]=ticket;
 const event={action:'kitchen_'+input.action,ticketId,at,by:who.id,result:input.result||null,jobId:input.jobId,clientId:input.clientId,fontVerified:input.fontVerified===true,changes:[]};
 order.lastAction=event;order.events=[...(order.events||[]),event];
 await dal.save(env,who.id,'order',orderId,order,old,'Kitchen browser '+input.action);
 return {...kitchenOrder(order).find(t=>t.id===ticketId),orderId};
}
export async function kitchenSettings(env){
 const record=await dal.get(env,'kitchen-settings','policy');
 return {revision:record?.revision||0,kitchen_ticket_trigger:record?.body.kitchen_ticket_trigger==='submit'?'submit':'confirm'};
}
