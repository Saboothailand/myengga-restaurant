import {ingredientCategoryIds,ingredientCategories} from '../dist/ingredient-categories.mjs';
import {importSchemas,parseCSV} from '../dist/import-schema.mjs';
import {employeeProfile} from './employee-profile.mjs';
import {validatePayProfile} from './pos-hr.mjs';
import {ingredientData,recipeData} from './recipes.mjs';
import {recipeMenu} from './recipe-menu.mjs';
import {createSnapshot} from './backups.mjs';
import {admin} from './auth.mjs';
import {body,sameOrigin,need,json,digest} from './security.mjs';
import * as dal from './pos-dal.mjs';
const blank=()=>({ko:'',th:'',en:'',my:''});
const profile=()=>({payType:'monthly',baseMinor:0,dailyMinor:0,cutoffDay:0,payDay:0,payMonthOffset:0,ssoStatus:'pending_registration',ssoMode:'auto',manualSsoMinor:0,hireDate:'',endDate:'',workStart:'',workEnd:'',paymentMethod:'cash',hold:false});
const enums={employment:{재직:'active',퇴사:'terminated',중지:'paused'},role:{'일반 직원':'staff',캐시어:'cashier',매니저:'manager'},pay:{월급:'monthly',일급:'daily'},offset:{'급여 마감 월':0,'다음 달':1},method:{'은행 이체':'bank',현금:'cash'},sso:{'등록 확인 필요':'pending_registration','Section 33 등록':'section_33',면제:'exempt','해당 없음':'not_applicable'},category:Object.fromEntries(ingredientCategories.map(([id,ko])=>[ko,id])),unit:{g:'g',ml:'ml',개:'ea',ea:'ea'}};
export async function previewImport(env,input){
 need(['staff','ingredients','recipes'].includes(input.kind),400);const results=[],changes=[];
 const read=(key)=>{let rows;try{rows=parseCSV(input.files?.[key])}catch(e){results.push({file:key,line:1,key:'',action:'error',errors:[{column:'CSV',code:e.message}]});return []}const h=importSchemas[key].headers;if(JSON.stringify(rows[0])!==JSON.stringify(h)){results.push({file:key,line:1,key:'',action:'error',errors:[{column:'CSV',code:'headers'}]});return []}return rows.slice(1).map((cells,i)=>({file:key,line:i+2,key:cells[0]||'',action:'new',errors:[],cells}))};
 const rowError=(r,col,code)=>r.errors.push({column:typeof col==='number'?importSchemas[r.file].headers[col]:col,code});
 const exact=(r,col,map)=>{const v=map[r.cells[col]];if(v===undefined)rowError(r,col,'enum');return v};
 const num=(r,col,{integer=false,blank=false}={})=>{const s=r.cells[col];if(blank&&s==='')return null;const n=Number(s);if(!s?.trim()||!Number.isFinite(n)||n<0||n>1e9||integer&&!Number.isInteger(n))rowError(r,col,'number');return n};
 const stable=async(kind,key)=>'import-'+kind+'-'+(await digest(dal.company(env)+'|'+dal.site+'|'+kind+'|'+key)).slice(0,32);
 const unique=(rows)=>{const seen=new Set();for(const r of rows){if(seen.has(r.key)||!r.key)rowError(r,0,'duplicate');seen.add(r.key);if(r.cells.length!==importSchemas[r.file].headers.length)rowError(r,'CSV','columns')}};
 if(input.kind==='staff'){
  const existing=await dal.allEmployees(env),rows=read('staff');unique(rows);
  for(const r of rows){results.push(r);const c=r.cells,old=existing.find(e=>e.body.code===r.key);r.action=old?'update':'new';if(old?.deleted_at)rowError(r,0,'archived');if(!/^[A-Za-z0-9-]{1,30}$/.test(c[0]||''))rowError(r,0,'format');if(!c[1]?.trim()||c[1].length>100)rowError(r,1,'required');
   const employmentStatus=exact(r,2,enums.employment),role=exact(r,3,enums.role),p={...profile(),...old?.body.payroll,payType:exact(r,6,enums.pay),baseMinor:Math.round(num(r,7)*100),dailyMinor:Math.round(num(r,8)*100),cutoffDay:num(r,9,{integer:true}),payDay:num(r,10,{integer:true}),payMonthOffset:exact(r,11,enums.offset),paymentMethod:exact(r,12,enums.method),ssoStatus:exact(r,16,enums.sso),workStart:c[17],workEnd:c[18],hireDate:c[20],endDate:c[21]};
   if(employmentStatus==='terminated'&&!p.endDate)rowError(r,21,'required');
   const weeklyOff=(c[19]||'').split('|').filter(Boolean).map(x=>['일','월','화','수','목','금','토'].indexOf(x));
   for(const [col,key,val]of [[4,'phone',c[4]],[5,'language',c[5]],[13,'bankName',c[13]],[14,'bankAccount',c[14]],[15,'bankHolder',c[15]],[19,'weeklyOff',weeklyOff],[22,'workPermitExpiry',c[22]]])try{employeeProfile({[key]:val})}catch{rowError(r,col,'profile')}
   for(const col of [20,21])if(c[col]&&!/^\d{4}-\d{2}-\d{2}$/.test(c[col]))rowError(r,col,'format');for(const col of [17,18])if(c[col]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(c[col]))rowError(r,col,'format');
   let ep;try{ep=employeeProfile({phone:c[4],language:c[5],bankName:c[13],bankAccount:c[14],bankHolder:c[15],weeklyOff,workPermitExpiry:c[22]},old?.body.profile)}catch{rowError(r,'전화번호 / 사용언어 / 주휴무요일 / 워크퍼밋만료일','profile')}
   if(p.paymentMethod==='bank')for(const col of [13,14,15])if(!c[col]?.trim())rowError(r,col,'required');
   try{validatePayProfile(p)}catch{rowError(r,'급여 / 날짜 / 근무시간','profile')}
   if(!r.errors.length)changes.push({kind:'employee',id:old?.id||await stable('staff',r.key),old,data:{...old?.body,code:c[0],name:c[1].trim(),employmentStatus,role,active:employmentStatus==='active',pin_hash:old?.body.pin_hash||'',photo_path:old?.body.photo_path||'',profile:ep,payroll:p}});
  }
 }else if(input.kind==='ingredients'){
  const existing=await dal.list(env,'recipe_ingredient'),rows=read('ingredients');unique(rows);
  for(const r of rows){results.push(r);const c=r.cells,matches=existing.filter(x=>x.body.name.ko===r.key),old=matches[0];r.action=old?'update':'new';if(matches.length>1)rowError(r,0,'ambiguous');const category=enums.category[c[4]]||(ingredientCategoryIds.includes(c[4])?c[4]:exact(r,4,enums.category));const unit=exact(r,5,enums.unit),packQuantity=num(r,6),price=num(r,7,{blank:true});if(packQuantity<=0)rowError(r,6,'positive');let data;try{data=ingredientData({name:{ko:c[0],th:c[1],en:c[2],my:c[3]},category,unit,packQuantity,packPriceMinor:price===null?null:Math.round(price*100),supplier:c[8],note:c[9]},old)}catch{rowError(r,'CSV','profile')}
   if(!r.errors.length)changes.push({kind:'recipe_ingredient',id:old?.id||await stable('ingredient',r.key),old,data});
  }
 }else{
  const ir=read('recipe_ingredients'),sr=read('recipe_steps'),menu=(await recipeMenu(env)).flatMap(c=>c.items),registry=(await dal.get(env,'recipe-code-registry','recipe_code_registry'))?.body.codes||{},recipes=await dal.list(env,'recipe'),ingredients=await dal.list(env,'recipe_ingredient'),codes=[...new Set([...ir,...sr].map(r=>r.key))];
  for(const code of codes){const rows=[...ir,...sr].filter(r=>r.key===code),ids=Object.keys(registry).filter(id=>registry[id]===code),item=menu.find(i=>i.id===ids[0]),old=recipes.find(r=>r.body.menuId===item?.id),parts=(old?.body.parts||[]).map(p=>({...p})),partMap=new Map((old?.body.parts||[]).map(p=>[p.name,p.id])),lines=[],steps=[],orders=new Set();
   const part=(r)=>{const name=(r.cells[1]||'').trim();if(!name||name==='공통')return '';if(!partMap.has(name)){const id='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(id=>!parts.some(p=>p.id===id));if(!id){rowError(r,1,'limit');return ''}partMap.set(name,id);parts.push({id,name})}return partMap.get(name)};
   for(const r of rows){results.push(r);r.action=old?'update':'new';r.overwrite=!!old;r.representative=item?.variants[0]?.label||'';if(!/^M-\d{4,}$/.test(code)||!item)rowError(r,0,'menu');if(r.cells.length!==importSchemas[r.file].headers.length)rowError(r,'CSV','columns');const partId=part(r);
    if(r.file==='recipe_ingredients'){const refs=ingredients.filter(i=>i.body.name.ko===r.cells[2]),ref=refs[0],qty=num(r,3);if(refs.length!==1)rowError(r,2,refs.length?'ambiguous':'ingredient');if(qty<=0)rowError(r,3,'positive');const unit=exact(r,4,enums.unit);if(ref&&unit!==ref.body.unit)rowError(r,4,'unit');lines.push({type:'ingredient',refId:ref?.id,quantity:qty,note:r.cells[5]||'',part:partId});
    }else{const order=num(r,2,{integer:true});if(order<1||orders.has(order))rowError(r,2,'duplicate');orders.add(order);const words={ko:r.cells[3]||'',th:r.cells[4]||'',en:r.cells[5]||'',my:r.cells[6]||''};if(!Object.values(words).some(x=>x.trim()))rowError(r,3,'required');steps.push({order,text:words,part:partId})}
   }
   const data={...old?.body,menuId:item?.id,status:old?.body.status||'selling',draftStatus:'writing',variants:item?.variants.map((v,i)=>i===0?({variantId:v.id,lines}):(old?.body.variants.find(x=>x.variantId===v.id)||{variantId:v.id,lines:[]}))||[],parts,steps:steps.sort((a,b)=>a.order-b.order).map(({order,...s})=>s),content:old?.body.content||blank(),note:old?.body.note||blank(),images:old?.body.images||[],prepTimeMinutes:old?.body.prepTimeMinutes||0};
   let clean;if(item)try{clean={...recipeData(data,item,old),draftStatus:'writing'}}catch{rowError(rows[0],'CSV','profile')}
   if(rows.every(r=>!r.errors.length))changes.push({kind:'recipe',id:old?.id||await stable('recipe',code),old,data:clean,code,overwrite:!!old});
  }
 }
 need(results.length<=20000&&changes.length<=250,400,'csv_size');
 for(const r of results)if(r.errors.length)r.action='error';
 // Price timestamps are not part of the preview fingerprint; all revisions and values are.
 const fingerprint=await digest(JSON.stringify(changes.map(c=>({...c,data:{...c.data,priceUpdatedAt:undefined}}))));
 return {results:results.map(({cells,...r})=>({...r,values:cells?.map((v,i)=>r.file==='staff'&&i===14&&v?'•••• '+v.slice(-4):v)||[]})),changes,fingerprint,valid:results.length>0&&results.every(r=>!r.errors.length)};
}
export async function importsAPI(req,env){if(new URL(req.url).pathname!=='/api/admin/import')return null;const who=await admin(req,env);need(req.method==='POST',405);sameOrigin(req);const input=await body(req,2100000),p=await previewImport(env,input);if(input.action!=='save')return json({rows:p.results,valid:p.valid,fingerprint:p.fingerprint});
 need(p.valid,400,'import_errors');need(input.fingerprint===p.fingerprint,409,'import_changed');for(const c of p.changes)if(c.overwrite)need(input.overwrite?.includes(c.code),400,'import_overwrite');
 const backup=await createSnapshot(env,who.user_id),statements=[],fake={...env,DB:{prepare:sql=>env.DB.prepare(sql),batch:async s=>{statements.push(...s)}}};
 for(const c of p.changes)await dal.saveLocal(fake,who.user_id,c.kind,c.id,c.data,c.old,'CSV 가져오기 · '+backup.id);
 const added=p.changes.filter(c=>!c.old).length,updated=p.changes.length-added;
 await dal.saveLocal(fake,who.user_id,'import_run',crypto.randomUUID(),{kind:input.kind,backupId:backup.id,added,updated,at:new Date().toISOString()},null,'CSV 가져오기 결과');
 try{await env.DB.batch(statements)}catch{need(false,409,'import_changed')}return json({added,updated,backupId:backup.id});
}
