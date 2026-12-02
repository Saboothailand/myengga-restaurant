import {body,json,need,hex,digest} from './security.mjs';
import {equal} from './vendor/gmp/accounts-security.mjs';
import {get,company,site} from './pos-dal.mjs';
import {advanceKitchen,kitchenOrder,listKitchen,printBridgeEnabled} from './pos-service.mjs';

const encoder=new TextEncoder();
const printer={id:'m31-kitchen-printer',code:'printer',name:'M31 Print',role:'printer'};
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

async function receiptSignature(env,orderId,ticketId,jobId,expiry){
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.KITCHEN_PRINT_DEVICE_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const identity=['kitchen-print-v1',company(env),site,orderId,ticketId,jobId,expiry].join('|');
 return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(identity))));
}

async function verifyDevice(req,env){
 const auth=req.headers.get('Authorization')||'';
 need(auth.startsWith('Device ')&&auth.length<=256,401,'Connect the kitchen printer.');
 need(equal(await digest(auth.slice(7)),await digest(env.KITCHEN_PRINT_DEVICE_KEY)),401,'Connect the kitchen printer.');
}

function ticketHTML(ticket){
 const title=escapeHTML(ticket.kind+' · '+ticket.number);
 const table='Floor '+escapeHTML(ticket.table.floor)+' · Table '+escapeHTML(ticket.table.number);
 const lines=ticket.lines.map(line=>{
  const description=[line.name?.th||line.name?.ko||line.name?.en,line.variant].filter(Boolean).join(' · ');
  const notes=[...(line.requestOptions||[]).map(option=>option.th||option.ko),line.note].filter(Boolean).join(' · ');
  return '<li><strong>'+escapeHTML((line.quantity<0?'−':'+')+Math.abs(line.quantity)+' × '+description)+'</strong>'+(notes?'<br>'+escapeHTML(notes):'')+'</li>';
 }).join('');
 const ordered=ticket.orderedAt?'<p>Order time (Bangkok): '+escapeHTML(ticket.orderedAt)+'</p>':'';
 return '<!doctype html><html lang="th"><meta charset="utf-8"><title>'+title+'</title><style>body{margin:12mm;font:17px/1.55 system-ui;color:#111}h1{font-size:24px}li{margin-bottom:8px}</style><main><h1>'+title+'</h1><p>'+table+'</p>'+ordered+'<ul>'+lines+'</ul></main></html>';
}

export async function kitchenPrintAPI(req,env){
 const u=new URL(req.url),path=u.pathname;
 const jobRoute=path.match(/^\/api\/print-queue\/([a-f0-9-]{36})\/done$/i);
 const receiptRoute=path.match(/^\/kitchen-print\/([a-z0-9-]{1,80})\/([a-f0-9-]{36})$/i);
 if(!jobRoute&&!receiptRoute&&!['/api/device/ping','/api/print-queue'].includes(path))return null;
 need(printBridgeEnabled(env),503,'The M31 printer is not connected.');
 if(receiptRoute){
  need(req.method==='GET',405);
  const [,orderId,ticketId]=receiptRoute,expiry=Number(u.searchParams.get('exp')),sig=u.searchParams.get('sig')||'';
  const jobId=u.searchParams.get('job')||'';
  need(/^[a-f0-9-]{36}$/i.test(jobId)&&Number.isSafeInteger(expiry)&&expiry>Date.now()&&expiry<=Date.now()+900000&&/^[a-f0-9]{64}$/.test(sig)&&equal(sig,await receiptSignature(env,orderId,ticketId,jobId,expiry)),401,'The print link has expired.');
  const order=await get(env,orderId,'order');
  const ticket=order&&kitchenOrder(order.body).find(item=>item.id===ticketId&&item.status==='received'&&item.printState==='queued');
  need(ticket,409,'This print job has already been taken.');
  await advanceKitchen(env,printer,{orderId,ticketId,jobId,action:'claim-print'},true);
  return new Response(ticketHTML(ticket),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private,no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}});
 }
 await verifyDevice(req,env);
 if(path==='/api/device/ping'){
  need(req.method==='GET',405);
  return json({company_name:'Myeongga',modes:['print']});
 }
 if(path==='/api/print-queue'){
  need(req.method==='GET',405);
  const expiry=Date.now()+900000;
  const pending=(await listKitchen(env)).filter(ticket=>ticket.status==='received'&&ticket.printState==='queued').slice(0,15);
  const jobs=await Promise.all(pending.map(async ticket=>{
   const jobId=crypto.randomUUID();
   const url=new URL('/kitchen-print/'+ticket.orderId+'/'+ticket.id,u.origin);
   url.searchParams.set('exp',expiry);
   url.searchParams.set('job',jobId);
   url.searchParams.set('sig',await receiptSignature(env,ticket.orderId,ticket.id,jobId,expiry));
   return {id:jobId,title:ticket.number+' · '+ticket.kind,print_url:url.href,paper:'A5',copies:1};
  }));
  return json({jobs});
 }
 need(req.method==='POST',405);
 const jobId=jobRoute[1];
 const acknowledgement=await body(req,2048);
 const result=acknowledgement?.status;
 need(['printed','failed','unknown'].includes(result),400,'Choose a valid print result.');

 const {results=[]}=await env.DB.prepare(`
  SELECT pos_records.id, json_extract(ticket.value,'$.id') AS ticketId, json_extract(ticket.value,'$.printState') AS state
  FROM pos_records, json_each(pos_records.body,'$.kitchenTickets') AS ticket WHERE company_id=? AND site_id=? AND kind='order' AND deleted_at IS NULL
    AND json_extract(ticket.value,'$.printJobId')=?
  LIMIT 1
 `).bind(company(env),site,jobId).all();
 const job=results[0];
 if(!job||!['printing',result].includes(job.state))return json({status:'ignored'});
 return json(await advanceKitchen(env,printer,{orderId:job.id,ticketId:job.ticketId,jobId,action:'print-result',result},true));
}
