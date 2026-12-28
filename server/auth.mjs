import {need,hex,json} from './security.mjs';
import {passwordKey} from './password-kdf.mjs';
const enc=new TextEncoder(),sessionName='__Host-myengga_session';
export const ADMIN_SESSION_SECONDS=365*24*60*60;
const LEGACY_REFRESH_WINDOW_MS=7*24*60*60*1000,validatedRequests=new WeakMap();
const fromHex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
async function key(env){need(/^[a-f0-9]{64}$/i.test(env.ACCOUNTS_SESSION_WRAP_KEY||''),503,'로그인 연결 설정이 필요합니다.');return crypto.subtle.importKey('raw',fromHex(env.ACCOUNTS_SESSION_WRAP_KEY),'AES-GCM',false,['encrypt','decrypt'])}
async function seal(env,name,data){const iv=crypto.getRandomValues(new Uint8Array(12)),b=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(env.APP_ORIGIN+'|'+name)},await key(env),enc.encode(JSON.stringify(data)));return hex(iv)+hex(new Uint8Array(b))}
async function unseal(req,env,name){try{const s=(req.headers.get('Cookie')||'').split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1);if(!s||s.length>4096||!/^[a-f0-9]+$/.test(s))return null;const b=fromHex(s),p=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:enc.encode(env.APP_ORIGIN+'|'+name)},await key(env),b.subarray(12));const d=JSON.parse(new TextDecoder().decode(p));return d.expires>Date.now()?d:null}catch{return null}}
const cookie=(n,v,age)=>`${n}=${v}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
async function issueAdminCookie(env,credential){
 const expires=Date.now()+ADMIN_SESSION_SECONDS*1000;
 const session={kind:'site-admin',credential,expires,fixedExpiry:true};
 return cookie(sessionName,await seal(env,sessionName,session),ADMIN_SESSION_SECONDS);
}
export async function admin(req,env){
 if(env.LOCAL_ADMIN==='true'&&['127.0.0.1','localhost','[::1]'].includes(new URL(req.url).hostname))return {user_id:'local-preview',name:'로컬 미리보기',local:true};
 const session=await unseal(req,env,sessionName);need(session?.kind==='site-admin',401,'관리자 계정으로 로그인해 주세요.');
 const {digest}=await import('./security.mjs');need(env.ADMIN_PASSWORD_HASH&&session.credential===await digest(env.ADMIN_PASSWORD_HASH),401,'관리자 계정으로 다시 로그인해 주세요.');
 validatedRequests.set(req,session);
 return {user_id:'myengga-site-admin',name:'명가 관리자',site_id:'myengga'}
}
export async function auth(req,env){return new Response(null,{status:204,headers:{'Set-Cookie':cookie(sessionName,'',0),'Cache-Control':'no-store'}})}

export async function passwordSignIn(req,env,input){
 need(env.ADMIN_PASSWORD_HASH&&env.ACCOUNTS_SESSION_WRAP_KEY,503,'관리자 로그인 설정이 필요합니다.');
 const {rate}=await import('./dal.mjs');const {digest}=await import('./security.mjs');const ip=req.headers.get('CF-Connecting-IP')||'local';await rate(env,'password:'+await digest(ip+'|'+new Date().toISOString().slice(0,10)+'|'+env.ACCOUNTS_SESSION_WRAP_KEY),5,900);
 const expected=env.ADMIN_PASSWORD_HASH.split(':');need(expected.length===3,503);const [iterations,salt,hash]=expected;const rounds=Number(iterations);need(Number.isInteger(rounds)&&rounds>=100000&&rounds<=1000000&&/^[a-f0-9]{32}$/i.test(salt)&&/^[a-f0-9]{64}$/.test(hash),503,'관리자 로그인 설정을 확인해 주세요.');
 const username=typeof input?.username==='string'?input.username.trim().toLowerCase():'';
 const password=typeof input?.password==='string'&&input.password.length<200?input.password:'';const computed=hex(await passwordKey(password,fromHex(salt),rounds));let different=computed.length^hash.length;for(let i=0;i<hash.length;i++)different|=computed.charCodeAt(i)^hash.charCodeAt(i);need(different===0&&username==='admin',401,'아이디 또는 비밀번호를 확인해 주세요.');
 return jsonWithCookie({ok:true},await issueAdminCookie(env,await digest(env.ADMIN_PASSWORD_HASH)));
}
// Upgrade existing rolling sessions when they would have renewed, then use a fixed expiry.
export async function upgradeAdminSession(req,env,headers){
 const session=validatedRequests.get(req);
 if(!session||session.fixedExpiry===true)return;
 if(session.expires-Date.now()>ADMIN_SESSION_SECONDS*1000-LEGACY_REFRESH_WINDOW_MS)return;
 headers.append('Set-Cookie',await issueAdminCookie(env,session.credential));
 headers.set('Cache-Control','no-store');
}
function jsonWithCookie(data,c){const response=json(data);response.headers.append('Set-Cookie',c);return response}
