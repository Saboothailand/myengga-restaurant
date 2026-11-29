import {bangkokToday,periodRange,monthCells,shiftPeriod,bookingSummary} from './reservation-calendar.mjs';
let mode='month',month=bangkokToday().slice(0,7),selectedDay=bangkokToday(),filter='all',generation=0;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const labels={pending:'확정 대기',confirmed:'확정',cancelled:'취소'};
const spaces={room:'독립룸',hall:'다이닝 홀',group:'단체 모임',any:'좌석 무관'};
function btn(text,fn,cls=''){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
function choice(label,options,value,change){const l=el('label',null,label),s=el('select');for(const [v,text]of options){const o=el('option',null,text);o.value=v;s.append(o)}s.value=value;s.onchange=()=>change(s.value);l.append(s);return l}
export async function mountReservationCalendar({host,api,status,isCurrent}){
 const ticket=++generation,period=mode==='year'?month.slice(0,4):month;
 host.replaceChildren(el('p','muted','예약 일정을 불러오는 중…'));
 let result;try{result=await api('/api/admin/reservation-calendar?period='+period)}catch(e){if(ticket===generation&&isCurrent()){host.replaceChildren(el('p',null,'예약 일정을 불러오지 못했습니다.'),btn('다시 시도',()=>mountReservationCalendar({host,api,status,isCurrent})));status.textContent=e.message}return}
 if(ticket!==generation||!isCurrent())return;
 const reload=()=>mountReservationCalendar({host,api,status,isCurrent});
 function draw(){
 host.replaceChildren();const controls=el('section','booking-controls'),views=el('div','booking-views');
 for(const [key,text]of [['year','연간'],['month','월간'],['day','일간'],['list','목록']]){const b=btn(text,()=>{mode=key;reload()},mode===key?'primary':'');b.setAttribute('aria-pressed',String(mode===key));views.append(b)}
 controls.append(views,el('p','muted','태국 시간 · Asia/Bangkok (UTC+7) · 예약을 선택하면 연락처와 요청 사항을 볼 수 있습니다.'));
 const navigation=el('div','booking-navigation'),year=Number(month.slice(0,4));
 navigation.append(btn('‹ 이전',()=>{month=shiftPeriod(mode==='year'?month.slice(0,4):month,-1)+(mode==='year'?'-'+month.slice(5):'');reload()}),
 choice('연도',Array.from({length:11},(_,i)=>[String(year-5+i),String(year-5+i)+'년']),String(year),v=>{month=v+month.slice(4);reload()}));
 if(mode!=='year')navigation.append(choice('월',Array.from({length:12},(_,i)=>[String(i+1).padStart(2,'0'),(i+1)+'월']),month.slice(5),v=>{month=month.slice(0,4)+'-'+v;reload()}));
 navigation.append(btn('다음 ›',()=>{month=shiftPeriod(mode==='year'?month.slice(0,4):month,1)+(mode==='year'?'-'+month.slice(5):'');reload()}),btn('오늘',()=>{selectedDay=bangkokToday();month=selectedDay.slice(0,7);if(mode==='year')mode='month';reload()}),btn('예약 새로고침',reload));
 controls.append(navigation,choice('예약 상태',[['all','전체'],['pending','확정 대기'],['confirmed','확정'],['cancelled','취소']],filter,v=>{filter=v;draw()}));host.append(controls);
 const rows=result.bookings.filter(r=>filter==='all'||r.status===filter),summary=bookingSummary(rows),totals=el('div','summary booking-summary');
 for(const [key,label]of [['total','예약 건수'],['pending','확정 대기'],['confirmed','확정'],['cancelled','취소'],['guests','방문 인원 · 취소 제외']]){const card=el('div','card');card.append(el('small',null,label),el('strong',null,String(summary[key])));totals.append(card)}host.append(totals);
 if(mode==='year'){
 const grid=el('div','booking-year');for(let i=1;i<=12;i++){const key=month.slice(0,4)+'-'+String(i).padStart(2,'0'),s=summary.months[key]||{total:0,guests:0},b=btn('',()=>{month=key;selectedDay=key+'-01';mode='month';reload()},'booking-month');b.append(el('strong',null,i+'월'),el('span',null,s.total+'건 · '+s.guests+'명'));grid.append(b)}host.append(grid);return;
 }
 if(mode==='month'){
 const calendar=el('section','booking-calendar');calendar.setAttribute('aria-label',year+'년 '+Number(month.slice(5))+'월 예약 달력');const headings=el('div','booking-weekdays');for(const day of ['일','월','화','수','목','금','토'])headings.append(el('span',null,day));calendar.append(headings);
 const grid=el('div','booking-days');if(!selectedDay.startsWith(month))selectedDay=month+'-01';
 for(const day of monthCells(month)){if(!day){grid.append(el('div','booking-day blank'));continue}const s=summary.days[day]||{total:0,pending:0,confirmed:0,cancelled:0},b=btn('',()=>{selectedDay=day;draw()},'booking-day'+(day===selectedDay?' selected':'')+(day===bangkokToday()?' today':''));b.setAttribute('aria-label',day+' 예약 '+s.total+'건');b.setAttribute('aria-pressed',String(day===selectedDay));b.append(el('strong',null,String(Number(day.slice(-2)))),el('span',null,s.total?s.total+'건':'—'));if(s.pending)b.append(el('small','pending', '대기 '+s.pending));if(s.confirmed)b.append(el('small','confirmed','확정 '+s.confirmed));if(s.cancelled)b.append(el('small','cancelled','취소 '+s.cancelled));grid.append(b)}calendar.append(grid);host.append(calendar);
 }
 if(mode==='day'){
 const l=el('label',null,'예약 날짜'),date=el('input');date.type='date';date.value=selectedDay;date.onchange=()=>{if(!date.value)return;selectedDay=date.value;month=selectedDay.slice(0,7);reload()};l.append(date);host.append(l);
 }
 if(!selectedDay.startsWith(month))selectedDay=month+'-01';
 const show=rows.filter(r=>mode==='list'||r.body.date===selectedDay).sort((a,b)=>(a.body.date+' '+a.body.time).localeCompare(b.body.date+' '+b.body.time)||a.id.localeCompare(b.id));
 host.append(el('h2',null,mode==='list'?month+' 예약 목록':selectedDay+' 시간별 예약'));
 if(!show.length){host.append(el('p','muted','선택한 날짜와 상태에 해당하는 예약이 없습니다.'));return}
 const timeline=el('section','booking-timeline');let previous='';
 for(const r of show){const b=r.body,key=b.date+' '+b.time;if(key!==previous){timeline.append(el('h3','booking-time',mode==='list'?key:b.time));previous=key}
 const card=el('article','card booking-record');card.dataset.bookingId=r.id;const badge=el('span','booking-badge '+r.status,labels[r.status]);card.append(badge,el('h3',null,b.time+' · '+b.name+' · '+b.guests+'명'),el('p',null,spaces[b.space]||b.space));
 const details=el('details'),heading=el('summary',null,'연락처 · 요청 사항');details.append(heading,el('p',null,b.phone+' · '+b.email),el('p','booking-notes',b.notes||'요청 사항 없음'),el('small',null,'예약번호 '+r.id));card.append(details);
 const actions=el('div','actions');
 for(const [action,label]of [['confirm','예약 확정 · 이메일 발송'],['retry','미발송 이메일 재시도'],['cancel','예약 취소']]){
 if(r.status==='cancelled'||action==='confirm'&&r.status==='confirmed')continue;
 const control=btn(label,async()=>{if(!confirm(label+'할까요?'))return;control.disabled=true;try{const value=await api('/api/admin/reservation',{method:'POST',body:JSON.stringify({id:r.id,action})});status.textContent=value.mail?.pending?'예약은 저장됐지만 일부 이메일이 미발송 상태입니다. 재시도해 주세요.':'처리했습니다.';reload()}catch(e){status.textContent=e.message;control.disabled=false}},action==='cancel'?'danger':'');actions.append(control)}
 card.append(actions);timeline.append(card)
 }host.append(timeline);
 }draw();
}
