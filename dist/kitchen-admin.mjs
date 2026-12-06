// Admin-only account/settings UI. Server always verifies the site admin session.
export async function mountKitchenSettings({host,api,status,isCurrent=()=>true}){
 const box=document.createElement('section');box.className='card';host.prepend(box);
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const field=(form,label,value='',type='text')=>{const l=node('label',label),i=node('input');i.type=type;if(type==='checkbox')i.checked=value;else i.value=value;l.append(i);form.append(l);return i};
 const post=(url,data)=>api(url,{method:'POST',body:JSON.stringify(data)});
 const ask=message=>window.MGAdmin?.confirm?window.MGAdmin.confirm(message,{title:'주방 설정',accept:'저장'}):confirm(message);
 async function draw(){
  const [settings,accounts]=await Promise.all([api('/api/admin/kitchen/settings'),api('/api/admin/kitchen/accounts')]);if(!isCurrent()||!box.isConnected)return;
  box.replaceChildren(node('h2','주방 인쇄 설정 · Kitchen printing'));
  const link=node('a','주방 전용 화면 열기 →');link.href='/kitchen';link.target='_blank';link.rel='noopener';box.append(link);
  const form=node('form'),label=node('label','티켓 생성 시점'),select=node('select');
  for(const [v,t]of [['confirm','캐시어 확정 시 (기본)'],['submit','주문 즉시 인쇄']]){const o=node('option',t);o.value=v;select.append(o)}select.value=settings.kitchen_ticket_trigger;label.append(select);form.append(label);
  const save=node('button','인쇄 시점 저장');form.append(save);form.onsubmit=async e=>{e.preventDefault();if(!await ask('주방 티켓 생성 시점을 변경할까요?'))return;save.disabled=true;try{await post('/api/admin/kitchen/settings',{revision:settings.revision,kitchen_ticket_trigger:select.value});status.textContent='주방 설정을 저장했습니다.';await draw()}catch(e){status.textContent=e.message}finally{save.disabled=false}};box.append(form,node('h3','주방 전용 계정 · 30일 로그인'));
  for(const account of [...accounts,null]){
   const f=node('form');f.className='card';f.append(node('h4',account?'계정 '+account.code:'새 주방 계정'));
   const code=field(f,'아이디',account?.code||''),name=field(f,'표시 이름',account?.name||''),password=field(f,'새 비밀번호 (변경할 때만 입력)','','password'),active=field(f,'사용',account?.active??true,'checkbox');
   code.required=name.required=true;code.maxLength=30;name.maxLength=100;password.autocomplete='new-password';password.minLength=6;
   const submit=node('button','계정 저장');f.append(submit);
   const payload=()=>({id:account?.id,revision:account?.revision,code:code.value,name:name.value,password:password.value,active:active.checked});
   const run=async data=>{submit.disabled=true;try{await post('/api/admin/kitchen/account',data);password.value='';status.textContent='주방 계정을 저장했습니다.';await draw()}catch(e){status.textContent=e.message}finally{submit.disabled=false}};
   f.onsubmit=async e=>{e.preventDefault();if(await ask('주방 전용 계정을 저장할까요? 비밀번호 변경·중지 시 기존 세션이 폐기됩니다.'))await run(payload())};
   if(account){const revoke=node('button','모든 PC 강제 로그아웃');revoke.type='button';revoke.onclick=async()=>{if(await ask('이 주방 계정의 모든 PC 세션을 폐기할까요?'))await run({...payload(),password:'',revoke:true})};f.append(revoke)}
   box.append(f);
  }
 }
 try{await draw()}catch(e){status.textContent=e.message}
}
