import {employeeProfileDefaults} from './employee-profile.mjs';
import {body} from './vendor/gmp/accounts-security.mjs';
import {calculatePayroll,getSsoLimitsForDate,resolveSsoForPayroll,DEFAULT_SSO_EMPLOYER_RATE} from './vendor/gmp/payroll/payroll-engine.mjs';
import {estimateOtPay,DEFAULT_OT_SALARY_CONFIG,classifyPayrollTermination,isEmployeeSalaryHoldActive} from './vendor/gmp/erp-hr.mjs';
import {need,json} from './security.mjs';
import * as dal from './pos-dal.mjs';
import {bangkokToday} from '../dist/reservation-calendar.mjs';
const amount=(n,max=100000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const iso=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
export function validatePayProfile(p){
 need(p&&['monthly','daily'].includes(p.payType)&&amount(p.baseMinor)&&amount(p.dailyMinor)&&Number.isInteger(p.cutoffDay)&&p.cutoffDay>=0&&p.cutoffDay<=31&&Number.isInteger(p.payDay)&&p.payDay>=0&&p.payDay<=31&&[0,1].includes(p.payMonthOffset)&&['pending_registration','section_33','exempt','not_applicable'].includes(p.ssoStatus)&&['auto','manual'].includes(p.ssoMode||'auto')&&(!p.hireDate||iso(p.hireDate))&&(!p.endDate||iso(p.endDate))&&amount(p.manualSsoMinor||0),400,'급여 금액·마감일·지급일을 확인해 주세요.');
 need((p.workStart===undefined||p.workStart===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(p.workStart))&&(p.workEnd===undefined||p.workEnd===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(p.workEnd)),400,'근무 시작·종료 시각을 확인해 주세요.');need((p.paymentMethod===undefined||['bank','cash'].includes(p.paymentMethod))&&(p.hold===undefined||typeof p.hold==='boolean')&&(!p.endDate||!p.hireDate||p.endDate>=p.hireDate),400,'지급 방식·입퇴사일을 확인해 주세요.');const w=p.withholding||{mode:'none',value:0};need(['none','fixed','percent'].includes(w.mode)&&Number.isFinite(w.value)&&w.value>=0&&w.value<=(w.mode==='percent'?100:1000000),400,'원천징수 설정을 확인해 주세요.');return p;
}
const dateInMonth=(year,month,day)=>new Date(Date.UTC(year,month-1,Math.min(day,new Date(Date.UTC(year,month,0)).getUTCDate()))).toISOString().slice(0,10);
export function payDates(period,p){
 need(/^20\d{2}-(0[1-9]|1[0-2])$/.test(period||''),400,'급여 월을 확인해 주세요.');const y=Number(period.slice(0,4)),m=Number(period.slice(5)),last=new Date(Date.UTC(y,m,0)).getUTCDate();
 const end=p.cutoffDay?dateInMonth(y,m,p.cutoffDay):dateInMonth(y,m,last);
 const previousEnd=dateInMonth(y,m-1,p.cutoffDay||31),next=new Date(previousEnd+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);
 const start=p.cutoffDay?next.toISOString().slice(0,10):period+'-01';
 const payBase=new Date(Date.UTC(y,m-1+p.payMonthOffset,1)),py=payBase.getUTCFullYear(),pm=payBase.getUTCMonth()+1;
 return {start,end,payDate:dateInMonth(py,pm,p.payDay||31)};
}
export function payrollResult(period,profile,input,otPolicy=DEFAULT_OT_SALARY_CONFIG){
 const p=validatePayProfile(profile),dates=payDates(period,p);
 const fields=['daysWorked','absentDays','weekdayOT','offdayOT','holidayOT','holidayDays'];for(const k of fields)need(Number.isFinite(input[k]??0)&&(input[k]??0)>=0&&(input[k]??0)<=(k.endsWith('OT')?744:31),400,'근무일·시간을 확인해 주세요.');
 for(const k of ['advanceMinor','uniformMinor','nopayMinor','otherMinor','weekdayOTMinor','offdayOTMinor','holidayOTMinor'])need(amount(input[k]||0),400,'공제 금액을 확인해 주세요.');
 const args={pay_type:p.payType,base_salary:p.baseMinor/100,daily_rate:p.dailyMinor/100,max_days:31,days_worked:Number(input.daysWorked||0),sick_days:0,personal_days:0,absent_days:Number(input.absentDays||0),ot_weekday_hours:Number(input.weekdayOT||0),ot_offday_hours:Number(input.offdayOT||0),holiday_days:Number(input.holidayDays||0),advance:(input.advanceMinor||0)/100,uniform_deduct:(input.uniformMinor||0)/100,nopay_deduct:(input.nopayMinor||0)/100,other_deduct:(input.otherMinor||0)/100,pay_period_start:dates.start,pay_period_end:dates.end,hire_date:p.hireDate||null,termination_date:p.endDate||null,sso_profile:{sso_status:p.ssoStatus,sso_calc_mode:p.ssoMode||'auto'},stored_employee_sso:(p.manualSsoMinor||0)/100};
 const result=calculatePayroll({...args,ot_weekday_hours:0,ot_offday_hours:0}),employee=p.payType==='daily'?{daily_wage:p.dailyMinor/100}:{salary:p.baseMinor/100};need(input.otMode===undefined||['hours','manual'].includes(input.otMode),400,'OT 입력 방식을 확인해 주세요.');const ot=Object.fromEntries([['weekday','weekdayOT'],['weekend','offdayOT'],['holiday','holidayOT']].map(([type,key])=>[key,input.otMode==='manual'?(input[key+'Minor']||0)/100:estimateOtPay(employee,otPolicy,type,input[key]||0).ot_amount]));
 result.hourly_rate=(p.payType==='daily'?p.dailyMinor/100:p.baseMinor/100/otPolicy.standard_work_days_per_month)/otPolicy.standard_work_hours_per_day;result.ot_rate=result.hourly_rate;result.ot_weekday_pay=ot.weekdayOT;result.ot_offday_pay=ot.offdayOT;result.ot_holiday_pay=ot.holidayOT;result.total_ot=ot.weekdayOT+ot.offdayOT+ot.holidayOT;result.total_earnings=result.base_earned+result.holiday_pay+result.total_ot;
 const sso=resolveSsoForPayroll({actualWage:result.total_earnings-result.absent_deduct,limits:getSsoLimitsForDate(dates.end),employerRate:DEFAULT_SSO_EMPLOYER_RATE,profile:args.sso_profile,storedEmployeeSso:args.stored_employee_sso,payType:p.payType});result.total_deductions=result.total_deductions-result.sso+sso.employeeSso;result.sso=sso.employeeSso;result.sso_contributable_wage=sso.contributableWage;result.sso_employer_contribution=sso.employerSso;const w=p.withholding||{mode:'none',value:0};result.withholding=Math.round((w.mode==='fixed'?w.value:w.mode==='percent'?result.total_earnings*w.value/100:0)*100)/100;result.total_deductions+=result.withholding;result.net_pay=result.total_earnings-result.total_deductions;const minor=Object.fromEntries(Object.entries(result).map(([k,v])=>[k,Math.round(v*100)]));need(Object.values(minor).every(Number.isSafeInteger),400,'급여 계산 결과를 확인해 주세요.');
 const termination=classifyPayrollTermination({employment_status:p.endDate?'terminated':'active',termination_date:p.endDate||null,is_active:true},Number(period.slice(0,4)),Number(period.slice(5)),{mode:p.cutoffDay===0?'calendar_month':'saboo_26_25'});if(termination){termination.isFinalPayPeriod=!!p.endDate&&p.endDate>=dates.start&&p.endDate<=dates.end}return {...dates,amountsMinor:minor,otPolicy,termination,hold:isEmployeeSalaryHoldActive({salary_hold_at:p.hold?'configured':null},Number(period.slice(0,4)),Number(period.slice(5))),reviewRequired:p.ssoStatus==='pending_registration'};
}
export async function hrAPI(req,env,who){
 const u=new URL(req.url),p=u.pathname;
 if(p==='/api/admin/pos/payroll-settings'){
  const old=await dal.get(env,'payroll-ot-policy','policy');if(req.method==='GET')return json({revision:old?.revision||0,body:old?.body||DEFAULT_OT_SALARY_CONFIG});const b=await body(req,2048);need(b.revision===(old?.revision||0),409);const keys=Object.keys(DEFAULT_OT_SALARY_CONFIG),next=Object.fromEntries(keys.map(k=>[k,b.body?.[k]]));for(const[k,v]of Object.entries(next))need(Number.isFinite(v)&&v>0&&v<=(k==='standard_work_days_per_month'?31:k==='standard_work_hours_per_day'?24:10),400,'OT 계산 기준을 확인해 주세요.');return json(await dal.save(env,who.user_id,'policy','payroll-ot-policy',next,old,'관리자 OT 계산 기준 변경'))
 }
 if(p==='/api/admin/pos/order-accounts'){
  need(req.method==='GET',405);
  const employees=new Map((await dal.list(env,'employee')).map(e=>[e.body.code,e]));
  return json((await dal.list(env,'order_account')).map(a=>{const e=employees.get(a.body.code);return {code:a.body.code,active:a.body.active,employeeId:e?.id||null,employeeName:e?.body.name||null}}));
 }
 if(p==='/api/admin/pos/roster'){
  need(req.method==='GET',405);return json((await dal.allEmployees(env)).map(e=>({id:e.id,code:e.body.code,name:e.body.name,role:e.body.role,active:e.body.active,revision:e.revision,deleted:!!e.deleted_at,employmentStatus:e.body.employmentStatus||(e.body.payroll?.endDate&&e.body.payroll.endDate<=bangkokToday()?'terminated':e.body.active?'active':'paused'),payroll:e.body.payroll||null,hasPhoto:!!e.body.photo_path,photo_path:e.body.photo_path||'',photo:'/api/hr/employees/'+encodeURIComponent(e.body.code)+'/photo?employeeId='+encodeURIComponent(e.id),hasPassword:!!e.body.pin_hash,profile:{...employeeProfileDefaults(),...e.body.profile}})))
 }
 if(p==='/api/admin/pos/payroll'){
  if(req.method==='GET'){const period=u.searchParams.get('period')||bangkokToday().slice(0,7);need(/^20\d{2}-(0[1-9]|1[0-2])$/.test(period),400);return json((await dal.list(env,'payroll')).filter(r=>r.body.period===period))}
  const b=await body(req,16384);
  if(['record_paid','undo_paid'].includes(b.action)){
   const old=await dal.get(env,b.id,'payroll');need(old&&old.revision===b.revision,409,'급여 내용이 변경되었습니다. 새로 불러와 주세요.');const paying=b.action==='record_paid';need(paying?old.body.paymentStatus!=='paid':old.body.paymentStatus==='paid',409);need(typeof b.reason==='string'&&b.reason.trim().length>=2&&b.reason.length<=300,400,'지급 기록 사유를 입력해 주세요.');if(paying)need(iso(b.paidDate)&&['bank','cash'].includes(b.paymentMethod)&&!old.body.profile.hold,400,'지급일·방식 및 보류 여부를 확인해 주세요.');
   return json(await dal.save(env,who.user_id,'payroll',old.id,{...old.body,paymentStatus:paying?'paid':'unpaid',payment:paying?{date:b.paidDate,method:b.paymentMethod,by:who.user_id,recordedAt:new Date().toISOString(),reason:b.reason.trim()}:null},old,b.reason.trim()))
  }
  const e=(await dal.allEmployees(env)).find(e=>e.id===b.employeeId);need(e,404,'직원을 찾을 수 없습니다.');const otPolicy=(await dal.get(env,'payroll-ot-policy','policy'))?.body||DEFAULT_OT_SALARY_CONFIG,result=payrollResult(b.period,e.body.payroll,b.input||{},otPolicy),id='payroll-'+e.id+'-'+b.period,old=await dal.get(env,id,'payroll');need((b.revision||0)===(old?.revision||0),409,'급여 내용이 변경되었습니다. 새로 불러와 주세요.');need(old?.body.paymentStatus!=='paid',409,'지급 기록이 있는 급여는 먼저 지급 기록을 정정해 주세요.');
  const value={period:b.period,employeeId:e.id,employeeCode:e.body.code,employeeName:e.body.name,employeePhoto:!!e.body.photo_path,employmentStatus:e.body.employmentStatus||'active',status:'draft',paymentStatus:'unpaid',profile:e.body.payroll,input:b.input||{},...result,calculatedAt:new Date().toISOString()};return json(await dal.save(env,who.user_id,'payroll',id,value,old,'직원 급여 계산·저장'))
 }
 return null;
}
