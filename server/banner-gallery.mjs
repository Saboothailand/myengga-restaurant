import * as dal from './pos-dal.mjs';
import {need,json,body,sameOrigin} from './security.mjs';
import {admin} from './auth.mjs';
import {cleanGalleryHTML,galleryPlainText,galleryImagePath} from './generated/gallery-richtext.mjs';
import {galleryLibrary} from '../dist/banner-gallery-library.mjs';
const kind='banner_gallery',pageSize=20,idPattern=/^[a-f0-9-]{36}$/;
export async function addGalleryLibrary(env,actor){
 let added=0,skipped=0;
 for(const item of galleryLibrary){
  if(await dal.get(env,item.id,kind)){skipped++;continue}
  const value=await validatePost(env,{title:item.title,html:item.caption.split('\n\n').map(p=>'<p>'+p.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p>').join(''),status:'published',images:[{url:item.image,alt:item.title,width:item.width,height:item.height}]});
  await dal.saveLocal(env,actor,kind,item.id,value,null,'요청된 기존 명가 홍보 이미지 등록');added++;
 }
 return {added,skipped};
}
export function galleryPageNumber(value){const n=Number(value||1);need(Number.isSafeInteger(n)&&n>=1&&n<=100000,400,'페이지 번호를 확인해 주세요.');return n;}
export function gallerySearch(value=''){need(typeof value==='string'&&value.length<=100,400,'검색어는 100자 이하로 입력해 주세요.');return value.trim();}
export async function galleryPublishedIDs(env){return ((await env.DB.prepare("SELECT id FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND deleted_at IS NULL AND json_extract(body,'$.status')='published'").bind(dal.company(env),dal.site,kind).all()).results||[]).map(r=>r.id);}
export async function galleryList(env,page=1,includePrivate=false,query=''){
 query=gallerySearch(query);
 let scope="company_id=? AND site_id=? AND kind=? AND deleted_at IS NULL"+(includePrivate?'':" AND json_extract(body,'$.status')='published'"),params=[dal.company(env),dal.site,kind];
 if(query){scope+=" AND (instr(lower(coalesce(json_extract(body,'$.title'),'')),lower(?))>0 OR instr(lower(coalesce(json_extract(body,'$.text'),'')),lower(?))>0)";params.push(query,query);}
 const count=await env.DB.prepare('SELECT COUNT(*) AS total FROM pos_records WHERE '+scope).bind(...params).first();
 const rows=(await env.DB.prepare('SELECT id,body,revision,created_at,updated_at FROM pos_records WHERE '+scope+' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?').bind(...params,pageSize,(page-1)*pageSize).all()).results||[];
 return {items:rows.map(r=>({...r,body:JSON.parse(r.body)})),page,pageSize,query,total:count.total,pageCount:Math.max(1,Math.ceil(count.total/pageSize))};
}
export async function galleryPost(env,id,includePrivate=false){need(idPattern.test(id),404,'게시물을 찾을 수 없습니다.');const row=await dal.get(env,id,kind);need(row&&(includePrivate||row.body.status==='published'),404,'게시물을 찾을 수 없습니다.');return row;}
async function validatePost(env,value){
 need(value&&typeof value.title==='string'&&value.title.trim()&&value.title.length<=200,400,'제목을 입력해 주세요.');
 need(typeof value.html==='string'&&value.html.length<=100000,400,'본문은 100,000자 이하로 입력해 주세요.');need(['draft','published','archived'].includes(value.status),400,'게시 상태를 확인해 주세요.');
 need(Array.isArray(value.images)&&value.images.length>=1&&value.images.length<=5,400,'이미지는 1~5개를 등록해 주세요.');
 const seen=new Set(),images=[];
 for(const img of value.images){const library=img&&galleryLibrary.find(x=>x.image===img.url);need(img&&(galleryImagePath(img.url)||library)&&!seen.has(img.url),400,'업로드한 이미지를 선택해 주세요.');seen.add(img.url);need(typeof img.alt==='string'&&img.alt.length<=300,400,'이미지 설명은 300자 이하로 입력해 주세요.');need(Number.isInteger(img.width)&&img.width>0&&img.width<=50000&&Number.isInteger(img.height)&&img.height>0&&img.height<=50000,400,'이미지 크기를 확인해 주세요.');if(library)need((await env.ASSETS.fetch(new Request('https://assets.local'+img.url))).ok,400,'홍보 이미지를 찾을 수 없습니다.');else need(await env.MEDIA.get(img.url.slice(7)),400,'이미지를 다시 업로드해 주세요.');images.push({url:img.url,alt:img.alt,width:img.width,height:img.height});}
 const html=cleanGalleryHTML(value.html),allImages=new Set([...images.map(i=>i.url),...[...html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1])]);need(allImages.size<=5,400,'본문 이미지를 포함해 게시물당 사진은 최대 5개입니다.');return {title:value.title.trim(),html,text:galleryPlainText(html),images,status:value.status};
}
export async function bannerGalleryAPI(req,env){
 const u=new URL(req.url),match=u.pathname.match(/^\/api\/(admin\/)?banner-gallery(?:\/([^/]+))?$/);if(!match)return null;
 const isAdmin=!!match[1],id=match[2];let who;if(isAdmin){who=await admin(req,env);if(req.method!=='GET')sameOrigin(req);}else need(req.method==='GET',405);
 if(req.method==='GET')return json(id?await galleryPost(env,id,isAdmin):await galleryList(env,galleryPageNumber(u.searchParams.get('page')),isAdmin,u.searchParams.get('q')||''));
 need(req.method===(id?'PUT':'POST'),405);const input=await body(req,120000);if(!id&&input.action==='add-library')return json(await addGalleryLibrary(env,who.user_id));need(Number.isInteger(input.revision)&&input.revision>=0,400,'버전을 확인해 주세요.');
 const previous=id?await galleryPost(env,id,true):null;need(input.revision===(previous?.revision||0),409,'다른 창에서 수정됐습니다. 새로 불러온 뒤 저장해 주세요.');
 const value=await validatePost(env,input.body);const result=await dal.saveLocal(env,who.user_id,kind,id||crypto.randomUUID(),value,previous,value.status==='archived'?'홍보배너 갤러리 보관':previous?.body.status==='archived'?'홍보배너 갤러리 복원':'홍보배너 갤러리 저장');return json(result,previous?200:201);
}
