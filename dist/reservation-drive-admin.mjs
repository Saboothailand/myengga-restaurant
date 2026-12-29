const endpoint='/api/admin/reservation-drive';
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
const button=(text,fn)=>{const el=make('button',text);el.type='button';el.onclick=fn;return el};

export async function mountReservationDrive(host,api){
 const panel=make('details',null,'booking-confirmation-panel');
 panel.dataset.reservationDrive='';
 panel.append(make('summary','Google Drive 자동 저장'));
 const status=make('p'),calendar=make('p',null,'booking-calendar-sync-status'),instructions=make('div');
 status.setAttribute('role','status');
 panel.append(status,instructions);
 host.append(panel,calendar);
 let settings;
 try{settings=await api(endpoint)}catch(error){status.textContent=error.message;return}
 if(!panel.isConnected)return;
 if(!settings.available){status.textContent='예약관리 Drive 폴더 연결이 필요합니다.';return}
 const folder=make('a','예약관리 폴더 열기');
 folder.href='https://drive.google.com/drive/folders/'+settings.folder;
 folder.target='_blank';folder.rel='noopener noreferrer';
 const appsScript=make('a','Google Apps Script 열기');
 appsScript.href='https://script.google.com/home/';appsScript.target='_blank';appsScript.rel='noopener noreferrer';
 const actions=make('div',null,'actions');
 function renderStatus(){
  if(settings.lastSaved){
   status.replaceChildren(document.createTextNode('최근 자동 저장 '));
   const when=make('time',new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(settings.lastSaved)));
   when.dataset.adminData='';
   status.append(when);
  }else status.textContent=settings.configured?'설치 코드를 발급했습니다. 첫 자동 저장을 기다리는 중입니다.':'Google Apps Script를 처음 한 번 연결하세요.';
  const sync=settings.calendar;
  if(settings.calendarAvailable===false){
   calendar.textContent='Google 캘린더 예약 전송 중지';
   return;
  }
  calendar.replaceChildren(make('strong','Google 캘린더 최근 반영'),document.createTextNode(' '));
  if(sync?.lastSynced){
   const when=make('time',new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(sync.lastSynced)));
   when.dataset.adminData='';calendar.append(when);
  }else calendar.append(make('span',settings.calendarEnabled?'첫 캘린더 반영 대기 중':'새 설치 코드를 발급하고 캘린더 권한을 승인하세요.'));
  if(sync?.lastError){
   calendar.append(make('br'),make('span',({source:'예약 정보를 불러오지 못했습니다.',calendar:'명가 예약 캘린더에 접근할 수 없습니다. Google 권한을 확인해 주세요.',write:'캘린더 일정에 변경을 반영하지 못했습니다.'})[sync.lastError]));
  }
 }
 const activate=button(settings.configured?'설치 코드 다시 발급':'설치 코드 발급',async()=>{
  if(settings.configured&&!await window.MGAdmin.confirm('새 코드를 발급하면 기존 자동 저장 연결이 끊깁니다. 다시 발급할까요?'))return;
  activate.disabled=true;
  try{
   const result=await api(endpoint,{method:'POST',body:JSON.stringify({replace:settings.configured})});
   settings.configured=true;settings.calendarEnabled=settings.calendarAvailable!==false;
   activate.textContent='설치 코드 다시 발급';
   renderStatus();
   const script=result.script;
   const code=make('textarea');
   code.setAttribute('aria-label','설치 코드');
   code.setAttribute('translate','no');
   code.dataset.adminData='';
   code.readOnly=true;
   code.spellcheck=false;
   code.wrap='off';
   code.rows=8;
   code.style.cssText='display:block;width:100%;max-width:100%;box-sizing:border-box;font-family:monospace';
   code.value=script;
   const feedback=make('p');
   feedback.setAttribute('role','status');
   const selectCode=()=>{
    code.focus();
    code.select();
    feedback.textContent='코드 전체를 선택했습니다. Ctrl+C 또는 ⌘C로 복사하세요.';
   };
   const copy=button('설치 코드 복사',async()=>{
    try{await navigator.clipboard.writeText(script);feedback.textContent='설치 코드를 복사했습니다.'}
    catch{selectCode()}
   });
   const download=button('설치 파일 다운로드',()=>{
    const url=URL.createObjectURL(new Blob([script],{type:'text/plain;charset=utf-8'}));
    const link=make('a');link.href=url;link.download='myeongga-reservation-drive.gs';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
   });
   const codeActions=make('div',null,'actions');
   codeActions.append(copy,button('코드 전체 선택',selectCode),download);
   const permissions=settings.calendarEnabled?'Google Drive와 캘린더':'Google Drive';
   instructions.replaceChildren(make('p','아래 코드를 Google Apps Script의 Code.gs 전체에 붙여넣고 저장하세요. setupReservationArchive를 실행한 뒤 '+permissions+' 권한을 허용하세요.'),code,codeActions,feedback);
  }catch(error){status.textContent=error.message}
  finally{activate.disabled=false}
 });
 renderStatus();
 panel.addEventListener('toggle',async()=>{
  if(!panel.open||activate.disabled)return;
  try{const current=await api(endpoint);if(panel.isConnected){settings=current;activate.textContent=settings.configured?'설치 코드 다시 발급':'설치 코드 발급';renderStatus()}}
  catch(error){if(panel.isConnected)status.textContent=error.message}
 });
 actions.append(folder,appsScript,activate);
 panel.append(actions);
 if(settings.calendarAvailable!==false)panel.append(make('p','캘린더는 명가 예약에만 반영됩니다. 예약 변경은 명가 관리자에서 해 주세요.','muted'));
 panel.append(make('p','설치 후 Google Drive에 예약 방문일의 연도와 월을 기준으로 확정 PDF가 저장됩니다. 약 5분 간격으로 처리합니다.','muted'));
}
