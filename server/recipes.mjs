import {ingredientCategoryIds} from '../dist/ingredient-categories.mjs';
// Recipe management for 명가.
// Records live in the existing pos_records table with soft deletion and the
// shared revision history (app 'myengga-pos'):
//   recipe_ingredient  purchased ingredient with pack price (admin only)
//   recipe_prep        shared sauce / broth / base made in the kitchen
//   recipe             one recipe per menu item, linked by the menu commerceId
// Editing and every cost figure are admin only. The kitchen view is read-only
// and requires the site administrator session; it never carries prices.
import {saveRecordChange} from './vendor/gmp/record-history.mjs';
import {json,need,sameOrigin,safeUrl,body,HttpError} from './security.mjs';
import {admin} from './auth.mjs';
import * as dal from './pos-dal.mjs';
import {recipeMenu,MENU_KIND,menuRecords,menuRecordId} from './recipe-menu.mjs';
import {ensureRecipeCodes} from './recipe-codes.mjs';
import {ensureIngredientStarters} from './recipe-ingredients.mjs';

export const KINDS={ingredient:'recipe_ingredient',prep:'recipe_prep',recipe:'recipe'};
export const UNITS=['g','ml','ea'];
export const STATUSES=['selling','seasonal','stopped'];
const LANGS=['ko','th','en','my'];
const RELEASE_KIND='recipe_release';
const releaseId=id=>'recipe-release-'+id;
const confirmation=r=>r?{version:r.body.sourceRevision,date:r.body.confirmedAt,by:r.body.confirmedBy,releaseRevision:r.revision,sourceDate:r.body.sourceRecordedAt,snapshot:r.body.snapshot}:null;
const MAX_LINES=60,MAX_STEPS=40,MAX_IMAGES=6;

const text=(v,max)=>{need(v===undefined||v===null||typeof v==='string',400,'글자 입력을 확인해 주세요.');const s=String(v??'').trim();need(s.length<=max,400,`글자는 ${max}자까지 입력할 수 있습니다.`);return s};
function words(v,max,{required=false,label='이름'}={}){
 need(v===undefined||v===null||typeof v==='object'&&!Array.isArray(v),400,label+' 입력을 확인해 주세요.');
 const out={};for(const l of LANGS)out[l]=text(v?.[l],max);
 if(required)need(out.ko,400,label+'(한국어)을 입력해 주세요.');
 return out;
}
const number=(v,{min=0,max=1e7,label='수량',integer=false}={})=>{const n=Number(v);need(Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n)),400,label+'을(를) 확인해 주세요.');return n};
const positive=(v,label)=>{const n=number(v,{min:0,max:1e7,label});need(n>0,400,label+'은(는) 0보다 커야 합니다.');return n};
const image=v=>{const s=text(v,2000);need(!s||safeUrl(s),400,'사진 주소를 확인해 주세요.');return s};
const id=v=>{need(typeof v==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(v),400,'항목을 확인해 주세요.');return v};

const recipePart=value=>{need(value===undefined||value===null||(value===''||typeof value==='string'&&/^[A-Z]$/.test(value)),400,'등록한 파트를 선택해 주세요.');return value||''};
function lines(v){
 need(Array.isArray(v)&&v.length<=MAX_LINES,400,`재료는 ${MAX_LINES}줄까지 넣을 수 있습니다.`);
 return v.map(l=>{need(l&&['ingredient','prep'].includes(l.type),400,'재료 종류를 확인해 주세요.');return {type:l.type,refId:id(l.refId),quantity:positive(l.quantity,'재료 양'),note:text(l.note,120),part:recipePart(l.part)}});
}
export function stepTiming(value){
 if(value===undefined||value===null)return null;
 need(typeof value==='object'&&!Array.isArray(value),400,'시간 지정을 확인해 주세요.');
 if(value.mode==='immediate')return {mode:'immediate'};
 if(value.mode==='duration'){
  need(['minute','hour','day'].includes(value.unit),400,'분·시간·일 중 선택해 주세요.');
  return {mode:'duration',amount:number(value.amount,{min:1,max:value.unit==='minute'?5256000:value.unit==='hour'?87600:3650,integer:true,label:'대기·숙성 시간'}),unit:value.unit};
 }
 need(false,400,'바로 넣기 또는 대기·숙성 시간을 선택해 주세요.');
}
function steps(v){
 need(v===undefined||Array.isArray(v)&&v.length<=MAX_STEPS,400,`조리 순서는 ${MAX_STEPS}단계까지 넣을 수 있습니다.`);
 return (v||[]).map(s=>({text:words(s?.text,1000,{label:'조리 순서'}),image:image(s?.image),timing:stepTiming(s?.timing),part:recipePart(s?.part)})).filter(s=>LANGS.some(l=>s.text[l])||s.image||s.timing||s.part);
}

export function ingredientData(b,previous){
 const category=b.category??previous?.body.category??'other';need(ingredientCategoryIds.includes(category),400,'재료 분류를 선택해 주세요.');
 const data={category,name:words(b.name,120,{required:true,label:'재료 이름'}),unit:b.unit,packQuantity:positive(b.packQuantity,'구매 단위 양'),packPriceMinor:b.packPriceMinor===undefined||b.packPriceMinor===null||b.packPriceMinor===''?null:number(b.packPriceMinor,{min:0,max:1e11,label:'구매 가격',integer:true}),supplier:text(b.supplier,120),note:text(b.note,500)};
 need(UNITS.includes(data.unit),400,'재료 단위를 확인해 주세요.');
 const priceChanged=!previous||previous.body.packPriceMinor!==data.packPriceMinor||previous.body.packQuantity!==data.packQuantity||previous.body.unit!==data.unit;
 data.priceUpdatedAt=priceChanged?new Date().toISOString():previous.body.priceUpdatedAt||'';
 return data;
}
export function prepData(b){
 const data={name:words(b.name,120,{required:true,label:'소스·육수 이름'}),yieldQuantity:positive(b.yieldQuantity,'완성량'),yieldUnit:b.yieldUnit,lines:lines(b.lines||[]),steps:steps(b.steps),image:image(b.image),note:words(b.note,1000,{label:'메모'})};
 need(UNITS.includes(data.yieldUnit),400,'완성량 단위를 확인해 주세요.');
 return data;
}
export function tastingData(value){
 need(value===undefined||value===null||typeof value==='object'&&!Array.isArray(value),400,'맛 평가를 확인해 주세요.');
 const out={note:text(value?.note,3000)};
 for(const key of ['overall','salty','sweet','spicy','umami','bland','greasy']){
  const n=value?.[key];need(n===undefined||n===null||Number.isInteger(n)&&n>=1&&n<=10,400,'맛 평가는 1–10점 정수로 입력해 주세요.');out[key]=n??null;
 }
 return out;
}
function kitchenNotes(value){
 need(Array.isArray(value)&&value.length<=40,400,'주방 메모는 40개까지 추가할 수 있습니다.');
 return value.map(v=>text(v,2000)).filter(Boolean);
}
export function recipeData(b,item,previous){
 need(item,400,'차림표에서 메뉴를 찾을 수 없습니다. 차림표를 새로 불러와 주세요.');
 need(STATUSES.includes(b.status),400,'판매 상태를 확인해 주세요.');
 need(Array.isArray(b.variants),400,'사이즈별 재료를 확인해 주세요.');
 const allowed=new Set(item.variants.map(v=>v.id)),seen=new Set();
 const variants=b.variants.map(v=>{const variantId=id(v?.variantId);need(allowed.has(variantId)&&!seen.has(variantId),400,'메뉴 사이즈를 확인해 주세요.');seen.add(variantId);return {variantId,lines:lines(v.lines||[])}});
 const normalizedSteps=steps(b.steps),used=[...variants.flatMap(v=>v.lines),...normalizedSteps].map(l=>l.part).filter(Boolean);
 const rawParts=b.parts!==undefined?b.parts:previous?.body.parts||[...new Set(used.filter(p=>['A','B'].includes(p)))].map(id=>({id,name:''}));
 need(Array.isArray(rawParts)&&rawParts.length<=26,400,'파트는 26개까지 추가할 수 있습니다.');
 const partIds=new Set(),parts=rawParts.map(p=>{need(p&&typeof p.id==='string'&&/^[A-Z]$/.test(p.id)&&!partIds.has(p.id),400,'파트 번호를 확인해 주세요.');partIds.add(p.id);return {id:p.id,name:text(p.name,80),...(p.names?{names:words(p.names,80)}:{})}});
 need(used.every(p=>partIds.has(p)),400,'재료와 조리 순서에는 먼저 추가한 파트를 선택해 주세요.');
 need(Array.isArray(b.images||[])&&(b.images||[]).length<=MAX_IMAGES,400,`사진은 ${MAX_IMAGES}장까지 넣을 수 있습니다.`);
 return {...(b.kitchenNotesI18n!==undefined?{kitchenNotesI18n:(()=>{need(Array.isArray(b.kitchenNotesI18n)&&b.kitchenNotesI18n.length<=40,400);return b.kitchenNotesI18n.map(n=>words(n,2000))})()}:previous?.body.kitchenNotesI18n?{kitchenNotesI18n:previous.body.kitchenNotesI18n}:{}),...(b.kitchenNotes!==undefined?{kitchenNotes:kitchenNotes(b.kitchenNotes)}:previous?.body.kitchenNotes?{kitchenNotes:previous.body.kitchenNotes}:{}),menuId:item.id,title:item.name,content:words(b.content,20000,{label:'레시피 본문'}),tasting:tastingData(b.tasting),status:b.status,variants,parts,steps:normalizedSteps,images:(b.images||[]).map(image).filter(Boolean),prepTimeMinutes:number(b.prepTimeMinutes||0,{min:0,max:600,label:'조리 시간',integer:true}),note:words(b.note,1000,{label:'메모'})};
}

// Every line must point at a live ingredient or shared prep; preps may not loop.
function checkRefs(data,{ingredients,preps},selfId){
 const ing=new Map(ingredients.map(r=>[r.id,r])),pre=new Map(preps.map(r=>[r.id,r]));
 const all=data.variants?data.variants.flatMap(v=>v.lines):data.lines;
 for(const l of all){
  if(l.type==='ingredient')need(ing.has(l.refId),400,'삭제되었거나 없는 재료가 들어 있습니다. 새로고침 후 다시 골라 주세요.');
  else{need(pre.has(l.refId),400,'삭제되었거나 없는 소스·육수가 들어 있습니다. 새로고침 후 다시 골라 주세요.');need(l.refId!==selfId,400,'소스·육수에 자기 자신을 넣을 수 없습니다.')}
 }
 if(selfId){
  const graph=new Map(preps.map(r=>[r.id,r.body.lines]));graph.set(selfId,data.lines);
  const visiting=new Set(),done=new Set();
  const walk=n=>{if(done.has(n))return;need(!visiting.has(n),400,'소스·육수끼리 서로를 재료로 쓰고 있어 저장할 수 없습니다.');visiting.add(n);for(const l of graph.get(n)||[])if(l.type==='prep')walk(l.refId);visiting.delete(n);done.add(n)};
  walk(selfId);
 }
}

// Costs in satang (1/100 baht). A missing ingredient price makes the total incomplete.
export function costs({ingredients,preps,recipes,menu}){
 const unitCost=new Map(ingredients.map(r=>[r.id,r.body.packQuantity>0&&Number.isFinite(r.body.packPriceMinor)?r.body.packPriceMinor/r.body.packQuantity:null]));
 const prepById=new Map(preps.map(r=>[r.id,r])),prepCost=new Map();
 const sum=ls=>{let total=0,complete=ls.length>0;for(const l of ls){const u=l.type==='ingredient'?unitCost.get(l.refId):prepUnit(l.refId);if(u===null||u===undefined){complete=false;continue}total+=u*l.quantity}return {totalMinor:Math.round(total*100)/100,complete}};
 const prepUnit=pid=>{if(prepCost.has(pid))return prepCost.get(pid).unitMinor;const p=prepById.get(pid);if(!p)return null;prepCost.set(pid,{unitMinor:null});const s=sum(p.body.lines),unitMinor=s.complete&&p.body.yieldQuantity>0?s.totalMinor/p.body.yieldQuantity:null;prepCost.set(pid,{...s,unitMinor});return unitMinor};
 for(const p of preps)prepUnit(p.id);
 const items=new Map(menu.flatMap(c=>c.items).map(i=>[i.id,i]));
 const recipeCost=new Map(recipes.map(r=>{const item=items.get(r.body.menuId);return [r.id,r.body.variants.map(v=>{const s=sum(v.lines),price=item?.variants.find(x=>x.id===v.variantId)?.priceMinor;return {variantId:v.variantId,...s,priceMinor:price??null,ratio:price>0&&s.complete?Math.round(s.totalMinor/price*1000)/10:null}})]}));
 return {prep:Object.fromEntries(prepCost),recipe:Object.fromEntries(recipeCost)};
}

async function deleted(env,kind){
 return ((await env.DB.prepare('SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 200').bind(dal.company(env),dal.site,kind).all()).results||[]).map(r=>({...r,body:JSON.parse(r.body)}));
}
async function load(env){
 const [ingredients,preps,recipes,releases]=await Promise.all([dal.list(env,KINDS.ingredient),dal.list(env,KINDS.prep),dal.list(env,KINDS.recipe),dal.list(env,RELEASE_KIND)]);
 return {ingredients,preps,recipes,releases};
}
const view=r=>({id:r.id,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at,...r.body});
const archivedView=r=>({id:r.id,revision:r.revision,deletedAt:r.deleted_at,name:r.body.name||null,menuId:r.body.menuId||null});

async function adminState(env,who){
 await ensureIngredientStarters(env,who.user_id);
 const [menu,records,archived,menuRows]=await Promise.all([recipeMenu(env),load(env),Promise.all(Object.values(KINDS).map(k=>deleted(env,k))),menuRecords(env)]);
 const codeMap=await ensureRecipeCodes(env,who.user_id,[...menu.flatMap(c=>c.items.map(i=>i.id)),...menuRows.map(r=>r.body.menuId),...records.recipes.map(r=>r.body.menuId),...archived[2].map(r=>r.body.menuId)]);
 const c=costs({...records,menu});
 return {
  menu:menu.map(cat=>({id:cat.id,name:cat.name,recipeOnly:!!cat.recipeOnly,items:cat.items.map(i=>({id:i.id,code:codeMap[i.id],number:i.number,name:i.name,image:i.image,recipeOnly:!!i.recipeOnly,menuRevision:i.menuRevision,variants:i.variants}))})),
  ingredients:records.ingredients.map(r=>({...view(r),unitCostMinor:r.body.packQuantity>0&&Number.isFinite(r.body.packPriceMinor)?r.body.packPriceMinor/r.body.packQuantity:null})),
  preps:records.preps.map(r=>({...view(r),cost:c.prep[r.id]||null})),
  recipes:records.recipes.map(r=>({...view(r),code:codeMap[r.body.menuId],cost:c.recipe[r.id]||[],confirmed:confirmation(records.releases.find(x=>x.body.recipeId===r.id))})),
  archived:{menuItems:menuRows.filter(r=>r.deleted_at).map(r=>({id:r.id,revision:r.revision,deletedAt:r.deleted_at,menuId:r.body.menuId,code:codeMap[r.body.menuId],categoryId:r.body.categoryId,categoryName:r.body.categoryName,name:r.body.item.name})),ingredients:archived[0].map(archivedView),preps:archived[1].map(archivedView),recipes:archived[2].map(r=>({...archivedView(r),code:codeMap[r.body.menuId]}))}
 };
}

// Kitchen projection: names, amounts, steps and photos. No price, cost or supplier.
async function kitchenState(env,who){
 const [menu,records]=await Promise.all([recipeMenu(env),load(env)]);
 const codeMap=await ensureRecipeCodes(env,who.user_id,[...menu.flatMap(c=>c.items.map(i=>i.id)),...records.recipes.map(r=>r.body.menuId)]);
 const ing=new Map(records.ingredients.map(r=>[r.id,{name:r.body.name,unit:r.body.unit}])),pre=new Map(records.preps.map(r=>[r.id,{name:r.body.name,unit:r.body.yieldUnit}]));
 const line=l=>{const ref=(l.type==='ingredient'?ing:pre).get(l.refId);return {type:l.type,refId:l.refId,name:l.name||ref?.name||null,unit:l.unit||ref?.unit||'',quantity:l.quantity,note:l.note||'',part:l.part||''}};
 const released=new Map(records.releases.map(r=>[r.body.recipeId,r]));
 const byMenu=new Map(records.recipes.filter(r=>released.has(r.id)).map(r=>{const approved=released.get(r.id);return [r.body.menuId,{body:approved.body.snapshot,revision:approved.body.sourceRevision,updated_at:approved.body.sourceRecordedAt,confirmedAt:approved.body.confirmedAt}]}));
 return {
  categories:menu.map(cat=>({id:cat.id,name:cat.name,items:cat.items.filter(i=>byMenu.has(i.id)).map(i=>{const r=byMenu.get(i.id).body;return {id:i.id,code:codeMap[i.id],number:i.number,name:i.name,image:i.image,recipeOnly:!!i.recipeOnly,status:r.status,prepTimeMinutes:r.prepTimeMinutes,images:r.images,parts:r.parts||[],steps:r.steps,note:r.note,kitchenNotes:r.kitchenNotes,kitchenNotesI18n:r.kitchenNotesI18n,content:r.content||{},tasting:r.tasting||null,revision:byMenu.get(i.id).revision,updatedAt:byMenu.get(i.id).updated_at,confirmedAt:byMenu.get(i.id).confirmedAt,variants:r.variants.map(v=>({id:v.variantId,label:v.label||i.variants.find(x=>x.id===v.variantId)?.label||'',lines:v.lines.map(line)}))}})})).filter(cat=>cat.items.length),
  preps:records.preps.map(r=>({id:r.id,name:r.body.name,yieldQuantity:r.body.yieldQuantity,yieldUnit:r.body.yieldUnit,image:r.body.image,steps:r.body.steps,note:r.body.note,lines:r.body.lines.map(line)}))
 };
}

async function references(env,kind,targetId){
 const {preps,recipes}=await load(env);const uses=l=>l.refId===targetId&&l.type===(kind===KINDS.ingredient?'ingredient':'prep');
 return [...preps.filter(p=>p.id!==targetId&&p.body.lines.some(uses)).map(p=>p.body.name.ko),...recipes.filter(r=>r.body.variants.some(v=>v.lines.some(uses))).map(r=>r.body.menuId)];
}
async function menuItem(env,menuId){return (await recipeMenu(env)).flatMap(c=>c.items).find(i=>i.id===menuId)}
const revisionOf=b=>{need(b.revision===undefined||Number.isInteger(b.revision)&&b.revision>0,400);return b.revision};
async function current(env,kind,b){
 if(!b.id)return null;
 const previous=await dal.get(env,id(b.id),kind);need(previous,404,'항목을 찾을 수 없습니다. 새로고침해 주세요.');
 need(previous.revision===revisionOf(b),409,'다른 화면에서 먼저 바뀌었습니다. 새로고침 후 다시 저장해 주세요.');
 return previous;
}

export async function recipesAPI(req,env){
 const p=new URL(req.url).pathname;
 if(p==='/api/recipes'){
  need(req.method==='GET',405);
  const who=await admin(req,env);
  return json({...await kitchenState(env,who),canManageRecipes:true});
 }
 if(!p.startsWith('/api/admin/recipes'))return null;
 const who=await admin(req,env);if(req.method!=='GET')sameOrigin(req);
 if(p==='/api/admin/recipes'){need(req.method==='GET',405);return json(await adminState(env,who))}
 if(p==='/api/admin/recipes/history'){
  need(req.method==='GET',405);const q=new URL(req.url).searchParams,kind=KINDS[q.get('kind')];need(kind,400);
  const {revisions}=await dal.history(env,who.user_id,kind,id(q.get('id')));
  const confirmed=kind===KINDS.recipe?confirmation(await dal.get(env,releaseId(id(q.get('id'))),RELEASE_KIND)):null;
  return json({confirmed,history:(revisions||[]).map(r=>({revision:r.revision,recordedAt:r.recorded_at,reason:r.reason,after:JSON.parse(r.after_json)}))});
 }
 need(req.method==='POST',405);
 const b=await body(req,200000);
 if(p==='/api/admin/recipes/menu-item'){
  const category=(await recipeMenu(env)).find(c=>c.id===b.categoryId);need(category,400,'메뉴 카테고리를 선택해 주세요.');
  const name=words(b.name,120,{required:true,label:'메뉴 이름'});
  need(!category.items.some(i=>i.name.ko.replace(/\s/g,'')===name.ko.replace(/\s/g,'')),409,'이 카테고리에 같은 이름의 메뉴가 있습니다.');
  const menuId='recipe-custom-'+crypto.randomUUID(),item={id:menuId,number:'',name,image:'',recipeOnly:true,variants:[{id:menuId+'-0',label:'기본',priceMinor:null}]};
  const code=(await ensureRecipeCodes(env,who.user_id,[menuId]))[menuId];
  const saved=await dal.saveLocal(env,who.user_id,MENU_KIND,menuRecordId(menuId),{menuId,categoryId:category.id,categoryName:category.name,item},null,'레시피 메뉴 추가');
  return json({ok:true,menuId,code,revision:saved.revision});
 }
 if(p==='/api/admin/recipes/menu-item/archive'){
  const menuId=id(b.menuId),menu=await recipeMenu(env),category=menu.find(c=>c.items.some(i=>i.id===menuId)),item=category?.items.find(i=>i.id===menuId);need(item,404,'메뉴를 찾을 수 없습니다.');
  const previous=await dal.get(env,menuRecordId(menuId),MENU_KIND);need(Number.isInteger(b.revision)&&b.revision===(previous?.revision||0),409,'메뉴가 다른 화면에서 변경되었습니다. 다시 확인해 주세요.');
  const {menuRevision,...snapshot}=item;
  await dal.saveLocal(env,who.user_id,MENU_KIND,menuRecordId(menuId),{menuId,categoryId:category.id,categoryName:category.name,item:snapshot},previous,'레시피 메뉴 삭제 · '+text(b.reason,200),true);
  return json({ok:true});
 }
 if(p==='/api/admin/recipes/menu-item/restore'){
  const row=(await menuRecords(env)).find(r=>r.id===id(b.id)&&r.deleted_at);need(row,404,'삭제된 메뉴를 찾을 수 없습니다.');need(row.revision===b.revision,409,'메뉴가 다른 화면에서 변경되었습니다. 다시 확인해 주세요.');
  const menu=await recipeMenu(env),category=menu.find(c=>c.id===row.body.categoryId);need(category,409,'원래 카테고리가 없어 복원할 수 없습니다.');
  need(!category.items.some(i=>i.id!==row.body.menuId&&i.name.ko.replace(/\s/g,'')===row.body.item.name.ko.replace(/\s/g,'')),409,'같은 이름의 메뉴가 있어 복원할 수 없습니다.');
  try{await saveRecordChange(env.DB,dal.actor(env,who.user_id),{app:dal.site+'-pos',recordType:MENU_KIND,recordId:row.id},{previousRevision:row.revision,before:row.body,after:row.body,reason:'레시피 메뉴 복원',write:env.DB.prepare('UPDATE pos_records SET revision=revision+1,updated_at=?,deleted_at=NULL WHERE company_id=? AND site_id=? AND id=? AND kind=? AND revision=? AND deleted_at IS NOT NULL').bind(new Date().toISOString(),dal.company(env),dal.site,row.id,MENU_KIND,row.revision)})}catch(e){throw new HttpError(409,'다른 화면에서 메뉴가 변경되었습니다. 다시 확인해 주세요.');}
  return json({ok:true});
 }
 if(p==='/api/admin/recipes/confirm'){
  const recipe=await current(env,KINDS.recipe,b);need(recipe,404);
  need(Number.isInteger(b.version)&&b.version>0,400,'확정할 버전을 선택해 주세요.');
  const previous=await dal.get(env,releaseId(recipe.id),RELEASE_KIND);
  need((previous?.revision||0)===b.releaseRevision,409,'확정 레시피가 다른 화면에서 변경되었습니다. 다시 확인해 주세요.');
  const {revisions}=await dal.history(env,who.user_id,KINDS.recipe,recipe.id);
  const source=revisions.find(r=>r.revision===b.version);need(source,404,'저장된 버전을 찾을 수 없습니다.');
  const snapshot=JSON.parse(source.after_json);need(snapshot.menuId===recipe.body.menuId,409);
  if(previous?.body.sourceRevision===b.version)return json({ok:true,confirmed:confirmation(previous)});
  const data={recipeId:recipe.id,menuId:recipe.body.menuId,sourceRevision:b.version,sourceRecordedAt:source.recorded_at,confirmedAt:new Date().toISOString(),confirmedBy:who.user_id,snapshot};
  const saved=await dal.saveLocal(env,who.user_id,RELEASE_KIND,releaseId(recipe.id),data,previous,'확정 레시피 지정 · 버전 '+b.version);
  return json({ok:true,confirmed:confirmation(saved)});
 }
 if(p==='/api/admin/recipes/ingredient'){
  const previous=await current(env,KINDS.ingredient,b),data=ingredientData(b.data||{},previous),rid=previous?.id||crypto.randomUUID();
  if(previous&&previous.body.unit!==data.unit)need(!(await references(env,KINDS.ingredient,rid)).length,409,'다른 레시피에서 사용하는 재료는 단위를 바꿀 수 없습니다. 새 단위의 재료를 별도로 등록해 주세요.');
  const saved=await dal.saveLocal(env,who.user_id,KINDS.ingredient,rid,data,previous,previous?'레시피 재료 수정':'레시피 재료 추가');
  return json({ok:true,id:saved.id,revision:saved.revision});
 }
 if(p==='/api/admin/recipes/prep'){
  const previous=await current(env,KINDS.prep,b),data=prepData(b.data||{}),rid=previous?.id||crypto.randomUUID();
  if(previous&&previous.body.yieldUnit!==data.yieldUnit)need(!(await references(env,KINDS.prep,rid)).length,409,'다른 레시피에서 사용하는 소스·육수는 단위를 바꿀 수 없습니다. 새 단위로 별도 등록해 주세요.');
  checkRefs(data,await load(env),rid);
  const saved=await dal.saveLocal(env,who.user_id,KINDS.prep,rid,data,previous,previous?'공통 소스·육수 수정':'공통 소스·육수 추가');
  return json({ok:true,id:saved.id,revision:saved.revision});
 }
 if(p==='/api/admin/recipes/recipe'){
  const previous=await current(env,KINDS.recipe,b),d=b.data||{};
  const menuId=previous?previous.body.menuId:id(d.menuId);need(!previous||!d.menuId||d.menuId===menuId,400,'저장된 레시피의 메뉴는 바꿀 수 없습니다.');
  const item=await menuItem(env,menuId),data=recipeData(d,item,previous),records=await load(env);checkRefs(data,records);
  if(!previous)need(!records.recipes.some(r=>r.body.menuId===menuId),409,'이 메뉴에는 이미 레시피가 있습니다. 새로고침해 주세요.');
  data.code=(await ensureRecipeCodes(env,who.user_id,[menuId]))[menuId];
  const refs=new Map([...records.ingredients,...records.preps].map(r=>[r.id,r.body]));
  for(const v of data.variants){v.label=item.variants.find(x=>x.id===v.variantId)?.label||'';for(const l of v.lines){const ref=refs.get(l.refId);l.name=ref.name;l.unit=ref.unit||ref.yieldUnit}}
  const saved=await dal.saveLocal(env,who.user_id,KINDS.recipe,previous?.id||crypto.randomUUID(),data,previous,previous?'메뉴 레시피 수정':'메뉴 레시피 추가');
  return json({ok:true,id:saved.id,revision:saved.revision});
 }
 if(p==='/api/admin/recipes/archive'){
  const kind=KINDS[b.kind];need(kind,400);const previous=await current(env,kind,{id:b.id,revision:b.revision});
  if(kind!==KINDS.recipe){const used=await references(env,kind,previous.id);need(!used.length,409,`다른 레시피에서 쓰고 있어 보관할 수 없습니다. 먼저 빼 주세요. (${used.length}곳)`)}
  await dal.saveLocal(env,who.user_id,kind,previous.id,previous.body,previous,'보관(삭제) · '+text(b.reason,200),true);
  return json({ok:true});
 }
 if(p==='/api/admin/recipes/restore'){
  const kind=KINDS[b.kind];need(kind,400);
  const row=await env.DB.prepare('SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND id=? AND kind=? AND deleted_at IS NOT NULL').bind(dal.company(env),dal.site,id(b.id),kind).first();
  need(row,404,'보관된 항목을 찾을 수 없습니다.');need(row.revision===b.revision,409,'자료가 변경되었습니다. 새로 불러와 주세요.');
  const data=JSON.parse(row.body),records=await load(env);
  if(kind===KINDS.recipe)need(!records.recipes.some(r=>r.body.menuId===data.menuId),409,'이 메뉴에는 이미 새 레시피가 있어 복원할 수 없습니다.');
  if(kind!==KINDS.ingredient)try{checkRefs(data,records,kind===KINDS.prep?row.id:undefined)}catch(e){throw new HttpError(409,'들어 있던 재료나 소스·육수가 보관된 상태입니다. 그것부터 복원해 주세요.')}
  const stamp=new Date().toISOString();
  try{await saveRecordChange(env.DB,dal.actor(env,who.user_id),{app:dal.site+'-pos',recordType:kind,recordId:row.id},{previousRevision:row.revision,before:data,after:data,reason:'복원 · '+text(b.reason,200),write:env.DB.prepare('UPDATE pos_records SET revision=revision+1,updated_at=?,deleted_at=NULL WHERE company_id=? AND site_id=? AND id=? AND kind=? AND revision=? AND deleted_at IS NOT NULL').bind(stamp,dal.company(env),dal.site,row.id,kind,row.revision)})}
  catch(e){throw new HttpError(409,'다른 화면에서 먼저 바뀌었거나 같은 메뉴의 레시피가 있습니다. 새로고침해 주세요.')}
  return json({ok:true});
 }
 throw new HttpError(404,'요청을 찾을 수 없습니다.');
}
