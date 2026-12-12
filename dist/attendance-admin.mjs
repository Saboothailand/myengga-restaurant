import {ew} from './eighth-words.mjs';import {opsLanguage} from './operations-i18n.mjs';
import {el,today,field,select,value,btn,table,context,modal} from './pos-admin.mjs';
import {downloadCSV} from './admin-export.mjs';
const states=[['present','출근'],['half_day','반일 근무'],['absent','결근'],['leave','휴가'],['off','휴무'],['holiday','공휴일']];
export async function mountAttendance(options){const c=context(options);c.box.append(btn(ew('compare',opsLanguage()),()=>{location.href='/admin?section=workforce'}));let month=today().slice(0,7),employees=[];
 async function editor(record){const b=record?.body||{}, {d,h}=modal(record?'출퇴근 수정':'출퇴근 등록'),form=el('form'),employee=select('직원',employees.map(e=>[e.id,e.code+' · '+e.name]),b.employeeId||employees[0]?.id),date=field('근무일',b.date||today(),'date'),status=select('근무 상태',states,b.status||'present'),start=field('출근 시각 · 태국',b.start||'','time'),end=field('퇴근 시각 · 태국',b.end||'','time'),checkout=field('퇴근일 · 야간 근무 시 다음 날',b.checkoutDate||'','date'),note=field('메모',b.note||''),fields={weekdayOT:field('승인 평일 OT · 시간',b.weekdayOT||0,'number'),offdayOT:field('승인 휴무일 OT · 시간',b.offdayOT||0,'number'),holidayOT:field('승인 공휴일 OT · 시간',b.holidayOT||0,'number')};const employeePhoto=el('div',undefined,'attendance-employee-photo');
 const employeeField=el('div',undefined,'attendance-employee');
 employeeField.append(employeePhoto,employee.node);
 function showEmployeePhoto(){
  const selected=employees.find(e=>e.id===value(employee));
  const fallback=el('span',selected?'No employee photo':'No employee selected');
  employeePhoto.replaceChildren(fallback);
  if(selected?.hasPhoto){
   const image=el('img');
   image.alt=selected.name;
   image.addEventListener('error',()=>image.replaceWith(fallback),{once:true});
   image.src=selected.photo;
   employeePhoto.replaceChildren(image);
  }
  return selected;
 }
 showEmployeePhoto();
 employee.input.onchange=()=>{
  const selected=showEmployeePhoto();
  start.input.value=selected?.payroll?.workStart||'';
  end.input.value=selected?.payroll?.workEnd||'';
 };
 for(const f of Object.values(fields)){f.input.min=0;f.input.max=24;f.input.step='.5'}form.append(employeeField,date.node,status.node,start.node,end.node,checkout.node,...Object.values(fields).map(f=>f.node),note.node);const save=el('button','기록 저장','primary');form.append(save);form.onsubmit=async event=>{event.preventDefault();save.disabled=true;try{await c.post('/api/admin/pos/attendance',{id:record?.id,revision:record?.revision,employeeId:value(employee),date:value(date),status:value(status),start:value(start),end:value(end),checkoutDate:value(checkout),note:value(note),...Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,Number(value(f))]))});d.close();await draw()}catch(error){let m=form.querySelector('[role=alert]');if(!m){m=el('p');m.setAttribute('role','alert');form.prepend(m)}m.textContent=error.message}finally{save.disabled=false}};h.append(form)}
 async function draw(){const [all,result]=await Promise.all([c.api('/api/admin/pos/roster'),c.api('/api/admin/pos/attendance?period='+month)]);if(!c.active())return;employees=all.filter(e=>!e.deleted);c.box.replaceChildren();c.box.append(btn(ew('compare',opsLanguage()),()=>{location.href='/admin?section=workforce'}));const controls=el('div',undefined,'filters'),period=field('출퇴근 월',month,'month');period.input.onchange=()=>{month=value(period);c.run(draw)()};controls.append(period.node,btn('출퇴근 등록',c.run(()=>editor()),'primary'),btn('CSV 다운로드',()=>downloadCSV('myengga-attendance-'+month+'.csv',['날짜','직원번호','이름','출근','퇴근일','퇴근','상태','평일OT','휴무OT','공휴일OT'],result.records.map(r=>{const b=r.body;return [b.date,b.employeeCode,b.employeeName,b.start,b.checkoutDate,b.end,states.find(s=>s[0]===b.status)?.[1],b.weekdayOT,b.offdayOT,b.holidayOT]}))));c.box.append(controls,table(['날짜','직원','출근','퇴근','상태','승인 OT','관리'],result.records.sort((a,b)=>b.body.date.localeCompare(a.body.date)).map(r=>{const b=r.body,actions=el('div',undefined,'actions');if(b.approvalStatus==='pending')actions.append(btn('승인',c.run(async()=>{await c.post('/api/admin/pos/attendance',{...b,id:r.id,revision:r.revision});await draw()})));actions.append(btn('수정',c.run(()=>editor(r))),btn('보관',c.run(async()=>{await c.post('/api/admin/pos/attendance',{...b,id:r.id,revision:r.revision,remove:true,label:b.employeeName+' · '+b.date});await draw()})));return [b.date,b.employeeName+' · '+b.employeeCode,b.start||'—',(b.checkoutDate&&b.checkoutDate!==b.date?b.checkoutDate+' ':'')+(b.end||'—'),(b.approvalStatus==='pending'?'승인 대기 · ':'')+(b.missingCheckout?'퇴근 누락 · ':'')+states.find(s=>s[0]===b.status)?.[1],(b.weekdayOT||0)+(b.offdayOT||0)+(b.holidayOT||0)+'시간',actions]})));if(!result.records.length)c.box.append(el('p','해당 월의 출퇴근 기록이 없습니다.'));
 }await c.run(draw)()}
