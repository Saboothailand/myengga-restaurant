/** Private Web -> copy Commerce bridge; delegates all writes to the existing guarded service. */
import {copyEditorConfigured} from './copy-editor.mjs';
import {COPY_DATABASE_ID,COPY_ORIGIN} from './trial-writes.mjs';
import {ADMIN_TRIAL_OWNER,ADMIN_TRIAL_SOURCE_USER,ADMIN_TRIAL_SITES} from './trial-admin.mjs';
import {resolveIdentityPrincipal} from './context.mjs';
const uuid=/^[a-f0-9-]{36}$/;
const fail=(error,status)=>({status,data:{error}});
const editable=new Set(['name','description','metadata','images']);
function plain(value){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype;}
export async function executeWebCatalog(command,env,dispatch){
 if(env.M31_WEB_CATALOG_BRIDGE!=='copy-catalog-v1'||!copyEditorConfigured(env))return fail('Web catalog editing is not enabled.',503);
 const access=await authorizeWebCopy(command,env);if(access.status)return access;const {db,principal,scope}=access;
 const base=COPY_ORIGIN+'/api/internal/shop/'+command.siteId+'/catalog';
 let request;
 if(command.operation==='read')request=new Request(base);
 else if(command.operation==='update'){
  if(!uuid.test(command.productId||'')||!plain(command.patch)||!Object.keys(command.patch).length||Object.keys(command.patch).some(k=>!editable.has(k)))return fail('Only product copy, SEO and images can be edited here.',400);
  const bytes=new TextEncoder().encode(JSON.stringify(command.patch));if(bytes.length>524288)return fail('Product content is too large.',413);
  const product=await db.prepare('SELECT id FROM m31_shop_products WHERE id=? AND company_id=? AND deleted_at IS NULL').bind(command.productId,command.companyId).first();
  if(!product)return fail('Product not found.',404);
  request=new Request(base+'/'+command.productId+'?entity=product',{method:'PATCH',headers:{origin:COPY_ORIGIN,'content-type':'application/json'},body:bytes});
 }else if(command.operation==='upload'){
  if(!(command.bytes instanceof ArrayBuffer)||command.bytes.byteLength<1||command.bytes.byteLength>5*1024*1024||!['image/png','image/jpeg','image/webp','image/gif'].includes(command.mime))return fail('Choose a raster image up to 5 MB.',400);
  const form=new FormData();form.set('kind','product');form.set('file',new File([command.bytes],String(command.name||'m31-image').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,100),{type:command.mime}));
  request=new Request(COPY_ORIGIN+'/api/internal/sites/'+scope.siteCode+'/upload',{method:'POST',headers:{origin:COPY_ORIGIN},body:form});
 }else return fail('Operation denied.',405);
 // The HTTP surface does not expose this call or a user-controlled path/Origin/principal.
 const response=await dispatch(request,principal);if(!response.headers.get('content-type')?.includes('application/json'))return fail('Catalog service returned an invalid response.',502);
 const reader=response.body?.getReader();let size=0;const parts=[];if(reader){while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>8*1024*1024){await reader.cancel();return fail('Catalog response is too large.',502);}parts.push(chunk.value);}}
 const bytes=new Uint8Array(size);let at=0;for(const part of parts){bytes.set(part,at);at+=part.length;}let data;try{data=JSON.parse(new TextDecoder().decode(bytes));}catch{return fail('Catalog service returned an invalid response.',502);}
 return {status:response.status,data};
}

export async function authorizeWebCopy(command,env){
 if(!plain(command)||command.subject!==ADMIN_TRIAL_OWNER)return fail('Catalog access denied.',403);
 const scope=ADMIN_TRIAL_SITES[command.siteId];
 if(!scope||scope.companyId!==command.companyId)return fail('Store access denied.',403);
 const db=typeof env.COMMERCE_DB?.withSession==='function'?env.COMMERCE_DB.withSession('first-primary'):env.COMMERCE_DB;
 if(!db)return fail('Copy database is unavailable.',503);
 const sentinel=await db.prepare('SELECT database_id FROM commerce_copy_identity WHERE singleton=1').first();
 if(sentinel?.database_id!==COPY_DATABASE_ID)return fail('Copy binding denied.',503);
 const principal=await resolveIdentityPrincipal(db,{sub:command.subject});
 if(principal.userId!==ADMIN_TRIAL_SOURCE_USER||!principal.companyIds.includes(command.companyId))return fail('Catalog access denied.',403);
 const active=await db.prepare("SELECT id FROM m31_commerce_sites WHERE id=? AND company_id=? AND site_code=? AND status='active'").bind(command.siteId,command.companyId,scope.siteCode).first();
 if(!active)return fail('Store access denied.',403);
 return {db,principal,scope};
}
