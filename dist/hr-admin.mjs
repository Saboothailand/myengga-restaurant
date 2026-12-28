import {translated} from './settings-copy.mjs';
import {cashierAccountEditor} from './cashier-account-ui.mjs';
import {cw} from './cashier-copy.mjs';
import {withPrintHeader} from './print-header.mjs';
import {importButton} from './csv-import.mjs';
import {employeeProfileDefaults,permitStatus,maskedAccount} from './employee-profile.mjs?v=20261228-hr-names';
import {createEmployeePhotoEditor} from './employee-photo-editor.mjs';
import {buildPayrollListPrintHtml} from './vendor/erp-payroll-print.mjs';
import {downloadCSV} from './admin-export.mjs';
import {payrollListBuckets,payrollListBucketLabels} from './payroll-list-buckets.mjs';
import {el,money,today,labels,field,select,value,btn,table,context,modal} from './pos-admin.mjs';
const profileDefaults=()=>({payType:'monthly',baseMinor:0,dailyMinor:0,cutoffDay:0,payDay:0,payMonthOffset:0,ssoStatus:'pending_registration',ssoMode:'auto',manualSsoMinor:0,hireDate:'',endDate:'',workStart:'',workEnd:'',paymentMethod:'cash',hold:false,withholding:{mode:'none',value:0}});
const employment=e=>e.employmentStatus==='terminated'||e.payroll?.endDate&&e.payroll.endDate<=today()?'terminated':e.active?'active':'paused';
const employmentLabel=e=>({active:'재직',terminated:'퇴사',paused:'중지'})[employment(e)];
const isUnassigned=e=>e.name==='Employee '+e.code;
let enlargedPhoto;const showPhoto=(img)=>{enlargedPhoto?.remove();const box=el('div',undefined,'employee-photo-enlarged'),large=el('img');large.src=img.src;large.alt=img.alt;box.append(large,el('span',img.alt));document.body.append(box);enlargedPhoto=box;const r=img.getBoundingClientRect();box.style.left=Math.max(12,Math.min(innerWidth-270,r.right+12))+'px';box.style.top=Math.max(12,Math.min(innerHeight-350,r.top))+'px'};const hidePhoto=()=>{enlargedPhoto?.remove();enlargedPhoto=null};addEventListener('keydown',e=>{if(e.key==='Escape')hidePhoto()});addEventListener('scroll',hidePhoto,true);document.addEventListener('click',e=>{if(!e.target.matches('img[role=button]'))hidePhoto()});
const permitView=e=>{const box=el('span',e.profile?.workPermitExpiry||'—'),status=permitStatus(e.profile?.workPermitExpiry,today());if(status)box.append(' · ',el('strong',status==='expired'?'워크퍼밋 만료':'30일 이내 만료'));return box};
const photo=e=>{const img=el('img',undefined,'pos-photo');if(e.hasPhoto)img.src=e.photo;img.alt=e.hasPhoto?e.name:'등록 사진 없음';if(e.hasPhoto){img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label',e.name+' 사진 확대');img.onmouseenter=()=>showPhoto(img);img.onmouseleave=hidePhoto;img.onfocus=()=>showPhoto(img);img.onblur=hidePhoto;img.onclick=()=>showPhoto(img);img.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();showPhoto(img)}}}return img};
const alert=(form,error)=>{let m=form.querySelector('[role=alert]');if(!m){m=el('p');m.setAttribute('role','alert');form.prepend(m)}m.textContent=error.message};
const employeeCardCopy={
 ko:{card:'직원카드',nameMissing:'이름 미등록',photoMissing:'등록 사진 없음',id:'직원번호',role:'역할',shift:'근무 시간',hire:'입사일',end:'퇴사일',edit:'직원 정보 수정',close:'닫기',active:'재직',paused:'중지',terminated:'퇴사',staff:'일반 직원',cashier:'캐셔',manager:'매니저'},
 en:{card:'Employee card',nameMissing:'Name not registered',photoMissing:'No employee photo',id:'Employee ID',role:'Role',shift:'Work hours',hire:'Hire date',end:'Resignation date',edit:'Edit employee',close:'Close',active:'Employed',paused:'Suspended',terminated:'Resigned',staff:'Staff',cashier:'Cashier',manager:'Manager'},
 th:{card:'บัตรพนักงาน',nameMissing:'ยังไม่ได้ลงทะเบียนชื่อ',photoMissing:'ยังไม่มีรูปพนักงาน',id:'รหัสพนักงาน',role:'ตำแหน่ง',shift:'เวลาทำงาน',hire:'วันที่เริ่มงาน',end:'วันที่ลาออก',edit:'แก้ไขข้อมูลพนักงาน',close:'ปิด',active:'ทำงานอยู่',paused:'พักงาน',terminated:'ลาออก',staff:'พนักงาน',cashier:'แคชเชียร์',manager:'ผู้จัดการ'},
};
const cardText=()=>employeeCardCopy[document.documentElement.lang]||employeeCardCopy.ko;
const employeeName=employee=>[isUnassigned(employee)?cardText().nameMissing:employee.name,employee.profile?.nickname].filter(Boolean).join(' · ');
const employeeSearchText=value=>(value||'').normalize('NFKC').toLocaleLowerCase();

function showEmployeeCard(c,employee,refresh){
 const text=cardText(),employmentState=employment(employee),{d,h}=modal(text.card);
 const heading=h.querySelector('h2');
 heading.id='employee-card-'+employee.id;
 d.setAttribute('aria-labelledby',heading.id);
 d.classList.add('employee-card-dialog');
 h.querySelector('button').textContent=text.close;
 const card=el('section',undefined,'employee-profile-card'),picture=el('div',undefined,'employee-card-picture');
 const name=employeeName(employee),nameTh=employee.profile?.nameTh;
 const placeholder=()=>picture.replaceChildren(el('span',text.photoMissing));
 if(employee.hasPhoto&&employee.photo){
  const image=el('img');
  image.alt=name;
  image.addEventListener('error',placeholder,{once:true});
  image.src=employee.photo;
  picture.append(image);
 }else placeholder();
 const profile=el('div',undefined,'employee-card-profile');
 profile.append(el('h3',name));
 if(nameTh&&nameTh!==employee.name)profile.append(el('p',nameTh,'employee-card-local-name'));
 profile.append(el('span',text[employmentState],'employee-card-state'));
 const fields=el('dl');
 const {workStart,workEnd,hireDate,endDate}=employee.payroll||{};
 const entries=[
  [text.id,employee.code],
  [text.role,text[employee.role]||labels[employee.role]],
  [text.shift,workStart||workEnd?[workStart||'—',workEnd||'—'].join(' – '):'—'],
  [text.hire,hireDate||'—'],
 ];
 if(endDate)entries.push([text.end,endDate]);
 for(const [label,value] of entries){
  const row=el('div');
  row.append(el('dt',label),el('dd',value||'—'));fields.append(row);
 }
 profile.append(fields);
 card.append(picture,profile);
 const actions=el('div',undefined,'actions');
 actions.append(btn(text.edit,c.run(()=>{d.close();return employeeEditor(c,employee,refresh)}),'primary'));
 h.append(card,actions);
}
async function employeeOrders(c,employee){
 const {d,h}=modal('Order history · '+employee.name+' ('+employee.code+')');
 const month=field('Order month',today().slice(0,7),'month');
 const results=el('div');
 results.setAttribute('aria-live','polite');
 const status={pending:'Pending',confirmed:'Confirmed',closed:'Closed',cancelled:'Cancelled'};
 let request=0;
 async function draw(){
  const current=++request;
  results.textContent='Loading orders…';
  try{
   const query=new URLSearchParams({employeeId:employee.id,period:value(month)});
   const orders=await c.api('/api/admin/pos/employee-orders?'+query);
   if(!d.open||current!==request)return;
   if(!orders.length){
    results.textContent='No orders recorded for this employee in this month.';
    return;
   }
   const rows=orders.map(order=>{
    const lines=el('ul');
    for(const line of order.lines){
     const dish=[line.name?.ko||line.name?.th||line.name?.my,line.variant].filter(Boolean).join(' · ');
     const requests=[...(line.requestOptions||[]).map(option=>option.ko),line.note].filter(Boolean);
     lines.append(el('li',dish+' × '+line.quantity+(requests.length?' · '+requests.join(', '):'')));
    }
    return [
     order.date+' '+(order.time||''),order.number,
     order.table?'Floor '+order.table.floor+' · '+order.table.number:'—',
     order.opened?(order.added?'Opened and added items':'Opened order'):'Added items',
     status[order.status]||order.status,
     order.lines.length?lines:'No remaining items',
    ];
   });
   results.replaceChildren(table(['Order date · Bangkok','Order','Table','Employee action','Status','Employee items and requests'],rows));
  }catch(error){
   if(d.open&&current===request)results.textContent=error.message;
  }
 }
 month.input.onchange=()=>{if(value(month))draw()};
 h.append(month.node,btn('Refresh',draw),results);
 await draw();
}
function monthDates(period,p){const y=Number(period.slice(0,4)),m=Number(period.slice(5)),day=(ym,day)=>new Date(Date.UTC(y,ym-1,Math.min(day,new Date(Date.UTC(y,ym,0)).getUTCDate()))).toISOString().slice(0,10);const end=day(m,p.cutoffDay||31),prev=day(m-1,p.cutoffDay||31);return {start:p.cutoffDay?new Date(Date.parse(prev+'T12:00:00Z')+86400000).toISOString().slice(0,10):period+'-01',end}}
async function employeeEditor(c,e,refresh,accountCode=''){const existing=!!e;e=e||{id:crypto.randomUUID(),code:accountCode,name:'',role:'staff',active:true,employmentStatus:'active'};const p={...profileDefaults(),...e.payroll},{d,h}=modal(existing?'Edit employee account':'Add employee account'),form=el('form');let imagePath=e.photo_path||'',uploadedPhoto;
 const photoEditor=createEmployeePhotoEditor(d,e),ep={...employeeProfileDefaults(),...e.profile};
 if(accountCode)h.append(el('p','주문 계정 '+accountCode+'와 직원코드로 연결됩니다. 주문 비밀번호는 그대로 유지됩니다.'));
 if(existing)h.append(btn('Order history',c.run(()=>employeeOrders(c,e))),translated(btn(cw('manage'),c.run(()=>cashierAccountEditor(c,e,refresh))),'manage',cw));
 const code=field('Employee ID',e.code),name=field('Employee name',isUnassigned(e)?'':e.name),role=select('역할',[['staff','일반 직원'],['cashier','캐시어'],['manager','매니저']],e.role),state=select('Employment status',[['active','Employed'],['terminated','Resigned'],['paused','Suspended']],employment(e)),password=field(e.hasPassword?'New personal password · optional':'Personal password','','password');
 code.input.required=true;
 code.input.maxLength=30;
 name.input.required=true;
 name.input.maxLength=100;
 password.input.autocomplete='new-password';
 password.input.minLength=4;
 password.input.maxLength=100;
 const updatePasswordRequirement=()=>{password.input.required=!existing&&!accountCode&&value(state)==='active'};
 state.input.addEventListener('change',updatePasswordRequirement);
 updatePasswordRequirement();
 const nickname=field('별명',ep.nickname),nameTh=field('태국어 이름',ep.nameTh);
 nickname.input.maxLength=60;nameTh.input.maxLength=100;
 form.append(code.node,name.node,nickname.node,nameTh.node,state.node,password.node,role.node,photoEditor.node,el('h3','급여 기본 설정'));
 const extra={phone:field('전화번호',ep.phone,'tel'),language:select('사용 언어',[['ko','한국어'],['th','ไทย'],['en','English'],['my','미얀마어']],ep.language),bankName:field('은행명',ep.bankName),bankAccount:field('계좌번호',ep.bankAccount),bankHolder:field('예금주',ep.bankHolder),workPermitExpiry:field('워크퍼밋 만료일',ep.workPermitExpiry,'date')};
 const off=el('fieldset');off.append(el('legend','주 휴무 요일'));['일','월','화','수','목','금','토'].forEach((day,i)=>{const l=el('label'),cb=el('input');cb.type='checkbox';cb.value=i;cb.checked=ep.weeklyOff.includes(i);l.append(cb,el('span',day));off.append(l)});
 form.append(...Object.values(extra).map(f=>f.node),off);
 const taxMode=select('원천징수 방식',[['none','없음'],['fixed','정액 THB'],['percent','비율 %']],p.withholding?.mode||'none'),taxValue=field('원천징수 값',p.withholding?.value||0,'number');taxValue.input.min=0;taxValue.input.step='.01';form.append(taxMode.node,taxValue.node);
 const days=[[0,'월말'],...Array.from({length:31},(_,i)=>[i+1,(i+1)+'일'])],fields={payType:select('급여 기준',[['monthly','월급'],['daily','일급']],p.payType),baseMinor:field('월 기본급 · THB',p.baseMinor/100,'number'),dailyMinor:field('일급 · THB',p.dailyMinor/100,'number'),cutoffDay:select('급여 마감일',days,p.cutoffDay),payDay:select('급여 지급일',days,p.payDay),payMonthOffset:select('지급 월',[[0,'급여 마감 월'],[1,'다음 달']],p.payMonthOffset),paymentMethod:select('지급 방식',[['bank','은행 이체'],['cash','현금']],p.paymentMethod),hold:select('급여 보류',[[false,'정상'],[true,'보류']],p.hold),ssoStatus:select('사회보장 등록',[['pending_registration','등록 확인 필요'],['section_33','Section 33 등록'],['exempt','면제'],['not_applicable','해당 없음']],p.ssoStatus),ssoMode:select('사회보장 계산',[['auto','ERP 자동 계산'],['manual','직접 입력']],p.ssoMode),manualSsoMinor:field('직접 입력 사회보장 공제 · THB',p.manualSsoMinor/100,'number'),workStart:field('근무 시작 시각 · 태국',p.workStart,'time'),workEnd:field('근무 종료 시각 · 태국',p.workEnd,'time'),hireDate:field('입사일',p.hireDate,'date'),endDate:field('Resignation date',p.endDate,'date')};
 const bankFields=()=>{for(const k of ['bankName','bankAccount','bankHolder']){extra[k].node.hidden=value(fields.paymentMethod)!=='bank';extra[k].input.required=value(fields.paymentMethod)==='bank'}};fields.paymentMethod.input.onchange=bankFields;bankFields();
 const requireResignationDate=()=>{fields.endDate.input.required=value(state)==='terminated'};
 state.input.addEventListener('change',requireResignationDate);
 requireResignationDate();
 form.insertBefore(fields.endDate.node,password.node);
 for(const[k,f]of Object.entries(fields)){if(k.endsWith('Minor')){f.input.min=0;f.input.step='.01'}if(k!=='endDate')form.append(f.node)}const save=el('button','직원 저장','primary');form.append(save);
 form.onsubmit=async event=>{
  event.preventDefault();
  save.disabled=true;
  try {
   const p={};
   for(const [k,f] of Object.entries(fields))p[k]=k.endsWith('Minor')?Math.round(Number(value(f))*100):['cutoffDay','payDay','payMonthOffset'].includes(k)?Number(value(f)):k==='hold'?value(f)==='true':value(f);
   const url='/api/admin/pos/employee';
   const employee={id:e.id,revision:e.revision,code:value(code),name:value(name),role:value(role),active:value(state)==='active',employmentStatus:value(state),password:value(password),payroll:p};
   employee.profile={...Object.fromEntries(Object.entries(extra).map(([k,f])=>[k,value(f)])),nickname:value(nickname),nameTh:value(nameTh)};employee.profile.weeklyOff=[...off.querySelectorAll('input:checked')].map(i=>Number(i.value));employee.payroll.withholding={mode:value(taxMode),value:Number(value(taxValue))};
   const selectedPhoto=photoEditor.photo;
   if(selectedPhoto){
    await window.MGAdmin?.before(url,{method:'POST',body:JSON.stringify(employee)});
    if(selectedPhoto!==uploadedPhoto){
     const bytes=new Uint8Array(await selectedPhoto.arrayBuffer());
     imagePath=(await c.api('/api/admin/pos/photo?id='+e.id,{method:'POST',body:bytes,headers:{'Content-Type':selectedPhoto.type}})).photo_path;
     uploadedPhoto=selectedPhoto;
    }
   }
   await c.api(url,{method:'POST',body:JSON.stringify({...employee,photo_path:imagePath}),skipConfirmation:!!selectedPhoto});
   d.close();
   await refresh();
  }catch(error){alert(form,error)}finally{save.disabled=false}
 };
 h.append(form);

}
export async function mountEmployees(options){
 const c=context(options);
 let filter='all',query='';
 async function draw(){
  const [employees,orderAccounts]=await Promise.all([c.api('/api/admin/pos/roster'),c.api('/api/admin/pos/order-accounts')]);
  if(!c.active())return;
  c.box.replaceChildren();
  const unlinked=orderAccounts.filter(a=>!a.employeeId&&a.code!=='staff');
  const connections=el('details'),summary=el('summary','주문 계정 · 직원카드 연결 / Employee cards');
  connections.append(summary,el('p','같은 직원코드의 HR 직원카드에 이름·사진·근무·급여 정보를 등록하면 주문 이력과 자동 연결됩니다. 주문 로그인 권한은 별도로 유지됩니다.'));
  if(unlinked.length){const account=select('직원카드 미등록 주문 계정',unlinked.map(a=>[a.code,a.code]),unlinked[0].code);connections.append(account.node,btn('선택한 번호로 직원카드 등록',c.run(()=>employeeEditor(c,null,draw,value(account)))))}
  else connections.append(el('p','모든 개인 주문 계정이 직원카드와 연결되어 있습니다.'));
  const linked=orderAccounts.filter(a=>a.employeeId);if(linked.length)connections.append(table(['주문 계정 / Account','직원카드 / Employee'],linked.map(a=>[a.code,a.employeeName])));
  c.box.append(connections);

  const controls=el('div',undefined,'filters');
  const search=field('직원 검색 · 번호, 이름, 별명',query,'search');
  const state=select('Employment status',[
   ['all','All employees'],['active','Employed'],['terminated','Resigned'],['paused','Suspended'],['unassigned','Unassigned'],
  ],filter);
  const list=el('div');
  const statuses={active:'Employed',terminated:'Resigned',paused:'Suspended'};
  function renderList(){
   const terms=employeeSearchText(query).split(/\s+/).filter(Boolean);
   const rows=employees.filter(e=>!e.deleted&&
    (filter==='all'||(filter==='unassigned'?isUnassigned(e):employment(e)===filter))&&
    terms.every(term=>[e.code,e.name,e.profile?.nameTh,e.profile?.nickname].some(value=>employeeSearchText(value).includes(term))));
   rows.sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true}));
   list.replaceChildren(table(['Photo','Employee ID','Employee name','Employment status','주문 계정 / Order account','HR password','Role','Pay type','Pay','Shift','Hire date','Actions','Resignation date','계좌번호','워크퍼밋 만료일'],rows.map(e=>{
    const actions=el('div',undefined,'actions');
    actions.append(
     btn(cardText().card,()=>showEmployeeCard(c,e,draw)),
     btn('Edit account',c.run(()=>employeeEditor(c,e,draw))),
     translated(btn(cw('manage'),c.run(()=>cashierAccountEditor(c,e,draw))),'manage',cw),
     btn('Order history',c.run(()=>employeeOrders(c,e))),
     btn('Archive',c.run(async()=>{
      await c.post('/api/admin/pos/employee',{id:e.id,revision:e.revision,remove:true,label:e.name});
      hidePhoto();
      await draw();
     })),
    );
    return [
     photo(e),e.code,employeeName(e),statuses[employment(e)],
     orderAccounts.some(a=>a.employeeId===e.id)?e.code+' · 연결됨':'—',e.hasPassword?'Set':'비밀번호 설정 필요',labels[e.role],e.payroll?.payType==='daily'?'Daily':'Monthly',
     e.payroll?money(e.payroll.payType==='daily'?e.payroll.dailyMinor:e.payroll.baseMinor):'—',
     (e.payroll?.workStart||'—')+' ~ '+(e.payroll?.workEnd||'—'),e.payroll?.hireDate||'—',actions,e.payroll?.endDate||'—',maskedAccount(e.profile?.bankAccount)||'—',permitView(e),
    ];
   })));
   if(!rows.length)list.append(el('p','No matching employees.'));
  }
  search.input.oninput=()=>{query=value(search);renderList()};
  state.input.onchange=()=>{filter=value(state);renderList()};
  controls.append(importButton('staff',draw),search.node,state.node,btn('Add employee',c.run(()=>employeeEditor(c,null,draw)),'primary'));
  c.box.append(controls,list);
  renderList();
 }
 await c.run(draw)();
}
async function calculate(c,e,old,period,refresh){const {d,h}=modal(e.name+' · '+period+' 급여'),form=el('form'),inputs=old?.body.input||{},fields={},mode=select('OT 입력 방식',[['hours','시간 × 관리자 설정 단가'],['manual','OT 금액 직접 입력']],inputs.otMode||'hours');form.append(mode.node);h.append(el('p',employmentLabel(e)+(e.payroll?.endDate?' · 퇴사일 '+e.payroll.endDate:'')));for(const[k,label]of Object.entries({daysWorked:'근무일',absentDays:'결근일',weekdayOT:'평일 연장근무 · 시간',offdayOT:'휴무일 근무 · 시간',holidayOT:'공휴일 OT · 시간',weekdayOTMinor:'평일 OT 직접 금액 · THB',offdayOTMinor:'휴무일 OT 직접 금액 · THB',holidayOTMinor:'공휴일 OT 직접 금액 · THB',holidayDays:'공휴일 근무일',advanceMinor:'가불 · THB',uniformMinor:'유니폼 공제 · THB',nopayMinor:'무급 공제 · THB',otherMinor:'기타 공제 · THB'})){const f=field(label,k.endsWith('Minor')?(inputs[k]||0)/100:inputs[k]||0,'number');f.input.min=0;f.input.max=k.endsWith('Minor')?1000000:k.endsWith('OT')?744:31;f.input.step=k.endsWith('Minor')?'.01':'.5';fields[k]=f;form.append(f.node)}const loadAttendance=btn('출퇴근 기록에서 일수·승인 OT 불러오기',c.run(async()=>{const source=await c.api('/api/admin/pos/attendance?'+new URLSearchParams({period,employeeId:e.id}));for(const[k,v]of Object.entries(source.summary))if(fields[k])fields[k].input.value=v}));form.append(loadAttendance);const save=el('button','ERP 계산 · 초안 저장','primary');form.append(save);form.onsubmit=async event=>{event.preventDefault();save.disabled=true;try{const input={...Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,k.endsWith('Minor')?Math.round(Number(value(f))*100):Number(value(f))])),otMode:value(mode)};await c.post('/api/admin/pos/payroll',{employeeId:e.id,period,revision:old?.revision||0,input});d.close();await refresh()}catch(error){alert(form,error)}finally{save.disabled=false}};h.append(form)}
async function paymentRecord(c,r,refresh){const paid=r.body.paymentStatus==='paid',{d,h}=modal(paid?'지급 기록 정정':'급여 지급 기록'),date=field('실제 지급일',today(),'date'),method=select('지급 방식',[['bank','은행 이체'],['cash','현금']],r.body.profile.paymentMethod||'cash'),reason=field(paid?'정정 사유':'지급 기록 메모');h.append(el('p',r.body.employeeName+' · '+money(r.body.amountsMinor.net_pay)));if(!paid)h.append(date.node,method.node);h.append(reason.node,btn(paid?'미지급으로 정정':'지급한 내역 기록',c.run(async()=>{await c.post('/api/admin/pos/payroll',{id:r.id,revision:r.revision,action:paid?'undo_paid':'record_paid',reason:value(reason),paidDate:value(date),paymentMethod:value(method)});d.close();await refresh()}),'primary'))}
export async function mountPayroll(options){const c=context(options);let period=today().slice(0,7),filter='all',grouping='pay_type',rows=[];
 async function draw(){const [employees,payroll]=await Promise.all([c.api('/api/admin/pos/roster'),c.api('/api/admin/pos/payroll?period='+period)]);if(!c.active())return;c.box.replaceChildren();const controls=el('div',undefined,'filters payroll-controls'),month=field('급여 월',period,'month'),state=select('지급 상태',[['all','전체'],['unpaid','미지급'],['paid','지급 기록 있음'],['hold','보류']],filter),group=select('목록 분류',[['pay_type','월급 / 일급'],['payment_method','은행 / 현금']],grouping);month.input.onchange=()=>{period=value(month);c.run(draw)()};state.input.onchange=()=>{filter=value(state);c.run(draw)()};group.input.onchange=()=>{grouping=value(group);c.run(draw)()};controls.append(month.node,state.node,group.node,btn('OT 계산 기준',c.run(()=>otSettings(c,draw))),btn('CSV 다운로드',()=>downloadCSV('myengga-payroll-'+period+'.csv',['월','직원번호','이름','근무상태','퇴사일','기간 시작','기간 종료','지급 예정일','총 지급액 THB','사회보장 THB','원천징수 THB','공제 THB','실수령액 THB','지급 상태','실제 지급일'],rows.map(x=>[period,x.e.code,x.e.name,employmentLabel(x.e),x.e.payroll?.endDate||'',x.r?.body.start||'',x.r?.body.end||'',x.r?.body.payDate||'',(x.r?.body.amountsMinor.total_earnings||0)/100,(x.r?.body.amountsMinor.sso||0)/100,(x.r?.body.amountsMinor.withholding||0)/100,(x.r?.body.amountsMinor.total_deductions||0)/100,(x.r?.body.amountsMinor.net_pay||0)/100,x.r?.body.paymentStatus==='paid'?'지급':'미지급',x.r?.body.payment?.date||'']))),btn('월별 원천징수 CSV',()=>downloadCSV('withholding-'+period+'.csv',['월','직원번호','이름','총지급 THB','사회보장 THB','원천징수 THB','실지급 THB'],[...rows.filter(x=>x.r).map(({e,r})=>[period,e.code,e.name,r.body.amountsMinor.total_earnings/100,r.body.amountsMinor.sso/100,(r.body.amountsMinor.withholding||0)/100,r.body.amountsMinor.net_pay/100]),[period,'','합계',...['total_earnings','sso','withholding','net_pay'].map(k=>rows.reduce((n,x)=>n+(x.r?.body.amountsMinor[k]||0),0)/100)]])),btn('급여 인쇄 · PDF',c.run(()=>printPayroll(c,rows,period))));c.box.append(controls);
  rows=employees.map(e=>({e,r:payroll.find(r=>r.body.employeeId===e.id)})).filter(x=>{const {e,r}=x;if(!r){if(!e.payroll||e.deleted)return false;const bounds=monthDates(period,e.payroll);if(e.payroll.hireDate&&e.payroll.hireDate>bounds.end||e.payroll.endDate&&e.payroll.endDate<bounds.start)return false}return filter==='all'||filter==='paid'&&r?.body.paymentStatus==='paid'||filter==='hold'&&e.payroll?.hold||filter==='unpaid'&&r?.body.paymentStatus!=='paid'&&!e.payroll?.hold});
  for(const section of ['active','terminated']){const selected=rows.filter(x=>(x.e.payroll?.endDate&&x.e.payroll.endDate<=monthDates(period,x.e.payroll).end||x.e.employmentStatus==='terminated')===(section==='terminated'));if(!selected.length)continue;const region=el('section',undefined,'payroll-section '+section);region.append(el('h2',section==='terminated'?'퇴사자 급여 · 정산':'재직자 급여'));
   for(const bucket of payrollListBuckets(selected,grouping,x=>x.e.payroll?.payType==='daily',x=>x.e.payroll?.paymentMethod==='bank')){region.append(el('h3',payrollListBucketLabels(bucket.key,bucket.items.length,section).labelEn));region.append(table(['사진','직원','급여 기간','지급 예정일','총 지급액','사회보장','원천징수','실수령액','지급 상태','관리','퇴사일'],bucket.items.map(({e,r})=>{const b=r?.body,actions=el('div',undefined,'actions');if(e.payroll&&b?.paymentStatus!=='paid')actions.append(btn(b?'다시 계산':'급여 계산',c.run(()=>calculate(c,e,r,period,draw))));if(r&&!e.payroll?.hold)actions.append(btn(b.paymentStatus==='paid'?'지급 기록 정정':'지급 기록',c.run(()=>paymentRecord(c,r,draw))));const status=(b?.termination?.isFinalPayPeriod?'퇴사월 정산 · ':'')+(b?.paymentStatus==='paid'?'지급 기록 · '+b.payment.date:e.payroll?.hold?'보류':b?'미지급 · '+(b.reviewRequired?'사회보장 확인 필요':'계산 초안'):'미계산');return [photo(e),e.name+' · '+e.code+(e.deleted?' · 보관됨':''),b?b.start+' ~ '+b.end:'—',b?.payDate||'—',b?money(b.amountsMinor.total_earnings):'—',b?money(b.amountsMinor.sso):'—',b?money(b.amountsMinor.withholding||0):'—',b?money(b.amountsMinor.net_pay):'—',status,actions,e.payroll?.endDate||'—']})));region.append(el('p','실수령액 합계 '+money(bucket.items.reduce((n,x)=>n+(x.r?.body.amountsMinor.net_pay||0),0))))}c.box.append(region)}if(!rows.length)c.box.append(el('p','해당 월의 급여 대상이나 저장된 내역이 없습니다.'));
 }await c.run(draw)()}

async function printPayroll(c,rows,period){
 const site=(await c.api('/api/admin/state')).documents.site.body,settings=site.settings||{},mapped=rows.map(({e,r})=>{const b=r?.body,a=b?.amountsMinor||{},input=b?.input||{};return {country:'',employee_code:e.code,name:e.name,bank_name:e.profile?.bankName||'',bank_account:maskedAccount(e.profile?.bankAccount)||'',payment_label:e.payroll?.paymentMethod==='bank'?'Bank':'Cash',base:(a.base_earned||0)/100,is_daily:e.payroll?.payType==='daily',daily_rate:(e.payroll?.dailyMinor||0)/100,work_days:input.daysWorked||0,work_dates_label:b?b.start+' ~ '+b.end:'',rest_days_count:0,ot_hours:(input.weekdayOT||0)+(input.offdayOT||0)+(input.holidayOT||0),ot_pay:(a.total_ot||0)/100,bonus:0,special:0,advance_amount:(input.advanceMinor||0)/100,leave_days:input.absentDays||0,unpaid_amount:(a.absent_deduct||0)/100,sso:(a.sso||0)/100,tax:(a.withholding||0)/100,company_deduction:((a.total_deductions||0)-(a.withholding||0)-(a.sso||0)-(a.absent_deduct||0)-(input.advanceMinor||0))/100,net_pay:(a.net_pay||0)/100,line_live:!!b,net_is_estimate:false}}),html=buildPayrollListPrintHtml({rows:mapped,year:Number(period.slice(0,4)),month:Number(period.slice(5)),periodEn:period,periodTh:period,company:{name:'Myeong Ga · 명가',nameTh:'มยองกา',address:typeof settings.address==='string'?settings.address:''},printedAt:new Date().toLocaleString('en-GB',{timeZone:'Asia/Bangkok'}),printSettings:{hideBankColumns:true,bilingualHeaders:true}});
 const doc=new DOMParser().parseFromString(html,'text/html');const header=doc.querySelector('thead tr');for(const title of ['Employment / Payment','Termination date']){const th=doc.createElement('th');th.textContent=title;header.append(th)}doc.querySelectorAll('tfoot tr').forEach(tr=>{tr.append(doc.createElement('td'),doc.createElement('td'))});doc.querySelectorAll('tbody tr').forEach((tr,i)=>{const x=rows[i];if(!x)return;for(const text of [employmentLabel(x.e)+' / '+(x.r?.body.paymentStatus==='paid'?'Paid':'Unpaid'),x.e.payroll?.endDate||'—']){const td=doc.createElement('td');td.textContent=text;tr.append(td)}});
 const {d,h}=modal('급여 인쇄 · '+period);d.classList.add('payroll-print-preview');const frame=el('iframe');frame.title='ERP 급여 인쇄 미리보기';frame.setAttribute('sandbox','allow-same-origin allow-modals');frame.srcdoc=withPrintHeader('<!doctype html>'+doc.documentElement.outerHTML,{title:'급여 / Payroll / เงินเดือน · '+period,logo:settings.payrollLogoURL||'/assets/myeongga-calligraphy-gold.svg?v=2'});const print=btn('인쇄 / PDF 저장',()=>frame.contentWindow.print(),'primary');h.append(print,frame);
}

async function otSettings(c,refresh){const current=await c.api('/api/admin/pos/payroll-settings'),{d,h}=modal('관리자 OT 계산 기준'),form=el('form'),fields={};for(const[k,label]of Object.entries({standard_work_hours_per_day:'하루 기준 근무시간',standard_work_days_per_month:'월 기준 근무일',ot_weekday_multiplier:'평일 OT 배율',ot_weekend_multiplier:'휴무일 OT 배율',ot_holiday_multiplier:'공휴일 OT 배율'})){const f=field(label,current.body[k],'number');f.input.min='.01';f.input.step='.01';fields[k]=f;form.append(f.node)}const save=el('button','계산 기준 저장','primary');form.append(save);form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await c.post('/api/admin/pos/payroll-settings',{revision:current.revision,body:Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,Number(value(f))]))});d.close();await refresh()}catch(error){alert(form,error)}finally{save.disabled=false}};h.append(form)}
