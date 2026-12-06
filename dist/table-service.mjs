import {buildKitchenTicketHtml} from './kitchen-ticket.mjs';
import {printHtml80mm} from './print-80mm.mjs';
import {btn,context,el,modal,table} from './pos-admin.mjs?v=table-service-3';
import {formatBangkokTime} from './pos-time.mjs';

function printView(title,content){
 const doc=document.implementation.createHTMLDocument(title);
 const css=doc.createElement('style');
 css.textContent='@page{margin:12mm}body{text-align:center}'
  +'body{font:15px/1.5 system-ui;margin:0 auto;color:#111}img{max-width:100%;width:70mm}h1{font-size:20px;margin:0}ul{padding-left:18px}li{margin-bottom:6px}';
 doc.head.append(css);
 doc.body.append(content);
 const frame=el('iframe');
 frame.title=title;
 frame.className='service-print-frame';
 frame.addEventListener('load',()=>{
  const destination=frame.contentWindow;
  destination.addEventListener('afterprint',()=>frame.remove(),{once:true});
  destination.focus();
  destination.print();
 },{once:true});
 frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
 document.body.append(frame);
}

export async function mountGuestTables(options){
 const c=context(options);
 async function showQR(item,action){
  const session=await c.post('/api/pos/guest-sessions',{tableId:item.id,action});
  const title='Floor '+item.floor+' · Table '+item.number;
  const {h}=modal(title);
  const image=el('img',undefined,'table-service-qr');
  image.alt='Order QR code for '+title;
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(session.svg);
  const link=el('a','Open guest menu');
  link.href=session.url;
  link.target='_blank';
  link.rel='noopener';
  const expires=el('p','Expires '+formatBangkokTime(session.expires));
  h.append(image,expires,link,btn('Print QR code',()=>{
   const body=el('section');
   body.append(el('h1',title),image.cloneNode(),expires.cloneNode(true));
   printView(title,body);
  },'primary'));
  await draw();
 }
 async function draw(){
  const state=await c.api('/api/pos/guest-sessions');
  if(!c.active())return;
  const rows=state.tables.sort((a,b)=>a.floor-b.floor||a.number.localeCompare(b.number,undefined,{numeric:true})).map(item=>{
   const actions=el('div',undefined,'actions');
   actions.append(btn(item.session?'Show QR code':'Open QR session',c.run(()=>showQR(item,item.session?'show':'open')),'primary'));
   if(item.session)actions.append(btn('Close QR session',c.run(async()=>{
    if(!await window.MGAdmin.confirm('Stop taking guest orders for this table?',{title:'Close QR session',accept:'Close session'}))return;
    await c.post('/api/pos/guest-sessions',{tableId:item.id,action:'close'});
    await draw();
   })));
   return [item.floor,item.number,item.session?'Open until '+formatBangkokTime(item.session.expires):'Closed',actions];
  });
  c.box.replaceChildren(table(['Floor','Table','Guest ordering','Actions'],rows));
  if(!rows.length)c.box.append(el('p','No active tables.'));
 }
 await c.run(draw)();
}

function ticketContent(ticket){
 const body=el('div');
 body.append(el('h3',ticket.kind+' · '+ticket.number),el('p','Floor '+ticket.table.floor+' · Table '+ticket.table.number),el('p',ticket.orderedAt?'Order time (Bangkok): '+ticket.orderedAt:formatBangkokTime(ticket.at)));
 const lines=el('ul');
 for(const line of ticket.lines){
  const description=[line.name?.th||line.name?.ko||line.name?.en,line.variant].filter(Boolean).join(' · ');
  const note=[...(line.requestOptions||[]).map(option=>option.th||option.ko),line.note].filter(Boolean);
  const item=el('li',(line.quantity<0?'−':'+')+Math.abs(line.quantity)+' × '+description);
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
    const card=el('article',undefined,'card');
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
