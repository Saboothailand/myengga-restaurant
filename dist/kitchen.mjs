import {hasAllergy,allergyEntries,allergyText,requestGroups,requestText} from './request-buttons.mjs';
import {kitchenLanguages,kitchenMessages,kitchenText,kitchenError,isKitchenSessionLoss} from './kitchen-ui.mjs';
import {buildKitchenTicketHtml} from './kitchen-ticket.mjs';
import {printHtml80mm} from './print-80mm.mjs';
const $=id=>document.getElementById(id),autoKey='myengga-kitchen-auto-v1',journalKey='myengga-kitchen-print-journal-v1';
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
let authenticated=false,busy=false,tab='waiting',tickets=[],clientId;
const sessionSeenKey='myengga-kitchen-session-seen';
let language='ko',alertCopy=null,connectionCopy=null;
try{language=localStorage.getItem('mg-recipe-lang')||(navigator.language||'').slice(0,2)}catch{}
if(!kitchenLanguages.some(([code])=>code===language))language='ko';
const t=(key,parameters={})=>kitchenText(key,language,parameters);
function rememberedSession(){try{return localStorage.getItem(sessionSeenKey)==='true'}catch{return false}}
function rememberSession(value){try{if(value)localStorage.setItem(sessionSeenKey,'true');else localStorage.removeItem(sessionSeenKey)}catch{}}
function renderAlert(){if(!alertCopy){$('alert').hidden=true;return}const {key,parameters}=alertCopy;$('alert').hidden=false;$('alert').textContent=kitchenMessages[key]?t(key,{...parameters,...(parameters.message?{message:kitchenError(parameters.message,language)}:{})}):kitchenError(key,language)}
function connection(key,parameters={}){connectionCopy={key,parameters};renderConnection()}
function renderConnection(){if(!connectionCopy)return;const {key,parameters}=connectionCopy;$('connection').textContent=t(key,{...parameters,...(parameters.message?{message:kitchenError(parameters.message,language)}:{})})}
function applyLanguage(){document.documentElement.lang=language;$('langs').setAttribute('aria-label',t('language'));document.title=t('title')+' · Myeongga';document.querySelectorAll('[data-kitchen-text]').forEach(e=>e.textContent=t(e.dataset.kitchenText));$('langs').replaceChildren(...kitchenLanguages.map(([code,label])=>{const b=el('button',label);b.type='button';b.setAttribute('aria-pressed',String(code===language));b.onclick=()=>{language=code;try{localStorage.setItem('mg-recipe-lang',code)}catch{}applyLanguage()};return b}));draw();renderAlert();renderConnection()}

function warning(key,parameters={}){alertCopy={key,parameters};renderAlert()}
function stop(message){authenticated=false;rememberSession(false);$('workspace').hidden=true;$('login').hidden=false;if(message)warning(message);else{alertCopy=null;renderAlert()}}
function readJournal(){return JSON.parse(localStorage.getItem(journalKey)||'{}')}
function saveJob(id,job){const j=readJournal();if(job)j[id]=job;else delete j[id];localStorage.setItem(journalKey,JSON.stringify(j))}
async function api(path,data){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const r=await fetch('/api/kitchen/'+path,{method:data?'POST':'GET',cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
  const b=await r.json();if(!r.ok){if(r.status===401&&path!=='login'){const lost=isKitchenSessionLoss({path,status:r.status,authenticated,remembered:rememberedSession()});stop(lost?(b.error||'sessionExpired'):'')}const e=Error(b.error||t('requestFailed'));e.status=r.status;throw e}return b;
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
    await api('tickets');warning('reconcile');saveJob(id,null);
   }else throw e;
  }
 }
}
async function printTicket(ticket,reprint=false){
 const jobId=crypto.randomUUID(),base={orderId:ticket.orderId,ticketId:ticket.id,jobId,clientId};
 let claimed;
 try{claimed=await action({...base,action:'browser-claim',reprint})}catch(e){if(e.status===409){connection('busy');return}throw e}
 // Write durable local intent before touching the OS print queue.
 try{saveJob(jobId,base)}catch(e){await action({...base,action:'browser-result',result:'failed'});throw Error(kitchenText('storage','ko'))}
 let result;
 try{
  const outcome=await printHtml80mm(buildKitchenTicketHtml(claimed,{printedAt:new Date().toISOString(),printedBy:$('account').textContent}),{
   onWarning:warning,
   beforePrint:async()=>{await api('session');if(!authenticated)throw Error(kitchenText('sessionExpired','ko'));},
  });
  result={...base,result:'printed',fontVerified:outcome.fontVerified};
 }catch(e){result={...base,result:'failed',fontVerified:false};warning('printFailed',{message:e.message})}
 // A successful browser request is not proof of paper output.
 saveJob(jobId,result);
 await action({...result,action:'browser-result'});saveJob(jobId,null);
}
async function manual(ticket){
 if(busy)return;
 if(!confirm(t('confirmPrint')))return;
 busy=true;
 try{
  await reconcile();
  if(ticket.printState==='printing'){
   if(!confirm(t('confirmRelease')))return;
   await action({action:'browser-release',orderId:ticket.orderId,ticketId:ticket.id,jobId:ticket.printJobId,clientId:ticket.printClientId});
  }
  await printTicket(ticket,ticket.status==='printed'||!!ticket.printState);await refresh();
 }catch(e){warning(e.message)}finally{busy=false}
}
function draw(){
 const selected=tickets.filter(t=>(t.status==='printed')===(tab==='completed'));
 $('waiting').setAttribute('aria-pressed',String(tab==='waiting'));$('completed').setAttribute('aria-pressed',String(tab==='completed'));
 $('waiting').textContent=t('waiting')+' '+tickets.filter(t=>t.status!=='printed').length;
 $('completed').textContent=t('completed')+' '+tickets.filter(t=>t.status==='printed').length;
 $('tickets').replaceChildren(...selected.map(t=>{
  const card=el('article');card.className='ticket'+(hasAllergy(t)?' allergy-order':'')+(['failed','unknown'].includes(t.printState)?' error':'')+(/Correction|Cancellation/.test(t.kind)?' urgent':'');
  if(hasAllergy(t)){const warning=el('p','⚠ '+requestText(requestGroups.allergy,language)+' : '+allergyEntries(t,language).join(' / '));warning.className='allergy-banner';card.append(warning)}
  if(t.orderNote)card.append(el('p',t.orderNote));
  if(t.delivery){const channel=el('h2',(t.channel?.name||'')+' · '+t.delivery.platformOrderId);channel.style.borderLeft='6px solid '+(t.channel?.color||'#555');card.append(channel,el('p',({ko:'배달',th:'จัดส่ง',en:'DELIVERY',my:'ပို့ဆောင်ရန်'})[language]));}
  card.append(el('h2',t.number+' · '+kitchenText(t.kind==='Order'?'New':t.kind==='Additional order'?'Addition':t.kind,language)),el('p',kitchenText('table',language,{floor:t.table?.floor||'',table:t.table?.number||'',time:t.orderedAt||t.at})));
  for(const line of t.lines){const text=[(line.allergy?'⚠ ':'')+(line.requestOnly?'↳ ':line.quantity+' × ')+(line.name?.[language]||line.name?.ko||line.name?.en||line.name?.th||line.name?.my||''),(line.variantNames?.[language]||line.variantNames?.ko||line.variantNames?.en||line.variantNames?.th||line.variantNames?.my||''),...(line.requestOptions||[]).map(o=>(o[language]||o.ko||o.en||o.th||o.my||'')),allergyText(line.allergy||'',language),line.note].filter(Boolean).join('\n');card.append(el('p',text))}
  if(t.fontVerified===false)card.append(el('p',kitchenText('font',language)));
  if(t.printState)card.append(el('p',kitchenText(t.printState==='printed'?'printed':t.printState==='printing'?'printing':t.printState,language)));
  const b=el('button',kitchenText(t.status==='printed'||t.printState?'reprint':'print',language));b.onclick=()=>manual(t);card.append(b);return card;
 }));
 if(!selected.length)$('tickets').append(el('p',t('empty')));
}
async function refresh(){tickets=await api('tickets');draw();$('connection').className='';connection('connected',{time:new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date())})}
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
 }catch(e){$('connection').className='offline';connection('offline',{message:e.message});if(e.status!==401)warning(e.message)}finally{busy=false}
}
async function enter(){const s=await api('session');authenticated=true;rememberSession(true);$('account').textContent=s.employee.name;$('workspace').hidden=false;$('login').hidden=true;alertCopy=null;renderAlert();await poll()}
$('login').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const input=Object.fromEntries(new FormData(e.target));await api('login',input);e.target.reset();await enter()}catch(e){warning(e.message)}finally{b.disabled=false}};
$('logout').onclick=async()=>{try{await api('logout',{});stop('loggedOut')}catch(e){stop(e.message)}};
$('waiting').onclick=()=>{tab='waiting';draw()};$('completed').onclick=()=>{tab='completed';draw()};
$('auto').onchange=()=>{try{localStorage.setItem(autoKey,String($('auto').checked));if($('auto').checked)void poll()}catch(e){$('auto').checked=false;warning('storage')}};
applyLanguage();
try{clientId=localStorage.getItem('myengga-kitchen-client');if(!/^[a-f0-9-]{36}$/i.test(clientId||'')){clientId=crypto.randomUUID();localStorage.setItem('myengga-kitchen-client',clientId)}$('auto').checked=localStorage.getItem(autoKey)==='true';await enter()}catch(e){if(e.status!==401)warning(e.message)}
// A dedicated kitchen station keeps polling in background. Other screens unchanged.
setInterval(()=>{void poll()},5000);
