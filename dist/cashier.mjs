import {mountOrderBoard} from './pos-admin.mjs';
const status=document.querySelector('#desk-status'),host=document.querySelector('#desk-board'),form=document.querySelector('#desk-login'),logout=document.querySelector('#desk-logout');
async function api(path,options={}){const r=await fetch(path,{...options,headers:{'Content-Type':'application/json',...options.headers}}),d=await r.json();if(!r.ok){if(r.status===401){form.hidden=false;logout.hidden=true;host.replaceChildren()}throw Error(d.error||'요청을 처리하지 못했습니다.')}return d}
async function board(){form.hidden=true;logout.hidden=false;status.textContent='';await mountOrderBoard({host,api,status})}
form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;try{await api('/api/pos/login',{method:'POST',body:JSON.stringify({...Object.fromEntries(new FormData(form)),desk:true})});form.reset();await board()}catch(err){status.textContent=err.message}finally{b.disabled=false}};
logout.onclick=async()=>{await api('/api/pos/logout',{method:'POST',body:'{}'});host.replaceChildren();form.hidden=false;logout.hidden=true};
try{await api('/api/pos/orders');await board()}catch{}
