// Applies only the user-confirmed Myeong Ga seating layout. No employee/order writes.
import {readFile} from 'node:fs/promises';
import {cf} from './cloudflare.mjs';
import * as dal from '../server/pos-dal.mjs';
import {floors} from '../server/pos-floors.mjs';
import {tableLayout} from '../server/table-layout.mjs';
const config=JSON.parse(await readFile('wrangler.json','utf8')),layout=JSON.parse(await readFile('config/table-layout.json','utf8'));
if(config.name!=='m31-myengga'||layout.site!==dal.site||config.vars.APP_ORIGIN!=='https://myengga.m31.app')throw Error('Myeong Ga scope mismatch');
const endpoint='/accounts/'+config.account_id+'/d1/database/'+config.d1_databases[0].database_id+'/query';
async function query(sql,params=[]){return cf(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sql,params})})}
class Statement{
 constructor(sql,params=[]){this.sql=sql;this.params=params}
 bind(...params){return new Statement(this.sql,params)}
 async first(){return (await query(this.sql,this.params))[0].results[0]||null}
 async all(){return {results:(await query(this.sql,this.params))[0].results}}
}
const env={COMPANY_ID:config.vars.COMPANY_ID,DB:{prepare:sql=>new Statement(sql),batch:async statements=>cf(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({batch:statements.map(s=>({sql:s.sql,params:s.params}))})})}};
const available=await floors(env),rows=(await env.DB.prepare("SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind='table'").bind(dal.company(env),dal.site).all()).results;
const tableRows=rows.map(r=>({...r,body:JSON.parse(r.body)})),plan=[];
for(const t of layout.tables){
 if(!available.some(f=>f.number===t.floor))throw Error('Register floor first: '+t.floor);
 const matches=tableRows.filter(r=>r.body.floor===t.floor&&r.body.number===t.number),live=matches.filter(r=>!r.deleted_at);
 if(live.length>1||(!live.length&&matches.length))throw Error('Duplicate or archived table needs review: '+t.floor+'/'+t.number);
 const before=live[0]||null,after={...(before?.body||{}),floor:t.floor,number:t.number,active:true,...tableLayout(t)};
 const same=before&&JSON.stringify({...before.body,...tableLayout(before.body)})===JSON.stringify(after);
 plan.push({id:before?.id||crypto.randomUUID(),before,after,same});
}
const apply=process.argv.includes('--apply'),result={mode:apply?'apply':'preview',created:0,updated:0,unchanged:0};
for(const p of plan){
 if(p.same){result.unchanged++;continue}
 if(apply)await dal.saveLocal(env,'admin-user-seating-layout','table',p.id,p.after,p.before,'사용자 확인 매장 배치 2026-12-04 · 방/붙임/연결 안내');
 result[p.before?'updated':'created']++;
}
if(apply){
 const actual=await dal.list(env,'table');
 for(const t of layout.tables){const r=actual.find(r=>r.body.floor===t.floor&&r.body.number===t.number);if(!r||!r.body.active||JSON.stringify(tableLayout(r.body))!==JSON.stringify(tableLayout(t)))throw Error('Verification failed: '+t.floor+'/'+t.number)}
 result.verified=layout.tables.length;
}
result.perFloor=[1,2,3].map(floor=>({floor,tables:layout.tables.filter(t=>t.floor===floor).map(t=>t.number)}));
result.existingOtherTables=tableRows.filter(r=>!r.deleted_at&&!layout.tables.some(t=>t.floor===r.body.floor&&t.number===r.body.number)).map(r=>({floor:r.body.floor,number:r.body.number}));
console.log(JSON.stringify(result));
