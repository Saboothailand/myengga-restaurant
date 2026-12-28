// Owner-authorized source import. Input is private operational data and must stay outside Git.
import {readFile} from 'node:fs/promises';
import {cf} from './cloudflare.mjs';
import {liquorAPI} from '../server/liquor.mjs';
const input=process.argv.find(a=>a.startsWith('--input='))?.slice(8);if(!input)throw Error('Use --input=/private/path/source.json [--apply]');
const apply=process.argv.includes('--apply'),cfg=JSON.parse(await readFile('wrangler.json','utf8'));if(cfg.name!=='m31-myengga'||cfg.vars?.PUBLIC_ORIGIN!=='https://myeong-ga.com')throw Error('Wrong company/site configuration');
const data=JSON.parse(await readFile(input,'utf8')),endpoint='/accounts/'+cfg.account_id+'/d1/database/'+cfg.d1_databases[0].database_id+'/query';
const literal=v=>v===null||v===undefined?'NULL':typeof v==='number'?String(v):"'"+String(v).replaceAll("'","''")+"'";
async function query(sql,params=[]){const result=await cf(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sql,params})});if(result.some(r=>r.success===false))throw Error('Source import database operation failed');return result}
const prepared=(sql,params=[])=>({sql,params,bind:(...values)=>prepared(sql,values),first:async()=>(await query(sql,params))[0]?.results?.[0]||null,all:async()=>({results:(await query(sql,params))[0]?.results||[]})});
let writes=0;const DB={prepare:prepared,batch:async statements=>{writes+=statements.length;if(!apply)return [];const sql=statements.map(s=>{let i=0;return s.sql.replace(/\?/g,()=>literal(s.params[i++]))}).join(';\n');return query(sql)}};
const env={COMPANY_ID:cfg.vars.COMPANY_ID,DB},req=new Request('https://myeong-ga.com/api/admin/liquor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,action:'import-source'})});
const r=await liquorAPI(req,env,{user_id:'owner-approved-source-import'}),record=await r.json();console.log(JSON.stringify({mode:apply?'apply':'dry-run',id:record.id,revision:record.revision,calculatedTotal:record.body.calculatedTotal,statements:writes}));
