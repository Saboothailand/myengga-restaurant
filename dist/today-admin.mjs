import {context,el,money} from './pos-admin.mjs';
import {opsLanguage} from './operations-i18n.mjs';
export const todayCopy={
 title:['오늘','Today','วันนี้'],reservations:['오늘 예약','Today’s bookings','การจองวันนี้'],next:['다음 예약','Next booking','การจองถัดไป'],orders:['진행 중 주문','Active orders','ออเดอร์ที่ดำเนินการ'],kitchen:['주방 대기','Kitchen queue','รอครัว'],paid:['오늘 결제 매출','Paid sales today','ยอดชำระวันนี้'],unpaid:['미결제','Unpaid','ยังไม่ชำระ'],checks:['오픈·마감·위생','Opening / closing / hygiene','เปิด / ปิด / สุขอนามัย'],low:['최소 재고 미달','Low stock','สต็อกต่ำ'],pending:['미승인 출퇴근','Attendance awaiting approval','ลงเวลารออนุมัติ'],working:['오늘 근무자','Scheduled today','พนักงานตามตารางวันนี้'],allergy:['알레르기 주문','Allergy orders','ออเดอร์แพ้อาหาร'],done:['완료','Complete','ครบแล้ว'],missing:['미완료','Incomplete','ยังไม่ครบ'],noSchedule:['저장된 근무표 없음','No saved schedule','ไม่มีตารางที่บันทึก']
};
export async function mountToday(options){
 const c=context(options),languages=['ko','en','th'],index=l=>languages.indexOf(l),t=(k,l)=>todayCopy[k][index(l)<0?0:index(l)],r=await c.api('/api/admin/today').catch(e=>{c.error(e,()=>mountToday(options));return null});if(!r)return;
 if(!c.active())return;
 // The existing administrator language observer updates explicit localized content
 // on a language switch, without another API read or changing operating records.
 const localized=(tag,copy)=>{const node=el(tag,copy(opsLanguage()));node.setAttribute('data-admin-content','');for(const l of languages)node.setAttribute('data-admin-'+l,copy(l));return node};
 const grid=el('div',undefined,'summary');c.box.append(el('p',r.date+' · Asia/Bangkok','today-heading'),grid);
 const add=(key,value,target,detail)=>{const a=el('a',undefined,'card today-card');a.href='/admin?section='+target;if(key==='checks')a.classList.add('today-checklist-card');a.append(localized('span',l=>t(key,l)),el('strong',String(value)));if(detail)a.append(localized('small',typeof detail==='function'?detail:()=>detail));grid.append(a)};
 add('reservations',r.reservations,'bookings');
 add('next',r.next?.time||'—','bookings',r.next?String(r.next.guests):'');
 add('orders',r.active,'orders');add('kitchen',r.kitchen,'kitchen');
 add('paid',money(r.paidMinor),'sales');add('unpaid',money(r.unpaid.totalMinor),'sales',String(r.unpaid.count));
 add('checks',r.checklists.filter(c=>c.complete).length+' / '+r.checklists.length,'checklists',l=>r.checklists.map(c=>(c.name[l]||c.name.ko)+': '+t(c.complete?'done':'missing',l)).join('\n'));
 add('low',r.low.length,'inventory',l=>r.low.map(n=>n[l]||n.ko).join(', '));
 add('pending',r.pendingAttendance,'attendance');
 add('working',r.working.length,'workforce',l=>r.working.length?r.working.map(s=>s.name+' '+s.start+'–'+s.end).join(', '):t('noSchedule',l));
 add('allergy',r.allergyOrders,'orders');
}
