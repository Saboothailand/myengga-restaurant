import test from 'node:test';
import assert from 'node:assert/strict';
import {recordPageRequest} from './server/traffic.mjs';
import worker from './server/worker.mjs';
function fixture(fail=false){
 const writes=[],pending=[];
 const env={DB:{prepare(sql){return {bind(...values){writes.push({sql,values});return {run:()=>fail?Promise.reject(new Error('database unavailable')):Promise.resolve()}}}}}};
 return {env,ctx:{waitUntil:p=>pending.push(p)},writes,pending};
}
test('basic traffic counts without consent and saves only date and path',async()=>{
 for(const consent of [undefined,'myeongga_cookie_consent=%7B%22stats%22%3Afalse%7D','myeongga_cookie_consent=%7B%22stats%22%3Atrue%7D']){
  const f=fixture(),headers={'CF-Connecting-IP':'192.0.2.123','User-Agent':'private-test-agent'};if(consent)headers.Cookie=consent;
  const request=new Request('https://myengga.m31.app/en/menu?email=private@example.com',{headers});
  recordPageRequest(request,new Response('<html/>',{headers:{'Content-Type':'text/html'}}),f.env,f.ctx);
  await Promise.all(f.pending);assert.equal(f.writes.length,1);
  assert.deepEqual(f.writes[0].values,['myengga',new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date()),'/en/menu']);
 }
});
test('only successful public HTML GET requests count',()=>{
 for(const [path,method,status,type]of [['/admin','GET',200,'text/html'],['/api/admin/stats','GET',200,'application/json'],['/en/no-such-page','GET',404,'text/html'],['/ko/menu','HEAD',200,'text/html'],['/assets/photo.jpg','GET',200,'image/jpeg'],['/ko/menu','GET',500,'text/html'],['/','GET',301,'text/html']]){
  const f=fixture();recordPageRequest(new Request('https://myengga.m31.app'+path,{method}),new Response(null,{status,headers:{'Content-Type':type}}),f.env,f.ctx);assert.equal(f.writes.length,0,path);
 }
});
test('aggregate write failure is handled independently of the response',async()=>{
 const f=fixture(true);recordPageRequest(new Request('https://myengga.m31.app/ko'),new Response('ok',{headers:{'Content-Type':'text/html'}}),f.env,f.ctx);await assert.doesNotReject(()=>Promise.all(f.pending));
});
test('detailed statistics still require consent and totals require admin',async()=>{
 const r=await worker.fetch(new Request('https://myengga.m31.app/api/visit-stats',{method:'POST',headers:{Origin:'https://myengga.m31.app','Content-Type':'application/json'},body:JSON.stringify({path:'/ko'})}),{});assert.equal(r.status,403);
 const totals=await worker.fetch(new Request('https://myengga.m31.app/api/admin/traffic'),{});assert.equal(totals.status,401);
});
