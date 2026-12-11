// Dry-run by default. Apply only after the new static image files are deployed.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {cf} from './cloudflare.mjs';
import {document,save} from '../server/dal.mjs';
import {validate} from '../server/validation.mjs';
import {patchMenuVessels,VESSEL_UPDATES} from './menu-vessels-update.mjs';
const config=JSON.parse(await readFile('wrangler.json','utf8'));
if(config.name!=='m31-myengga'||config.vars.COMPANY_ID!=='6a7b1abe-505f-466f-abd5-a1c5f8b3e8ea')throw Error('Existing Myeongga company/site required');
const path='/accounts/'+config.account_id+'/d1/database/'+config.d1_databases[0].database_id+'/query';
const query=(sql,params=[])=>cf(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sql,params})});
class Statement{constructor(sql,params=[]){this.sql=sql;this.params=params}bind(...params){return new Statement(this.sql,params)}async first(){return(await query(this.sql,this.params))[0].results[0]||null}async all(){return {results:(await query(this.sql,this.params))[0].results}}}
const env={COMPANY_ID:config.vars.COMPANY_ID,DB:{prepare:sql=>new Statement(sql),batch:statements=>cf(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({batch:statements.map(s=>({sql:s.sql,params:s.params}))})})},ASSETS:{fetch:async req=>new Response(await readFile('dist'+new URL(req.url).pathname))}};
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',')||null;if(only&&!only.every(n=>VESSEL_UPDATES.some(u=>u.number===n)))throw Error('Unknown menu number');
const old=await document(env,'menu'),next=patchMenuVessels(old.body,only),restored=structuredClone(next),changes=[];
for(let c=0;c<old.body.length;c++)for(let i=0;i<old.body[c].items.length;i++){
 const before=old.body[c].items[i],after=next[c].items[i];if(before.image!==after.image){if(!VESSEL_UPDATES.some(u=>u.number===String(before.no)&&u.name===before.ko))throw Error('Unexpected image change');changes.push({number:before.no,name:before.ko,before:before.image,after:after.image});restored[c].items[i].image=before.image}
}
if(JSON.stringify(restored)!==JSON.stringify(old.body))throw Error('Non-image menu data changed');validate('menu',next);
if(process.argv.includes('--apply')&&changes.length){
 await Promise.all(changes.map(async({after})=>{const response=await fetch(config.vars.APP_ORIGIN+'/'+after,{signal:AbortSignal.timeout(20000)}),bytes=Buffer.from(await response.arrayBuffer());if(response.status!==200||!bytes.equals(await readFile('dist/'+after)))throw Error('Image not deployed or differs: '+after)}));
 await mkdir('.local',{recursive:true});await writeFile('.local/menu-before-vessels-'+Date.now()+'.json',JSON.stringify(old));
 await save(env,'menu',next,old.revision,'admin-menu-vessels-20261211','사용자 요청 사진 '+changes.map(c=>c.number).join(',')+' 변경 · 메뉴번호·이름·가격·상품ID 유지');
 const check=await document(env,'menu');if(JSON.stringify(check.body)!==JSON.stringify(next))throw Error('Saved menu differs');console.log(JSON.stringify({applied:true,revision:check.revision,images:changes.length,otherDataPreserved:true}));
}else console.log(JSON.stringify({applied:false,revision:old.revision,images:changes.length,changes,otherDataPreserved:true}));
