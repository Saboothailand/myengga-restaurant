import * as records from './pos-dal.mjs';
import {json,need} from './security.mjs';

const kind='business_card';
const endpoint='/api/admin/business-cards';
const maxImageBytes=5*1024*1024;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const fields={name:120,company:180,position:120,phone:80,email:254,note:1000};
const mimeTypes={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
const mediaPrefix=(env,id)=>'private/business-cards/'+encodeURIComponent(records.company(env))+'/'+records.site+'/'+id+'/';

function view({id,revision,body:{imageKey,...details}}){
 return {id,revision,...details,imageURL:imageKey?endpoint+'/image?id='+id+'&v='+revision:''};
}

function imageExtension(bytes){
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpg';
 if(bytes.subarray(0,8).join(',')==='137,80,78,71,13,10,26,10')return 'png';
 if(String.fromCharCode(...bytes.subarray(0,4))==='RIFF'&&String.fromCharCode(...bytes.subarray(8,12))==='WEBP')return 'webp';
 return '';
}

export async function businessCardsAPI(req,env,who){
 const url=new URL(req.url);
 if(url.pathname!==endpoint&&url.pathname!==endpoint+'/image')return null;
 need(who?.user_id,401);
 if(url.pathname.endsWith('/image')){
  need(req.method==='GET',405);
  const id=url.searchParams.get('id');
  need(id&&uuid.test(id),404);
  const card=await records.get(env,id,kind);
  const key=card?.body.imageKey;
  need(key?.startsWith(mediaPrefix(env,id)),404);
  const image=await env.MEDIA.get(key),type=mimeTypes[key.split('.').at(-1)];
  need(image&&type,404);
  return new Response(image.body,{headers:{'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }
 if(req.method==='GET'){
  const rows=await records.list(env,kind);
  return json({cards:rows.sort((a,b)=>b.body.date.localeCompare(a.body.date)||b.created_at.localeCompare(a.created_at)).map(view)});
 }
 need(req.method==='POST',405);
 need(Number(req.headers.get('Content-Length')||0)<=maxImageBytes+16384,413,'명함 이미지는 5MB 이하로 첨부해 주세요.');
 const form=await req.formData().catch(()=>null);
 need(form,400,'명함 정보 입력을 확인해 주세요.');
 const id=form.get('id'),revision=form.get('revision'),date=form.get('date');
 need(typeof id==='string'&&uuid.test(id)&&typeof revision==='string'&&/^\d{1,9}$/.test(revision),400);
 const parsed=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?new Date(date+'T00:00:00Z'):null;
 need(parsed&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date,400,'받은 날짜를 확인해 주세요.');
 const details={date};
 for(const [name,limit] of Object.entries(fields)){
  const raw=form.get(name)??'';
  need(typeof raw==='string'&&raw.length<=limit,400,'명함 항목의 입력 길이를 확인해 주세요.');
  details[name]=raw.trim();
 }
 need(details.name||details.company,400,'이름 또는 회사명을 입력해 주세요.');
 need(!details.email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email),400,'이메일 주소를 확인해 주세요.');
 const previous=await records.get(env,id,kind);
 need((previous?.revision||0)===Number(revision),409,'명함이 변경되었습니다. 목록을 새로고침해 주세요.');
 let uploaded='';
 const file=form.get('image');
 need(file===null||typeof file!=='string',400,'첨부 파일을 확인해 주세요.');
 if(file?.size){
  need(file.size<=maxImageBytes,413,'명함 이미지는 5MB 이하로 첨부해 주세요.');
  const bytes=new Uint8Array(await file.arrayBuffer()),ext=imageExtension(bytes);
  need(ext,415,'JPG, PNG 또는 WebP 이미지를 첨부해 주세요.');
  uploaded=mediaPrefix(env,id)+crypto.randomUUID()+'.'+ext;
  await env.MEDIA.put(uploaded,bytes,{httpMetadata:{contentType:mimeTypes[ext]}});
 }
 try{
  const saved=await records.saveLocal(env,who.user_id,kind,id,{...details,imageKey:uploaded||previous?.body.imageKey||''},previous,previous?'명함 정보 수정':'명함 등록');
  return json(view(saved),previous?200:201);
 }catch(error){
  if(uploaded){
   const current=await records.get(env,id,kind).catch(()=>undefined);
   if(current!==undefined&&current?.body.imageKey!==uploaded)await env.MEDIA.delete(uploaded).catch(()=>{});
  }
  throw error;
 }
}
