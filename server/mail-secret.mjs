import {need,hex} from './security.mjs';import {privateMail,setPrivateMail,privateGemini,setPrivateGemini} from './dal.mjs';
const enc=new TextEncoder(),decode=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
async function key(env){need(/^[a-f0-9]{64}$/i.test(env.ACCOUNTS_SESSION_WRAP_KEY||''),503,'서버 암호화 설정이 필요합니다.');return crypto.subtle.importKey('raw',decode(env.ACCOUNTS_SESSION_WRAP_KEY),'AES-GCM',false,['encrypt','decrypt'])}
// `purpose` is authenticated with the value, so one stored key cannot be used in place of the other.
async function seal(env,value,purpose){const iv=crypto.getRandomValues(new Uint8Array(12)),b=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(purpose)},await key(env),enc.encode(value));return {iv:hex(iv),cipher:hex(new Uint8Array(b))}}
async function open(env,value,purpose){if(!value)return '';try{return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(value.iv),additionalData:enc.encode(purpose)},await key(env),decode(value.cipher)))}catch{return ''}}
export async function saveMailKey(env,value,actor){need(typeof value==='string'&&/^re_[A-Za-z0-9_-]{16,180}$/.test(value),400,'Resend API 키 형식을 확인해 주세요.');await setPrivateMail(env,await seal(env,value,'myengga-resend'),actor)}
export async function mailKey(env){if(env.RESEND_API_KEY)return env.RESEND_API_KEY;return open(env,await privateMail(env),'myengga-resend')}
export const geminiKeyFormat=value=>typeof value==='string'&&/^[A-Za-z0-9._-]{20,200}$/.test(value);
export async function saveGeminiKey(env,value,actor,checked){await setPrivateGemini(env,{...await seal(env,value,'myengga-gemini'),checked},actor)}
export async function geminiKeyState(env){const stored=await privateGemini(env);return {saved:!!(await geminiKey(env)),checked:stored?.checked!==false}}
// The key saved in admin settings wins, so replacing it there always takes effect.
export async function geminiKey(env){return await open(env,await privateGemini(env),'myengga-gemini')||env.GEMINI_API_KEY||''}
