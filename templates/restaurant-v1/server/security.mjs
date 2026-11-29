export class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
export function need(v,status=400,message='입력 내용을 확인해 주세요.'){if(!v)throw new HttpError(status,message)}
export const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function body(req,max=1500000){need(Number(req.headers.get('Content-Length')||0)<=max,413,'파일이 너무 큽니다.');const text=await req.text();need(text.length<=max,413);try{return JSON.parse(text)}catch{throw new HttpError(400,'JSON 형식이 올바르지 않습니다.')}}
export function sameOrigin(req){const origin=new URL(req.url).origin;need(req.headers.get('Origin')===origin,403,'관리자 화면에서 다시 시도해 주세요.');need(req.headers.get('Sec-Fetch-Site')!=='cross-site',403)}
export const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
export const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export const digest=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
export function safeUrl(s){return typeof s==='string'&&s.length<2000&&(/^(assets\/|\/media\/)/.test(s)||/^https:\/\//.test(s))&&!/[<>"\u0000-\u001f]/.test(s)}
export function email(s){return typeof s==='string'&&s.length<200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)}
