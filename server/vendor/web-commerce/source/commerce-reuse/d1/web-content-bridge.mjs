/** Private Web content commands. Original handlers own validation and sanitization. */
import {shippingSettingsAllowed} from './shipping-settings.mjs';
import {authorizeWebCopy} from './web-catalog-bridge.mjs';
import {copyEditorConfigured} from './copy-editor.mjs';
import {COPY_ORIGIN} from './trial-writes.mjs';
const fail=(error,status)=>({status,data:{error}});
const profileFields=new Set(['displayName','phone','emailContact','addressLine1','city','province','postalCode']);
export function memberPatchAllowed(value){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length>0&&Object.keys(value).every(k=>profileFields.has(k)&&(value[k]===null||typeof value[k]==='string'&&value[k].length<=1000));}
const fields=new Set(['title','body','slug','category','is_published','is_pinned','meta_description','og_image_url']);
export function contentPatchAllowed(value){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).length>0&&Object.keys(value).every(k=>fields.has(k))&&new TextEncoder().encode(JSON.stringify(value)).length<=100000;}
export async function executeWebContent(command,env,dispatch){
 if(env.M31_WEB_CONTENT_BRIDGE!=='copy-content-v1'||!copyEditorConfigured(env))return fail('Web content editing is not enabled.',503);
 const access=await authorizeWebCopy(command,env);if(access.status)return access;
 const {db,principal,scope}=access;const site=command.siteId,company=command.companyId;
 let path,method='GET';
 if(command.operation==='shipping.read'||command.operation==='shipping.update'){path='shipping-settings';if(command.operation==='shipping.update'){if(!shippingSettingsAllowed(command.patch))return fail('Invalid shipping settings.',400);method='PATCH';}}else if(command.operation==='posts.list'||command.operation==='posts.create'||command.operation==='post.image'){
  if(typeof command.boardId!=='string'||!/^[a-f0-9-]{36}$/.test(command.boardId))return fail('Invalid board.',400);
  const board=await db.prepare('SELECT id FROM m31_site_boards WHERE id=? AND company_id=? AND (site_id=? OR site_id IS NULL)').bind(command.boardId,company,site).first();if(!board)return fail('Board not found.',404);
  path='boards/'+command.boardId+(command.operation==='post.image'?'/inline-image':'/posts');if(command.operation==='posts.create'||command.operation==='post.image')method='POST';
 }else if(command.operation==='post.read'||command.operation==='post.update'){
  if(!Number.isSafeInteger(command.postId)||command.postId<=0)return fail('Invalid post.',400);
  const post=await db.prepare('SELECT p.id FROM m31_site_posts p JOIN m31_site_boards b ON b.id=p.board_id AND b.company_id=p.company_id WHERE p.id=? AND p.company_id=? AND p.is_deleted=0 AND (b.site_id=? OR b.site_id IS NULL)').bind(command.postId,company,site).first();if(!post)return fail('Post not found.',404);
  path='posts/'+command.postId;if(command.operation==='post.update')method='PATCH';
 }else if(command.operation==='member.read'||command.operation==='member.update'){
  if(typeof command.memberId!=='string'||!/^[a-f0-9-]{36}$/.test(command.memberId))return fail('Invalid member.',400);
  const member=await db.prepare('SELECT id FROM m31_site_members WHERE id=? AND company_id=?').bind(command.memberId,company).first();if(!member)return fail('Member not found.',404);
  path='members/'+command.memberId+'/profile';if(command.operation==='member.update')method='PATCH';
 }else return fail('Content operation denied.',405);
 let form;
 if(command.operation==='post.image'){if(!(command.bytes instanceof ArrayBuffer)||command.bytes.byteLength<1||command.bytes.byteLength>5*1024*1024||!['image/png','image/jpeg','image/webp','image/gif'].includes(command.mime))return fail('Choose a raster image up to 5 MB.',400);form=new FormData();form.set('file',new File([command.bytes],String(command.name||'m31-image').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,100),{type:command.mime}));}
 if(method!=='GET'&&!form&&command.operation!=='shipping.update'&&!(command.operation==='member.update'?memberPatchAllowed(command.patch):contentPatchAllowed(command.patch)))return fail('Invalid content fields.',400);
 const request=new Request(COPY_ORIGIN+'/api/internal/sites/'+scope.siteCode+'/'+path,{method,headers:{origin:COPY_ORIGIN,...(form?{}:{'content-type':'application/json'})},...(method==='GET'?{}:{body:form||JSON.stringify(command.patch)})});
 const response=await dispatch(request,principal);if(!response.headers.get('content-type')?.includes('application/json'))return fail('Invalid content response.',502);
 const raw=await response.text();if(new TextEncoder().encode(raw).length>4*1024*1024)return fail('Content response is too large.',502);
 try{return {status:response.status,data:JSON.parse(raw)};}catch{return fail('Invalid content response.',502);}
}
