import {mountFiscalBoard} from './fiscal-board.mjs?v=20261228-invoice-filter-alignment';
import {cw} from './cashier-copy.mjs';
import {openDelivery} from './delivery-admin.mjs';
import {mountSales} from './sales-admin.mjs';
import {mountOrderBoard} from './pos-admin.mjs?v=20261224-paper-form';
import {mountGuestTables,mountKitchen} from './table-service.mjs?v=20261212-table-slip';
const status=document.querySelector('#desk-status'),host=document.querySelector('#desk-board'),form=document.querySelector('#desk-login'),logout=document.querySelector('#desk-logout');
let identity;const authPanel=document.querySelector('#cashier-auth'),badge=document.querySelector('#cashier-badge-entry'),secret=document.querySelector('#cashier-single-secret');
const clearCredentials=()=>{badge.value='';secret.value=''};clearCredentials();window.addEventListener('pageshow',clearCredentials);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')clearCredentials()});
async function api(path,options={}){const action=await window.MGAdmin?.before(path,options);const r=await fetch(path,{...options,headers:{'X-Myengga-Device':window.__MG_DEVICE?.id||'','Content-Type':'application/json',...options.headers}}).catch(error=>{if(action)window.MGAdmin?.notify('서버에 연결하지 못했습니다. 다시 시도해 주세요.',true);throw error}),d=await r.json();if(!r.ok){if(r.status===401){form.hidden=false;authPanel.hidden=false;clearCredentials();logout.hidden=true;host.replaceChildren();document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(path!=='/api/pos/cashier-session')queueMicrotask(()=>start().catch(()=>{}))}const message=path.replace('/api/admin/pos/','/api/pos/').split('?')[0]==='/api/pos/fiscal'?(await import('./fiscal-i18n.mjs')).fiscalErrorMessage(d.error,d):action?.formatError?.(d.error)||cw(d.error||'요청을 처리하지 못했습니다.');if(action)window.MGAdmin?.notify(message,true);const error=Error(message);error.code=d.error;error.invoiceNumber=d.invoiceNumber;error.refunded=d.refunded;throw error}if(action){status.textContent=action.success;window.MGAdmin?.notify(action.success)}return d}
const views={
 documents:{title:'인보이스 · 부가세 영수증',mount:mountFiscalBoard},
 orders:{title:'주문 · Orders',mount:mountOrderBoard},
 sales:{title:'정산 · Sales',mount:mountSales},
 service:{title:'Table QR sessions',mount:mountGuestTables},
 kitchen:{title:'Kitchen orders',mount:mountKitchen},
};
let view=location.hash==='#documents'?'documents':location.hash==='#delivery'?'delivery':'orders';views.delivery={title:'배달 주문',mount:async options=>{const {context}=await import('./pos-admin.mjs');await openDelivery(context(options))}};const deliveryTab=document.createElement('button');deliveryTab.type='button';deliveryTab.textContent='배달 주문';deliveryTab.dataset.deskView='delivery';document.querySelector('[data-desk-view]')?.parentElement.append(deliveryTab);
const documentsTab=document.createElement('button');documentsTab.type='button';documentsTab.textContent='인보이스 · 부가세 영수증';documentsTab.dataset.deskView='documents';documentsTab.setAttribute('data-admin-content','');documentsTab.setAttribute('data-admin-ko','인보이스 · 부가세 영수증');documentsTab.setAttribute('data-admin-en','Invoices & Tax Receipts');documentsTab.setAttribute('data-admin-th','ใบกำกับภาษี · ใบเสร็จ');document.querySelector('[data-desk-view]')?.parentElement.append(documentsTab);
async function board(){
 const current=view,{title,mount}=views[current];
 form.hidden=true;authPanel.hidden=true;logout.hidden=false;logout.textContent=cw(identity?.admin?'adminBack':'logout');status.textContent='';clearCredentials();document.querySelectorAll('a[href^="/admin"],a[href="/order"]').forEach(a=>a.hidden=!identity?.admin);
 document.querySelector('#desk-title').textContent=title;
 document.querySelectorAll('[data-desk-view]').forEach(b=>b.classList.toggle('active',b.dataset.deskView===current));
 await mount({host,api,status,isCurrent:()=>view===current});
}
async function start(){clearCredentials();const state=await api('/api/pos/cashier-session');identity=state.who;if(state.authenticated){await board();return}host.replaceChildren();authPanel.hidden=false;form.hidden=!state.hasAccounts;logout.hidden=true;const hint=document.querySelector('#cashier-admin-hint'),link=document.querySelector('#cashier-admin-link');hint.hidden=state.hasAccounts;hint.textContent=cw('adminOnly');link.hidden=false;link.textContent=cw('adminLink');document.querySelector('#cashier-id-label').textContent=cw('username');document.querySelector('#cashier-secret-label').textContent=cw('password');document.querySelector('#cashier-signin').textContent=cw('login');clearCredentials()}
form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;try{await api('/api/pos/login',{method:'POST',body:JSON.stringify({username:badge.value,password:secret.value,desk:true})});await start()}catch(err){status.textContent=err.message}finally{clearCredentials();b.disabled=false}};
logout.onclick=async()=>{if(identity?.admin){location.href='/admin';return}await api('/api/pos/cashier-logout',{method:'POST',body:'{}'});host.replaceChildren();identity=null;await start()};
try{await start()}catch(e){status.textContent=e.message}

document.querySelectorAll('[data-desk-view]').forEach(b=>b.onclick=async()=>{view=b.dataset.deskView;if(identity)await board()});

document.addEventListener('adminlanguagechange',()=>{clearCredentials();document.querySelector('#cashier-id-label').textContent=cw('username');document.querySelector('#cashier-secret-label').textContent=cw('password');document.querySelector('#cashier-signin').textContent=cw('login');document.querySelector('#cashier-admin-hint').textContent=cw('adminOnly');document.querySelector('#cashier-admin-link').textContent=cw('adminLink');logout.textContent=cw(identity?.admin?'adminBack':'logout')});
