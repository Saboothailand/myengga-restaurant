import {orderLockSQL} from './finance.mjs';
import {saveRecordChange,readRecordHistory} from './vendor/gmp/record-history.mjs';
import {need,HttpError} from './security.mjs';
export const site='myengga';
export function company(env){if(!env.COMPANY_ID&&env.LOCAL_ADMIN==='true')return 'myengga-local';need(typeof env.COMPANY_ID==='string'&&env.COMPANY_ID.length>0,503,'회사 연결을 확인해 주세요.');return env.COMPANY_ID}
export const actor=(env,id)=>({companyId:company(env),memberId:id,accountsRole:'staff'});
const unpack=r=>r?{...r,body:JSON.parse(r.body)}:null;
export async function get(env,id,kind){const r=await env.DB.prepare('SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND id=? AND kind=? AND deleted_at IS NULL').bind(company(env),site,id,kind).first();return unpack(r)}
export async function list(env,kind){return ((await env.DB.prepare('SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND deleted_at IS NULL ORDER BY created_at,id').bind(company(env),site,kind).all()).results||[]).map(unpack)}
export async function employeeByCode(env,code){return unpack(await env.DB.prepare("SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind='employee' AND deleted_at IS NULL AND json_extract(body,'$.code')=?").bind(company(env),site,code).first())}
export async function allEmployees(env){return ((await env.DB.prepare("SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind='employee' ORDER BY created_at,id").bind(company(env),site).all()).results||[]).map(unpack)}
export async function orders(env,from,to){return ((await env.DB.prepare("SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind='order' AND deleted_at IS NULL AND json_extract(body,'$.date')>=? AND json_extract(body,'$.date')<=? ORDER BY created_at DESC,id").bind(company(env),site,from,to).all()).results||[]).map(unpack)}
export async function newOrders(env){
 const {results:rows=[]}=await env.DB.prepare(`
  SELECT id, updated_at AS updatedAt,
   json_extract(body,'$.number') AS number, json_extract(body,'$.date') AS date,
   json_extract(body,'$.table.floor') AS floor, json_extract(body,'$.table.number') AS tableNumber,
   COUNT(*) OVER () AS count
  FROM pos_records
  WHERE company_id=? AND site_id=? AND kind='order' AND deleted_at IS NULL
   AND json_extract(body,'$.status')='pending'
  ORDER BY updated_at DESC,id LIMIT 5
 `).bind(company(env),site).all();
 return {count:rows[0]?.count||0,orders:rows.map(({count,...order})=>order)};
}
export async function tableOrder(env,id){return unpack(await env.DB.prepare("SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind='order' AND deleted_at IS NULL AND json_extract(body,'$.tableId')=? AND json_extract(body,'$.status') IN ('pending','confirmed')").bind(company(env),site,id).first())}
export async function saveLocal(env,who,kind,id,data,previous,reason,deleted=false){
 const extras=kind==='order'&&!deleted&&env.MYEONGGA_COMMERCE_ENGINE!=='web-v1'?await (await import('./stock.mjs')).inventoryPlan(env,who,id,data,previous?.body||{}):[];
 const stamp=new Date().toISOString(),revision=(previous?.revision||0)+1;
 const write=previous?env.DB.prepare('UPDATE pos_records SET body=?,revision=?,updated_at=?,deleted_at=? WHERE company_id=? AND site_id=? AND id=? AND kind=? AND revision=? AND deleted_at IS NULL'+(kind==='order'?orderLockSQL(env,previous.body,data):'')).bind(JSON.stringify(data),revision,stamp,deleted?stamp:null,company(env),site,id,kind,previous.revision):env.DB.prepare('INSERT INTO pos_records(company_id,site_id,id,kind,body,revision,created_at,updated_at,deleted_at) VALUES(?,?,?,?,?,1,?,?,?)').bind(company(env),site,id,kind,JSON.stringify(data),stamp,stamp,deleted?stamp:null);
 try{const db=extras.length?{prepare:s=>env.DB.prepare(s),batch:s=>env.DB.batch([...s,...extras])}:env.DB;await saveRecordChange(db,actor(env,who),{app:site+'-pos',recordType:kind,recordId:id},{previousRevision:previous?.revision||0,before:previous?.body||null,after:data,reason,write})}catch(e){throw new HttpError(409,'다른 기기에서 변경되었거나 중복된 항목입니다. 새로고침 후 확인해 주세요.')}
 return {id,kind,body:data,revision,created_at:previous?.created_at||stamp,updated_at:stamp};
}
export const safeEmployee=r=>({id:r.id,revision:r.revision,code:r.body.code,name:r.body.name,role:r.body.role,active:r.body.active,hasPhoto:!!r.body.photo_path,hasPassword:!!r.body.pin_hash});

export async function history(env,who,kind,id){return readRecordHistory(env.DB,actor(env,who),{app:site+'-pos',recordType:kind,recordId:id})}

export const getLocal=get;
export async function save(env,who,kind,id,data,previous,reason,deleted=false){
 if(kind==='order'&&env.MYEONGGA_COMMERCE_ENGINE==='web-v1'&&!deleted){const engine=await import('./web-commerce.mjs');return previous?engine.updateOrder(env,who,id,data,previous,reason):engine.createOrder(env,who,id,data)}
 return saveLocal(env,who,kind,id,data,previous,reason,deleted)
}
