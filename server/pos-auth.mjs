import {bangkokToday} from '../dist/reservation-calendar.mjs';
import {seal,unseal,passwordHash,passwordVerify,digest} from './vendor/gmp/accounts-security.mjs';
import {HttpError,need} from './security.mjs';
import {rate} from './dal.mjs';
import * as store from './pos-dal.mjs';
export const employeeActive=e=>!!e?.body.active&&e.body.employmentStatus!=='terminated'&&(!e.body.payroll?.endDate||e.body.payroll.endDate>=bangkokToday());
const cookieName='__Host-myengga_pos',deviceName='__Host-myengga_device';
const key=(req,env)=>{const k=env.ACCOUNTS_SESSION_WRAP_KEY||(env.LOCAL_ADMIN==='true'&&['localhost','127.0.0.1','[::1]'].includes(new URL(req.url).hostname)?'local-pos-preview-key':'');need(k,503,'직원 로그인 암호화 설정이 필요합니다.');return k+'|'+new URL(req.url).origin+'|'+store.company(env)};
const cookie=(name,value,age)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
const clientDevice=req=>req.headers.get('X-Myengga-Device')||'';
const clientNetwork=(req,env)=>digest(key(req,env)+'|order-network|'+(req.headers.get('CF-Connecting-IP')||'local'));
export class OrderSessionChanged extends HttpError{
 constructor(){super(401,'기기 또는 네트워크가 변경되었습니다. 다시 로그인해 주세요.')}
}
const accessName='__Host-myengga_order_access';
export const deviceRequired=env=>env.ORDER_DEVICE_REQUIRED!=='false';
export const accessHash=password=>passwordHash('myengga-order-access:'+password);
export const orderAccountCode=env=>(env.STAFF_USERNAME||'staff').trim().toLowerCase();
const orderAccount=env=>({id:'order-account-'+orderAccountCode(env),code:orderAccountCode(env),name:'주문 계정',role:'staff',orderAccount:true});
export async function orderAccountLogin(req,env,password){
 need(env.STAFF_PASSWORD_HASH,503,'주문 계정 로그인 설정을 확인해 주세요.');
 const limitKey='order-account:'+await digest(store.company(env)+'|'+(req.headers.get('CF-Connecting-IP')||'local'));
 await rate(env,limitKey,8,900);
 const valid=typeof password==='string'&&password.length<=100&&await passwordVerify('myengga-order-access:'+password,env.STAFF_PASSWORD_HASH);
 need(valid,401,'주문 계정 아이디 또는 비밀번호를 확인해 주세요.');
 await env.DB.prepare('DELETE FROM rate_limits WHERE key=?').bind(limitKey).run();
 const account=orderAccount(env);
 return {account,cookie:await issue(req,env,{kind:'order-account',id:account.id,role:'staff',credential:await digest(env.STAFF_PASSWORD_HASH)})};
}
async function numberedAccountView(env,r){
 const employee=await store.employeeByCode(env,r.body.code);
 return {id:r.id,code:r.body.code,name:employee?.body.name||r.body.name,role:'staff',orderAccount:true,employeeId:employee?.id||null,employeeCode:employee?.body.code||r.body.code,hasEmployeeCard:!!employee};
}
export async function numberedAccountLogin(req,env,code,password){
 const account=await store.get(env,'order-account-'+code,'order_account');
 const limitKey='order-numbered:'+await digest(store.company(env)+'|'+code+'|'+(req.headers.get('CF-Connecting-IP')||'local'));
 await rate(env,limitKey,5,900);
 const valid=account?.body.active&&await verifyStaffPassword(password,'m31-signature:'+store.company(env)+':',account.body.pin_hash);
 need(valid,401,'주문 계정 아이디 또는 비밀번호를 확인해 주세요.');
 await env.DB.prepare('DELETE FROM rate_limits WHERE key=?').bind(limitKey).run();
 return {account:await numberedAccountView(env,account),cookie:await issue(req,env,{kind:'numbered-order-account',id:account.id,role:'staff',credential:await digest(account.body.pin_hash)})};
}
async function verifyStaffPassword(password,prefix,hash){
 if(typeof password!=='string'||password.length>100)return false;
 if(!/^[a-zA-Z][0-9]{3}$/.test(password))return passwordVerify(prefix+password,hash);
 return await passwordVerify(prefix+password.toUpperCase(),hash)||
  await passwordVerify(prefix+password.toLowerCase(),hash);
}
export const clearAccess=()=>cookie(accessName,'',0);
async function read(req,env,name){try{const value=(req.headers.get('Cookie')||'').split(/;\s*/).find(v=>v.startsWith(name+'='))?.slice(name.length+1);if(!value)return null;const s=await unseal(value,key(req,env));return s.expires>Date.now()?s:null}catch{return null}}
export async function issue(req,env,data,device=false){const age=device?365*86400:data.direct===true?30*86400:8*3600;return cookie(device?deviceName:cookieName,await seal({...data,expires:Date.now()+age*1000},key(req,env)),age)}
export const clear=()=>cookie(cookieName,'',0);
export async function terminal(req,env){const s=await read(req,env,deviceName);if(!s?.id)return null;const r=await store.get(env,s.id,'device');return r?.body.status==='paired'&&r.body.active&&r.body.expires>Date.now()?r:null}
export async function staff(req,env){
 const s=await read(req,env,cookieName);
 need(s?.id,401,'직원번호로 시작해 주세요.');
 if(s.kind==='numbered-order-account'){
  need(!deviceRequired(env)&&env.ORDER_LOGIN_MODE==='numbered'&&s.role==='staff',401,'주문 계정으로 다시 로그인해 주세요.');
  const account=await store.get(env,s.id,'order_account');
  need(account?.body.active&&s.credential===await digest(account.body.pin_hash),401,'주문 계정으로 다시 로그인해 주세요.');
  return numberedAccountView(env,account);
 }
 if(s.kind==='order-account'){
  need(!deviceRequired(env)&&env.ORDER_LOGIN_MODE==='account'&&env.STAFF_PASSWORD_HASH&&s.role==='staff'&&s.id===orderAccount(env).id&&s.credential===await digest(env.STAFF_PASSWORD_HASH),401,'주문 계정으로 다시 로그인해 주세요.');
  return orderAccount(env);
 }
 if(s.role==='staff'&&!deviceRequired(env)&&['account','numbered'].includes(env.ORDER_LOGIN_MODE))throw new OrderSessionChanged();
 const e=await store.get(env,s.id,'employee');
 need(employeeActive(e)&&s.credential===await digest(e.id+'|'+e.body.pin_hash+'|'+e.body.role),401,'직원 연결이 변경되었습니다. 다시 시작해 주세요.');
 if(s.role==='staff'){
  if(deviceRequired(env)){
   const t=await terminal(req,env);
   need(t&&t.id===s.device,401,'주문 기기를 다시 연결해 주세요.');
  }else if(s.direct===true){
   if(!(e.body.pin_hash&&s.clientDevice&&s.clientDevice===clientDevice(req)&&s.clientNetwork===await clientNetwork(req,env)))throw new OrderSessionChanged();
  }else{
   throw new OrderSessionChanged();
  }
 }else{
  need(['cashier','manager'].includes(e.body.role)&&s.role===e.body.role,403,'캐시어 권한이 필요합니다.');
 }
 return {...store.safeEmployee(e),role:s.role};
}
async function verifyEmployeePassword(req,env,e,password,status){
 const code=await digest(store.company(env)+'|'+e.id+'|'+(req.headers.get('CF-Connecting-IP')||'local'));
 const limitKey='pos-password:'+code;
 await rate(env,limitKey,5,900);
 const prefix='m31-signature:'+store.company(env)+':';
 const valid=status===401
  ?await verifyStaffPassword(password,prefix,e.body.pin_hash)
  :typeof password==='string'&&password.length<=100&&await passwordVerify(prefix+password,e.body.pin_hash);
 need(valid,status,status===401?'Check your employee password and try again.':'비밀번호가 맞지 않습니다. 잠시 후 다시 시도해 주세요.');
 await env.DB.prepare('DELETE FROM rate_limits WHERE key=?').bind(limitKey).run();
}
export async function employeePassword(req,env,e,password){
 need(employeeActive(e)&&['cashier','manager'].includes(e.body.role),403,'캐시어·매니저 계정이 필요합니다.');
 await verifyEmployeePassword(req,env,e,password,403);
 return store.safeEmployee(e);
}
export async function verifyOrderEmployeePassword(req,env,employee,password,direct=false){
 if(direct)need(employee.body.pin_hash,401,'Check your employee number and password.');
 if(direct||employee.body.role==='staff'&&employee.body.pin_hash)await verifyEmployeePassword(req,env,employee,password,401);
}
export const hashPassword=(env,value)=>passwordHash('m31-signature:'+store.company(env)+':'+value);
export async function loginCookie(req,env,e,role,device,direct=false){
 const data={id:e.id,role,device,direct,credential:await digest(e.id+'|'+e.body.pin_hash+'|'+e.body.role)};
 if(direct){
  data.clientDevice=clientDevice(req);
  need(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(data.clientDevice),400,'Unable to identify this browser. Reload and try again.');
  data.clientNetwork=await clientNetwork(req,env);
 }
 return issue(req,env,data);
}

// Dedicated kitchen cookie: cannot authenticate staff/cashier/order/admin APIs.
const kitchenCookieName='__Host-myengga_kitchen';
const kitchenAge=30*86400;
const kitchenCredential=e=>digest(e.id+'|'+e.body.pin_hash+'|'+(e.body.sessionVersion||0));
export const clearKitchen=()=>cookie(kitchenCookieName,'',0);
export async function issueKitchen(req,env,e){
 return cookie(kitchenCookieName,await seal({id:e.id,role:'kitchen',credential:await kitchenCredential(e),expires:Date.now()+kitchenAge*1000},key(req,env)),kitchenAge);
}
export async function kitchenLogin(req,env,code,password){
 need(typeof code==='string'&&/^[A-Za-z0-9_-]{1,30}$/.test(code)&&typeof password==='string'&&password.length<=100,401,'주방 아이디·비밀번호를 확인하세요.');
 const limit='kitchen-login:'+await digest(store.company(env)+'|'+code+'|'+(req.headers.get('CF-Connecting-IP')||'local'));
 await rate(env,limit,5,900);
 const e=(await store.list(env,'kitchen_account')).find(e=>e.body.code===code);
 need(e?.body.active&&await passwordVerify('m31-signature:'+store.company(env)+':'+password,e.body.pin_hash),401,'주방 아이디·비밀번호를 확인하세요.');
 await env.DB.prepare('DELETE FROM rate_limits WHERE key=?').bind(limit).run();
 return {who:{id:e.id,code:e.body.code,name:e.body.name,role:'kitchen'},cookie:await issueKitchen(req,env,e)};
}
export async function kitchenSession(req,env){
 const session=await read(req,env,kitchenCookieName);
 need(session?.role==='kitchen'&&session.id,401,'주방 로그인이 만료되었습니다. 자동 인쇄를 멈춥니다.');
 const account=await store.get(env,session.id,'kitchen_account');
 need(account?.body.active&&session.credential===await kitchenCredential(account),401,'주방 세션이 폐기되었습니다. 다시 로그인하세요.');
 // Renew at most daily while in use. Every request still checks account revocation.
 return {who:{id:account.id,code:account.body.code,name:account.body.name,role:'kitchen'},cookie:session.expires-Date.now()<29*86400000?await issueKitchen(req,env,account):null};
}
