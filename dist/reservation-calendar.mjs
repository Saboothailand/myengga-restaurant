export const bookingTimezone='Asia/Bangkok';
export const bangkokToday=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:bookingTimezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export function periodRange(period){
 if(typeof period!=='string'||!/^20\d{2}(?:-(?:0[1-9]|1[0-2]))?$/.test(period))throw new Error('연도와 월을 확인해 주세요.');
 const year=Number(period.slice(0,4)),month=period.length===7?Number(period.slice(5)):null;
 return {from:period+(month?'-01':'-01-01'),to:month?period+'-'+new Date(Date.UTC(year,month,0)).getUTCDate():period+'-12-31',year,month};
}
export function shiftBookingDate(day,delta){
 const date=new Date(day+'T00:00:00Z');
 date.setUTCDate(date.getUTCDate()+delta);
 return date.toISOString().slice(0,10);
}
export function reservationDateRange(day,scope){
 if(!['day','week'].includes(scope)||typeof day!=='string'||!/^20\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(day)||shiftBookingDate(day,0)!==day)throw new Error('예약 날짜를 확인해 주세요.');
 const offset=new Date(day+'T00:00:00Z').getUTCDay();
 const from=scope==='week'?shiftBookingDate(day,-offset):day;
 return {from,to:scope==='week'?shiftBookingDate(from,6):day};
}
export function monthCells(period){
 const {from,to,year,month}=periodRange(period);if(!month)throw new Error('월을 선택해 주세요.');
 const offset=new Date(from+'T00:00:00Z').getUTCDay(),count=Number(to.slice(-2));
 return Array.from({length:Math.ceil((offset+count)/7)*7},(_,i)=>{const day=i-offset+1;return day<1||day>count?null:period+'-'+String(day).padStart(2,'0')});
}
export function shiftPeriod(period,delta){
 const {year,month}=periodRange(period);const d=new Date(Date.UTC(year+(month?0:delta),month?month-1+delta:0,1));return d.toISOString().slice(0,month?7:4);
}
export function bookingSummary(rows){
 const result={total:rows.length,pending:0,confirmed:0,cancelled:0,guests:0,days:{},months:{}};
 for(const r of rows){const b=r.body;result[r.status]=(result[r.status]||0)+1;if(!['cancelled','no_show'].includes(r.status))result.guests+=Number(b.guests)||0;
 for(const [group,key]of [[result.days,b.date],[result.months,b.date.slice(0,7)]]){group[key]??={total:0,pending:0,confirmed:0,cancelled:0,guests:0};group[key].total++;group[key][r.status]=(group[key][r.status]||0)+1;if(!['cancelled','no_show'].includes(r.status))group[key].guests+=Number(b.guests)||0;}
 }return result;
}
