import {body,json,need,sameOrigin} from './security.mjs';
import * as dal from './pos-dal.mjs';
import {employeeActive,verifyOrderEmployeePassword} from './pos-auth.mjs';
import {rate} from './dal.mjs';
import {bangkokToday} from '../dist/reservation-calendar.mjs';
export function punchData(employee,action,records,last,stamp=new Date()){
 need(['in','out'].includes(action),400,'action');const at=stamp.toISOString(),date=bangkokToday(stamp),time=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(stamp);
 need(!last?.[action]||stamp-Date.parse(last[action])>=300000,409,'duplicate_punch');
 const open=records.filter(r=>r.body.employeeId===employee.id&&r.body.clockIn&&!r.body.clockOut).sort((a,b)=>b.body.clockIn.localeCompare(a.body.clockIn));
 let previous,data;
 if(action==='in'){
  need(!open.length,409,'missing_checkout');need(!records.some(r=>r.body.employeeId===employee.id&&r.body.date===date),409,'already_recorded');
  data={employeeId:employee.id,employeeCode:employee.body.code,employeeName:employee.body.name,date,status:'present',start:time,end:'',checkoutDate:date,clockIn:at,clockOut:null,weekdayOT:0,offdayOT:0,holidayOT:0,note:'',source:'self',approvalStatus:'pending',approvedBy:null};
 }else{
  previous=open[0];need(previous&&stamp-Date.parse(previous.body.clockIn)<=48*3600000,409,'missing_checkin');need(previous.body.source==='self',409,'admin_review');
  data={...previous.body,end:time,checkoutDate:date,clockOut:at,approvalStatus:'pending',approvedBy:null};
 }
 return {previous,data,last:{...last,[action]:at}};
}
export async function selfAttendanceAPI(req,env){if(new URL(req.url).pathname!=='/api/attendance/punch')return null;need(req.method==='POST',405);sameOrigin(req);const b=await body(req,2048);
 try{await rate(env,'attendance-network:'+dal.company(env)+':'+(req.headers.get('CF-Connecting-IP')||'local'),30,600)}catch{need(false,429,'rate_limit')}
 const e=await dal.employeeByCode(env,String(b.code||'').trim());need(employeeActive(e)&&e.body.pin_hash,401,'credentials');
 try{await verifyOrderEmployeePassword(req,env,e,b.password,true)}catch{need(false,401,'credentials')}
 const state=await dal.get(env,'attendance-punch-'+e.id,'attendance_punch_state'),records=await dal.list(env,'attendance'),p=punchData(e,b.action,records,state?.body),id=p.previous?.id||'attendance-self-'+e.id+'-'+p.data.date,statements=[],fake={...env,DB:{prepare:s=>env.DB.prepare(s),batch:async s=>{statements.push(...s)}}};
 await dal.saveLocal(fake,e.id,'attendance',id,p.data,p.previous,'직원 직접 출퇴근 · 승인 대기');await dal.saveLocal(fake,e.id,'attendance_punch_state','attendance-punch-'+e.id,p.last,state,'출퇴근 중복 방지');try{await env.DB.batch(statements)}catch{need(false,409,'duplicate_punch')}
 return json({ok:true,action:b.action,at:p.data[b.action==='in'?'clockIn':'clockOut'],approvalStatus:'pending'});
}
