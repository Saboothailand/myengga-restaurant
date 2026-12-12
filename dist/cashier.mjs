import {openDelivery} from './delivery-admin.mjs';
import {mountSales} from './sales-admin.mjs';
import {mountOrderBoard} from './pos-admin.mjs?v=20261212-table-slip';
import {mountGuestTables,mountKitchen} from './table-service.mjs?v=20261212-table-slip';
const status=document.querySelector('#desk-status'),host=document.querySelector('#desk-board'),form=document.querySelector('#desk-login'),logout=document.querySelector('#desk-logout');
async function api(path,options={}){const action=await window.MGAdmin?.before(path,options);const r=await fetch(path,{...options,headers:{'X-Myengga-Device':window.__MG_DEVICE?.id||'','Content-Type':'application/json',...options.headers}}).catch(error=>{if(action)window.MGAdmin?.notify('서버에 연결하지 못했습니다. 다시 시도해 주세요.',true);throw error}),d=await r.json();if(!r.ok){if(r.status===401){form.hidden=false;logout.hidden=true;host.replaceChildren()}if(action)window.MGAdmin?.notify(d.error||'요청을 처리하지 못했습니다.',true);throw Error(d.error||'요청을 처리하지 못했습니다.')}if(action){status.textContent=action.success;window.MGAdmin?.notify(action.success)}return d}
const views={
 orders:{title:'주문 · Orders',mount:mountOrderBoard},
 sales:{title:'정산 · Sales',mount:mountSales},
 service:{title:'Table QR sessions',mount:mountGuestTables},
 kitchen:{title:'Kitchen orders',mount:mountKitchen},
};
let view=location.hash==='#delivery'?'delivery':'orders';views.delivery={title:'배달 주문',mount:async options=>{const {context}=await import('./pos-admin.mjs');await openDelivery(context(options))}};const deliveryTab=document.createElement('button');deliveryTab.type='button';deliveryTab.textContent='배달 주문';deliveryTab.dataset.deskView='delivery';document.querySelector('[data-desk-view]')?.parentElement.append(deliveryTab);
async function board(){
 const current=view,{title,mount}=views[current];
 form.hidden=true;logout.hidden=false;status.textContent='';
 document.querySelector('#desk-title').textContent=title;
 document.querySelectorAll('[data-desk-view]').forEach(b=>b.classList.toggle('active',b.dataset.deskView===current));
 await mount({host,api,status,isCurrent:()=>view===current});
}
form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;try{await api('/api/pos/login',{method:'POST',body:JSON.stringify({...Object.fromEntries(new FormData(form)),desk:true})});form.reset();await board()}catch(err){status.textContent=err.message}finally{b.disabled=false}};
logout.onclick=async()=>{await api('/api/pos/logout',{method:'POST',body:'{}'});host.replaceChildren();form.hidden=false;logout.hidden=true};
try{await api('/api/pos/orders');await board()}catch{}

document.querySelectorAll('[data-desk-view]').forEach(b=>b.onclick=async()=>{view=b.dataset.deskView;if(form.hidden)await board()});
