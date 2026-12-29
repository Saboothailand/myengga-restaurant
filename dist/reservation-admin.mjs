import {bookingRestaurants,bookingRestaurantLabels,bookingRestaurantName,defaultBookingRestaurant} from './reservation-restaurants.mjs?v=20261228-restaurant-choice';
import {reservationConfirmation,confirmationGmail,confirmationHTML,confirmationText} from './reservation-confirmation.mjs?v=20261228-restaurant-choice';
import {validBookingEmail} from './booking-validation.mjs?v=20261228-manual-confirmation';
import {reservationExtras} from './eighth-admin.mjs?v=20261228-restaurant-choice';
import {reservationYears} from './admin-display.mjs';
import {downloadCSV,bookingStatistics} from './admin-export.mjs';
import {bangkokToday,monthCells,shiftPeriod,shiftBookingDate,reservationDateRange,bookingSummary} from './reservation-calendar.mjs?v=20261228-booking-period';
let view='calendar',scope='month',selectedDay=bangkokToday(),detailDay=null,filter='all',generation=0;
const expanded=new Set();
const deepLink=new URLSearchParams(location.search);
if(deepLink.get('section')==='bookings'&&/^[0-9a-f-]{20,60}$/i.test(deepLink.get('reservation')||'')){
 try{
  const day=deepLink.get('date');
  reservationDateRange(day,'day');selectedDay=day;scope='day';expanded.add(deepLink.get('reservation'));
 }catch{}
}

const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const labels={pending:'확정 대기',confirmed:'확정',cancelled:'취소',no_show:'노쇼'};
const spaces={room:'독립룸',hall:'다이닝 홀',group:'단체 모임',any:'좌석 무관'};
function btn(text,fn,cls=''){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
function confirmationPanel(booking,id){
 const card=el('div','booking-confirmation-panel');
 const download=el('a','booking-confirmation-link','예약 확인서 PDF');
 download.href='/api/admin/reservation-confirmation?'+new URLSearchParams({id});
 download.download='myeongga-reservation-'+id+'.pdf';
 const tools=el('div','actions');
 const note=el('p','muted');
 card.append(tools,note);
 if(booking.email&&validBookingEmail(booking.email)){
  const confirmation=reservationConfirmation(booking,id);
  const gmail=el('a','booking-confirmation-link primary','Gmail에서 확인 메일 작성');
  gmail.href=confirmationGmail(confirmation,booking.email);
  gmail.target='_blank';gmail.rel='noopener noreferrer';
  gmail.dataset.confirmationGmail='';
  gmail.addEventListener('click',()=>download.click());
  const feedback=el('p');
  feedback.setAttribute('role','status');
  const copy=btn('서식 있는 본문 복사',async()=>{
   try{
    await navigator.clipboard.write([new ClipboardItem({
     'text/html':new Blob([confirmationHTML(confirmation)],{type:'text/html'}),
     'text/plain':new Blob([confirmationText(confirmation)],{type:'text/plain'}),
    })]);
    feedback.textContent='본문을 복사했습니다. Gmail의 기존 본문을 선택해 바꿔 붙여 넣으세요.';
   }catch{
    feedback.textContent='복사할 수 없습니다. Gmail에 입력된 본문을 사용하세요.';
   }
  });
  copy.hidden=typeof ClipboardItem==='undefined'||!navigator.clipboard?.write;
  const preview=el('details','booking-confirmation-preview');
  const emailPreview=el('div','booking-confirmation-email');
  emailPreview.attachShadow({mode:'open'}).innerHTML=confirmationHTML(confirmation);
  preview.append(el('summary',null,'예약 확정 이메일 미리보기'),emailPreview);
  tools.append(gmail,copy);
  note.textContent='Gmail에서 내려받은 PDF를 첨부하고 내용을 확인한 뒤 보내세요.';
  card.append(feedback,preview);
 }else note.textContent='손님 이메일이 없습니다. 확인서는 내려받을 수 있습니다.';
 tools.append(download);
 return card;
}
const viewIcons={
 calendar:'M4 6h16v14H4z M8 4v4 M16 4v4 M4 10h16 M8 14h2 M14 14h2 M8 17h2',
 list:'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01',
 stats:'M4 4v16h16 M8 16v-4 M12 16V8 M16 16V5',
 download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
 print:'M6 9V3h12v6 M6 17H4V9h16v8h-2 M6 14h12v7H6z M16 11h.01',
};
function viewIcon(key){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(ns,'path');
 path.setAttribute('d',viewIcons[key]);
 svg.append(path);
 return svg;
}
function iconButton(text,key,action){const b=btn(text,action);b.prepend(viewIcon(key));return b}
function choice(label,options,value,change){const l=el('label','booking-choice'),name=el('span','booking-sr-only',label),s=el('select');s.setAttribute('aria-label',label);for(const [v,text]of options){const o=el('option',null,text);o.value=v;s.append(o)}s.value=value;s.onchange=()=>change(s.value);l.append(name,s);return l}
function addReservation({api,status,initialDay,onSaved,existing,notesOnly=false}){
 const onlyNotes=notesOnly||!!existing?.body.visitStatus;
 const dialog=el('dialog','pos-dialog'),form=el('form'),title=el('h2',null,existing?(onlyNotes?'예약 메모':'예약 정보 수정'):'예약 추가'),error=el('p');
 error.setAttribute('role','alert');
 title.id='add-reservation-title';dialog.setAttribute('aria-labelledby',title.id);
 dialog.append(title,form);
 function field(name,label,type,options={}){
  const wrapper=el('label'),input=el(['select','textarea'].includes(type)?type:'input');
  if(input.tagName==='INPUT')input.type=type;
  const caption=el('span',null,label);caption.id='add-reservation-'+name;
  input.name=name;input.setAttribute('aria-labelledby',caption.id);Object.assign(input,options);
  wrapper.append(caption,input);form.append(wrapper);
  return input;
 }
 function select(name,label,labels,value){
  const input=field(name,label,'select');
  for(const [key,label] of Object.entries(labels)){const option=el('option',null,label);option.value=key;input.append(option);}
  input.value=value;
  return input;
 }
 const today=bangkokToday();
 if(!onlyNotes){
  field('date','예약 날짜','date',{required:true,min:existing&&initialDay<today?initialDay:today,value:existing?initialDay:initialDay>=today?initialDay:today});
  field('time','시간','time',{required:true,value:existing?.body.time||''});
  if(existing)field('durationMinutes','이용 시간 (분)','number',{required:true,min:30,max:720,value:existing.body.durationMinutes||120});
 }
 if(!existing){
 const language=document.documentElement.lang,restaurant=select('restaurant',bookingRestaurantLabels[language]||bookingRestaurantLabels.ko,Object.fromEntries(Object.keys(bookingRestaurants).map(id=>[id,bookingRestaurantName(id,language)])),defaultBookingRestaurant);
 field('name','예약자','text',{required:true,maxLength:80});
 field('guests','인원','number',{required:true,min:1,max:100,value:2});
 field('phone','연락처 (선택)','tel',{maxLength:40});
 field('email','이메일 (선택)','email',{maxLength:199});
 const seat=select('space','좌석',spaces,'any');
 restaurant.addEventListener('change',()=>{
  const main=restaurant.value===defaultBookingRestaurant;
  if(!main)seat.value='any';
  seat.parentElement.style.display=main?'':'none';
 });
 field('notes','요청 사항','textarea',{maxLength:1000,rows:2});
 select('status','예약 상태',{pending:labels.pending,confirmed:labels.confirmed},'pending');
 }
 field('specialNotes','예약 메모 (관리자용)','textarea',{maxLength:1000,rows:3,value:existing?.body.specialNotes||''});
 const actions=el('div','actions'),save=el('button','primary',onlyNotes?'메모 저장':'예약 저장'),close=btn('닫기',()=>dialog.close());
 save.type='submit';actions.append(save,close);form.append(error,actions);
 let requestId=crypto.randomUUID();
 form.addEventListener('input',()=>{if(!save.disabled)requestId=crypto.randomUUID()});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(save.disabled)return;
  const payload={...Object.fromEntries(new FormData(form)),requestId,language:document.documentElement.lang};
  save.disabled=true;close.disabled=true;error.textContent='';
  form.querySelectorAll('input,select,textarea').forEach(input=>input.disabled=true);
  try{
   if(!await window.MGAdmin.confirm(onlyNotes?'예약 메모를 저장할까요?':existing?'예약 변경 내용을 저장할까요?':'예약을 등록할까요?'))return;
   if(existing){
    await api('/api/admin/reservation',{method:'POST',body:JSON.stringify({id:existing.id,action:'schedule',updated_at:existing.updated_at,specialNotes:payload.specialNotes,...(onlyNotes?{}:{date:payload.date,time:payload.time,durationMinutes:Number(payload.durationMinutes)})})});
   }else await api('/api/admin/reservations',{method:'POST',body:JSON.stringify(payload)});
   dialog.close();status.textContent=onlyNotes?'예약 메모를 저장했습니다.':existing?'예약 변경 내용을 저장했습니다.':'예약을 등록했습니다.';
   onSaved(payload.date||existing.body.date);
  }catch(e){error.textContent=e.message}
  finally{save.disabled=false;close.disabled=false;form.querySelectorAll('input,select,textarea').forEach(input=>input.disabled=false)}
 });
 dialog.addEventListener('cancel',event=>{if(save.disabled)event.preventDefault()});
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);dialog.showModal();
}
export async function mountReservationCalendar({host,api,status,isCurrent}){
 const ticket=++generation,month=selectedDay.slice(0,7);
 const period=scope==='year'?month.slice(0,4):scope==='month'?month:selectedDay;
 const params=new URLSearchParams({period});
 if(scope==='day'||scope==='week')params.set('scope',scope);
 host.replaceChildren(el('p','muted','예약 일정을 불러오는 중…'));
 let result;try{result=await api('/api/admin/reservation-calendar?'+params)}catch(e){if(ticket===generation&&isCurrent()){host.replaceChildren(el('p',null,'예약 일정을 불러오지 못했습니다.'),btn('다시 시도',()=>mountReservationCalendar({host,api,status,isCurrent})));status.textContent=e.message}return}
 if(ticket!==generation||!isCurrent())return;
 const reload=()=>mountReservationCalendar({host,api,status,isCurrent});
 const rangeLabel=scope==='week'?result.from+' – '+result.to:period;
 const exportPeriod=scope==='week'?result.from+'_to_'+result.to:period;
 function openList(day,state='all'){
  detailDay=day;selectedDay=day||selectedDay;filter=state;view='list';
  if(day)for(const r of result.bookings)if(r.body.date===day&&(state==='all'||r.status===state))expanded.add(r.id);
  draw();requestAnimationFrame(()=>{const h=host.querySelector('[data-booking-list-title]');h?.focus({preventScroll:true});h?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
 }
 function resetPeriod(){detailDay=null;expanded.clear();reload()}
 function draw(){
 host.replaceChildren();
 const controls=el('section','booking-controls'),navigation=el('div','booking-navigation'),year=Number(month.slice(0,4));
 const scopeControls=el('div','booking-scopes');
 scopeControls.setAttribute('role','group');scopeControls.setAttribute('aria-label','예약 조회 기간');
 for(const [key,label] of [['year','연간'],['month','월간'],['week','주간'],['day','일간']]){
  const b=btn(label,()=>{if(scope!==key){scope=key;resetPeriod()}},scope===key?'primary':'');
  b.dataset.bookingScope=key;
  b.setAttribute('aria-pressed',String(scope===key));scopeControls.append(b);
 }
 function step(delta){
  const day=scope==='year'?shiftPeriod(month.slice(0,4),delta)+month.slice(4)+'-01':
   scope==='month'?shiftPeriod(month,delta)+'-01':shiftBookingDate(selectedDay,scope==='week'?delta*7:delta);
  if(day<'2000-01-01'||day>'2099-12-31')return;
  selectedDay=day;resetPeriod();
 }
 navigation.append(btn('‹ 이전',()=>step(-1)));
 if(scope==='year'||scope==='month'){
  const years=Array.from(new Set([...reservationYears(result.years||[]),year])).sort((a,b)=>a-b);
  navigation.append(choice('연도',years.map(y=>[String(y),y+'년']),String(year),v=>{selectedDay=v+month.slice(4)+'-01';resetPeriod()}));
  if(scope==='month')navigation.append(choice('월',Array.from({length:12},(_,i)=>[String(i+1).padStart(2,'0'),(i+1)+'월']),month.slice(5),v=>{selectedDay=month.slice(0,4)+'-'+v+'-01';resetPeriod()}));
 }else{
  const date=el('input','booking-period-date');date.type='date';date.min='2000-01-01';date.max='2099-12-31';date.value=selectedDay;
  date.setAttribute('aria-label','기준 날짜');date.onchange=()=>{if(date.value&&date.validity.valid){selectedDay=date.value;resetPeriod()}};
  navigation.append(date);
 }
 navigation.append(btn('다음 ›',()=>step(1)),btn('오늘',()=>{selectedDay=bangkokToday();resetPeriod()}),btn('새로고침',reload),
  choice('예약 상태',[['all','전체 상태'],['pending','예약'],['confirmed','확정'],['cancelled','취소'],['no_show','노쇼']],filter,v=>{filter=v;draw()}));
 const views=el('div','booking-views');
 for(const [key,text] of [['calendar','달력 보기'],['list','리스트 보기'],['stats','통계 보기']]){
  const b=btn(text,()=>{
   view=key;
   detailDay=null;
   draw();
   host.querySelector('.booking-views [aria-pressed="true"]').focus();
  },view===key?'primary':'');
  b.prepend(viewIcon(key));
  b.setAttribute('aria-pressed',String(view===key));
  views.append(b);
 }
 navigation.append(btn('예약 추가',()=>addReservation({api,status,initialDay:detailDay||selectedDay,onSaved:date=>{
  selectedDay=date;detailDay=view==='list'?date:null;filter='all';reload();
 }}),'primary booking-add-action'));
 controls.append(scopeControls,navigation,views,el('p','muted booking-period-label',rangeLabel));host.append(controls);
 const allSummary=bookingSummary(result.bookings),rows=result.bookings.filter(r=>(filter==='all'||r.status===filter)&&(!detailDay||view==='calendar'||r.body.date===detailDay)),summary=bookingSummary(result.bookings.filter(r=>filter==='all'||r.status===filter));
 const totals=el('div','summary booking-summary');
 for(const [key,label]of [['total','전체 예약'],['pending','확정 대기'],['confirmed','확정'],['cancelled','취소'],['guests','방문 인원 · 취소 제외']]){
  const card=key==='guests'?el('div','card'):btn('',()=>openList(null,key==='total'?'all':key),'card booking-summary-link');
  card.append(el('small',null,label),el('strong',null,String(allSummary[key])));if(key!=='guests')card.setAttribute('aria-label',label+' 예약 '+allSummary[key]+'건 리스트 보기');totals.append(card)
 }host.append(totals);
 const statistics=bookingStatistics(rows),csvRecords=()=>rows.map(r=>[r.body.date,r.body.time,bookingRestaurantName(r.body.restaurant),r.body.name,r.body.guests,spaces[r.body.space]||r.body.space,labels[r.status],r.body.phone,r.body.email,r.body.notes,r.id]),statsRows=Object.entries(statistics).flatMap(([group,values])=>values.map(r=>[({dates:'날짜별',times:'시간대별',spaces:'좌석별'})[group],group==='spaces'?(spaces[r.key]||r.key):r.key,r.total,r.pending,r.confirmed,r.cancelled,r.guests]));
 const exports=el('div','booking-export-controls');exports.append(iconButton('예약 CSV','download',()=>downloadCSV('myengga-reservations-'+(detailDay||exportPeriod)+'.csv',['날짜','시간','식당','예약자','인원','좌석','상태','연락처','이메일','요청 사항','예약번호'],csvRecords())),iconButton('통계 CSV','stats',()=>downloadCSV('myengga-reservation-statistics-'+(detailDay||exportPeriod)+'.csv',['분류','항목','전체 예약','확정 대기','확정','취소','예정 인원(취소 제외)'],statsRows)),iconButton('인쇄','print',()=>window.print()));host.append(exports);
 if(view==='stats'){host.append(el('h2',null,rangeLabel+' 예약 통계'),el('p','muted','선택 기간·상태 기준입니다. 인원 합계는 취소를 제외한 방문 예정 인원입니다.'));renderStatistics(host,statistics);return}

 if(view==='calendar'&&scope==='year'){
  const grid=el('div','booking-year');for(let i=1;i<=12;i++){const key=month.slice(0,4)+'-'+String(i).padStart(2,'0'),s=summary.months[key]||{total:0,guests:0},b=btn('',()=>{selectedDay=key+'-01';scope='month';resetPeriod()},'booking-month'+(s.total?' has-bookings':''));b.append(el('strong',null,i+'월'),el('span',null,s.total+'건 · '+s.guests+'명'));grid.append(b)}host.append(grid);return;
 }
 if(view==='calendar'&&scope!=='day'){
  const calendar=el('section','booking-calendar');calendar.setAttribute('aria-label',scope==='week'?'주간 예약 달력':year+'년 '+Number(month.slice(5))+'월 예약 달력');const headings=el('div','booking-weekdays');for(const day of ['일요일','월요일','화요일','수요일','목요일','금요일','토요일'])headings.append(el('span',null,day));calendar.append(headings);
  const grid=el('div','booking-days');
  const days=scope==='week'?Array.from({length:7},(_,i)=>shiftBookingDate(result.from,i)):monthCells(month);
  for(const day of days){
   if(!day){grid.append(el('div','booking-day blank'));continue}
   const s=summary.days[day]||{total:0,pending:0,confirmed:0,cancelled:0},cell=el('div','booking-day'+(day===selectedDay?' selected':'')+(day===bangkokToday()?' today':'')+(s.total?' has-bookings':''));
   const dayButton=btn('',()=>openList(day),'booking-day-select');dayButton.setAttribute('aria-label',day+' 예약 '+s.total+'건 상세 목록');dayButton.append(el('strong',null,scope==='week'?day.slice(5).replace('-','/'):String(Number(day.slice(-2)))),el('span','booking-day-count',s.total?s.total+'건':'—'));cell.append(dayButton);
   for(const [state,label]of [['pending','대기'],['confirmed','확정'],['cancelled','취소']])if(s[state]){const b=btn(label+' '+s[state],()=>openList(day,state),'booking-status-link '+state);b.setAttribute('aria-label',day+' '+labels[state]+' '+s[state]+'건 상세 목록');cell.append(b)}
   for(const r of result.bookings.filter(r=>r.body.date===day&&r.body.assignment)){cell.append(el('small',null,r.body.time+' · '+r.body.assignment.labels.join(', ')))}
   grid.append(cell)
  }calendar.append(grid);host.append(calendar);return;
 }
 const heading=el('h2','booking-list-title',(detailDay||rangeLabel)+' '+(filter==='all'?'예약':labels[filter]+' 예약')+' 상세 목록');heading.dataset.bookingListTitle='';heading.tabIndex=-1;host.append(heading);
 const tools=el('div','booking-list-tools');
 if(detailDay&&scope!=='day')tools.append(btn('선택 기간 전체 목록',()=>{detailDay=null;draw()}));
 if(view==='list'&&scope!=='day'){
  const date=el('input');date.type='date';date.min='2000-01-01';date.max='2099-12-31';date.setAttribute('aria-label','예약 날짜');date.value=detailDay||'';
  date.onchange=()=>{
   if(!date.validity.valid)return;
   detailDay=date.value||null;
   if(detailDay){selectedDay=detailDay;if(detailDay<result.from||detailDay>result.to){reload();return}}
   draw();
  };
  tools.append(date);
 }
 if(tools.childElementCount)host.append(tools);
 const show=rows.sort((a,b)=>(a.body.date+' '+a.body.time).localeCompare(b.body.date+' '+b.body.time)||a.id.localeCompare(b.id));
 if(!show.length){host.append(el('p','muted','선택한 날짜와 상태에 해당하는 예약이 없습니다.'));return}
 const wrap=el('div','table-wrap'),table=el('table','booking-list'),thead=el('thead'),tr=el('tr'),columns=['날짜 · 시간','예약자','인원','좌석','상태','상세'];
 for(const name of columns)tr.append(el('th',null,name));thead.append(tr);table.append(thead);const body=el('tbody');
 for(const r of show){
  const b=r.body,row=el('tr','booking-list-row');row.dataset.bookingId=r.id;
  for(const [i,value]of [b.date+' '+b.time,b.name,b.guests+'명',(spaces[b.space]||b.space)+(b.assignment?' · '+b.assignment.labels.join(', '):''),labels[r.status]].entries()){const td=el('td',i===4?r.status:null,value);td.dataset.label=columns[i];if(i===1){const name=el('span',null,b.name);name.dataset.adminData='';td.replaceChildren(name,el('br'),el('small','muted booking-restaurant',bookingRestaurantName(b.restaurant)))}row.append(td)}
  const detailRow=el('tr','booking-detail-row');detailRow.hidden=!expanded.has(r.id);detailRow.dataset.reservationDetail=r.id;const cell=el('td');cell.colSpan=6;
  cell.append(el('h3',null,b.date+' '+b.time+' · '+b.name),el('p',null,bookingRestaurantName(b.restaurant)+' · 인원 '+b.guests+'명 · '+(spaces[b.space]||b.space)),el('p',null,'연락처 '+b.phone),el('p',null,'이메일 '+b.email),el('p','booking-notes','요청 사항: '+(b.notes||'없음')),el('small',null,'예약번호 '+r.id));
  if(b.specialNotes){const special=el('p','booking-notes');const content=el('span',null,b.specialNotes);content.dataset.adminData='';special.append(el('strong',null,'예약 메모 (관리자용)'),document.createTextNode(' '),content);cell.prepend(special);}
  const actions=el('div','actions');
  if(r.status==='confirmed'&&b.visitStatus!=='no_show')cell.append(confirmationPanel(b,r.id));
  for(const [action,label]of [['confirm','예약 확정'],['cancel','예약 취소']]){
   if(r.status==='cancelled'||action==='confirm'&&(r.status==='confirmed'||b.visitStatus==='no_show'))continue;
   const control=btn(label,async()=>{control.disabled=true;try{await api('/api/admin/reservation',{method:'POST',body:JSON.stringify({id:r.id,action})});status.textContent=action==='confirm'?'예약을 확정했습니다.':'처리했습니다.';detailDay=b.date;selectedDay=b.date;filter=action==='confirm'?'confirmed':'cancelled';expanded.add(r.id);reload()}catch(e){status.textContent=e.message;control.disabled=false}},action==='cancel'?'danger':'');actions.append(control)
  }
  if(r.status!=='cancelled'){
   const edit=(notesOnly)=>addReservation({api,status,initialDay:b.date,existing:r,notesOnly,onSaved:date=>{
    selectedDay=date;detailDay=date;view='list';expanded.add(r.id);reload();
   }});
   if(!b.visitStatus)actions.append(btn('예약 정보 수정',()=>edit(false)));
   actions.append(btn(b.specialNotes?'메모 수정':'메모 추가',()=>edit(true)));
  }
  reservationExtras({cell,actions,row:r,api,reload});cell.append(actions);detailRow.append(cell);const toggle=btn(detailRow.hidden?'상세보기':'닫기',()=>{if(expanded.has(r.id))expanded.delete(r.id);else expanded.add(r.id);draw()},'booking-detail-toggle');toggle.setAttribute('aria-expanded',String(!detailRow.hidden));const actionCell=el('td');actionCell.dataset.label='상세';actionCell.append(toggle);row.append(actionCell);body.append(row,detailRow);
 }table.append(body);wrap.append(table);host.append(wrap);
 }draw();
}

function renderStatistics(host,statistics){
 const groups=[['dates','날짜별 예약'],['times','시간대별 예약'],['spaces','좌석별 예약']];
 for(const [key,title]of groups){
  host.append(el('h2',null,title));const rows=statistics[key];
  if(!rows.length){host.append(el('p','muted','집계할 예약이 없습니다.'));continue}
  if(key==='times'){
   const chart=el('div','booking-stat-bars'),max=Math.max(...rows.map(r=>r.total));
   for(const r of rows){const line=el('div','booking-stat-bar'),track=el('span','booking-stat-track'),fill=el('span','booking-stat-fill');fill.style.width=(r.total/max*100)+'%';track.append(fill);line.append(el('span',null,r.key),track,el('span',null,r.total+'건'));chart.append(line)}host.append(chart);
  }
  const wrap=el('div','table-wrap'),table=el('table','booking-stat-table'),head=el('tr');
  for(const label of [key==='dates'?'날짜':key==='times'?'시간':'좌석','전체','대기','확정','취소','예정 인원 · 취소 제외'])head.append(el('th',null,label));
  const thead=el('thead');thead.append(head);table.append(thead);const body=el('tbody');
  for(const r of rows){const row=el('tr');for(const value of [key==='spaces'?(spaces[r.key]||r.key):r.key,r.total,r.pending,r.confirmed,r.cancelled,r.guests])row.append(el('td',null,String(value)));body.append(row)}table.append(body);wrap.append(table);host.append(wrap)
 }
}
