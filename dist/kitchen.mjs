import {buildKitchenTicketHtml} from './kitchen-ticket.mjs';
import {printHtml80mm} from './print-80mm.mjs';
const $=id=>document.getElementById(id),autoKey='myengga-kitchen-auto-v1',journalKey='myengga-kitchen-print-journal-v1';
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
let authenticated=false,busy=false,tab='waiting',tickets=[],clientId;
function warning(message){$('alert').hidden=false;$('alert').textContent=message}
function stop(message){authenticated=false;$('workspace').hidden=true;$('login').hidden=false;warning(message)}
function readJournal(){return JSON.parse(localStorage.getItem(journalKey)||'{}')}
function saveJob(id,job){const j=readJournal();if(job)j[id]=job;else delete j[id];localStorage.setItem(journalKey,JSON.stringify(j))}
async function api(path,data){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const r=await fetch('/api/kitchen/'+path,{method:data?'POST':'GET',cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
  const b=await r.json();if(!r.ok){if(r.status===401)stop(b.error||'로그인 만료: 자동 인쇄를 멈췄습니다.');const e=Error(b.error||'주방 요청 실패');e.status=r.status;throw e}return b;
 }finally{clearTimeout(timeout)}
}

const action=b=>api('action',b);
async function reconcile(){
 for(const [id,job]of Object.entries(readJournal())){
  // A crash after print() may have reached the OS. Never silently print again.
  const result=job.result||'unknown';
  try{await action({...job,action:'browser-result',result});saveJob(id,null)}catch(e){
   if([404,409].includes(e.status)){
    // The server may already have completed/released/replaced this job. Do not
    // reprint it or let a stale local acknowledgement block unrelated tickets.
    await api('tickets');warning('이전 인쇄 결과가 서버 상태와 다릅니다. 해당 티켓을 확인하세요.');saveJob(id,null);
   }else throw e;
  }
 }
}
async function printTicket(ticket,reprint=false){
 const jobId=crypto.randomUUID(),base={orderId:ticket.orderId,ticketId:ticket.id,jobId,clientId};
 let claimed;
 try{claimed=await action({...base,action:'browser-claim',reprint})}catch(e){if(e.status===409){$('connection').textContent='다른 PC 또는 이전 작업이 처리 중입니다.';return}throw e}
 // Write durable local intent before touching the OS print queue.
 try{saveJob(jobId,base)}catch(e){await action({...base,action:'browser-result',result:'failed'});throw Error('PC 저장소 오류: 자동 인쇄를 켤 수 없습니다.')}
 let result;
 try{
  const outcome=await printHtml80mm(buildKitchenTicketHtml(claimed,{printedAt:new Date().toISOString()}),{
   onWarning:warning,
   beforePrint:async()=>{await api('session');if(!authenticated)throw Error('로그인 만료: 인쇄 중지');},
  });
  result={...base,result:'printed',fontVerified:outcome.fontVerified};
 }catch(e){result={...base,result:'failed',fontVerified:false};warning('인쇄 실패: '+e.message)}
 // A successful browser request is not proof of paper output.
 saveJob(jobId,result);
 await action({...result,action:'browser-result'});saveJob(jobId,null);
}
async function manual(ticket){
 if(busy)return;
 if(!confirm('프린터를 확인했습니까? 이 티켓을 수동 인쇄/재인쇄할까요?'))return;
 busy=true;
 try{
  await reconcile();
  if(ticket.printState==='printing'){
   if(!confirm('출력이 이미 되었을 수 있습니다. 2분 경과한 미확인 작업을 해제하고 재인쇄할까요?'))return;
   await action({action:'browser-release',orderId:ticket.orderId,ticketId:ticket.id,jobId:ticket.printJobId,clientId:ticket.printClientId});
  }
  await printTicket(ticket,ticket.status==='printed'||!!ticket.printState);await refresh();
 }catch(e){warning(e.message)}finally{busy=false}
}
function draw(){
 const selected=tickets.filter(t=>(t.status==='printed')===(tab==='completed'));
 $('waiting').textContent='대기 '+tickets.filter(t=>t.status!=='printed').length;
 $('completed').textContent='완료 '+tickets.filter(t=>t.status==='printed').length;
 $('tickets').replaceChildren(...selected.map(t=>{
  const card=el('article');card.className='ticket'+(['failed','unknown'].includes(t.printState)?' error':'')+(/Correction|Cancellation/.test(t.kind)?' urgent':'');
  card.append(el('h2',t.number+' · '+t.kind),el('p',(t.table?.floor||'')+'층 · '+(t.table?.number||'')+'번 · '+(t.orderedAt||t.at)));
  for(const line of t.lines){const text=[line.quantity+' × '+Object.values(line.name||{}).filter(Boolean).join(' / '),Object.values(line.variantNames||{}).filter(Boolean).join(' / '),...(line.requestOptions||[]).map(o=>['ko','th','en','my'].map(k=>o[k]).filter(Boolean).join(' / ')),line.note].filter(Boolean).join('\n');card.append(el('p',text))}
  if(t.fontVerified===false)card.append(el('p','폰트 미확인: 실제 출력 내용을 확인하세요.'));
  if(t.printState)card.append(el('p',t.printState==='printed'?'인쇄 요청 성공 (실물 출력은 프린터에서 확인)':t.printState==='printing'?'인쇄 중 / 중단된 작업은 2분 뒤 확인 후 재인쇄':t.printState));
  const b=el('button',t.status==='printed'||t.printState?'재인쇄':'인쇄');b.onclick=()=>manual(t);card.append(b);return card;
 }));
 if(!selected.length)$('tickets').append(el('p','티켓이 없습니다.'));
}
async function refresh(){tickets=await api('tickets');draw();$('connection').className='';$('connection').textContent='마지막 갱신 '+new Date().toLocaleTimeString('ko-KR')+' · 서버 연결됨'}
async function poll(){
 if(!authenticated||busy)return;busy=true;
 try{
  await reconcile();await refresh();
  if($('auto').checked){
   for(const ticket of tickets){
    if(!authenticated||!$('auto').checked)break;
    if(ticket.status!=='printed'&&!ticket.printState)await printTicket(ticket);
   }
   await refresh();
  }
 }catch(e){$('connection').className='offline';$('connection').textContent='연결/인쇄 확인 필요: '+e.message+' · 연결 복구 후 다시 확인합니다.';if(e.status!==401)warning(e.message)}finally{busy=false}
}
async function enter(){const s=await api('session');authenticated=true;$('account').textContent=s.employee.name;$('workspace').hidden=false;$('login').hidden=true;$('alert').hidden=true;await poll()}
$('login').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const input=Object.fromEntries(new FormData(e.target));await api('login',input);e.target.reset();await enter()}catch(e){warning(e.message)}finally{b.disabled=false}};
$('logout').onclick=async()=>{try{await api('logout');stop('로그아웃했습니다. 자동 인쇄가 중지되었습니다.')}catch(e){stop(e.message)}};
$('waiting').onclick=()=>{tab='waiting';draw()};$('completed').onclick=()=>{tab='completed';draw()};
$('auto').onchange=()=>{try{localStorage.setItem(autoKey,String($('auto').checked));if($('auto').checked)void poll()}catch(e){$('auto').checked=false;warning('이 PC 저장소를 사용할 수 없어 자동 인쇄를 켤 수 없습니다.')}};
try{clientId=localStorage.getItem('myengga-kitchen-client');if(!/^[a-f0-9-]{36}$/i.test(clientId||'')){clientId=crypto.randomUUID();localStorage.setItem('myengga-kitchen-client',clientId)}$('auto').checked=localStorage.getItem(autoKey)==='true';await enter()}catch(e){if(e.status!==401)warning(e.message)}
// A dedicated kitchen station keeps polling in background. Other screens unchanged.
setInterval(()=>{void poll()},5000);
