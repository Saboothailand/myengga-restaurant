import * as bookings from './dal.mjs';
import * as records from './pos-dal.mjs';
import {body,digest,json,need,token} from './security.mjs';
import {reservationDriveScript} from './reservation-drive-script.mjs';

const configId='reservation-drive-connection';
export const calendarStatusId='reservation-google-calendar-status';
export const reservationCalendarEnabled=env=>env.RESERVATION_GOOGLE_CALENDAR_ENABLED!=='false';

const receiptKind='reservation_drive_archive';
const receiptId=id=>'reservation-drive:'+id;
const bookingId=value=>typeof value==='string'&&/^[a-f0-9-]{20,60}$/i.test(value);
const driveId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{10,160}$/.test(value);
const config=env=>records.get(env,configId,'policy');
const filename=(id,date)=>'myeongga-reservation-'+date+'-'+id+'.pdf';
const isActive=row=>row?.status==='confirmed'&&JSON.parse(row.body).visitStatus!=='no_show';

export async function reservationDriveSettings(req,env,who){
 const folder=env.RESERVATION_DRIVE_FOLDER_ID;
 const previous=await config(env);
 const calendarAvailable=reservationCalendarEnabled(env);
 if(req.method==='GET'){
  const last=await env.DB.prepare("SELECT updated_at FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1")
   .bind(records.company(env),records.site,receiptKind).first();
  return json({available:driveId(folder),configured:!!previous,folder:driveId(folder)?folder:null,lastSaved:last?.updated_at||null,calendarAvailable,calendarEnabled:calendarAvailable&&previous?.body.calendar===true,calendar:calendarAvailable?(await records.get(env,calendarStatusId,'policy'))?.body||null:null});
 }
 need(req.method==='POST',405);
 need(driveId(folder),503,'예약관리 Google Drive 폴더가 연결되지 않았습니다.');
 const input=await body(req,1024);
 need(!previous||input.replace===true,409,'이미 예약 PDF 자동 저장이 설정되어 있습니다.');
 const key=token();
 await records.saveLocal(env,who.user_id,'policy',configId,{keyHash:await digest(key),calendar:calendarAvailable},previous,'예약 PDF Drive 연동 키 발급');
 // Google Apps Script calls the public production origin with a dedicated, revocable key.
 const origin=env.PUBLIC_ORIGIN||new URL(req.url).origin;
 return json({script:reservationDriveScript({origin,folder,key,calendar:calendarAvailable})});
}

export async function authorizeReservationIntegration(req,env,mode){
 const key=req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 need(key,401);
 const saved=await config(env);
 const hash=await digest(key),expected=saved?.body.keyHash||'0'.repeat(64);
 let mismatch=0;
 for(let i=0;i<64;i++)mismatch|=hash.charCodeAt(i)^expected.charCodeAt(i);
 need(saved&&mismatch===0,401);
 if(mode==='calendar')need(saved.body.calendar===true,403);
 await bookings.rate(env,'reservation-'+mode+':'+records.company(env),30,60);
}

export async function reservationDriveArchive(req,env){
 await authorizeReservationIntegration(req,env,'drive');
 if(req.method==='POST'){
  const {id,fileId}=await body(req,1024);
  need(bookingId(id)&&driveId(fileId),400);
  const previous=await records.get(env,receiptId(id),receiptKind);
  if(previous)return json({ok:true});
  need(await bookings.getBooking(env,id),404);
  try{
   await records.saveLocal(env,'reservation-drive',receiptKind,receiptId(id),{fileId},null,'예약 확인서 Drive 저장 완료');
  }catch(error){
   if(!await records.get(env,receiptId(id),receiptKind))throw error;
  }
  return json({ok:true});
 }
 need(req.method==='GET',405);
 const id=new URL(req.url).searchParams.get('id');
 if(id!==null){
  need(bookingId(id),400);
  const row=await bookings.getBooking(env,id);
  need(row,404);need(isActive(row),409);
  return confirmationPDFResponse(env,row);
 }
 const {results=[]}=await env.DB.prepare(`
  SELECT r.id, json_extract(r.body,'$.date') AS date FROM reservations r
  WHERE r.site_id=? AND r.status='confirmed' AND r.deleted_at IS NULL
    AND COALESCE(json_extract(r.body,'$.visitStatus'),'')!='no_show'
    AND NOT EXISTS (SELECT 1 FROM pos_records p WHERE p.company_id=? AND p.site_id=r.site_id
      AND p.kind=? AND p.id='reservation-drive:'||r.id AND p.deleted_at IS NULL)
  ORDER BY r.updated_at,r.id LIMIT 5
 `).bind(bookings.SITE,records.company(env),receiptKind).all();
 return json({items:results.map(({id,date})=>({id,date,filename:filename(id,date)}))});
}

export async function confirmationPDFResponse(env,row){
 const booking=JSON.parse(row.body);
 const {reservationConfirmationPDF}=await import('./reservation-confirmation-pdf.mjs');
 const bytes=await reservationConfirmationPDF(env,booking,row.id);
 return new Response(bytes,{headers:{
  'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+filename(row.id,booking.date)+'"','Cache-Control':'private, no-store',
 }});
}
