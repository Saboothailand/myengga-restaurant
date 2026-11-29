import {need,hex,json} from './security.mjs';
const enc=new TextEncoder(),sessionName='__Host-restaurant-template_session';
const fromHex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
async function key(env){need(/^[a-f0-9]{64}$/i.test(env.ACCOUNTS_SESSION_WRAP_KEY||''),503,'로그인 연결 설정이 필요합니다.');return crypto.subtle.importKey('raw',fromHex(env.ACCOUNTS_SESSION_WRAP_KEY),'AES-GCM',false,['encrypt','decrypt'])}
async function seal(env,name,data){const iv=crypto.getRandomValues(new Uint8Array(12)),b=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(env.APP_ORIGIN+'|'+name)},await key(env),enc.encode(JSON.stringify(data)));return hex(iv)+hex(new Uint8Array(b))}
async function unseal(req,env,name){try{const s=(req.headers.get('Cookie')||'').split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1);if(!s||s.length>4096||!/^[a-f0-9]+$/.test(s))return null;const b=fromHex(s),p=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:enc.encode(env.APP_ORIGIN+'|'+name)},await key(env),b.subarray(12));const d=JSON.parse(new TextDecoder().decode(p));return d.expires>Date.now()?d:null}catch{return null}}
const cookie=(n,v,age)=>`${n}=${v}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
export async function admin(req,env){
 if(env.LOCAL_ADMIN==='true'&&['127.0.0.1','localhost','[::1]'].includes(new URL(req.url).hostname))return {user_id:'local-preview',name:'로컬 미리보기',local:true};
 const session=await unseal(req,env,sessionName);need(session?.kind==='site-admin',401,'관리자 계정으로 로그인해 주세요.');
 const {digest}=await import('./security.mjs');need(env.ADMIN_PASSWORD_HASH&&session.credential===await digest(env.ADMIN_PASSWORD_HASH),401,'관리자 계정으로 다시 로그인해 주세요.');
 return {user_id:'restaurant-template-site-admin',name:'식당 관리자',site_id:'restaurant-template'}
}
export async function auth(req,env){return new Response(null,{status:204,headers:{'Set-Cookie':cookie(sessionName,'',0),'Cache-Control':'no-store'}})}

export async function passwordSignIn(req,env,input){
 need(env.ADMIN_PASSWORD_HASH&&env.ACCOUNTS_SESSION_WRAP_KEY,503,'관리자 로그인 설정이 필요합니다.');
 const {rate}=await import('./dal.mjs');const {digest}=await import('./security.mjs');const ip=req.headers.get('CF-Connecting-IP')||'local';await rate(env,'password:'+await digest(ip+'|'+new Date().toISOString().slice(0,10)+'|'+env.ACCOUNTS_SESSION_WRAP_KEY),5,900);
 const expected=env.ADMIN_PASSWORD_HASH.split(':');need(expected.length===3,503);const [iterations,salt,hash]=expected;const password=typeof input.password==='string'&&input.password.length<200?input.password:'';const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);const computed=hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:fromHex(salt),iterations:Number(iterations),hash:'SHA-256'},material,256)));let different=computed.length^hash.length;for(let i=0;i<hash.length;i++)different|=computed.charCodeAt(i)^hash.charCodeAt(i);need(different===0&&input.username==='admin',401,'아이디 또는 비밀번호를 확인해 주세요.');
 const age=7200;return jsonWithCookie({ok:true},cookie(sessionName,await seal(env,sessionName,{kind:'site-admin',credential:await digest(env.ADMIN_PASSWORD_HASH),expires:Date.now()+age*1000}),age));
}
function jsonWithCookie(data,c){const response=json(data);response.headers.append('Set-Cookie',c);return response}
