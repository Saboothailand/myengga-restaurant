import {reservationExtras} from './eighth-admin.mjs';
import {reservationYears} from './admin-display.mjs';
import {downloadCSV,bookingStatistics} from './admin-export.mjs';
import {bangkokToday,monthCells,shiftPeriod,bookingSummary} from './reservation-calendar.mjs';
let view='calendar',scope='month',month=bangkokToday().slice(0,7),selectedDay=bangkokToday(),detailDay=null,filter='all',generation=0;
const expanded=new Set();
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const labels={pending:'확정 대기',confirmed:'확정',cancelled:'취소',no_show:'노쇼'};
const spaces={room:'독립룸',hall:'다이닝 홀',group:'단체 모임',any:'좌석 무관'};
function btn(text,fn,cls=''){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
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
export async function mountReservationCalendar({host,api,status,isCurrent}){
 const ticket=++generation,period=scope==='year'?month.slice(0,4):month;
 host.replaceChildren(el('p','muted','예약 일정을 불러오는 중…'));
 let result;try{result=await api('/api/admin/reservation-calendar?period='+period)}catch(e){if(ticket===generation&&isCurrent()){host.replaceChildren(el('p',null,'예약 일정을 불러오지 못했습니다.'),btn('다시 시도',()=>mountReservationCalendar({host,api,status,isCurrent})));status.textContent=e.message}return}
 if(ticket!==generation||!isCurrent())return;
 const reload=()=>mountReservationCalendar({host,api,status,isCurrent});
 function openList(day,state='all'){
  detailDay=day;selectedDay=day||selectedDay;filter=state;view='list';
  if(day)for(const r of result.bookings)if(r.body.date===day&&(state==='all'||r.status===state))expanded.add(r.id);
  draw();requestAnimationFrame(()=>{const h=host.querySelector('[data-booking-list-title]');h?.focus({preventScroll:true});h?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
 }
 function resetPeriod(){detailDay=null;expanded.clear();reload()}
 function draw(){
 host.replaceChildren();
 const controls=el('section','booking-controls'),navigation=el('div','booking-navigation'),year=Number(month.slice(0,4));
 const step=delta=>{month=scope==='year'?shiftPeriod(month.slice(0,4),delta)+month.slice(4):shiftPeriod(month,delta);resetPeriod()};
 navigation.append(btn('‹ 이전',()=>step(-1)),
  choice('연도',reservationYears(result.years||[]).map(y=>[String(y),y+'년']),String(year),v=>{month=v+month.slice(4);resetPeriod()}),
  choice('월',[['all','전체 월'],...Array.from({length:12},(_,i)=>[String(i+1).padStart(2,'0'),(i+1)+'월'])],scope==='year'?'all':month.slice(5),v=>{scope=v==='all'?'year':'month';if(v!=='all')month=month.slice(0,4)+'-'+v;resetPeriod()}),
  btn('다음 ›',()=>step(1)),btn('오늘',()=>{selectedDay=bangkokToday();month=selectedDay.slice(0,7);scope='month';detailDay=view==='list'?selectedDay:null;reload()}),btn('새로고침',reload),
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
 controls.append(navigation,views);host.append(controls);
 const allSummary=bookingSummary(result.bookings),rows=result.bookings.filter(r=>(filter==='all'||r.status===filter)&&(!detailDay||view==='calendar'||r.body.date===detailDay)),summary=bookingSummary(result.bookings.filter(r=>filter==='all'||r.status===filter));
 const totals=el('div','summary booking-summary');
 for(const [key,label]of [['total','전체 예약'],['pending','확정 대기'],['confirmed','확정'],['cancelled','취소'],['guests','방문 인원 · 취소 제외']]){
  const card=key==='guests'?el('div','card'):btn('',()=>openList(null,key==='total'?'all':key),'card booking-summary-link');
  card.append(el('small',null,label),el('strong',null,String(allSummary[key])));if(key!=='guests')card.setAttribute('aria-label',label+' 예약 '+allSummary[key]+'건 리스트 보기');totals.append(card)
 }host.append(totals);
 const statistics=bookingStatistics(rows),csvRecords=()=>rows.map(r=>[r.body.date,r.body.time,r.body.name,r.body.guests,spaces[r.body.space]||r.body.space,labels[r.status],r.body.phone,r.body.email,r.body.notes,r.id]),statsRows=Object.entries(statistics).flatMap(([group,values])=>values.map(r=>[({dates:'날짜별',times:'시간대별',spaces:'좌석별'})[group],group==='spaces'?(spaces[r.key]||r.key):r.key,r.total,r.pending,r.confirmed,r.cancelled,r.guests]));
 const exports=el('div','booking-export-controls');exports.append(iconButton('예약 CSV','download',()=>downloadCSV('myengga-reservations-'+(detailDay||period)+'.csv',['날짜','시간','예약자','인원','좌석','상태','연락처','이메일','요청 사항','예약번호'],csvRecords())),iconButton('통계 CSV','stats',()=>downloadCSV('myengga-reservation-statistics-'+(detailDay||period)+'.csv',['분류','항목','전체 예약','확정 대기','확정','취소','예정 인원(취소 제외)'],statsRows)),iconButton('인쇄','print',()=>window.print()));host.append(exports);
 if(view==='stats'){host.append(el('h2',null,period+' 예약 통계'),el('p','muted','선택 기간·상태 기준입니다. 인원 합계는 취소를 제외한 방문 예정 인원입니다.'));renderStatistics(host,statistics);return}

 if(view==='calendar'&&scope==='year'){
  const grid=el('div','booking-year');for(let i=1;i<=12;i++){const key=month.slice(0,4)+'-'+String(i).padStart(2,'0'),s=summary.months[key]||{total:0,guests:0},b=btn('',()=>{month=key;selectedDay=key+'-01';scope='month';resetPeriod()},'booking-month');b.append(el('strong',null,i+'월'),el('span',null,s.total+'건 · '+s.guests+'명'));grid.append(b)}host.append(grid);return;
 }
 if(view==='calendar'){
  const calendar=el('section','booking-calendar');calendar.setAttribute('aria-label',year+'년 '+Number(month.slice(5))+'월 예약 달력');const headings=el('div','booking-weekdays');for(const day of ['일요일','월요일','화요일','수요일','목요일','금요일','토요일'])headings.append(el('span',null,day));calendar.append(headings);
  const grid=el('div','booking-days');
  for(const day of monthCells(month)){
   if(!day){grid.append(el('div','booking-day blank'));continue}
   const s=summary.days[day]||{total:0,pending:0,confirmed:0,cancelled:0},cell=el('div','booking-day'+(day===selectedDay?' selected':'')+(day===bangkokToday()?' today':''));
   const dayButton=btn('',()=>openList(day),'booking-day-select');dayButton.setAttribute('aria-label',day+' 예약 '+s.total+'건 상세 목록');dayButton.append(el('strong',null,String(Number(day.slice(-2)))),el('span',null,s.total?s.total+'건':'—'));cell.append(dayButton);
   for(const [state,label]of [['pending','대기'],['confirmed','확정'],['cancelled','취소']])if(s[state]){const b=btn(label+' '+s[state],()=>openList(day,state),'booking-status-link '+state);b.setAttribute('aria-label',day+' '+labels[state]+' '+s[state]+'건 상세 목록');cell.append(b)}
   for(const r of result.bookings.filter(r=>r.body.date===day&&r.body.assignment)){cell.append(el('small',null,r.body.time+' · '+r.body.assignment.labels.join(', ')))}
   grid.append(cell)
  }calendar.append(grid);host.append(calendar);return;
 }
 const heading=el('h2','booking-list-title',(detailDay||period)+' '+(filter==='all'?'예약':labels[filter]+' 예약')+' 상세 목록');heading.dataset.bookingListTitle='';heading.tabIndex=-1;host.append(heading);
 const tools=el('div','booking-list-tools');
 if(detailDay)tools.append(btn(scope==='year'?'연간 전체 목록':'월 전체 목록',()=>{detailDay=null;draw()}));
 const date=el('input');date.type='date';date.setAttribute('aria-label','예약 날짜');date.value=detailDay||'';date.onchange=()=>{detailDay=date.value||null;if(detailDay){selectedDay=detailDay;if(!detailDay.startsWith(month)){month=detailDay.slice(0,7);scope='month';reload();return}}draw()};tools.append(date);host.append(tools);
 const show=rows.sort((a,b)=>(a.body.date+' '+a.body.time).localeCompare(b.body.date+' '+b.body.time)||a.id.localeCompare(b.id));
 if(!show.length){host.append(el('p','muted','선택한 날짜와 상태에 해당하는 예약이 없습니다.'));return}
 const wrap=el('div','table-wrap'),table=el('table','booking-list'),thead=el('thead'),tr=el('tr'),columns=['날짜 · 시간','예약자','인원','좌석','상태','상세'];
 for(const name of columns)tr.append(el('th',null,name));thead.append(tr);table.append(thead);const body=el('tbody');
 for(const r of show){
  const b=r.body,row=el('tr','booking-list-row');row.dataset.bookingId=r.id;
  for(const [i,value]of [b.date+' '+b.time,b.name,b.guests+'명',(spaces[b.space]||b.space)+(b.assignment?' · '+b.assignment.labels.join(', '):''),labels[r.status]].entries()){const td=el('td',i===4?r.status:null,value);td.dataset.label=columns[i];if(i===1){const name=el('span',null,b.name);name.dataset.adminData='';td.replaceChildren(name)}row.append(td)}
  const detailRow=el('tr','booking-detail-row');detailRow.hidden=!expanded.has(r.id);detailRow.dataset.reservationDetail=r.id;const cell=el('td');cell.colSpan=6;
  cell.append(el('h3',null,b.date+' '+b.time+' · '+b.name),el('p',null,'인원 '+b.guests+'명 · '+(spaces[b.space]||b.space)),el('p',null,'연락처 '+b.phone),el('p',null,'이메일 '+b.email),el('p','booking-notes','요청 사항: '+(b.notes||'없음')),el('small',null,'예약번호 '+r.id));
  const actions=el('div','actions');
  for(const [action,label]of [['confirm','예약 확정 · 이메일 발송'],['retry','미발송 이메일 재시도'],['cancel','예약 취소']]){
   if(r.status==='cancelled'||action==='confirm'&&(r.status==='confirmed'||b.visitStatus==='no_show'))continue;
   const control=btn(label,async()=>{control.disabled=true;try{const value=await api('/api/admin/reservation',{method:'POST',body:JSON.stringify({id:r.id,action})});status.textContent=value.mail?.pending?'예약은 저장됐지만 일부 이메일이 미발송 상태입니다. 재시도해 주세요.':'처리했습니다.';detailDay=b.date;selectedDay=b.date;filter=action==='confirm'?'confirmed':action==='cancel'?'cancelled':filter;expanded.add(r.id);reload()}catch(e){status.textContent=e.message;control.disabled=false}},action==='cancel'?'danger':'');actions.append(control)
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
