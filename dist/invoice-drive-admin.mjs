const endpoint='/api/admin/invoice-drive';
const make=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node};
export function mountInvoiceDrive(host,api){
 const panel=make('details');panel.className='card';panel.append(make('summary','Google Drive 부가세 영수증 자동 저장'));
 const status=make('p'),actions=make('div'),instructions=make('div');
 status.setAttribute('role','status');actions.className='actions';
 panel.append(status,actions,instructions);host.append(panel);
 let current,loading=false;
 function render(){
  const recent=value=>new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(value));
  const lines=[current.configured
   ?current.lastAttempt?'최근 연결 확인 '+recent(current.lastAttempt):'Apps Script 설치와 Google 권한 승인을 기다리고 있습니다.'
   :'설치 코드를 발급하고 Google Drive 권한을 한 번 승인해 주세요.'];
  if(!current.available)lines[0]='자동 저장을 사용할 수 없습니다. 연결 설정을 확인해 주세요.';
  if(current.lastSaved)lines.push('최근 PDF 저장 '+recent(current.lastSaved));
  if(current.pending)lines.push('저장 대기 '+current.pending+'건');
  if(current.state==='folder')lines.push('Drive 폴더를 열 수 없습니다. 승인한 계정의 폴더 접근 권한을 확인해 주세요.');
  if(current.state==='pending')lines.push('일부 PDF는 다음 실행에서 다시 저장합니다.');
  status.textContent=lines.join(' · ');
  launch.disabled=!current.available;
  launch.textContent=current.configured?'설치 코드 다시 발급':'설치 코드 발급';
  actions.replaceChildren(launch);
  if(current.folder){
   const folder=make('a','부가세영수증 폴더 열기');
   folder.href='https://drive.google.com/drive/folders/'+encodeURIComponent(current.folder);
   folder.target='_blank';folder.rel='noopener';
   actions.append(folder);
  }
 }
 const launch=make('button','설치 코드 발급');launch.type='button';launch.disabled=true;
 launch.onclick=async()=>{
  if(current.configured&&!await window.MGAdmin.confirm('새 설치 코드를 발급하면 현재 설치 코드가 만료됩니다. 계속할까요?'))return;
  launch.disabled=true;
  try{
   const {script}=await api(endpoint,{method:'POST',body:JSON.stringify({replace:current.configured})});
   current.configured=true;current.lastAttempt=null;render();
   const code=make('textarea');code.value=script;code.readOnly=true;code.rows=5;code.setAttribute('aria-label','자동 저장 설치 코드');
   code.style.width='100%';
   const copy=make('button','설치 코드 복사');copy.type='button';copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(script);status.textContent='설치 코드를 복사했습니다.'}
    catch{code.focus();code.select()}
   };
   const setup=make('a','Google Apps Script 열기');setup.href='https://script.google.com/home';setup.target='_blank';setup.rel='noopener';
   instructions.replaceChildren(make('p','Google Apps Script에서 새 프로젝트를 만들고 아래 코드를 붙여 넣어 저장하세요. setupInvoiceArchive를 한 번 실행하고 Google Drive 권한을 승인하면, 5분마다 신규 발행 문서를 저장합니다.'),code,copy,setup);
  }catch(error){status.textContent=error.message}
  finally{launch.disabled=!current?.available}
 };
 panel.addEventListener('toggle',async()=>{
  if(!panel.open||loading)return;
  loading=true;status.textContent='자동 저장 상태를 확인하고 있습니다.';
  try{current=await api(endpoint);render()}
  catch(error){status.textContent=error.message}
  finally{loading=false}
 });
 return panel;
}
