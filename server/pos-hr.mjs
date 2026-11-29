import {body} from './vendor/gmp/accounts-security.mjs';
import {calculatePayroll} from './vendor/gmp/payroll/payroll-engine.mjs';
import {need,json} from './security.mjs';
import * as dal from './pos-dal.mjs';
import {bangkokToday} from '../dist/reservation-calendar.mjs';
const amount=(n,max=100000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const iso=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
export function validatePayProfile(p){
 need(p&&['monthly','daily'].includes(p.payType)&&amount(p.baseMinor)&&amount(p.dailyMinor)&&Number.isInteger(p.cutoffDay)&&p.cutoffDay>=0&&p.cutoffDay<=31&&Number.isInteger(p.payDay)&&p.payDay>=0&&p.payDay<=31&&[0,1].includes(p.payMonthOffset)&&['pending_registration','section_33','exempt','not_applicable'].includes(p.ssoStatus)&&['auto','manual'].includes(p.ssoMode||'auto')&&(!p.hireDate||iso(p.hireDate))&&(!p.endDate||iso(p.endDate))&&amount(p.manualSsoMinor||0),400,'급여 금액·마감일·지급일을 확인해 주세요.');
 return p;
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
export function payrollResult(period,profile,input){
 const p=validatePayProfile(profile),dates=payDates(period,p);
 const fields=['daysWorked','absentDays','weekdayOT','offdayOT','holidayDays'];for(const k of fields)need(Number.isFinite(input[k]??0)&&(input[k]??0)>=0&&(input[k]??0)<=(k.endsWith('OT')?744:31),400,'근무일·시간을 확인해 주세요.');
 for(const k of ['advanceMinor','uniformMinor','nopayMinor','otherMinor'])need(amount(input[k]||0),400,'공제 금액을 확인해 주세요.');
 const args={pay_type:p.payType,base_salary:p.baseMinor/100,daily_rate:p.dailyMinor/100,max_days:31,days_worked:Number(input.daysWorked||0),sick_days:0,personal_days:0,absent_days:Number(input.absentDays||0),ot_weekday_hours:Number(input.weekdayOT||0),ot_offday_hours:Number(input.offdayOT||0),holiday_days:Number(input.holidayDays||0),advance:(input.advanceMinor||0)/100,uniform_deduct:(input.uniformMinor||0)/100,nopay_deduct:(input.nopayMinor||0)/100,other_deduct:(input.otherMinor||0)/100,pay_period_start:dates.start,pay_period_end:dates.end,hire_date:p.hireDate||null,termination_date:p.endDate||null,sso_profile:{sso_status:p.ssoStatus,sso_calc_mode:p.ssoMode||'auto'},stored_employee_sso:(p.manualSsoMinor||0)/100};
 const result=calculatePayroll(args),minor=Object.fromEntries(Object.entries(result).map(([k,v])=>[k,Math.round(v*100)]));need(Object.values(minor).every(Number.isSafeInteger),400,'급여 계산 결과를 확인해 주세요.');
 return {...dates,amountsMinor:minor,reviewRequired:p.ssoStatus==='pending_registration'};
}
export async function hrAPI(req,env,who){
 const u=new URL(req.url),p=u.pathname;
 if(p==='/api/admin/pos/payroll'){
  if(req.method==='GET'){const period=u.searchParams.get('period')||bangkokToday().slice(0,7);need(/^20\d{2}-(0[1-9]|1[0-2])$/.test(period),400);return json((await dal.list(env,'payroll')).filter(r=>r.body.period===period))}
  const b=await body(req,16384),e=await dal.get(env,b.employeeId,'employee');need(e,404,'직원을 찾을 수 없습니다.');const result=payrollResult(b.period,e.body.payroll,b.input||{}),id='payroll-'+e.id+'-'+b.period,old=await dal.get(env,id,'payroll');need((b.revision||0)===(old?.revision||0),409,'급여 내용이 변경되었습니다. 새로 불러와 주세요.');const value={period:b.period,employeeId:e.id,employeeCode:e.body.code,employeeName:e.body.name,status:'draft',profile:e.body.payroll,input:b.input||{},...result,calculatedAt:new Date().toISOString()};const record=await dal.save(env,who.user_id,'payroll',id,value,old,'직원 급여 계산·저장');return json(record)
 }
 return null;
}
