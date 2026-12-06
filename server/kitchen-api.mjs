import {kitchenRouteAllowed,kitchenActions} from './kitchen-permissions.mjs';
import {json,need,sameOrigin,body} from './security.mjs';
import {admin} from './auth.mjs';
import * as auth from './pos-auth.mjs';
import * as dal from './pos-dal.mjs';
import {listKitchen,advanceKitchen,browserKitchenAction,kitchenSettings} from './pos-service.mjs';
const publicAccount=r=>({id:r.id,revision:r.revision,code:r.body.code,name:r.body.name,active:r.body.active,role:'kitchen'});
export async function kitchenAPI(req,env){
 const p=new URL(req.url).pathname;
 if(!p.startsWith('/api/kitchen/')&&!p.startsWith('/api/admin/kitchen/'))return null;
 need(['GET','POST'].includes(req.method),405);if(req.method==='POST')sameOrigin(req);
 if(p.startsWith('/api/admin/kitchen/')){
  const who=await admin(req,env);
  if(p==='/api/admin/kitchen/settings'){
   if(req.method==='GET')return json(await kitchenSettings(env));
   const input=await body(req,2048),old=await dal.get(env,'kitchen-settings','policy');
   need(Number.isInteger(input.revision)&&input.revision===(old?.revision||0),409,'설정이 변경되었습니다. 다시 불러오세요.');
   need(['confirm','submit'].includes(input.kitchen_ticket_trigger),400);
   const r=await dal.save(env,who.user_id,'policy','kitchen-settings',{...old?.body,kitchen_ticket_trigger:input.kitchen_ticket_trigger},old,'주방 티켓 생성 시점 변경');
   return json({revision:r.revision,kitchen_ticket_trigger:r.body.kitchen_ticket_trigger});
  }
  if(p==='/api/admin/kitchen/accounts'){
   need(req.method==='GET',405);return json((await dal.list(env,'kitchen_account')).map(publicAccount));
  }
  if(p==='/api/admin/kitchen/account'){
   need(req.method==='POST',405);const input=await body(req,4096),id=input.id||crypto.randomUUID(),old=input.id?await dal.get(env,input.id,'kitchen_account'):null;
   if(input.id)need(old&&input.revision===old.revision,409,'계정이 변경되었습니다. 다시 불러오세요.');
   need(typeof input.code==='string'&&/^[A-Za-z0-9_-]{1,30}$/.test(input.code)&&typeof input.name==='string'&&input.name.trim()&&input.name.length<=100,400,'주방 아이디·이름을 확인하세요.');
   need(!(await dal.list(env,'kitchen_account')).some(e=>e.id!==id&&e.body.code===input.code),409,'이미 쓰는 주방 아이디입니다.');
   let pin_hash=old?.body.pin_hash;
   if(input.password){need(typeof input.password==='string'&&input.password.length>=6&&input.password.length<=100,400,'주방 비밀번호는 6–100자입니다.');pin_hash=await auth.hashPassword(env,input.password)}
   need(pin_hash,400,'새 계정 비밀번호를 입력하세요.');
   need((input.active===undefined||typeof input.active==='boolean')&&(input.revoke===undefined||typeof input.revoke==='boolean'),400);
   const changed=!!(input.revoke||input.password||input.active===false);
   const value={code:input.code,name:input.name.trim(),role:'kitchen',active:input.active!==false,pin_hash,sessionVersion:(old?.body.sessionVersion||0)+(changed?1:0)};
   const saved=await dal.save(env,who.user_id,'kitchen_account',id,value,old,input.revoke?'주방 세션 강제 폐기':'주방 전용 계정 저장');return json(publicAccount(saved));
  }
  need(false,404);
 }
 if(p==='/api/kitchen/login'){
  need(req.method==='POST',405);const b=await body(req,2048),login=await auth.kitchenLogin(req,env,b.code,b.password),r=json({employee:login.who});r.headers.append('Set-Cookie',login.cookie);return r;
 }
 if(p==='/api/kitchen/logout'){need(req.method==='POST',405);const r=json({ok:true});r.headers.append('Set-Cookie',auth.clearKitchen());return r}
 const session=await auth.kitchenSession(req,env);
 need(kitchenRouteAllowed(session.who.role,p,req.method),403,'주방 화면 전용 권한입니다.');
 const reply=data=>{const r=json(data);if(session.cookie)r.headers.append('Set-Cookie',session.cookie);return r};
 if(p==='/api/kitchen/session'){need(req.method==='GET',405);return reply({employee:session.who})}
 if(p==='/api/kitchen/tickets'){need(req.method==='GET',405);return reply(await listKitchen(env))}
 if(p==='/api/kitchen/action'){
  need(req.method==='POST',405);const b=await body(req,4096);
  if(b.action==='receive')return reply(await advanceKitchen(env,session.who,b));
  need(kitchenActions.has(b.action),400,'허용되지 않은 주방 작업입니다.');
  need(b.reprint===undefined||typeof b.reprint==='boolean',400);return reply(await browserKitchenAction(env,session.who,b));
 }
 need(false,404);
}
