const endpoint='/api/admin/reservation-drive';
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
const button=(text,fn)=>{const el=make('button',text);el.type='button';el.onclick=fn;return el};

export async function mountReservationDrive(host,api){
 const panel=make('details',null,'booking-confirmation-panel');
 panel.dataset.reservationDrive='';
 panel.append(make('summary','Google Drive 자동 저장'));
 const status=make('p'),instructions=make('div');
 status.setAttribute('role','status');
 panel.append(status,instructions);
 host.append(panel);
 let settings;
 try{settings=await api(endpoint)}catch(error){status.textContent=error.message;return}
 if(!panel.isConnected)return;
 if(!settings.available){status.textContent='예약관리 Drive 폴더 연결이 필요합니다.';return}
 const folder=make('a','예약관리 폴더 열기');
 folder.href='https://drive.google.com/drive/folders/'+settings.folder;
 folder.target='_blank';folder.rel='noopener noreferrer';
 const actions=make('div',null,'actions');
 function renderStatus(){
  if(settings.lastSaved){
   status.replaceChildren(document.createTextNode('최근 자동 저장 '));
   const when=make('time',new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(settings.lastSaved)));
   when.dataset.adminData='';
   status.append(when);
  }else status.textContent=settings.configured?'설치 코드를 발급했습니다. 첫 자동 저장을 기다리는 중입니다.':'Google Apps Script를 처음 한 번 연결하세요.';
 }
 const activate=button(settings.configured?'설치 코드 다시 발급':'설치 코드 발급',async()=>{
  if(settings.configured&&!await window.MGAdmin.confirm('새 코드를 발급하면 기존 자동 저장 연결이 끊깁니다. 다시 발급할까요?'))return;
  activate.disabled=true;
  try{
   const result=await api(endpoint,{method:'POST',body:JSON.stringify({replace:settings.configured})});
   settings.configured=true;
   activate.textContent='설치 코드 다시 발급';
   renderStatus();
   const script=result.script;
   const copy=button('설치 코드 복사',async()=>{
    try{await navigator.clipboard.writeText(script);status.textContent='설치 코드를 복사했습니다.'}
    catch{status.textContent='복사할 수 없습니다. 설치 파일을 내려받으세요.'}
   });
   const download=button('설치 파일 다운로드',()=>{
    const url=URL.createObjectURL(new Blob([script],{type:'text/plain;charset=utf-8'}));
    const link=make('a');link.href=url;link.download='myeongga-reservation-drive.gs';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
   });
   const appsScript=make('a','Google Apps Script 열기');
   appsScript.href='https://script.google.com/create';appsScript.target='_blank';appsScript.rel='noopener noreferrer';
   instructions.replaceChildren(make('p','Google Apps Script에서 기존 내용을 설치 코드로 바꾸고 저장하세요. setupReservationArchive를 선택해 처음 한 번 실행하고 Google 권한을 승인하세요.'),copy,download,appsScript);
  }catch(error){status.textContent=error.message}
  finally{activate.disabled=false}
 });
 renderStatus();
 actions.append(folder,activate);
 panel.append(actions);
 panel.append(make('p','설치 후 Google Drive에 예약 방문일의 연도와 월을 기준으로 확정 PDF가 저장됩니다. 약 5분 간격으로 처리합니다.','muted'));
}
