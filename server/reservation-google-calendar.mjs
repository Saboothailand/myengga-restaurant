import {bookingRestaurantName,defaultBookingRestaurant} from '../dist/reservation-restaurants.mjs';
import * as bookings from './dal.mjs';
import * as records from './pos-dal.mjs';
import {body,json,need} from './security.mjs';
import {authorizeReservationIntegration,calendarStatusId,reservationCalendarEnabled} from './reservation-drive.mjs';
import {bangkokToday,bookingTimezone,reservationDateRange} from '../dist/reservation-calendar.mjs';

const states={pending:['대기','YELLOW'],confirmed:['확정','GREEN'],no_show:['노쇼','RED']};
const spaces={room:'독립룸',hall:'다이닝 홀',group:'단체 모임',any:'좌석 무관'};
const clean=value=>String(value??'')
 .replace(/[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+/gu,'[가림]')
 .replace(/(?:\+?\d[\s().-]*){8,}\d/gu,'[가림]')
 .trim();
const origin=env=>env.PUBLIC_ORIGIN||'https://myeong-ga.com';

export function reservationCalendarEvent(row,adminOrigin){
 const b=JSON.parse(row.body),state=states[b.visitStatus==='no_show'?'no_show':row.status];
 const start=new Date(b.date+'T'+b.time+':00+07:00');
 const minutes=Number.isInteger(b.durationMinutes)&&b.durationMinutes>0?b.durationMinutes:120;
 if(!state||!Number.isFinite(start.getTime()))return null;
 const link=new URL('/admin',adminOrigin);
 link.search=new URLSearchParams({section:'bookings',date:b.date,reservation:row.id});
 const notes=clean(b.notes),restaurant=b.restaurant||defaultBookingRestaurant;
 const venue=restaurant===defaultBookingRestaurant?(spaces[b.space]||spaces.any):bookingRestaurantName(restaurant);
 return {
  id:row.id,
  title:'['+state[0]+'] '+b.time+' '+clean(b.name).replace(/\s+/g,' ')+' '+b.guests+'명 · '+venue,
  color:state[1],start:start.toISOString(),end:new Date(start.getTime()+minutes*60000).toISOString(),
  description:[notes,link.href].filter(Boolean).join('\n\n'),
 };
}

export async function reservationGoogleCalendar(req,env){
 await authorizeReservationIntegration(req,env,'calendar');
 if(req.method==='POST'){
  const {error=null}=await body(req,256);
  need([null,'source','calendar','write'].includes(error),400);
  if(!reservationCalendarEnabled(env))return json({ok:true,disabled:true});
  const now=new Date().toISOString();
  await env.DB.prepare(`
   INSERT INTO pos_records(company_id,site_id,id,kind,body,created_at,updated_at)
   VALUES(?,?,?,'policy',?,?,?)
   ON CONFLICT(company_id,site_id,id) DO UPDATE SET
   body=json_set(pos_records.body,'$.lastAttempt',?,'$.lastError',?,
     '$.lastSynced',CASE WHEN ? IS NULL THEN ? ELSE json_extract(pos_records.body,'$.lastSynced') END),
   updated_at=excluded.updated_at
  `).bind(records.company(env),records.site,calendarStatusId,JSON.stringify({lastAttempt:now,lastError:error,lastSynced:error?null:now}),now,now,now,error,error,now).run();
  return json({ok:true});
 }
 need(req.method==='GET',405);
 const params=new URL(req.url).searchParams;
 const today=bangkokToday(),from=params.get('from')||today,after=params.get('after')||'';
 try{reservationDateRange(from,'day')}catch{need(false,400,'캘린더 날짜를 확인해 주세요.')}
 need(from<=today&&/^[0-9a-f-]{0,60}$/i.test(after),400);
 // The installed Drive trigger also polls this feed. An empty snapshot stops
 // reservation exports and lets that trigger remove only its managed events.
 if(!reservationCalendarEnabled(env))return json({today,from,timezone:bookingTimezone,events:[],next:null,disabled:true});
 const {results=[]}=await env.DB.prepare(`
  SELECT id,body,status FROM reservations WHERE site_id=? AND deleted_at IS NULL
  AND status IN ('pending','confirmed') AND json_extract(body,'$.date')>=? AND id>?
  ORDER BY id LIMIT 251
 `).bind(bookings.SITE,from,after).all();
 const page=results.slice(0,250);
 return json({today,from,timezone:bookingTimezone,events:page.map(row=>reservationCalendarEvent(row,origin(env))).filter(Boolean),
  next:results.length>250?page.at(-1).id:null});
}
