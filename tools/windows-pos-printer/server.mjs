import http from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {validateBitmapJob,escposBitmap,jobDigest,MAX_BYTES} from './protocol.mjs';
import {nativeRequest} from './native.mjs';
export const PORT=17847,ORIGINS=new Set(['https://myeong-ga.com','https://myengga.m31.app']);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const safeEqual=(a,b)=>{const x=Buffer.from(a||''),y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y)};
export function createPrinterServer({token,printer,submit,inspect}){
 if(!/^[a-f0-9]{64}$/.test(token)||!printer||printer.length>200)throw Error('invalid_config');
 const jobs=new Map();let active=false,recent=[];
 const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin,host='127.0.0.1:'+req.socket.localPort;
  const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))};
  if(req.headers.host!==host)return reply(403,{error:'host_denied'});
  let url;try{url=new URL(req.url,'http://'+host)}catch{return reply(400,{error:'invalid_url'})}
  if(url.pathname==='/setup'&&req.method==='GET'&&!origin){
   const lang=['ko','en','th'].includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):'ko';
   const copy={ko:['명가 프린터 연결','기존 드라이버와 포트는 변경하지 않습니다. 아래 버튼으로 이 PC의 명가 사이트와 연결하세요.','명가 사이트에 연결','사이트에서 로컬 네트워크 연결 권한을 요청하면 내용을 확인한 뒤 허용해 주세요. 연결만으로 출력하지 않습니다.'],en:['Myeongga printer connection','Existing drivers and ports stay unchanged. Connect this PC to the Myeongga site below.','Connect to Myeongga','Review the local network permission requested by the site. Connecting does not print anything.'],th:['เชื่อมต่อเครื่องพิมพ์มยองกา','ไม่เปลี่ยนไดรเวอร์และพอร์ตเดิม กดปุ่มด้านล่างเพื่อเชื่อมต่อ PC นี้กับเว็บไซต์มยองกา','เชื่อมต่อเว็บไซต์มยองกา','ตรวจสอบคำขอสิทธิ์เครือข่ายภายในจากเว็บไซต์ก่อนอนุญาต การเชื่อมต่อจะไม่สั่งพิมพ์ทันที']}[lang];
   const link=new URL('https://myeong-ga.com/admin?section=textprint');link.hash='myeongga-printer='+token;
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"});
   return res.end('<!doctype html><html lang="'+lang+'"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+copy[0]+'</title><style>body{font:17px sans-serif;max-width:600px;margin:60px auto;padding:24px;color:#211a14}a{display:block;background:#5f3f18;color:white;padding:20px;text-align:center;text-decoration:none;border-radius:8px}p{line-height:1.8}</style><main><h1>'+copy[0]+'</h1><p>'+escape(printer)+'</p><p>'+copy[1]+'</p><a href="'+escape(link.href)+'">'+copy[2]+'</a><p>'+copy[3]+'</p></main></html>');
  }
  if(!ORIGINS.has(origin))return reply(403,{error:'origin_denied'});
  res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
  if(req.method==='OPTIONS'){
   if(!['GET','POST'].includes(req.headers['access-control-request-method']))return reply(405,{error:'method_denied'});
   res.setHeader('Access-Control-Allow-Methods','GET, POST');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Private-Network','true');res.writeHead(204);return res.end();
  }
  if(!safeEqual(req.headers.authorization,'Bearer '+token))return reply(401,{error:'not_paired'});
  if(req.url==='/health'&&req.method==='GET')return reply(200,{protocol:'myeongga-pos-print-v1',printer,status:'ready'});
  const jobRoute=req.url.match(/^\/jobs\/([a-f0-9-]{36})$/i);
  if(jobRoute&&req.method==='GET'){
   const job=jobs.get(jobRoute[1]);
   if(job&&inspect&&['submitted','queue_error'].includes(job.result.status)&&Date.now()-(job.checkedAt||0)>1500){
    job.checkedAt=Date.now();try{const state=await inspect(job.result.jobId);if(state.ok){job.result.queueFlags=state.queueFlags;if((state.queueFlags&0x662)!==0)job.result.status='queue_error'}}catch{/* Queue read failure never means printed. */}
   }
   return reply(job?200:404,job?job.result:{error:'job_not_found'});
  }
  if(req.url!=='/print'||req.method!=='POST')return reply(404,{error:'not_found'});
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return reply(415,{error:'json_required'});
  let input='',tooLarge=false;req.setTimeout(10000,()=>req.destroy());
  try{
   if(Number(req.headers['content-length'])>MAX_BYTES)return reply(413,{error:'too_large'});
   for await(const chunk of req){if(tooLarge)continue;if(Buffer.byteLength(input)+chunk.length>MAX_BYTES){tooLarge=true;input=''}else input+=chunk.toString('utf8')}
   if(tooLarge)return reply(413,{error:'too_large'});
   let job;try{job=validateBitmapJob(JSON.parse(input))}catch{return reply(400,{error:'invalid_bitmap'})}
   const bytes=escposBitmap(job),digest=jobDigest(bytes),previous=jobs.get(job.id);
   if(previous)return reply(previous.digest===digest?200:409,previous.digest===digest?previous.result:{error:'job_id_conflict'});
   recent=recent.filter(t=>Date.now()-t<60000);if(active)return reply(409,{error:'printer_busy'});if(recent.length>=20||jobs.size>=1000)return reply(429,{error:'rate_limit'});
   const record={digest,result:{id:job.id,status:'submitting'}};jobs.set(job.id,record);recent.push(Date.now());active=true;
   reply(202,record.result);
   Promise.resolve().then(()=>submit(bytes)).then(result=>{record.result={id:job.id,status:result.ok?'submitted':result.outcome==='failed'?'failed':'unknown',jobId:result.jobId||0,stage:String(result.stage||'native').slice(0,40),win32Code:Number(result.win32Code)||0}}).catch(()=>{record.result={id:job.id,status:'unknown',stage:'native',win32Code:0}}).finally(()=>{active=false});
  }catch{if(!res.headersSent&&!res.destroyed)reply(400,{error:'request_failed'})}
 });server.maxHeadersCount=32;server.headersTimeout=15000;server.requestTimeout=15000;return server;
}
async function main(){
 if(process.platform!=='win32')throw Error('Windows 10 or later is required.');
 const folder=path.join(process.env.LOCALAPPDATA||process.cwd(),'MyeonggaPosPrintConnectorV1');await mkdir(folder,{recursive:true});const configFile=path.join(folder,'connection.json');let cfg;
 try{cfg=JSON.parse(await readFile(configFile,'utf8'))}catch(e){if(e.code!=='ENOENT')throw Error('Existing connection file could not be read. It was not replaced.');cfg={token:randomBytes(32).toString('hex'),printer:'BIXOLON SRP-330II'};await writeFile(configFile,JSON.stringify(cfg),{flag:'wx',mode:0o600})}
 const probe=await nativeRequest({action:'probe',printer:cfg.printer});if(!probe.ok)throw Error('Existing printer cannot be opened. Windows code '+probe.win32Code+'. No settings changed.');
 const server=createPrinterServer({...cfg,submit:bytes=>nativeRequest({action:'print',printer:cfg.printer,data:bytes.toString('base64')}),inspect:jobId=>nativeRequest({action:'job',printer:cfg.printer,jobId})});
 server.on('error',()=>{console.error('Print connector cannot start. Check whether it is already running.');process.exitCode=1});
 server.listen(PORT,'127.0.0.1',()=>{console.log('Myeongga print connector: '+cfg.printer+'\nNo drivers or ports changed. Keep this window open.\nOpen http://127.0.0.1:'+PORT+'/setup to connect the site.');});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error.message);process.exitCode=1});
