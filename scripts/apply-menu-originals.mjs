// Image-only, audited CAS update. Dry-run unless --apply; deploy assets first.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {cf} from './cloudflare.mjs';
import {document,save} from '../server/dal.mjs';
import {validate} from '../server/validation.mjs';
import {ORIGINAL_PHOTOS,patchMenuOriginals} from './menu-originals-update.mjs';
const cfg=JSON.parse(await readFile('wrangler.json'));
assert.equal(cfg.name,'m31-myengga');assert.equal(cfg.vars.COMPANY_ID,'6a7b1abe-505f-466f-abd5-a1c5f8b3e8ea');
const endpoint='/accounts/'+cfg.account_id+'/d1/database/'+cfg.d1_databases[0].database_id+'/query';
const query=(sql,params=[])=>cf(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sql,params})});
class Statement{constructor(sql,params=[]){this.sql=sql;this.params=params}bind(...params){return new Statement(this.sql,params)}async first(){return(await query(this.sql,this.params))[0].results[0]||null}async all(){return {results:(await query(this.sql,this.params))[0].results}}}
const env={COMPANY_ID:cfg.vars.COMPANY_ID,DB:{prepare:sql=>new Statement(sql),batch:statements=>cf(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({batch:statements.map(s=>({sql:s.sql,params:s.params}))})})},ASSETS:{fetch:async req=>new Response(await readFile('dist'+new URL(req.url).pathname))}};
const before=await document(env,'menu'),next=patchMenuOriginals(before.body),changes=ORIGINAL_PHOTOS.flatMap(p=>{
 const item=before.body.flatMap(c=>c.items).find(m=>String(m.no)===p.number&&m.ko===p.name);
 return item.image===p.image?[]:[{number:p.number,name:p.name,before:item.image,after:p.image}];
});validate('menu',next);
if(process.argv.includes('--apply')&&changes.length){
 for(const {after}of changes){const response=await fetch(cfg.vars.PUBLIC_ORIGIN+'/'+after,{signal:AbortSignal.timeout(20000)});assert.equal(response.status,200);assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile('dist/'+after),'Deployed photo must match original');}
 await mkdir('.local',{recursive:true});await writeFile('.local/menu-before-originals-'+Date.now()+'.json',JSON.stringify(before));
 await save(env,'menu',next,before.revision,'admin-menu-originals-20261220','사장님 요청 메뉴 사진: '+changes.map(p=>p.name).join(',')+' · 사진 필드만 변경·원본 별도 보존');
 const actual=await document(env,'menu');assert.deepEqual(actual.body,next);
 console.log(JSON.stringify({applied:true,revision:actual.revision,images:changes.length,otherDataPreserved:true}));
}else console.log(JSON.stringify({applied:false,revision:before.revision,changes,otherDataPreserved:true}));
