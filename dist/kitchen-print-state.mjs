// Pure, immutable claim state machine. The server supplies time and authenticated owner.
const fail=message=>{const e=new Error(message);e.status=409;throw e};
export function kitchenDelta(sent,next){
 const a=new Map(sent.map(l=>[l.id,l])),b=new Map(next.map(l=>[l.id,l]));
 return [...new Set([...a.keys(),...b.keys()])].flatMap(id=>{const quantity=(b.get(id)?.quantity||0)-(a.get(id)?.quantity||0);if(quantity)return [{...(b.get(id)||a.get(id)),quantity}];const old=a.get(id),next=b.get(id);return old&&next&&JSON.stringify([old.note,old.allergy,old.requestOptions])!==JSON.stringify([next.note,next.allergy,next.requestOptions])?[{...next,quantity:0,requestOnly:true}]:[]});
}
export function applyBrowserPrintAction(input,{action,jobId,clientId,result,fontVerified,reprint=false,owner,at}){
 const ticket=structuredClone(input);
 if(!/^[a-f0-9-]{36}$/i.test(jobId||'')||!/^[a-f0-9-]{36}$/i.test(clientId||''))fail('인쇄 요청 번호를 확인해 주세요.');
 if(action==='browser-claim'){
  if(ticket.printState==='printing'||ticket.printState==='queued')fail('다른 인쇄 장치가 처리 중입니다.');
  if(!reprint&&(ticket.status==='printed'||['failed','unknown'].includes(ticket.printState)))fail('이전 결과를 확인하고 재인쇄를 선택하세요.');
  if(!['queued','received','printed'].includes(ticket.status))fail('인쇄할 수 없는 티켓입니다.');
  if(reprint)ticket.reprintCount=(ticket.reprintCount||0)+1;
  ticket.status=ticket.status==='printed'?'printed':'received';
  ticket.printState='printing';ticket.printJobId=jobId;ticket.printClientId=clientId;ticket.printOwner=owner;ticket.printStartedAt=at;
  ticket.printAttempts=[...(ticket.printAttempts||[]),{jobId,clientId,owner,at,reprint}];
 }else if(action==='browser-release'){
  if(ticket.printState!=='printing'||ticket.printJobId!==jobId||!Number.isFinite(Date.parse(ticket.printStartedAt))||Date.parse(at)-Date.parse(ticket.printStartedAt)<120000)fail('2분 후 프린터를 확인한 다음 해제하세요.');
  ticket.printState='unknown';ticket.printFinishedAt=at;
 }else if(action==='browser-result'){
  if(!['printed','failed','unknown'].includes(result))fail('인쇄 결과를 확인해 주세요.');
  if(ticket.printJobId!==jobId||ticket.printClientId!==clientId||ticket.printOwner!==owner)fail('이 PC의 인쇄 작업이 아닙니다.');
  if(ticket.printState===result)return ticket; // A lost acknowledgement may be retried safely.
  if(ticket.printState!=='printing')fail('이미 처리된 작업입니다.');
  ticket.printState=result;ticket.printFinishedAt=at;ticket.fontVerified=fontVerified===true;
  if(result==='printed'){ticket.status='printed';ticket.printedAt=at;ticket.printRequestState='requested';}
 }else fail('허용되지 않은 인쇄 작업입니다.');
 return ticket;
}
