import {tx} from './tenth-copy.mjs';import {opsLanguage} from './operations-i18n.mjs';
import {hasAllergy,allergyEntries,allergyText} from './request-buttons.mjs';
import {buildKitchenTicketHtml} from './kitchen-ticket.mjs';
import {printHtml80mm} from './print-80mm.mjs';
import {btn,context,el} from './pos-admin.mjs?v=20261212-table-slip';
import {formatBangkokTime} from './pos-time.mjs';

export {mountGuestTables} from './table-sessions.mjs';

function ticketContent(ticket){
 const language=opsLanguage(),body=el('div');if(hasAllergy(ticket))body.append(el('p','⚠ '+allergyEntries(ticket,language).join(' / '),'allergy-banner'));if(ticket.orderNote)body.append(el('p',ticket.orderNote));
 body.append(el('h3',(({Order:tx('order',language),Correction:({ko:'정정',en:'Correction',th:'แก้ไข'})[language],Cancellation:({ko:'취소',en:'Cancellation',th:'ยกเลิก'})[language],'Additional order':({ko:'추가 주문',en:'Additional order',th:'ออเดอร์เพิ่ม'})[language]})[ticket.kind]||ticket.kind)+' · '+ticket.number),el('p',ticket.delivery?ticket.channel.name+' · '+tx('orderNumber',language)+' '+ticket.delivery.platformOrderId:tx('floor',language)+' '+ticket.table.floor+' · '+tx('table',language)+' '+ticket.table.number),el('p',ticket.orderedAt?tx('orderTime',language)+': '+ticket.orderedAt:formatBangkokTime(ticket.at)));
 const lines=el('ul');
 for(const line of ticket.lines){
  const description=[line.name?.[language]||line.name?.ko||line.name?.en,line.variant].filter(Boolean).join(' · ');
  const note=[...(line.requestOptions||[]).map(option=>option[language]||option.ko),allergyText(line.allergy||'',language),line.note].filter(Boolean);
  const item=el('li',(line.allergy?'⚠ ':'')+(line.quantity<0?'−':ticket.kind==='Additional order'?'+':'')+Math.abs(line.quantity)+' × '+description);
  if(note.length)item.append(el('div',note.join(' · ')));
  lines.append(item);
 }
 body.append(lines);
 return body;
}

export async function mountKitchen(options){
 const c=context(options);
 const columns=el('div',undefined,'kitchen-columns');
 const waiting=el('section'),completed=el('section');
 const pendingList=el('div'),printedList=el('div');
 waiting.append(el('h2','To receive or print'),pendingList);
 completed.append(el('h2','Printed tickets'),printedList);
 columns.append(waiting,completed);
 c.box.append(columns);
 let drawing=false,signature='';
 async function draw(){
  if(drawing||!c.active())return;
  drawing=true;
  try{
   const tickets=await c.api('/api/pos/kitchen');
   if(!c.active())return;
   const now=Date.now();
   const canRelease=ticket=>ticket.printState==='queued'||(ticket.printState==='printing'&&now-Date.parse(ticket.printStartedAt)>=120000);
   const nextSignature=JSON.stringify(tickets.map(ticket=>[ticket,canRelease(ticket)]));
   if(nextSignature===signature)return;
   signature=nextSignature;
   const pending=[],printed=[];
   for(const ticket of tickets){
    const card=el('article',undefined,'card'+(hasAllergy(ticket)?' allergy-order':''));
    card.append(ticketContent(ticket));
    const actions=el('div',undefined,'actions');
    const update=action=>c.run(async()=>{
     await c.post('/api/pos/kitchen',{orderId:ticket.orderId,ticketId:ticket.id,action});
     await draw();
    });
    if(ticket.receivedAt)card.append(el('p','Received '+formatBangkokTime(ticket.receivedAt)+' · '+ticket.receivedBy));
    const legacyQueue=ticket.status==='queued'&&ticket.printState==='queued';
    if(['queued','printing'].includes(ticket.printState)&&ticket.status==='received'){
      card.append(el('p',ticket.printState==='queued'?'Queued for M31 Print':'M31 Print is processing this ticket.'));
      if(canRelease(ticket))actions.append(btn('Release to manual printing',c.run(async()=>{
       const message=ticket.printState==='printing'?'Check the printer before releasing this job. It may already have printed.':'Remove this ticket from the automatic print queue?';
       if(!await window.MGAdmin.confirm(message,{title:'Release to manual printing',accept:'Release ticket'}))return;
       await update('release-print')();
      })));
    }else{
     if(ticket.printState==='failed'||ticket.printState==='unknown')card.append(el('p','Check the printer. Automatic printing was not confirmed.'));
     actions.append(btn(ticket.status==='printed'?'Reprint':'Print ticket',c.run(async()=>{
      if(ticket.status!=='printed'&&ticket.printBridge&&(!ticket.printState||legacyQueue)){
       await update('queue-print')();
       return;
      }
      if(ticket.status==='queued'){
       await c.post('/api/pos/kitchen',{orderId:ticket.orderId,ticketId:ticket.id,action:'receive'});
       await draw();
      }
      if(ticket.status==='printed'){const result=await c.post('/api/pos/kitchen',{orderId:ticket.orderId,ticketId:ticket.id,action:'reprint'});ticket.reprintCount=result.reprintCount}
      const result=await printHtml80mm(buildKitchenTicketHtml(ticket,{printedAt:new Date().toISOString()}),{onWarning:message=>c.status.textContent=message});if(!result.fontVerified)c.status.textContent='폰트 미확인: 실제 출력 내용을 확인하세요.';
     }),'primary'));
     if(ticket.status==='received')actions.append(btn('Mark as printed',update('print')));
     else if(ticket.printedAt)card.append(el('p','Printed '+formatBangkokTime(ticket.printedAt)+' · '+ticket.printedBy));
    }
    card.append(actions);
    (ticket.status==='printed'?printed:pending).push(card);
   }
   pendingList.replaceChildren(...(pending.length?pending:[el('p','No tickets waiting.')]));
   printedList.replaceChildren(...(printed.length?printed.reverse():[el('p','No tickets printed in this period.')]));
  }finally{drawing=false}
 }
 const refresh=c.run(draw);
 await refresh();
 const timer=setInterval(()=>{
  if(!c.active()){clearInterval(timer);return;}
  if(document.visibilityState==='visible'&&!document.querySelector('dialog[open]'))void refresh();
 },5000);
}
