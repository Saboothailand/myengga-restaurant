import * as dal from './pos-dal.mjs';
import {rate} from './dal.mjs';
import {body,digest,json,need,token} from './security.mjs';
import {invoiceDriveScript} from './invoice-drive-script.mjs';

const connectionId='invoice-drive-connection';
const heartbeatId='invoice-drive-heartbeat';
const kind='invoice_drive_archive';
const scope=env=>[dal.company(env),dal.site];
const driveId=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{10,160}$/.test(value);
const invoiceId=value=>typeof value==='string'&&/^[a-f0-9-]{36}$/i.test(value);
const archiveId=id=>'invoice-drive:'+id;
const enabled=env=>driveId(env.INVOICE_DRIVE_FOLDER_ID);
const filename=number=>number+'-original-copy.pdf';

export function invoiceArchiveInsert(env,invoice){
 if(!enabled(env))return [];
 const data={invoiceId:invoice.id,day:invoice.day,filename:filename(invoice.number)};
 return [env.DB.prepare('INSERT INTO pos_records(company_id,site_id,id,kind,body,created_at,updated_at) VALUES(?,?,?,?,?,?,?)')
  .bind(...scope(env),archiveId(invoice.id),kind,JSON.stringify(data),invoice.at,invoice.at)];
}

export async function invoiceDriveSettings(req,env,who){
 const connection=await dal.get(env,connectionId,'policy');
 if(req.method==='GET'){
  const heartbeat=await dal.get(env,heartbeatId,'policy');
  const totals=await env.DB.prepare(`
   SELECT COUNT(*) - COUNT(json_extract(body,'$.fileId')) AS pending,
    MAX(json_extract(body,'$.savedAt')) AS lastSaved
   FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND deleted_at IS NULL
  `).bind(...scope(env),kind).first();
  const active=connection&&heartbeat&&heartbeat.updated_at>=connection.updated_at?heartbeat:null;
  return json({folder:enabled(env)?env.INVOICE_DRIVE_FOLDER_ID:null,available:enabled(env)&&!!env.INVOICE_BROWSER,
   configured:!!connection,lastAttempt:active?.updated_at||null,state:active?.body.state||null,...totals});
 }
 need(req.method==='POST',405);
 need(enabled(env)&&env.INVOICE_BROWSER,503,'부가세 영수증 자동 저장 설정이 필요합니다.');
 const input=await body(req,256);
 need(!connection||input.replace===true,409,'설치 코드가 이미 발급되었습니다.');
 const key=token();
 await dal.saveLocal(env,who.user_id,'policy',connectionId,{keyHash:await digest(key)},connection,'부가세 영수증 Drive 설치 코드 발급');
 return json({script:invoiceDriveScript({origin:env.PUBLIC_ORIGIN||new URL(req.url).origin,folder:env.INVOICE_DRIVE_FOLDER_ID,key})});
}

async function authorize(req,env){
 const key=req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 need(key,401);
 const config=await dal.get(env,connectionId,'policy'),hash=await digest(key),expected=config?.body.keyHash||'0'.repeat(64);
 let mismatch=0;
 for(let i=0;i<64;i++)mismatch|=hash.charCodeAt(i)^expected.charCodeAt(i);
 need(config&&mismatch===0,401);
 need(enabled(env)&&env.INVOICE_BROWSER,503);
 await rate(env,'invoice-drive:'+dal.company(env),36,60);
}

export async function invoiceDriveArchive(req,env){
 await authorize(req,env);
 if(req.method==='POST'){
  const data=await body(req,512),now=new Date().toISOString();
  if(data.state){
   need(['ok','pending','folder'].includes(data.state),400);
   await env.DB.prepare(`
    INSERT INTO pos_records(company_id,site_id,id,kind,body,created_at,updated_at)
    VALUES(?,?,?,'policy',?,?,?)
    ON CONFLICT(company_id,site_id,id) DO UPDATE SET body=excluded.body,updated_at=excluded.updated_at
   `).bind(...scope(env),heartbeatId,JSON.stringify({state:data.state}),now,now).run();
   return json({ok:true});
  }
  need(invoiceId(data.id)&&(driveId(data.fileId)&&!data.error||!data.fileId&&['pdf','drive'].includes(data.error)),400);
  const row=await dal.get(env,archiveId(data.id),kind);
  need(row,404);
  if(!row.body.fileId){
   const status=data.fileId?{...row.body,fileId:data.fileId,savedAt:now,error:null}:{...row.body,error:data.error};
   await env.DB.prepare(`
    UPDATE pos_records SET body=?,updated_at=?
    WHERE company_id=? AND site_id=? AND id=? AND kind=? AND deleted_at IS NULL
    AND json_extract(body,'$.fileId') IS NULL
   `).bind(JSON.stringify(status),now,...scope(env),row.id,kind).run();
  }
  return json({ok:true});
 }
 need(req.method==='GET',405);
 const id=new URL(req.url).searchParams.get('id');
 if(id!==null){
  need(invoiceId(id),400);
  const job=await dal.get(env,archiveId(id),kind);
  need(job&&!job.body.fileId,404);
  const row=await env.DB.prepare("SELECT body FROM pos_fiscal_documents WHERE company_id=? AND site_id=? AND id=? AND type='invoice'")
   .bind(...scope(env),id).first();
  need(row,404);
  const {invoiceArchivePDF}=await import('./invoice-archive-pdf.mjs');
  const pdf=await invoiceArchivePDF(env,JSON.parse(row.body));
  return new Response(pdf,{headers:{'Content-Type':'application/pdf','Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="'+job.body.filename+'"'}});
 }
 const {results}=await env.DB.prepare(`
  SELECT body FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND deleted_at IS NULL
   AND json_extract(body,'$.fileId') IS NULL
  ORDER BY updated_at,id LIMIT 3
 `).bind(...scope(env),kind).all();
 return json({items:results.map(({body})=>{const job=JSON.parse(body);return {id:job.invoiceId,day:job.day,filename:job.filename}})});
}
