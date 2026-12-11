import {queueMail,mailJobs,mailResult} from './dal.mjs';
import {mailKey} from './mail-secret.mjs';
import {need,email} from './security.mjs';
export const mailReady=async(env,s)=>!!(await mailKey(env))&&email(s.restaurantEmail)&&email(s.fromEmail);
export async function notify(env,settings,b,kind){need(await mailReady(env,settings),503,'발신 이메일과 Resend 연결을 확인해 주세요.');const confirmed=kind==='confirmed',subject=confirmed?'[명가] 예약이 확정되었습니다':'[명가] 예약 요청이 접수되었습니다';const details=`${b.name} 님\n${b.date} ${b.time} (태국 시간 / Bangkok UTC+7)\n${b.guests}명 · ${b.space}\n연락처: ${b.phone}\n${b.notes}\n\n${confirmed?'매장에서 뵙겠습니다.':'매장 확인 후 확정 이메일을 보내드립니다.'}`;
for(const recipient of new Set([b.email,settings.restaurantEmail]))await queueMail(env,b.requestId,kind,recipient,{from:settings.fromEmail,to:[recipient],reply_to:settings.restaurantEmail,subject,text:subject+'\n\n'+details});return deliver(env,b.requestId)}
// Provider diagnostics stay in the administrator-only mail job record, never the public booking response.
export function safeMailError(value){return String(value||'').replace(/re_[A-Za-z0-9_-]{10,}/g,'[REDACTED]').replace(/Bearer\s+\S+/gi,'Bearer [REDACTED]').replace(/\s+/g,' ').slice(0,280)}
export async function deliver(env,id){
 const apiKey=await mailKey(env),jobs=await mailJobs(env,id);let pending=0;
 for(const job of jobs){
  let failure='메일 발송을 완료하지 못했습니다. 관리자에서 재시도해 주세요.';
  try{
   const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':'myengga-'+job.id},body:job.payload,signal:AbortSignal.timeout(12000)});
   const result=await r.json().catch(()=>({}));
   if(!r.ok||!result.id){failure='메일 제공사 응답 '+r.status+' · '+safeMailError([result.name,result.message].filter(Boolean).join(': '));throw Error('provider_rejected')}
   await mailResult(env,job.id,'sent',result.id);
  }catch{pending++;await mailResult(env,job.id,'failed',null,failure)}
 }
 return {sent:pending===0,pending};
}
