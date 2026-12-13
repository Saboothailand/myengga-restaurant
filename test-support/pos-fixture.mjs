import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import * as dal from '../server/pos-dal.mjs';
import * as auth from '../server/pos-auth.mjs';
import {issueCashier} from '../server/cashier-auth.mjs';
import {posAPI} from '../server/pos-api.mjs';
export async function fixture({engine=process.env.MYEONGGA_TEST_ENGINE||''}={}){
 const sqlite=new DatabaseSync(':memory:');const {readdir}=await import('node:fs/promises');const initial=(await readdir('migrations')).find(n=>n.startsWith('0001'));for(const path of [initial,'0003_pos_engine.sql','0007_fiscal.sql','0008_cashier_accounts.sql',...(engine?['0004_web_commerce.sql','0005_backup_protection.sql']:[])])sqlite.exec(await readFile('migrations/'+path,'utf8'));
 function prepare(sql,values=[]){return {sql,values,bind:(...v)=>prepare(sql,v),first:async()=>sqlite.prepare(sql).get(...values)||null,all:async()=>({results:sqlite.prepare(sql).all(...values)}),run:async()=>{const r=sqlite.prepare(sql).run(...values);return {...r,meta:{changes:Number(r.changes)}}}}}
 let queue=Promise.resolve();const DB={prepare,batch:statements=>{const work=queue.then(()=>{sqlite.exec('BEGIN');try{const results=statements.map(s=>{const r=sqlite.prepare(s.sql).run(...s.values);return {...r,meta:{changes:Number(r.changes)}}});sqlite.exec('COMMIT');return results}catch(e){sqlite.exec('ROLLBACK');throw e}});queue=work.catch(()=>{});return work}};
 const media=new Map(),env={DB,MYEONGGA_COMMERCE_ENGINE:engine,COMPANY_ID:'fixture-company',ACCOUNTS_SESSION_WRAP_KEY:'a'.repeat(64),MEDIA:{get:async k=>media.has(k)?{body:media.get(k),text:async()=>typeof media.get(k)==='string'?media.get(k):new TextDecoder().decode(media.get(k)),writeHttpMetadata:h=>h.set('Content-Type','image/jpeg')}:null,put:async(k,b)=>media.set(k,b)},ASSETS:{fetch:async req=>new Response(await readFile('dist'+new URL(req.url).pathname))}};
 const device=await dal.save(env,'fixture','device',crypto.randomUUID(),{status:'paired',active:true,expires:Date.now()+86400000},null,'fixture');
 const makeEmployee=async(code,role)=>dal.save(env,'fixture','employee',crypto.randomUUID(),{code,name:'Fixture '+code,role,active:true,photo_path:'private-fixture',pin_hash:role==='staff'?'':await auth.hashPassword(env,'fixture-password')},null,'fixture');
 const staff=await makeEmployee('101','staff'),cashier=await makeEmployee('201','cashier');
 const cashierAccount=await dal.saveLocal(env,'fixture','cashier_account','cashier-'+cashier.id,{employeeId:cashier.id,username:cashier.body.code,enabled:true,pin_hash:cashier.body.pin_hash},null,'fixture cashier account');
 const table=await dal.save(env,'fixture','table',crypto.randomUUID(),{floor:1,number:'1',active:true},null,'fixture');
 const base='https://fixture.example',req=new Request(base),dc=(await auth.issue(req,env,{id:device.id},true)).split(';')[0],sc=(await auth.loginCookie(req,env,staff,'staff',device.id)).split(';')[0],cc=(await issueCashier(req,env,cashierAccount)).split(';')[0];
 async function call(path,data,cookie=dc+'; '+sc){return posAPI(new Request(base+path,{method:data?'POST':'GET',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined}),env).then(async r=>({status:r.status,data:await r.json()}))}
 return {sqlite,env,device,staff,cashier,cashierAccount,table,dc,sc,cc,call,close:()=>sqlite.close()};
}
