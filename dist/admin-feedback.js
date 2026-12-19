(() => {
 function notify(message,error=false){
  document.querySelector('.admin-feedback-toast')?.remove();
  const box=document.createElement('div');box.className='admin-feedback-toast'+(error?' error':'');box.setAttribute('role',error?'alert':'status');
  const text=document.createElement('span');text.textContent=message;
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','알림 닫기');close.onclick=()=>box.remove();box.append(text,close);document.body.append(box);
  if(!error)setTimeout(()=>box.remove(),6000);
 }
 function confirmAction(message,{danger=false,title=danger?'삭제 전 확인':'저장 전 확인',accept=danger?'삭제':'저장'}={}){
  return new Promise(resolve=>{
   const previous=document.activeElement,d=document.createElement('dialog');d.className='admin-confirm-dialog';d.setAttribute('aria-labelledby','admin-confirm-title');d.setAttribute('aria-describedby','admin-confirm-message');
   const heading=document.createElement('h2');heading.id='admin-confirm-title';heading.textContent=title;
   const p=document.createElement('p');p.id='admin-confirm-message';p.textContent=message;
   const actions=document.createElement('div');actions.className='actions';
   const cancel=document.createElement('button');cancel.type='button';cancel.textContent='취소';
   const ok=document.createElement('button');ok.type='button';ok.className=danger?'danger':'primary';ok.textContent=accept;
   let accepted=false;cancel.onclick=()=>d.close();ok.onclick=()=>{accepted=true;d.close()};
   d.addEventListener('close',()=>{d.remove();if(previous?.isConnected)previous.focus();resolve(accepted)},{once:true});
   actions.append(cancel,ok);d.append(heading,p,actions);document.body.append(d);d.showModal();cancel.focus();
  });
 }
 async function before(path,options={}){
  if(!options.method||options.method==='GET'||options.body instanceof Uint8Array)return null;
  let b={};try{b=JSON.parse(options.body||'{}')}catch{return null}
  const settingsPath=path.replace('/api/admin/pos/','/api/pos/');if(['/api/pos/finance-settings','/api/pos/delivery-config','/api/pos/delivery-mapping','/api/pos/cashier-account'].includes(settingsPath)||settingsPath==='/api/pos/fiscal'&&b.action==='settings'){const [{cw},{ft}]=await Promise.all([import('./cashier-copy.mjs'),import('./fiscal-i18n.mjs')]);return {success:cw('saved'),formatError:code=>ft(code)===code?cw(code):ft(code)}}
  const names={'/api/admin/document':({site:'페이지·배너·사이트 설정',menu:'차림표·가격',magazine:'매거진'})[b.key],'/api/admin/mail-connection':'이메일 연결','/api/admin/gemini-connection':'Gemini 연결','/api/admin/pos/employee':'직원 정보','/api/admin/pos/floor':'층 정보','/api/admin/pos/table':'테이블 정보','/api/admin/pos/device':'기기 연결 해제','/api/admin/pos/payroll':'급여 기록','/api/admin/pos/payroll-settings':'OT 계산 기준','/api/admin/pos/attendance':'출퇴근 기록','/api/admin/pos/backups':'암호화 백업','/api/admin/pos/backups/restore':'이전 정보 복원','/api/admin/pos/connect-device':'주문 기기 연결','/api/admin/pos/pair':'기기 연결번호'};
  let name=names[path],danger=!!b.remove||path==='/api/admin/pos/device',accept=danger?'삭제':'저장';
  if(path==='/api/admin/pos/payroll'&&b.action==='record_paid')name='급여 지급 내역 기록';
  if(path==='/api/admin/reservation'){name=({confirm:'예약 확정 및 안내메일 발송',cancel:'예약 취소',retry:'예약 안내메일 재시도'})[b.action];danger=b.action==='cancel'}
  if(path==='/api/pos/order'||path==='/api/admin/pos/order'){name=({confirm:'주문 확정',correct:'메뉴·수량 수정',cancel:'전체 주문 취소',close:'처리 완료',settle:'결제한 금액의 장부 기록 및 테이블 종료'})[b.action];danger=b.action==='cancel'||b.action==='correct'}
  if(!name)return null;
  const label=b.label||b.name||(b.number?b.floor+'층 '+b.number+'번':'');
  const message=danger?`${label?label+'\n':''}${name}\n선택한 항목을 ${b.remove?'삭제':b.action==='cancel'?'취소':'변경'}하시겠습니까?\n${b.remove?'삭제한 자료는 목록에서 제외되며, 보관함에서 복원할 수 있습니다.':'처리 내역과 변경 이력은 보존됩니다.'}`:`${label?label+'\n':''}${name}\n이 내용을 저장·처리하시겠습니까?`;
  if(!options.skipConfirmation&&!await confirmAction(message,{danger,title:danger?'주의 · 삭제 및 변경 확인':'저장 및 처리 확인',accept:danger?'확인 후 진행':accept})){notify('작업을 취소했습니다.');throw Error('작업을 취소했습니다.')}
  return {success:danger?(b.remove?'삭제하여 보관함으로 이동했습니다.':'변경했습니다. 처리 이력에서 확인할 수 있습니다.'):name+' · 저장·처리했습니다.'};
 }
 window.MGAdmin={confirm:confirmAction,notify,before};
})();
