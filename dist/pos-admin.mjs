import {protectApproval,approvalPayload} from './approval-security.mjs';
import {requestEditor,wholeRequestValue} from './request-controls.mjs';
import {hasAllergy,allergyEntries} from './request-buttons.mjs';
import {opsLanguage} from './operations-i18n.mjs';
import {deliveryButton} from './delivery-admin.mjs';
import {layoutText} from './table-layout.mjs?v=20261204';
import {downloadCSV} from './admin-export.mjs';
import {formatBangkokTime} from './pos-time.mjs';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const money=n=>new Intl.NumberFormat('th-TH',{minimumFractionDigits:2,maximumFractionDigits:2}).format((n||0)/100)+' ฿';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
const labels={pending:'확정 대기',confirmed:'확정',closed:'종료',cancelled:'취소',staff:'일반 직원',cashier:'캐시어',manager:'매니저'};
function field(label,value='',type='text'){const l=el('label',label),i=el('input');i.type=type;i.value=value??'';l.append(i);return {node:l,input:i}}
function select(label,options,value){const l=el('label',label),i=el('select');for(const [v,t]of options){const o=el('option',t);o.value=v;i.append(o)}i.value=String(value);l.append(i);return {node:l,input:i}}
const value=f=>f.input.value;
function btn(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}finally{b.disabled=false}};return b}
function table(headers,rows){const wrap=el('div',undefined,'table-wrap'),t=el('table'),head=el('tr');headers.forEach(h=>head.append(el('th',h)));t.append(head);for(const row of rows){const tr=el('tr');for(const c of row){const td=el('td');td.append(c instanceof Node?c:document.createTextNode(String(c??'')));tr.append(td)}t.append(tr)}wrap.append(t);return wrap}
function context({host,api,status,isCurrent=()=>true}){
 const clearError=()=>{status.textContent='';document.querySelectorAll('dialog[open] [data-pos-error]').forEach(n=>n.remove())};
 const post=async(url,data)=>{clearError();return api(url,{method:'POST',body:JSON.stringify(data)})};
 const error=e=>{status.textContent=e.message;const d=document.querySelector('dialog[open]');if(d){let m=d.querySelector('[data-pos-error]');if(!m){m=el('p');m.setAttribute('role','alert');m.setAttribute('data-pos-error','');d.prepend(m)}m.textContent=e.message}},run=fn=>async()=>{clearError();try{await fn()}catch(e){error(e)}},box=el('section',undefined,'pos-admin');host.replaceChildren(box);return {box,post,error,run,clearError,api,status,active:()=>isCurrent()&&box.isConnected}
}
function modal(title){const d=el('dialog',undefined,'pos-dialog'),h=el('div');h.append(el('h2',title));d.append(h);document.body.append(d);d.addEventListener('close',()=>d.remove());h.append(btn('닫기',()=>d.close()));d.showModal();return {d,h}}
export async function mountTables(options){
 const c=context(options);let selectedFloor;
 async function editLayout(t){const {d,h}=modal(t.floor+'층 '+t.number+'번 · 배치 수정'),room=field('방 이름 / Room',t.room||''),joined=field('붙임 테이블 번호 / Adjacent tables',(t.adjacentNumbers||[]).join(', ')),seats=field('좌석 수',t.seats??'','number'),connected=field('연결 가능한 방 / Connecting rooms',(t.connectedRooms||[]).join(', '));h.append(room.node,seats.node,joined.node,connected.node,el('p','여러 번호·방은 쉼표로 구분하세요. 번호와 주문은 테이블별로 유지됩니다.'),btn('배치 저장',c.run(async()=>{const list=f=>value(f).split(',').map(v=>v.trim()).filter(Boolean);await c.post('/api/admin/pos/table',{...t,room:value(room),seats:value(seats)===''?null:Number(value(seats)),adjacentNumbers:list(joined),connectedRooms:list(connected),label:t.floor+'층 '+t.number+'번 배치'});d.close();await draw();c.status.textContent='테이블 배치를 저장했습니다.'}),'primary'))}

 async function draw(){
  const s=await c.api('/api/admin/pos/state');if(!c.active())return;s.tables.sort((a,b)=>a.floor-b.floor||a.number.localeCompare(b.number,undefined,{numeric:true}));c.box.replaceChildren();
  if(options.mode!=='devices'){
   const floors=s.floors||[];if(!floors.some(f=>f.number===selectedFloor))selectedFloor=floors[0]?.number;
   const setup=el('div',undefined,'table-setup-grid'),newFloor=el('form',undefined,'card'),floorNumber=field('층수 / Floor number','','number');
   floorNumber.input.required=true;floorNumber.input.min=1;floorNumber.input.max=999;floorNumber.input.step=1;
   const addFloor=el('button','층 추가 / Add floor','primary');
   newFloor.append(el('h2','층 관리 · Floors'),floorNumber.node,addFloor);
   newFloor.onsubmit=event=>{event.preventDefault();if(addFloor.disabled)return;addFloor.disabled=true;c.run(async()=>{try{await c.post('/api/admin/pos/floor',{number:Number(value(floorNumber)),label:value(floorNumber)+'층'});selectedFloor=Number(value(floorNumber));await draw()}finally{addFloor.disabled=false}})()};
   const newTable=el('form',undefined,'card'),floor=select('층',floors.map(f=>[f.number,f.number+'층']),selectedFloor),number=field('테이블 번호');
   const suggestNumber=()=>{const used=s.tables.filter(t=>t.floor===Number(value(floor))).map(t=>/^\d+$/.test(t.number)?Number(t.number):0).filter(Number.isSafeInteger);const next=Math.max(0,...used)+1;number.input.value=Number.isSafeInteger(next)?String(next):''};
   floor.input.onchange=()=>{selectedFloor=Number(value(floor));suggestNumber()};suggestNumber();
   number.input.required=true;number.input.maxLength=20;
   const add=el('button','추가','primary');add.disabled=!floors.length;
   const seats=field('좌석 수','','number');seats.input.min=1;seats.input.max=200;newTable.append(el('h2','테이블 추가'),floor.node,number.node,seats.node,add);
   if(!floors.length)newTable.append(el('p','테이블을 추가하려면 먼저 층을 등록해 주세요.'));
   newTable.onsubmit=event=>{event.preventDefault();if(add.disabled)return;add.disabled=true;c.run(async()=>{try{await c.post('/api/admin/pos/table',{floor:Number(value(floor)),number:value(number),seats:value(seats)===''?null:Number(value(seats))});selectedFloor=Number(value(floor));await draw()}finally{add.disabled=false}})()};
   setup.append(newFloor,newTable);c.box.append(setup,el('h2','층 목록 · Floors'),table(['층 / Floor','테이블 수 / Tables','관리 / Actions'],floors.map(f=>[f.number+'층',s.tables.filter(t=>t.floor===f.number).length,btn('층 삭제 / Delete floor',c.run(async()=>{await c.post('/api/admin/pos/floor',{number:f.number,revision:f.revision,remove:true,label:f.number+'층'});await draw();c.status.textContent='층을 보관함으로 이동했습니다.'}),'danger')])),el('h2','테이블 목록 · Tables'),table(['층','테이블','방 · 붙임 · 연결 안내','사용','진행 중 주문','배치','관리'],s.tables.map(t=>[t.floor+'층',t.number,(layoutText(t)||'—')+' · '+(t.seats??'좌석 수 입력 필요'),t.active?'사용 중':'중지',t.openOrder||'없음',btn('배치 수정',c.run(()=>editLayout(t))),btn('삭제',c.run(async()=>{await c.post('/api/admin/pos/table',{id:t.id,revision:t.revision,remove:true,label:t.floor+'층 '+t.number+'번 테이블'});await draw();c.status.textContent='테이블을 목록에서 삭제하고 보관함으로 이동했습니다.'}),'danger')])));
  }
  if(options.mode!=='tables'){
   const pair=el('div',undefined,'card'),name=field('기기 이름','모바일 주문 기기'),code=el('p');pair.append(el('h2','주문 기기 연결'),name.node,btn('연결번호 발급',c.run(async()=>{const r=await c.post('/api/admin/pos/pair',{name:value(name)});code.textContent=r.code+' · 5분 이내 주문받기 화면에 입력';})),code);c.box.append(pair);
   c.box.append(table(['기기 번호','이름','상태','연결 만료','관리'],s.devices.map(d=>[d.number||'MGD-'+d.id.slice(0,8).toUpperCase(),d.name||'모바일',!d.active?'해제':d.expires<=Date.now()?'연결 만료':d.status==='paired'?'연결됨':'연결 대기',formatBangkokTime(d.expires),btn('연결 해제',c.run(async()=>{await c.post('/api/admin/pos/device',{id:d.id});await draw()}))])));
  }
 }
 await c.run(draw)();
}
const kitchenState={queued:'Waiting for kitchen',received:'Received by kitchen',printed:'Printed'};
function kitchenSummary(order){
 const tickets=order.kitchenTickets||[];
 const pending=tickets.filter(ticket=>ticket.status!=='printed');
 if(!tickets.length)return '—';
 if(!pending.length)return kitchenState.printed;
 const waiting=pending.some(ticket=>ticket.printState==='failed'||ticket.printState==='unknown')?'Check printer'
  :pending.some(ticket=>ticket.printState==='printing')?'Printing'
  :pending.some(ticket=>ticket.printState==='queued')?'Queued to print'
  :pending.some(ticket=>ticket.status==='queued')?kitchenState.queued:kitchenState.received;
 return waiting+' ('+pending.length+')';
}
export async function mountOrderBoard(options){const c=context(options);let mode='month',period=options.preview?.date?.slice(0,7)||today().slice(0,7),filter='all',rows=[];
 async function detail(id){const r=await c.api('/api/pos/order?id='+encodeURIComponent(id)),o=r.order;if(!c.active())return;const {d,h}=modal(o.number);h.append(el('p',o.date+' '+o.time+' · '+o.table.floor+'층 '+o.table.number+'번 · '+[o.serviceEmployee?.code||o.employee.code,o.serviceEmployee?.name||o.employee.name].filter(Boolean).join(' · ')),el('strong',labels[o.status]+' · '+money(o.totalMinor)),el('p','Kitchen: '+kitchenSummary(o)),...(o.finance?[el('p','공급가액 '+money(o.finance.supplyMinor)+' · 서비스차지 '+money(o.finance.serviceMinor)+' · VAT '+money(o.finance.vatMinor))]:[]));
 const policy=await c.api('/api/pos/request-buttons'),requestRows=[],whole=requestEditor({options:policy.buttons.filter(b=>!b.hidden),language:opsLanguage(),whole:true,initial:{note:o.orderNote,allergy:o.orderAllergy}});if(hasAllergy(o))h.append(el('p','⚠ '+allergyEntries(o,opsLanguage()).join(' / '),'allergy-banner'));h.append(whole.node);
 const quantities=[];h.append(table(['메뉴','수량','단가','금액'],o.lines.map(l=>{const q=field('',l.quantity,'number');q.input.min=0;q.input.max=99;q.input.step=1;quantities.push({id:l.id,input:q.input});const requests=requestEditor({options:[...policy.buttons.filter(b=>!b.hidden),...(l.requestOptions||[]).filter(old=>!policy.buttons.some(b=>b.id===old.id))],language:opsLanguage(),initial:{...l,requestOptionIds:l.requestOptions?.map(o=>o.id)}});requestRows.push({id:l.id,editor:requests});const menuCell=el('div');menuCell.append(el('strong',(l.allergy?'⚠ ':'')+(l.name?.[opsLanguage()]||l.name?.ko||l.menuId)),requests.node);return [menuCell,q.node,money(l.unitPriceMinor),money(l.unitPriceMinor*l.quantity)]})));
 const {fiscalOrder}=await import('./fiscal-ui.mjs');const fiscal=await fiscalOrder(c,o,h,async()=>{d.close();await draw()});
 const reason=field('수정·취소 사유'),code=field('승인 캐시어·매니저 직원번호'),password=field('승인 비밀번호','','password');protectApproval(code,password);const payment=select('결제 기록 방식',[['cash','현금'],['card','카드'],['transfer','이체']],'cash');h.append(reason.node,code.node,password.node);if(!fiscal&&['confirmed','closed'].includes(o.status)&&o.paymentStatus!=='confirmed')h.append(payment.node);if(o.paymentStatus==='confirmed')h.append(el('p','결제 완료 기록 · '+money(o.payment.amountMinor)+' · '+o.payment.method));
 const act=action=>c.run(async()=>{if(action==='correct'&&(!whole.valid()||requestRows.some(r=>!r.editor.valid())))return;await c.post('/api/pos/order',{id:o.id,revision:o.revision,action,paymentMethod:value(payment),reason:value(reason),...approvalPayload(code,password),...(action==='correct'?wholeRequestValue(whole):{}),lines:quantities.map(q=>({id:q.id,quantity:Number(q.input.value),...(action==='correct'?requestRows.find(r=>r.id===q.id).editor.value():{})}))});d.close();await draw();c.status.textContent='주문을 반영했습니다.'});
 const actions=el('div',undefined,'actions');if(['pending','confirmed'].includes(o.status)&&o.paymentStatus!=='confirmed')actions.append(btn('할인·서비스',async()=>{const {discountDialog}=await import('./operations-admin.mjs');await discountDialog(c,o)}));if(o.status==='pending')actions.append(btn('주문 확정',act('confirm'),'primary'));if(['pending','confirmed'].includes(o.status))actions.append(btn('수량·요청 수정 · 비밀번호 승인',act('correct')),btn('전체 취소 · 비밀번호 승인',act('cancel'),'danger'));if(o.status==='confirmed')actions.append(btn('처리 완료 · 미정산 종료',act('close')));if(!fiscal&&['confirmed','closed'].includes(o.status)&&o.paymentStatus!=='confirmed')actions.append(btn('결제한 금액 기록 · 테이블 종료',act('settle'),'primary'));h.append(actions);
 const history=el('details',undefined,'order-history');history.append(el('summary','변경 이력'));for(const event of o.events||[]){const item=el('article',undefined,'order-audit-event'),actor=event.requestedBy?.employee,device=event.requestedBy?.device;item.append(el('strong',({create:'최초 주문',append:'추가 주문',confirm:'주문 확정',correct:'메뉴·수량 수정',cancel:'주문 취소',close:'처리 완료',settle:'정산 기록',kitchen_receive:'Kitchen received',kitchen_print:'Kitchen printed'})[event.action]||event.action),el('p',formatBangkokTime(event.at)),el('p',(actor?.name||'')+' · '+(actor?.code||'')+' / '+(device?.number||'기기 미확인')));if(event.approvedBy&&['correct','cancel'].includes(event.action))item.append(el('p','승인자 '+event.approvedBy.name+' · '+event.approvedBy.code));if(event.reason)item.append(el('p','사유: '+event.reason));for(const change of event.changes||[])item.append(el('p',(change.name.ko||change.name.th)+' · '+change.before+' → '+change.after+' '+(change.unit==='piece'?'개':'인분')));history.append(item)}if(!(o.events||[]).length)for(const revision of r.history.revisions||[])history.append(el('p',[formatBangkokTime(revision.recorded_at),revision.actor_id,revision.reason].filter(Boolean).join(' · ')));h.append(history);
 }
 async function draw(){rows=await c.api('/api/pos/orders?period='+encodeURIComponent(period));if(!c.active())return;c.box.replaceChildren();const controls=el('div',undefined,'filters'),scope=select('조회 단위',[['day','일별'],['month','월별'],['year','연별']],mode),date=field('조회 기간',period,mode==='day'?'date':mode==='month'?'month':'number'),state=select('주문 상태',[['all','전체'],...Object.entries(labels).filter(([k])=>['pending','confirmed','closed','cancelled'].includes(k))],filter);scope.input.onchange=()=>{mode=value(scope);period=mode==='day'?today():mode==='month'?today().slice(0,7):today().slice(0,4);c.run(draw)()};date.input.onchange=()=>{period=value(date);c.run(draw)()};state.input.onchange=()=>{filter=value(state);c.run(draw)()};controls.append(scope.node,date.node,state.node,btn('새로고침',c.run(draw)));c.box.append(controls);
 const selected=rows.filter(o=>filter==='all'||o.status===filter),sum=selected.filter(o=>o.status!=='cancelled').reduce((n,o)=>n+o.totalMinor,0);c.box.append(deliveryButton(c));c.box.append(el('p','주문 '+selected.length+'건 · 취소 제외 합계 '+money(sum)));
 const actions=el('div',undefined,'actions');actions.append(btn('CSV 다운로드',()=>downloadCSV('myengga-orders-'+period+'.csv',['날짜','시간','주문번호','층','테이블','직원','상태','합계 THB'],selected.map(o=>[o.date,o.time,o.number,o.table.floor,o.table.number,o.employee.name,labels[o.status],o.totalMinor/100]))),btn('인쇄',()=>window.print()));c.box.append(actions);
 const orderTable=table(['날짜 · 시간','주문번호','테이블','직원 · 기기','상태','Kitchen','정산','합계','상세'],selected.map(o=>[o.date+' '+o.time,o.number,o.table.floor+'층 '+o.table.number,(o.source==='table-qr'?'Table QR · '+[o.serviceEmployee?.code,o.serviceEmployee?.name].filter(Boolean).join(' · '):o.employee.name+' · '+(o.receivedBy?.device?.number||'—')),labels[o.status],kitchenSummary(o),o.paymentStatus==='confirmed'?'결제 기록 완료':'미정산',money(o.totalMinor),btn('상세 보기',c.run(()=>detail(o.id)))]));orderTable.querySelectorAll('tr').forEach((row,i)=>{if(i&&hasAllergy(selected[i-1])){row.classList.add('allergy-order');row.cells[1]?.append(el('p','⚠ '+allergyEntries(selected[i-1],opsLanguage()).join(' / '),'allergy-banner'))}});c.box.append(orderTable);if(!selected.length)c.box.append(el('p','조회된 주문이 없습니다.'));
 }await c.run(draw)();if(c.active()&&options.preview)await c.run(()=>detail(options.preview.id))();const timer=setInterval(()=>{if(!c.active()){clearInterval(timer);return}if(document.visibilityState==='visible'&&!document.querySelector('dialog[open]'))c.run(draw)()},10000)}
export {el,money,today,labels,field,select,value,btn,table,context,modal};
