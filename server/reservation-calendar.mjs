import {customerContext} from './customers.mjs';
import {need} from './security.mjs';
import {SITE} from './dal.mjs';
import {projectBookingBlueprint} from './vendor/m31-booking-blueprints.mjs';
import {periodRange,reservationDateRange,bookingSummary,bookingTimezone,bangkokToday} from '../dist/reservation-calendar.mjs';
export async function reservationCalendar(env,period=bangkokToday().slice(0,7),scope){
 let range;try{range=scope?reservationDateRange(period,scope):periodRange(period)}catch{need(false,400,'예약 조회 기간을 확인해 주세요.')}
 const result=await env.DB.prepare("SELECT id,body,status,created_at,updated_at FROM reservations WHERE site_id=? AND deleted_at IS NULL AND json_extract(body,'$.date')>=? AND json_extract(body,'$.date')<=? ORDER BY json_extract(body,'$.date'),json_extract(body,'$.time'),created_at,id").bind(SITE,range.from,range.to).all();
 const bookings=(result.results||[]).map(r=>({...r,body:JSON.parse(r.body)}));
 for(const r of bookings){r.customer=await customerContext(env,r.body.phone);if(r.body.visitStatus==='no_show')r.status='no_show';}
 const years=await env.DB.prepare("SELECT DISTINCT substr(json_extract(body,'$.date'),1,4) AS year FROM reservations WHERE site_id=? AND deleted_at IS NULL").bind(SITE).all();
 return {years:(years.results||[]).map(r=>Number(r.year)).filter(Number.isInteger),period,...range,timezone:bookingTimezone,model:projectBookingBlueprint({sitePurpose:'restaurant'}).model,bookings,summary:bookingSummary(bookings)};
}
