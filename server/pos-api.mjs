import {cashierOperator,cashierStatus,cashierLogin,clearCashier,manageCashier,adminCashier} from './cashier-auth.mjs';
import {fiscalAPI,fiscalConfig} from './fiscal.mjs';
import {tableCustomerAllergies} from './seating.mjs';
import {discountAPI} from './discounts.mjs';
import {repriceDiscounts} from '../dist/operations-math.mjs';
import {requestButtonPolicy,mergeOrderRequests} from './request-buttons.mjs';
import {validateRequestDetails} from './request-buttons.mjs';
import {deliveryAPI} from './delivery.mjs';
import {financeAPI,financePolicy,financeAmounts,payable,assertPaymentOpen} from './finance.mjs';
import {employeeProfile} from './employee-profile.mjs';
import {tableLayout,tableSnapshot} from './table-layout.mjs';
import {guestTable,guestSessions,setGuestSession,preserveKitchenBaseline,queueKitchen,listKitchen,advanceKitchen,printBridgeEnabled,kitchenSettings} from './pos-service.mjs';
import {floors,requireFloor,saveFloor} from './pos-floors.mjs';
import {attendanceAPI} from './attendance.mjs';
import {statisticsAPI} from './order-statistics.mjs';
import {backupsAPI} from './backups.mjs';
import * as webCommerce from './web-commerce.mjs';
import {json,need,sameOrigin,HttpError} from './security.mjs';
import {body,digest,equal} from './vendor/gmp/accounts-security.mjs';
import {admin,passwordSignIn} from './auth.mjs';
import * as dal from './pos-dal.mjs';
import * as auth from './pos-auth.mjs';
import {catalog,linesFromCatalog,total,orderLineRequests} from './pos-catalog.mjs';
import {periodRange,bangkokToday} from '../dist/reservation-calendar.mjs';
import {rate} from './dal.mjs';
import {employeeListPhotoUrl} from './vendor/gmp/employee-photo-url.mjs';
import {hrAPI,validatePayProfile} from './pos-hr.mjs';
const withCookie=(data,c)=>{const r=json(data);r.headers.append('Set-Cookie',c);return r};
async function siteAdmin(req,env){try{return await admin(req,env)}catch(e){if(e.status!==401)throw e;return null}}
async function limiter(req,env,key,max=8){await rate(env,'pos:'+await digest(dal.company(env)+'|'+key+'|'+(req.headers.get('CF-Connecting-IP')||'local')),max,900)}
function employeeView(e){const {code,name,role,active}=e.body;return {id:e.id,revision:e.revision,code,name,role,active,employmentStatus:e.body.employmentStatus||(e.body.payroll?.endDate&&e.body.payroll.endDate<=bangkokToday()?'terminated':active?'active':'paused'),photo:employeeListPhotoUrl(code),hasPhoto:!!e.body.photo_path}}
const adminOperator=adminCashier;
const adminOrderRoutes=new Set(['/api/admin/pos/fiscal','/api/admin/pos/orders','/api/admin/pos/order','/api/admin/pos/statistics','/api/admin/pos/guest-sessions','/api/admin/pos/kitchen','/api/admin/pos/daily-close','/api/admin/pos/finance-settings','/api/admin/pos/delivery-config','/api/admin/pos/delivery-orders','/api/admin/pos/delivery-mapping','/api/admin/pos/request-buttons','/api/admin/pos/discount']);
const cashierRoutes=new Set([...adminOrderRoutes].map(p=>p.replace('/api/admin/pos/','/api/pos/')));
async function device(req,env){return auth.terminal(req,env)}
async function supervisor(req,env,input,who){
 if(who.admin&&!input.approverCode){await passwordSignIn(req,env,{username:'admin',password:input.password});return who}
 const e=await dal.employeeByCode(env,String(input.approverCode||who.code||'').trim());return auth.employeePassword(req,env,e,input.password||'');
}
async function trace(req,env,who){const device=auth.deviceRequired(env)?await auth.terminal(req,env):null,client=req.headers.get('X-Myengga-Device');return {employee:{id:who.id,code:who.code||'admin',name:who.name,role:who.role,...(who.orderAccount?{employeeId:who.employeeId,orderAccountId:who.id}: {})},device:device?{id:device.id,number:device.body.number||'MGD-'+device.id.slice(0,8).toUpperCase(),name:device.body.name,paired:true}:{id:uuid(client)?client:'unknown',number:uuid(client)?'MGD-'+client.slice(0,8).toUpperCase():'기기 미확인',paired:false}}}
function changes(before,after){const old=new Map((before||[]).map(l=>[l.id,l])),next=new Map((after||[]).map(l=>[l.id,l]));return [...new Set([...old.keys(),...next.keys()])].flatMap(id=>{const a=old.get(id),b=next.get(id);return a?.quantity===b?.quantity?[]:[{id,name:(b||a).name,before:a?.quantity||0,after:b?.quantity||0,unit:(b||a).unit,unitPriceMinor:(b||a).unitPriceMinor}]})}
const orderView=r=>({...r.body,menuTotalMinor:r.body.totalMinor,totalMinor:payable(r.body),id:r.id,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at});
const guestOrderRoutes=new Map([
 ['/api/guest/config','/api/pos/config'],
 ['/api/guest/table-order','/api/pos/table-order'],
 ['/api/guest/orders','/api/pos/orders'],
 ['/api/guest/order','/api/pos/order'],
]);
const guestOrderView=r=>({id:r.id,revision:r.revision,number:r.body.number,totalMinor:payable(r.body),menuTotalMinor:r.body.totalMinor,finance:r.body.finance,...(r.body.orderNote?{orderNote:r.body.orderNote}:{}),...(r.body.orderAllergy?{orderAllergy:r.body.orderAllergy}:{})});

const matchRevision=(r,n)=>need(r&&Number.isInteger(n)&&r.revision===n,409,'다른 직원이 주문을 변경했습니다. 새로고침해 주세요.');
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
function orderRange(period){if(/^20\d{2}-\d{2}-\d{2}$/.test(period)){need(!Number.isNaN(Date.parse(period+'T12:00:00Z'))&&new Date(period+'T12:00:00Z').toISOString().slice(0,10)===period,400);return {from:period,to:period}}return periodRange(period)}
export async function posAPI(req,env){
 const u=new URL(req.url),adminOrder=adminOrderRoutes.has(u.pathname),guestRoute=guestOrderRoutes.get(u.pathname);
 const p=guestRoute||(adminOrder?u.pathname.replace('/api/admin/pos/','/api/pos/'):u.pathname);
 const operator=()=>adminOrder?admin(req,env).then(adminOperator):cashierRoutes.has(p)?cashierOperator(req,env):auth.staff(req,env);
 if(!p.startsWith('/api/pos/')&&!p.startsWith('/api/admin/pos/')&&!/^\/api\/hr\/employees\/[^/]+\/photo$/.test(p))return null;
 if(!['GET','POST'].includes(req.method))throw new HttpError(405,'Method not allowed');
 if(req.method==='POST')sameOrigin(req);
 let guest;
 if(guestRoute){
  const reading=p==='/api/pos/config'||p==='/api/pos/table-order';
  need(req.method===(reading?'GET':'POST'),405);
  await limiter(req,env,reading?'guest-menu':'guest-submit',reading?300:90);
  guest=await guestTable(req,env);
 }
 const orderOperator=()=>guest?.who||operator();
 const viewOrder=r=>guest?guestOrderView(r):orderView(r);
 if(p==='/api/pos/fiscal'){const who=await operator();return fiscalAPI(req,env,who,input=>supervisor(req,env,input,who))}
 if(p==='/api/pos/cashier-session'){need(req.method==='GET',405);return cashierStatus(req,env)}
 if(p==='/api/pos/cashier-logout'){need(req.method==='POST',405);return withCookie({ok:true},clearCashier())}
 if(p==='/api/pos/discount'){const who=await operator();return discountAPI(req,env,who)}
 if(p==='/api/pos/request-buttons'){need(req.method==='GET',405);await operator();return json(await requestButtonPolicy(env))}
 if(p.startsWith('/api/pos/delivery')){const who=await operator();return deliveryAPI(req,env,who,input=>supervisor(req,env,input,who));}
 if(['/api/pos/finance-settings','/api/pos/daily-close'].includes(p)){const who=await operator();return financeAPI(req,env,who)}
 if(p==='/api/pos/table-qr'){
  need(req.method==='POST',405);const who=await auth.staff(req,env);need(who.role==='staff',403);
  const input=(await body(req,2048))||{};need(['open','show'].includes(input.action),400);
  const current=(await guestSessions(env))[input.tableId];
  need(!current?.serviceEmployee||current.serviceEmployee.id===who.id,409,'다른 직원이 담당 중인 테이블입니다. 캐시어에게 확인해 주세요.');
  const owner={id:who.id,code:who.code,name:who.name,...(who.employeeId?{employeeId:who.employeeId}:{})};
  return json(await setGuestSession(env,u.origin,who.id,input,owner));
 }
 if(p==='/api/pos/guest-sessions'||p==='/api/pos/kitchen'){
  const who=await operator();
  need(['cashier','manager'].includes(who.role),403,'Cashier or manager access is required.');
  if(p==='/api/pos/guest-sessions'){
   if(req.method==='GET'){
    const sessions=await guestSessions(env);
    const tables=(await dal.list(env,'table')).filter(t=>t.body.active).map(t=>({id:t.id,floor:t.body.floor,number:t.body.number,session:sessions[t.id]||null}));
    const serviceEmployees=(await dal.list(env,'employee')).filter(e=>e.body.active).map(e=>({code:e.body.code,name:e.body.name}));return json({tables,serviceEmployees});
   }
   const input=(await body(req,2048))||{};let owner={id:who.id,code:who.code,name:who.name};
   if(input.employeeCode){const e=await dal.employeeByCode(env,String(input.employeeCode).trim());need(e?.body.active,400,'담당 직원을 확인해 주세요.');const account=await dal.get(env,'order-account-'+e.body.code,'order_account');owner={id:account?.body.active?account.id:e.id,code:e.body.code,name:e.body.name,employeeId:e.id};}
   return json(await setGuestSession(env,u.origin,who.id,input,owner));
  }
  if(req.method==='GET')return json((await listKitchen(env)).map(ticket=>({...ticket,printBridge:printBridgeEnabled(env)})));
  return json(await advanceKitchen(env,who,(await body(req,2048))||{}));
 }

 if(/^\/api\/hr\/employees\/[^/]+\/photo$/.test(p)){
  need(req.method==='GET',405);const photoAdmin=await siteAdmin(req,env);need(photoAdmin,401,'관리자 계정으로 로그인해 주세요.');
  const e=photoAdmin&&u.searchParams.has('employeeId')?(await dal.allEmployees(env)).find(e=>e.id===u.searchParams.get('employeeId')):await dal.employeeByCode(env,decodeURIComponent(p.split('/')[4]));need(e&&(photoAdmin||e.body.active)&&e.body.photo_path,404);
  const o=await env.MEDIA.get(e.body.photo_path);need(o,404);const h=new Headers({'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'});o.writeHttpMetadata(h);return new Response(o.body,{headers:h})
 }
 if(p==='/api/pos/access')throw new HttpError(410,'Sign in with your employee ID and password.');
 if(p==='/api/pos/access/logout'){need(req.method==='POST',405);const r=withCookie({ok:true},auth.clearAccess());r.headers.append('Set-Cookie',auth.clear());return r}
 if(p==='/api/pos/config'){
  need(req.method==='GET',405);
  if(guest)return json({employee:guest.who,table:{id:guest.table.id,...guest.table.body},catalog:await catalog(env,{english:true}),financePolicy:await financePolicy(env)});
  const required=auth.deviceRequired(env),d=required?await device(req,env):null;
  let employee=null,clearSession=false,deliveryAllowed=false;
  try{
   const authenticated=await auth.staff(req,env);
   deliveryAllowed=['cashier','manager'].includes(authenticated.role);if(authenticated.role==='staff')employee=authenticated;
  }catch(error){
   if(![401,403].includes(error.status))throw error;
   clearSession=error instanceof auth.OrderSessionChanged;
  }
  if(!employee&&(!required||!d)){
   const locked={deliveryAllowed,paired:false,devicePaired:false,deviceRequired:required,orderLoginMode:env.ORDER_LOGIN_MODE||'employee'};
   return clearSession?withCookie(locked,auth.clear()):json(locked);
  }
  const tables=(await dal.list(env,'table')).filter(t=>t.body.active).map(t=>({...t.body,id:t.id,revision:t.revision}));
  return json({paired:true,devicePaired:!required||!!d,deviceRequired:required,orderLoginMode:env.ORDER_LOGIN_MODE||'employee',employee,tables,financePolicy:await financePolicy(env),floors:await floors(env),catalog:await catalog(env),webCommerce:webCommerce.enabled(env),device:d?{id:d.id,number:d.body.number||'MGD-'+d.id.slice(0,8).toUpperCase(),name:d.body.name}:null});
 }
 if(p==='/api/pos/pair'){need(auth.deviceRequired(env),409,'기기 연결 기능은 사용하지 않습니다. 직원 계정으로 로그인해 주세요.');
  need(req.method==='POST',405);await limiter(req,env,'pair',5);const b=await body(req,1024);need(/^\d{6}$/.test(b.code||''),400,'연결번호를 확인해 주세요.');const hash=await digest(dal.company(env)+'|'+b.code),d=(await dal.list(env,'device')).find(d=>d.body.status==='pending'&&d.body.expires>Date.now()&&equal(d.body.codeHash,hash));need(d,401,'연결번호가 만료됐거나 올바르지 않습니다.');
  const data={...d.body,status:'paired',clientId:uuid(b.clientDeviceId)?b.clientDeviceId:null,number:'MGD-'+(uuid(b.clientDeviceId)?b.clientDeviceId:d.id).slice(0,8).toUpperCase(),codeHash:'',expires:Date.now()+365*86400000};await dal.save(env,'device-pair','device',d.id,data,d,'주문 기기 연결');const age=7*86400;return withCookie({ok:true},await auth.issue(req,env,{id:d.id},true))
 }
 if(p==='/api/pos/login'){
  need(req.method==='POST',405);const b=await body(req,2048);await limiter(req,env,'employee-lookup',!b.desk&&env.ORDER_LOGIN_MODE==='numbered'?600:30);
  if(!b.desk&&!auth.deviceRequired(env)&&env.ORDER_LOGIN_MODE==='numbered'){
   const code=String(b.code||'').trim().toLowerCase();
   need(code==='staff'||/^0[0-9]{3}$/.test(code)&&Number(code)>=1&&Number(code)<=500,401,'주문 계정 아이디 또는 비밀번호를 확인해 주세요.');
   const login=await auth.numberedAccountLogin(req,env,code,b.password);
   const response=withCookie({employee:login.account},login.cookie);response.headers.append('Set-Cookie',auth.clearAccess());return response;
  }
  if(!b.desk&&!auth.deviceRequired(env)&&env.ORDER_LOGIN_MODE==='account'){need(String(b.code||'').trim().toLowerCase()===auth.orderAccountCode(env),401,'주문 계정 아이디 또는 비밀번호를 확인해 주세요.');const login=await auth.orderAccountLogin(req,env,b.password);const response=withCookie({employee:login.account},login.cookie);response.headers.append('Set-Cookie',auth.clearAccess());return response}
  if(b.desk)return cashierLogin(req,env,b);
  const e=await dal.employeeByCode(env,String(b.code||'').trim());need(auth.employeeActive(e),401,'직원번호와 재직 상태를 확인해 주세요.');
  let d,role='staff';
  const direct=!b.desk&&!auth.deviceRequired(env);
  if(direct){
   await auth.verifyOrderEmployeePassword(req,env,e,b.password,true);
  }else{
   need(b.direct!==true,401,'관리자에서 주문 기기를 연결해 주세요.');
   d=await device(req,env);
   need(d,401,'관리자에서 주문 기기를 연결해 주세요.');
   await auth.verifyOrderEmployeePassword(req,env,e,b.password);
  }
  const response=withCookie({employee:employeeView(e)},await auth.loginCookie(req,env,e,role,d?.id,direct));
  if(direct)response.headers.append('Set-Cookie',auth.clearAccess());
  return response;
 }
 if(p==='/api/pos/logout'){need(req.method==='POST',405);return withCookie({ok:true},auth.clear())}
 if(p==='/api/pos/statistics'){need(req.method==='GET',405);const who=await operator();need(['cashier','manager'].includes(who.role),403);need(webCommerce.enabled(env),503,'공통 주문 엔진을 준비 중입니다.');return statisticsAPI(req,env)}
 if(p==='/api/pos/cart'){
  need(webCommerce.enabled(env),404);const who=await operator();let b;if(req.method==='POST')b=await body(req,65536);const tableId=req.method==='GET'?u.searchParams.get('table'):b.tableId,table=await dal.get(env,tableId,'table');need(table&&table.body.active,404,'테이블을 확인해 주세요.');if(req.method==='GET')return json(await webCommerce.readDraft(env,who.id,tableId));need(Array.isArray(b.items)&&b.items.length<=100&&Number.isInteger(b.revision),400);return json(await webCommerce.saveDraft(env,who.id,tableId,b.items,b.catalogVersion,b.revision,b))
 }
 if(p==='/api/pos/table-order'){
  need(req.method==='GET',405);await orderOperator();const tableId=u.searchParams.get('table');if(guest)need(tableId===guest.table.id,403,'This QR code belongs to another table.');const table=await dal.get(env,tableId,'table');need(table&&table.body.active,404);const r=await dal.tableOrder(env,table.id);return json({order:r?viewOrder(r):null,...(!guest?{customerAllergies:await tableCustomerAllergies(env,tableId)}:{})})
 }
 if(p==='/api/pos/orders'){
  if(adminOrder)need(req.method==='GET',405);
  const who=await orderOperator();
  if(req.method==='POST'&&who.admin)need(false,403,'관리자는 주문받기 계정으로 새 주문을 접수해 주세요.');
  if(req.method==='GET'){need(['cashier','manager'].includes(who.role),403,'캐시어 권한이 필요합니다.');if(webCommerce.enabled(env))await webCommerce.syncHistory(env);let range;try{range=orderRange(u.searchParams.get('period')||bangkokToday().slice(0,7))}catch{need(false,400,'조회 기간을 확인해 주세요.')}return json((await dal.orders(env,range.from,range.to)).map(orderView))}
  const b=await body(req,65536);validateRequestDetails(b,true);if(guest)need(b.tableId===guest.table.id,403,'This QR code belongs to another table.');need(uuid(b.requestId),400,'요청 번호를 확인해 주세요.');const id='order-'+b.requestId,old=await dal.get(env,id,'order');const requestHash=await digest(JSON.stringify({tableId:b.tableId,catalogVersion:b.catalogVersion,items:b.items,...(b.orderNote||b.orderAllergy||b.orderAllergyRequested?validateRequestDetails(b,true):{})}));
  if(old){need(old.body.employee.id===who.id&&old.body.requestHash===requestHash,409,'중복 요청의 내용이 다릅니다.');return json({order:viewOrder(old)})}
  const table=await dal.get(env,b.tableId,'table');need(table&&table.body.active,400,'테이블을 확인해 주세요.');need(!await dal.tableOrder(env,table.id),409,'이미 열린 주문이 있습니다. 추가 주문으로 진행해 주세요.');
  const c=await catalog(env);need(c.version===b.catalogVersion,409,'메뉴가 변경됐습니다. 메뉴를 다시 불러와 주세요.');const lines=linesFromCatalog(c,b.items,who),stamp=new Date(),receivedBy=await trace(req,env,who),data={status:'pending',source:guest?'table-qr':'staff',...(guest?.serviceEmployee?{serviceEmployee:guest.serviceEmployee}:{}),number:'MG-'+bangkokToday().replaceAll('-','')+'-'+b.requestId.slice(0,8).toUpperCase(),tableId:table.id,table:tableSnapshot(table.body),employee:{id:who.id,code:who.code||'admin',name:who.name,...(who.orderAccount?{employeeId:who.employeeId,orderAccountId:who.id}: {})},date:bangkokToday(),time:new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(stamp),lines,totalMinor:total(lines),confirmedRevision:0,requestHash,requests:{},receivedBy,events:[{action:'create',at:stamp.toISOString(),requestedBy:receivedBy,changes:changes([],lines)}]};
  Object.assign(data,validateRequestDetails(b,true));
  data.finance=financeAmounts(data.totalMinor,await financePolicy(env));
  if((await kitchenSettings(env)).kitchen_ticket_trigger==='submit')queueKitchen(data,{},'confirm',stamp.toISOString(),data.serviceEmployee||data.employee);
  await dal.save(env,who.id,'order',id,data,null,'주문 접수');return json({order:viewOrder(await dal.get(env,id,'order'))},201)
 }
 if(p==='/api/pos/order'){
  const who=await orderOperator();if(req.method==='GET'){need(['cashier','manager'].includes(who.role),403);const r=await dal.get(env,u.searchParams.get('id'),'order');need(r,404);const history=await dal.history(env,who.id,'order',r.id);return json({order:orderView(r),history})}
  const b=await body(req,65536),r=await dal.get(env,b.id,'order');need(r,404);need(!r.body.fiscalPayments?.length||b.action==='close',409,'fiscal_order_locked');if(guest)need(b.action==='append'&&r.body.tableId===guest.table.id,403,'Only orders for this table can be added.');need(['append','confirm','correct','cancel','close','settle'].includes(b.action),400,'주문 작업을 확인해 주세요.');
  let data=structuredClone(r.body),signer=who,kitchenPrevious=r.body;
  if(guest?.serviceEmployee&&!data.serviceEmployee)data.serviceEmployee=guest.serviceEmployee;
  if(b.action==='append'){
   need(!adminOrder&&!who.admin,403,'Sign in as an employee to add items.');
   need(uuid(b.requestId),400);const hash=await digest(JSON.stringify({items:b.items,catalogVersion:b.catalogVersion,...(b.orderNote||b.orderAllergy||b.orderAllergyRequested?validateRequestDetails(b,true):{})}));
   if(data.requests?.[b.requestId]){need(data.requests[b.requestId]===hash,409);return json({order:viewOrder(r)})}
   need(!r.body.delivery,409,'배달 주문 화면에서 처리하세요.');matchRevision(r,b.revision);need(['pending','confirmed'].includes(data.status),409,'종료된 주문에는 추가할 수 없습니다.');preserveKitchenBaseline(data);kitchenPrevious={...r.body,kitchenSent:data.kitchenSent};const c=await catalog(env);need(c.version===b.catalogVersion,409,'메뉴가 변경됐습니다. 메뉴를 다시 불러와 주세요.');data.lines.push(...linesFromCatalog(c,b.items,who));mergeOrderRequests(data,b);need(data.lines.length<=500,400);data.totalMinor=total(data.lines);data.status='pending';data.requests??={};need(Object.keys(data.requests).length<500,400);data.requests[b.requestId]=hash;
  }else{
   need(!r.body.delivery,409,'배달 주문 화면에서 처리하세요.');matchRevision(r,b.revision);
   if(['correct','cancel'].includes(b.action)){need(typeof b.reason==='string'&&b.reason.trim().length>=2&&b.reason.length<=300,400,'수정 사유를 입력해 주세요.');signer=await supervisor(req,env,b,who);need(['pending','confirmed'].includes(data.status),409,'종료된 주문은 변경할 수 없습니다.');
    if(b.action==='cancel')data.status='cancelled';else{need(Array.isArray(b.lines)&&b.lines.length===data.lines.length,400);const changed=new Map(b.lines.map(l=>[l.id,l]));const active=(await requestButtonPolicy(env)).buttons.filter(b=>!b.hidden);need(changed.size===data.lines.length,400);data.lines=data.lines.map(l=>{const edited=changed.get(l.id),n=edited?.quantity;need(Number.isInteger(n)&&n>=0&&n<=99,400,'수량을 확인해 주세요.');const extra=edited.requestOptionIds!==undefined?{...validateRequestDetails({...edited,note:edited.note===l.note?'':edited.note,allergyRequested:edited.allergyRequested||(Array.isArray(edited.requestOptionIds)&&edited.requestOptionIds.includes('allergy'))}),note:edited.note===l.note?l.note:edited.note||'',requestOptions:orderLineRequests({requestOptions:[...(l.requestOptions||[]),...active]},edited.requestOptionIds).filter(o=>o.id!=='allergy')}:{};return {...l,quantity:n,...extra}}).filter(l=>l.quantity>0);need(data.lines.length>0,400,'전체 취소는 주문 취소를 이용해 주세요.');data.totalMinor=total(data.lines);if(b.orderNote!==undefined||b.orderAllergy!==undefined)Object.assign(data,validateRequestDetails(b,true))}
   }else{need(['cashier','manager'].includes(who.role),403,'캐시어 권한이 필요합니다.');if(b.action==='settle'){need(!(await fiscalConfig(env)).enabled&&!data.fiscalPayments?.length,409,'fiscal_payment_required');await assertPaymentOpen(env,data);need(['confirmed','closed'].includes(data.status)&&data.paymentStatus!=='confirmed',409,'확정된 미정산 주문을 선택해 주세요.');need(['cash','card','transfer'].includes(b.paymentMethod),400,'결제 기록 방식을 선택해 주세요.');data.paymentStatus='confirmed';data.payment={method:b.paymentMethod,at:new Date().toISOString(),by:who.id,byName:who.name,amountMinor:payable(data)};data.status='closed'}else if(b.action==='confirm'){need(data.status==='pending',409);data.status='confirmed';data.confirmedRevision=r.revision+1;data.confirmedBy=who.id;data.confirmedAt=new Date().toISOString()}else{need(data.status==='confirmed',409,'확정된 주문만 테이블을 종료할 수 있습니다.');data.status='closed'}}
  }
  if(data.finance)data.finance=data.discounts?.length?repriceDiscounts(data):financeAmounts(data.totalMinor,data.finance.policy);
  const at=new Date().toISOString();
  if(data.status==='closed'&&r.body.status!=='closed')data.serviceClosedAt=at;
  queueKitchen(data,kitchenPrevious,b.action==='append'&&(await kitchenSettings(env)).kitchen_ticket_trigger==='submit'?'confirm':b.action,at,data.serviceEmployee||who);
  const event={action:b.action,at,requestedBy:await trace(req,env,who),approvedBy:{id:signer.id,code:signer.code||'admin',name:signer.name,role:signer.role},reason:b.reason||'',changes:changes(r.body.lines,b.action==='cancel'?[]:data.lines),...(b.action==='correct'?{requestDetails:{before:{orderNote:r.body.orderNote,orderAllergy:r.body.orderAllergy,lines:r.body.lines.map(({id,note,allergy,requestOptions})=>({id,note,allergy,requestOptions}))},after:{orderNote:data.orderNote,orderAllergy:data.orderAllergy,lines:data.lines.map(({id,note,allergy,requestOptions})=>({id,note,allergy,requestOptions}))}}}:{})};data.lastAction={...event,by:signer.id};data.events=[...(data.events||[]),event];
  await dal.save(env,signer.id,'order',r.id,data,r,(b.reason||b.action)+(signer.id!==who.id?' · 요청 직원 '+who.id:''));return json({order:viewOrder(await dal.get(env,r.id,'order'))})
 }
 if(p.startsWith('/api/admin/pos/')){
  const who=await admin(req,env);
  if(p==='/api/admin/pos/cashier-account')return manageCashier(req,env,who);
  if(p==='/api/admin/pos/new-orders'){
   need(req.method==='GET',405);
   return json(await dal.newOrders(env));
  }
  if(p==='/api/admin/pos/employee-orders'){
   need(req.method==='GET',405);
   const employeeId=u.searchParams.get('employeeId');
   const employee=uuid(employeeId)&&await dal.get(env,employeeId,'employee');need(employee,404,'Employee not found.');
   const accountId='order-account-'+employee.body.code;
   const matchesActor=actor=>actor?.employeeId?actor.employeeId===employeeId:actor?.id===employeeId||actor?.id===accountId;
   let range;
   try{range=periodRange(u.searchParams.get('period')||bangkokToday().slice(0,7))}
   catch{need(false,400,'Choose a valid order period.')}
   const orders=await dal.orders(env,range.from,range.to);
   return json(orders.flatMap(({body:o})=>{
    const opened=matchesActor(o.employee);
    const added=(o.events||[]).some(event=>event.action==='append'&&matchesActor(event.requestedBy?.employee));
    const lines=o.lines.filter(line=>line.addedByEmployeeId?line.addedByEmployeeId===employeeId:line.addedBy?[employeeId,accountId].includes(line.addedBy):matchesActor(o.employee));
    if(!opened&&!added&&!lines.length)return [];
    return [{
     number:o.number,date:o.date,time:o.time,table:o.table,status:o.status,
     opened,added:added||(!opened&&lines.length>0),
     lines:lines.map(({name,variant,quantity,note,requestOptions})=>({name,variant,quantity,note,requestOptions})),
    }];
   }));
  }
  if(p==='/api/admin/pos/connect-device'){need(auth.deviceRequired(env),409,'기기 연결 기능은 사용하지 않습니다. 직원 계정으로 로그인해 주세요.');need(req.method==='POST',405);const b=await body(req,1024),id=crypto.randomUUID();await dal.save(env,who.user_id,'device',id,{name:'관리자 연결 기기',number:'MGD-'+(uuid(b.clientDeviceId)?b.clientDeviceId:id).slice(0,8).toUpperCase(),clientId:uuid(b.clientDeviceId)?b.clientDeviceId:null,status:'paired',active:true,expires:Date.now()+365*86400000},null,'관리자 주문 기기 연결');return withCookie({ok:true},await auth.issue(req,env,{id},true))}
  const hr=await hrAPI(req,env,who);if(hr)return hr;const attendance=await attendanceAPI(req,env,who);if(attendance)return attendance;const backup=await backupsAPI(req,env,who,b=>supervisor(req,env,b,{id:who.user_id,role:'manager',admin:true}));if(backup)return backup;
  if(p==='/api/admin/pos/state'){need(req.method==='GET',405);return json({floors:await floors(env),employees:(await dal.list(env,'employee')).map(e=>({...employeeView(e),payroll:e.body.payroll||null,photo_path:e.body.photo_path||'',hasPassword:!!e.body.pin_hash})),tables:await Promise.all((await dal.list(env,'table')).map(async t=>({...t.body,id:t.id,revision:t.revision,openOrder:(await dal.tableOrder(env,t.id))?.body.number||null}))),devices:(await dal.list(env,'device')).map(t=>({id:t.id,name:t.body.name,number:t.body.number||'MGD-'+t.id.slice(0,8).toUpperCase(),status:t.body.status,active:t.body.active,expires:t.body.expires}))})}
  if(p==='/api/admin/pos/pair'){need(auth.deviceRequired(env),409,'기기 연결 기능은 사용하지 않습니다. 직원 계정으로 로그인해 주세요.');need(req.method==='POST',405);const b=await body(req,1024),code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0'),id=crypto.randomUUID();await dal.save(env,who.user_id,'device',id,{name:String(b.name||'모바일 주문 기기').slice(0,80),status:'pending',active:true,expires:Date.now()+300000,codeHash:await digest(dal.company(env)+'|'+code)},null,'주문 기기 연결번호 발급');return json({code,expiresIn:300})}
  if(p==='/api/admin/pos/device'){need(auth.deviceRequired(env),409,'기기 연결 기능은 사용하지 않습니다. 직원 계정으로 로그인해 주세요.');need(req.method==='POST',405);const b=await body(req,1024),d=await dal.get(env,b.id,'device');need(d,404);await dal.save(env,who.user_id,'device',d.id,{...d.body,active:false},d,'주문 기기 연결 해제');return json({ok:true})}
  if(p==='/api/admin/pos/floor'){need(req.method==='POST',405);await saveFloor(env,who.user_id,await body(req,2048));return json({ok:true})}
  if(p==='/api/admin/pos/table'){need(req.method==='POST',405);const b=await body(req,2048),id=b.id||crypto.randomUUID(),old=b.id?await dal.get(env,b.id,'table'):null;if(b.id)matchRevision(old,b.revision);
   if(b.remove){need(old,404,'테이블을 찾을 수 없습니다.');need(!await dal.tableOrder(env,id),409,'열린 주문을 먼저 종료해 주세요.');await dal.save(env,who.user_id,'table',id,old.body,old,'테이블 삭제 · 보관함 이동',true);return json({ok:true,archived:true,id})}
   await requireFloor(env,Number(b.floor));need(typeof b.number==='string'&&b.number.trim().length>0&&b.number.length<=20,400,'층과 테이블 번호를 확인해 주세요.');if(b.remove||b.active===false)need(!await dal.tableOrder(env,id),409,'열린 주문을 먼저 종료해 주세요.');await dal.save(env,who.user_id,'table',id,{floor:Number(b.floor),number:b.number.trim(),active:b.active!==false,...tableLayout(b,old?.body)},old,b.remove?'테이블 삭제':'테이블 등록·수정',!!b.remove);return json({ok:true})}
  if(p==='/api/admin/pos/photo'){need(req.method==='POST',405);const id=u.searchParams.get('id');need(uuid(id),400);const bytes=new Uint8Array(await req.arrayBuffer());need(bytes.length>8&&bytes.length<=2*1024*1024,413,'2MB 이하 사진을 선택해 주세요.');let ext,type;if(bytes[0]===255&&bytes[1]===216){ext='jpg';type='image/jpeg'}else if(bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10'){ext='png';type='image/png'}else if(new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP'){ext='webp';type='image/webp'}need(ext,415);const key='hr/employees/'+id+'/'+crypto.randomUUID()+'.'+ext;await env.MEDIA.put(key,bytes,{httpMetadata:{contentType:type,cacheControl:'private,no-store'}});return json({photo_path:key})}
  if(p==='/api/admin/pos/employee'){need(req.method==='POST',405);const b=await body(req,16384),id=b.id||crypto.randomUUID(),old=b.id?await dal.get(env,b.id,'employee'):null;if(old)matchRevision(old,b.revision);
   if(b.remove){need(old,404,'직원을 찾을 수 없습니다.');await dal.save(env,who.user_id,'employee',id,old.body,old,'직원 삭제 · 보관함 이동',true);return json({ok:true,archived:true,id})}
   need(uuid(id)&&/^[A-Za-z0-9-]{1,30}$/.test(b.code||'')&&typeof b.name==='string'&&b.name.trim()&&b.name.length<=100&&['staff','cashier','manager'].includes(b.role),400,'직원번호·이름·역할을 확인해 주세요.');
   const photo=b.photo_path||old?.body.photo_path||'';need(!photo||photo.startsWith('hr/employees/'+id+'/'),400,'등록 사진을 확인해 주세요.');let hash=old?.body.pin_hash||'';if(b.password){need(typeof b.password==='string'&&b.password.length>=4&&b.password.length<=100,400,'비밀번호는 4자 이상으로 입력해 주세요.');hash=await auth.hashPassword(env,b.password)}need(b.role==='staff'||hash,400,'캐시어·매니저 비밀번호를 등록해 주세요.');
   if(b.payroll)validatePayProfile(b.payroll);need(b.employmentStatus===undefined||['active','terminated','paused'].includes(b.employmentStatus),400,'근무 상태를 확인해 주세요.');if(b.employmentStatus==='terminated')need(b.payroll?.endDate||old?.body.payroll?.endDate,400,'퇴사일을 입력해 주세요.');await dal.save(env,who.user_id,'employee',id,{code:b.code.trim(),name:b.name.trim(),role:b.role,photo_path:photo,pin_hash:hash,active:b.active!==false&&b.employmentStatus!=='terminated',employmentStatus:b.employmentStatus||old?.body.employmentStatus||(b.active===false?'paused':'active'),profile:employeeProfile(b.profile,old?.body.profile),payroll:b.payroll||old?.body.payroll||null},old,b.remove?'직원 삭제':'직원 등록·수정',!!b.remove);return json({ok:true})}
 }
 throw new HttpError(404,'주문 요청을 찾을 수 없습니다.');
}
