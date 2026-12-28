import {defaultBookingRestaurant} from '../dist/reservation-restaurants.mjs';
import {saveRecordChange} from './vendor/gmp/record-history.mjs';
import {company,actor} from './pos-dal.mjs';
import {need} from './security.mjs';
export const SITE='myengga';
export async function document(env,key){const r=await env.DB.prepare('SELECT body,revision FROM documents WHERE site_id=? AND key=?').bind(SITE,key).first();if(r)return {body:JSON.parse(r.body),revision:r.revision};const file={site:'site.json',menu:'menu.json',magazine:'news.json'}[key];need(file,404);const res=await env.ASSETS.fetch(new Request('https://assets.local/'+file));need(res.ok,503,'기본 콘텐츠를 불러오지 못했습니다.');return {body:await res.json(),revision:0}}
export async function save(env,key,data,revision,who,reason='콘텐츠 수정'){
 const old=await document(env,key);need(old.revision===revision,409,'다른 창에서 수정됐습니다. 새로 불러온 뒤 저장해 주세요.');const now=new Date().toISOString(),ledger=await env.DB.prepare("SELECT COALESCE(MAX(revision),0) AS revision FROM gmp_record_revisions WHERE company_id=? AND app='myengga-documents' AND record_type='document' AND record_id=?").bind(company(env),key).first(),statements=[];let previousRevision=ledger?.revision||0;const capture={prepare:sql=>env.DB.prepare(sql),batch:async s=>statements.push(...s)},recordKey={app:'myengga-documents',recordType:'document',recordId:key};
 if(!previousRevision){await saveRecordChange(capture,actor(env,who),recordKey,{previousRevision:0,before:null,after:old.body,reason:'기존 문서 초기 상태 보존',write:env.DB.prepare('INSERT INTO documents(site_id,key,body,revision,updated_at,updated_by) VALUES(?,?,?,?,?,?) ON CONFLICT(site_id,key) DO UPDATE SET updated_at=documents.updated_at WHERE documents.revision=?').bind(SITE,key,JSON.stringify(old.body),revision,now,who,revision)});previousRevision=1}
 await saveRecordChange(capture,actor(env,who),recordKey,{previousRevision,before:old.body,after:data,reason,write:env.DB.prepare('UPDATE documents SET body=?,revision=revision+1,updated_at=?,updated_by=? WHERE site_id=? AND key=? AND revision=?').bind(JSON.stringify(data),now,who,SITE,key,revision)});statements.push(env.DB.prepare('INSERT INTO revisions(id,site_id,key,body,revision,created_at,actor) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),SITE,key,JSON.stringify(old.body),revision,now,who));try{await env.DB.batch(statements)}catch{need(false,409,'다른 창에서 수정됐습니다. 다시 불러와 주세요.')}return revision+1
}

export async function rate(env,key,max,ttl=600){const end=Math.floor(Date.now()/1000/ttl)*ttl+ttl;const r=await env.DB.prepare('INSERT INTO rate_limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires<? THEN 1 ELSE count+1 END,expires=? RETURNING count').bind(key,end,Math.floor(Date.now()/1000),end).first();need(r.count<=max,429,'요청이 많습니다. 잠시 후 다시 시도해 주세요.')}
export async function listBookings(env,{all=false}={}){return (await env.DB.prepare('SELECT id,body,status,created_at,updated_at FROM reservations WHERE site_id=? AND deleted_at IS NULL ORDER BY created_at DESC'+(all?'':' LIMIT 300')).bind(SITE).all()).results.map(r=>({...r,body:JSON.parse(r.body)}))}
export async function getBooking(env,id){return env.DB.prepare('SELECT * FROM reservations WHERE id=? AND site_id=? AND deleted_at IS NULL').bind(id,SITE).first()}
export async function insertBooking(env,b,{status='pending'}={}){
 const now=new Date().toISOString(),payload=JSON.stringify(b);
 const insert=env.DB.prepare('INSERT OR IGNORE INTO reservations(id,site_id,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(b.requestId,SITE,payload,status,now,now);
 await insert.run();
 const saved=await getBooking(env,b.requestId);
 // Requests first saved before the restaurant field was added belong to Myeong Ga.
 const previous=saved&&JSON.parse(saved.body);
 const sameBooking=saved&&(saved.body===payload||(!Object.hasOwn(previous,'restaurant')&&b.restaurant===defaultBookingRestaurant&&JSON.stringify({...previous,restaurant:defaultBookingRestaurant})===payload));
 need(sameBooking,409,'같은 요청 번호의 내용이 달라졌습니다. 새 요청으로 접수해 주세요.');
 return saved;
}
export async function statusBooking(env,id,status,who='administrator'){
 const row=await getBooking(env,id);need(row,404);
 if(status==='confirmed')need(row.status!=='cancelled',409,'취소된 예약입니다.');
 if(row.status===status)return;
 return changeBooking(env,row,{body:JSON.parse(row.body),status,deleted_at:null},who,'예약 상태 변경');
}
async function changeBooking(env,row,after,who,reason){
 const ledger=await env.DB.prepare("SELECT COALESCE(MAX(revision),0) AS revision FROM gmp_record_revisions WHERE company_id=? AND app='myengga-bookings' AND record_type='booking' AND record_id=?").bind(company(env),row.id).first(),recordKey={app:'myengga-bookings',recordType:'booking',recordId:row.id},before={body:JSON.parse(row.body),status:row.status,deleted_at:row.deleted_at},statements=[],capture={prepare:sql=>env.DB.prepare(sql),batch:async s=>statements.push(...s)};let previousRevision=ledger.revision;
 if(!previousRevision){await saveRecordChange(capture,actor(env,who),recordKey,{previousRevision:0,before:null,after:before,reason:'기존 예약 초기 상태 보존',write:env.DB.prepare('UPDATE reservations SET updated_at=updated_at WHERE id=? AND site_id=? AND updated_at=?').bind(row.id,SITE,row.updated_at)});previousRevision=1}
 await saveRecordChange(capture,actor(env,who),recordKey,{previousRevision,before,after,reason,write:env.DB.prepare('UPDATE reservations SET body=?,status=?,deleted_at=?,updated_at=? WHERE id=? AND site_id=? AND updated_at=?').bind(JSON.stringify(after.body),after.status,after.deleted_at,new Date().toISOString(),row.id,SITE,row.updated_at)});await env.DB.batch(statements)
}

export async function restoreBooking(env,row,after,who,reason){need(after&&['pending','confirmed','cancelled'].includes(after.status)&&after.body,400);return changeBooking(env,row,{...after,deleted_at:null},who,reason)}
export async function queueMail(env,id,kind,to,payload){await env.DB.prepare('INSERT OR IGNORE INTO mail_jobs(id,reservation_id,kind,recipient,payload,updated_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),id,kind,to,JSON.stringify(payload),new Date().toISOString()).run()}
export async function mailJobs(env,id){return (await env.DB.prepare("SELECT * FROM mail_jobs WHERE reservation_id=? AND status!='sent'").bind(id).all()).results}
export async function mailResult(env,id,status,provider,error){await env.DB.prepare('UPDATE mail_jobs SET status=?,provider_id=?,last_error=?,updated_at=? WHERE id=?').bind(status,provider||null,error||null,new Date().toISOString(),id).run()}
export async function visits(env,day,page,country,device){await env.DB.prepare('INSERT INTO daily_visits VALUES(?,?,?,?,?,1) ON CONFLICT(site_id,day,page,country,device) DO UPDATE SET views=views+1').bind(SITE,day,page,country,device).run()}
export async function stats(env){return (await env.DB.prepare('SELECT day,page,country,device,views FROM daily_visits WHERE site_id=? AND day>=? ORDER BY day DESC').bind(SITE,new Date(Date.now()-29*86400000).toISOString().slice(0,10)).all()).results}
export async function cleanup(env){const site=await document(env,'site'),days=site.body.settings.reservationRetentionDays||180,cut=new Date(Date.now()-days*86400000).toISOString();await env.DB.batch([env.DB.prepare('DELETE FROM daily_page_requests WHERE site_id=? AND day<?').bind(SITE,new Date(Date.now()-29*86400000).toISOString().slice(0,10)),env.DB.prepare('DELETE FROM daily_visits WHERE site_id=? AND day<?').bind(SITE,new Date(Date.now()-29*86400000).toISOString().slice(0,10)),env.DB.prepare('DELETE FROM rate_limits WHERE expires<?').bind(Math.floor(Date.now()/1000))]);const expired=(await env.DB.prepare('SELECT * FROM reservations WHERE site_id=? AND created_at<? AND deleted_at IS NULL').bind(SITE,cut).all()).results||[];for(const r of expired)await changeBooking(env,r,{body:JSON.parse(r.body),status:r.status,deleted_at:new Date().toISOString()},'scheduled','보관기간 경과 · 복원 가능한 보관함 이동')}

async function privateDocument(env,key){const r=await env.DB.prepare('SELECT body FROM documents WHERE site_id=? AND key=?').bind(SITE,key).first();return r?JSON.parse(r.body):null}
async function setPrivateDocument(env,key,encrypted,actor){await env.DB.prepare('INSERT INTO documents(site_id,key,body,revision,updated_at,updated_by) VALUES(?,?,?,1,?,?) ON CONFLICT(site_id,key) DO UPDATE SET body=excluded.body,revision=documents.revision+1,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(SITE,key,JSON.stringify(encrypted),new Date().toISOString(),actor).run()}
export const privateMail=env=>privateDocument(env,'private-resend'),setPrivateMail=(env,encrypted,actor)=>setPrivateDocument(env,'private-resend',encrypted,actor);
export const privateGemini=env=>privateDocument(env,'private-gemini'),setPrivateGemini=(env,encrypted,actor)=>setPrivateDocument(env,'private-gemini',encrypted,actor);

export async function traffic(env){return (await env.DB.prepare('SELECT day,page,requests FROM daily_page_requests WHERE site_id=? AND day>=? ORDER BY day DESC,requests DESC').bind(SITE,new Date(Date.now()-29*86400000).toISOString().slice(0,10)).all()).results}

export async function updateBookingDetails(env,id,details,who,reason,previous){const row=previous||await getBooking(env,id);need(row,404);return changeBooking(env,row,{body:details,status:row.status,deleted_at:null},who,reason)}
