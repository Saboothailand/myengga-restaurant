import {ft} from './fiscal-i18n.mjs';
import {showFiscal} from './fiscal-ui.mjs?v=20261228-invoice-print-layout';
import {protectApproval,approvalPayload} from './approval-security.mjs';
import {requestEditor,wholeRequestValue} from './request-controls.mjs';
import {hasAllergy,allergyEntries} from './request-buttons.mjs';
import {opsLanguage} from './operations-i18n.mjs';
import {translateAdminText} from './admin-translations.mjs';
import {el,money,today,field,select,value,btn,modal,context,table} from './pos-admin.mjs';
import {financeAmounts} from './finance-math.mjs';
import {channelCatalogLocal} from './delivery-ui-tools.mjs';
import {reconcileStatement} from './delivery-core.mjs';
import {parseCSV} from './import-schema.mjs';
import {downloadCSV} from './admin-export.mjs';
import {printHtml80mm} from './print-80mm.mjs';
import {buildKitchenTicketHtml} from './kitchen-ticket.mjs';
const names={received:'접수',cooking:'조리 중',ready:'준비 완료',picked_up:'라이더 픽업',completed:'완료',cancelled:'취소'};
export const deliveryButton=(c)=>btn('배달 주문',c.run(()=>openDelivery(c)),'primary');
export async function openDelivery(c){const {h,d}=modal('배달 주문'),host=el('div',undefined,'delivery-board');d.classList.add('delivery-board-dialog');h.append(host);const config=await c.api('/api/pos/delivery-config');let rows=[];
 async function draw(){rows=await c.api('/api/pos/delivery-orders?'+new URLSearchParams({from:today(),to:today()}));host.replaceChildren();const toolbar=el('div',undefined,'delivery-toolbar');host.append(toolbar);toolbar.append(btn('배달 주문 입력',()=>entry(c,config,draw)));if(config.canManage)toolbar.append(btn('주문 채널·메뉴 가격 설정',()=>settings(c,config,async()=>{d.close();await openDelivery(c)})));toolbar.append(btn('플랫폼 정산서 대조',()=>reconcile(c,config)));
  const reminder=config.channels.some(ch=>Object.values(ch.menu).some(v=>v.soldOut));if(reminder)host.append(el('p','배달앱에서도 품절 처리 필요'));
  host.append(table(['채널','플랫폼 주문번호','상태','합계','GP 수수료','예상 입금액','관리'],rows.map(r=>{const b=r.body,a=el('div',undefined,'actions'),sequence=['received','cooking','ready','picked_up','completed'],next=sequence[sequence.indexOf(b.delivery.state)+1];if(next&&b.delivery.state!=='cancelled')a.append(btn(names[next],c.run(async()=>{const paid=await c.post('/api/pos/delivery-orders',{id:r.id,revision:r.revision,action:next,requestId:crypto.randomUUID()});if(paid.document)showFiscal(paid,c);await draw()})));if(!['completed','cancelled'].includes(b.delivery.state))a.append(btn('취소',()=>{const {h,d}=modal('취소 사유'),reason=field('취소 사유'),approver=field('승인 직원번호'),password=field('승인 비밀번호','','password');protectApproval(approver,password);h.append(reason.node,approver.node,password.node,btn('취소 확정',c.run(async()=>{await c.post('/api/pos/delivery-orders',{id:r.id,revision:r.revision,action:'cancelled',reason:value(reason),...approvalPayload(approver,password)});d.close();await draw()})))}));if(b.fiscalPayments?.length)a.append(btn(ft('checkout'),c.run(async()=>{const {fiscalOrder}=await import('./fiscal-ui.mjs?v=20261228-invoice-print-layout'),{h,d}=modal(b.number);await fiscalOrder(c,{...b,id:r.id,revision:r.revision},h,async()=>{d.close();await draw()})})));if(['ready','picked_up','completed'].includes(b.delivery.state))a.append(btn('포장 라벨 인쇄',()=>printHtml80mm(buildKitchenTicketHtml({...b,kind:'포장 / Packing / แพ็กสินค้า / ထုပ်ပိုး',orderedAt:b.date+' '+b.time,lines:b.lines,tableLabel:'배달 / DELIVERY',printedAt:new Date().toISOString()}))));const badges=el('div',undefined,'delivery-badges'),channel=el('strong',b.channel.name,'delivery-channel-badge');channel.style.borderLeft='6px solid '+b.channel.color;badges.append(channel);if(hasAllergy(b))badges.append(el('span','⚠ '+allergyEntries(b,opsLanguage()).join(' / '),'delivery-allergy-badge'));return [badges,b.delivery.platformOrderId,names[b.delivery.state],money(b.finance.payableMinor),r.commission.feeMinor===null?'수수료율 입력 필요':money(r.commission.feeMinor+r.commission.feeVatMinor),r.commission.depositMinor===null?'—':money(r.commission.depositMinor),a]})));
 }await draw();}
function entry(c,config,refresh){const {h,d}=modal('배달 주문 입력'),form=el('form'),channel=select('주문 채널',config.channels.filter(x=>x.enabled&&x.id!=='store').map(x=>[x.id,x.name]),''),number=field('플랫폼 주문번호'),customer=field('고객 이름'),phone=field('전화번호'),consent=select('재방문 연락처 보관 동의',[['no','—'],['yes','동의']], 'no'),eta=field('라이더 도착 예정 시각','','datetime-local'),platform=field('플랫폼 주문 총액 THB','','number'),search=field('메뉴 검색','','search'),list=el('div'),summary=el('p'),error=el('p'),ack=el('label'),cb=el('input'),lines=[];cb.type='checkbox';ack.append(cb,el('span','금액 차이를 확인했습니다.'));error.setAttribute('role','alert');number.input.required=true;platform.input.required=true;platform.input.min=0;platform.input.step='.01';const submit=el('button','배달 주문 저장','primary');if(!config.channels.some(x=>x.enabled&&x.id!=='store'))h.append(el('p','관리자에게 배달 채널 활성화를 요청하세요.'));
 const calc=()=>{const ch=config.channels.find(x=>x.id===value(channel));if(!ch){submit.disabled=true;return}const sum=lines.reduce((n,l)=>n+l.variant.priceMinor*Number(value(l.quantity)),0),f=financeAmounts(sum,{...config.financePolicy,serviceEnabled:false,serviceRate:0}),mismatch=platform.input.value!==''&&Math.round(Number(value(platform))*100)!==f.payableMinor;summary.textContent='시스템 계산 합계 '+money(f.payableMinor)+(mismatch?' · 플랫폼 금액과 다릅니다.':'');ack.hidden=!mismatch;submit.disabled=!lines.length||mismatch&&!cb.checked;return f};
 function add(v,item){const row=el('section',undefined,'card'),quantity=field('수량',1,'number'),requests=requestEditor({options:config.catalog.requestButtons||item.requestOptions,language:opsLanguage()});quantity.input.min=1;quantity.input.max=99;quantity.input.step=1;const l={variant:v,item,quantity,requests};lines.push(l);row.append(el('strong',(item.name.ko||item.name.th)+' '+v.label+' · '+money(v.priceMinor)),quantity.node,requests.node,btn('빼기',()=>{lines.splice(lines.indexOf(l),1);row.remove();calc()}));quantity.input.oninput=()=>{cb.checked=false;calc()};list.append(row);calc()}
 const whole=requestEditor({options:config.catalog.requestButtons,language:opsLanguage(),whole:true});
 form.className='delivery-entry-form';list.className='delivery-selected-lines';const choices=el('div',undefined,'delivery-menu-choices');function menu(){choices.replaceChildren();const ch=config.channels.find(x=>x.id===value(channel));if(!ch)return;const q=value(search).toLowerCase();for(const group of channelCatalogLocal(config.catalog,ch).categories)for(const item of group.items)if(!q||Object.values(item.name).join(' ').toLowerCase().includes(q))for(const v of item.variants)choices.append(btn((item.name.ko||item.name.th)+' '+v.label+' · '+money(v.priceMinor),()=>add(v,item)))}
 channel.input.onchange=()=>{lines.splice(0);list.replaceChildren();cb.checked=false;menu();calc()};search.input.oninput=menu;platform.input.oninput=()=>{cb.checked=false;calc()};cb.onchange=calc;
 form.append(error,channel.node,number.node,customer.node,phone.node,consent.node,eta.node,platform.node,search.node,choices,list,whole.node,summary,ack,submit);form.onsubmit=async e=>{e.preventDefault();if(!whole.valid()||lines.some(l=>!l.requests.valid()))return;submit.disabled=true;try{await c.post('/api/pos/delivery-orders',{channelId:value(channel),platformOrderId:value(number),customerName:value(customer),customerPhone:value(phone),contactRetentionConsent:value(consent)==='yes',riderETA:value(eta),platformTotalMinor:Math.round(Number(value(platform))*100),expectedTotalMinor:calc().payableMinor,acceptMismatch:cb.checked,catalogVersion:config.catalog.version,...wholeRequestValue(whole),items:lines.map(l=>({menuId:l.variant.id,quantity:Number(value(l.quantity)),unit:'portion',...l.requests.value()}))});d.close();await refresh()}catch(e){error.textContent=e.message}finally{calc()}};h.append(form);menu();calc()}
export function settings(c,config,refresh){
 const {h,d}=modal('주문 채널·메뉴 가격 설정'),draft=structuredClone(config.channels);
 const channel=select('주문 채널',draft.map(x=>[x.id,x.name]),draft[0].id),editor=el('div');
 d.classList.add('delivery-settings-dialog');h.append(channel.node,editor);
 function draw(){
  editor.replaceChildren();
  const ch=draft.find(x=>x.id===value(channel));
  const name=field('표시 이름',ch.name),color=field('색상',ch.color,'color');
  const enabled=select('채널 사용',[['true','사용'],['false','사용 안 함']],String(ch.enabled));
  const gp=field('GP 수수료율 %',ch.gpRate??'','number');gp.input.min=0;gp.input.max=100;gp.input.step='.01';
  const vat=select('수수료 VAT',[['','미확인'],['true','VAT 있음'],['false','VAT 없음']],ch.feeVat===null?'':String(ch.feeVat));
  const mode=select('배달 메뉴 가격 방식',[['store','매장 가격과 같음'],['separate','채널별 별도 가격']],ch.priceMode);
  const controls=el('div',undefined,'delivery-settings-controls');
  controls.append(name.node,color.node,enabled.node,gp.node,vat.node,mode.node);editor.append(controls);
  for(const [f,key]of [[name,'name'],[color,'color']])f.input.oninput=()=>ch[key]=value(f);
  enabled.input.onchange=()=>ch.enabled=value(enabled)==='true';
  gp.input.oninput=()=>ch.gpRate=value(gp)===''?null:Number(value(gp));
  vat.input.onchange=()=>ch.feeVat=value(vat)===''?null:value(vat)==='true';
  mode.input.onchange=()=>ch.priceMode=value(mode);

  const lang=opsLanguage(),label=words=>words?.[lang]||words?.ko||words?.en||words?.th||'';
  const tr=text=>translateAdminText(text,lang);
  const all=config.catalog.categories.flatMap(group=>group.items.flatMap(item=>item.variants.map(variant=>({group,item,variant}))));
  // Keep the existing default values and policy schema, including hidden/filter-excluded rows.
  for(const {variant}of all)ch.menu[variant.id]??={enabled:true,soldOut:false,priceMinor:null};
  let category='',query='';const selected=new Set();
  const tabs=el('nav',undefined,'delivery-category-tabs');tabs.setAttribute('aria-label',tr('메뉴 분류'));
  const search=field('메뉴 검색','','search'),actions=el('div',undefined,'delivery-bulk-actions'),selection=el('span'),list=el('div',undefined,'delivery-price-table');
  list.setAttribute('role','region');list.setAttribute('aria-label',tr('채널 메뉴 가격'));list.tabIndex=0;
  const button=(text,click)=>{const b=el('button',text);b.type='button';b.onclick=click;return b};
  const sell=button('선택한 메뉴 판매',()=>apply(true)),stop=button('선택한 메뉴 판매 안 함',()=>apply(false)),clear=button('선택 해제',()=>{selected.clear();rows()});
  actions.append(sell,stop,clear,el('span','선택한 메뉴'),selection);editor.append(tabs,search.node,actions,list);
  for(const [id,text]of [['','전체'],...config.catalog.categories.map(g=>[g.id,label(g.name)])]){
   const b=button(text,()=>{category=id;rows()});b.setAttribute('data-delivery-category',id);tabs.append(b);
  }
  function visible(){const term=query.trim().toLowerCase();return all.filter(({group,item,variant})=>(!category||group.id===category)&&(!term||[item.number,...Object.values(item.name||{}),variant.label].filter(Boolean).join(' ').toLowerCase().includes(term)))}
  function apply(enabled){for(const id of selected)ch.menu[id].enabled=enabled;rows()}
  function rows(){
   const shown=visible();sell.disabled=stop.disabled=clear.disabled=!selected.size;selection.textContent=String(selected.size);
   for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.getAttribute('data-delivery-category')===category));
   const grid=el('table'),head=el('thead'),heading=el('tr'),body=el('tbody'),allCheck=el('input');allCheck.type='checkbox';
   allCheck.setAttribute('aria-label',tr('현재 목록 선택'));allCheck.disabled=!shown.length;
   allCheck.checked=!!shown.length&&shown.every(r=>selected.has(r.variant.id));
   allCheck.indeterminate=!allCheck.checked&&shown.some(r=>selected.has(r.variant.id));
   allCheck.onchange=()=>{for(const {variant}of shown)allCheck.checked?selected.add(variant.id):selected.delete(variant.id);rows()};
   const chosen=el('th');chosen.scope='col';chosen.append(allCheck);heading.append(chosen);
   for(const text of ['메뉴명','판매','품절','채널 가격 THB']){const th=el('th',text);th.scope='col';heading.append(th)}head.append(heading);grid.append(head,body);
   for(const {item,variant}of shown){
    const p=ch.menu[variant.id],row=el('tr'),menuName=[label(item.name),variant.label].filter(Boolean).join(' · ');
    row.setAttribute('data-delivery-variant',variant.id);
    const pick=el('input'),selling=el('input'),sold=el('input'),price=el('input');
    for(const input of [pick,selling,sold])input.type='checkbox';
    pick.setAttribute('aria-label',tr('선택')+' · '+menuName);pick.checked=selected.has(variant.id);
    pick.onchange=()=>{pick.checked?selected.add(variant.id):selected.delete(variant.id);rows()};
    selling.setAttribute('aria-label',tr('판매')+' · '+menuName);selling.checked=p.enabled;selling.onchange=()=>p.enabled=selling.checked;
    sold.setAttribute('aria-label',tr('품절')+' · '+menuName);sold.checked=p.soldOut;
    sold.onchange=()=>{p.soldOut=sold.checked;if(p.soldOut)window.MGAdmin?.notify('배달앱에서도 품절 처리 필요')};
    price.type='number';price.min=0;price.step='.01';price.value=p.priceMinor===null?'':p.priceMinor/100;
    price.placeholder=String(variant.priceMinor/100);price.setAttribute('aria-label',tr('채널 가격 THB')+' · '+menuName);
    price.oninput=()=>p.priceMinor=price.value===''?null:Math.round(Number(price.value)*100);
    for(const content of [pick,menuName,selling,sold,price]){const td=el('td');td.append(typeof content==='string'?document.createTextNode(content):content);row.append(td)}body.append(row);
   }
   list.replaceChildren(grid);if(!shown.length)list.append(el('p','검색 결과가 없습니다.'));
  }
  search.input.oninput=()=>{query=value(search);rows()};rows();
 }
 channel.input.onchange=draw;draw();
 h.append(btn('채널 설정 저장',c.run(async()=>{await c.post('/api/pos/delivery-config',{revision:config.revision,channels:draft});d.close();await refresh()}),'primary'));
}
async function reconcile(c,config){const {h}=modal('플랫폼 정산서 대조'),channel=select('주문 채널',config.channels.filter(x=>x.id!=='store').map(x=>[x.id,x.name]),'grab'),from=field('시작일',today(),'date'),to=field('종료일',today(),'date'),upload=el('input'),view=el('div');upload.type='file';upload.accept='.csv,text/csv';h.append(channel.node,from.node,to.node,upload,view);channel.input.onchange=()=>{view.replaceChildren();upload.value=''};upload.onchange=async()=>{view.replaceChildren();try{const rows=parseCSV(await upload.files[0].text()),headers=rows.shift();if(!headers?.length)throw Error('CSV');const saved=await c.api('/api/pos/delivery-mapping?channel='+value(channel));let mappingRevision=saved.revision;const same=JSON.stringify(saved.body?.headers)===JSON.stringify(headers),options=headers.map((x,i)=>[String(i),x]),order=select('주문번호 열',options,String(same?saved.body.mapping.order:0)),amount=select('금액 열',options,String(same?saved.body.mapping.amount:1)),fee=select('수수료 열',[['','없음'],...options],same?String(saved.body.mapping.fee):'');view.append(order.node,amount.node,fee.node,btn('정산서 대조 실행',c.run(async()=>{const mapping={order:Number(value(order)),amount:Number(value(amount)),fee:value(fee)===''?'':Number(value(fee))};mappingRevision=(await c.post('/api/pos/delivery-mapping?channel='+value(channel),{revision:mappingRevision,headers,mapping})).revision;const system=(await c.api('/api/pos/delivery-orders?'+new URLSearchParams({from:value(from),to:value(to)}))).filter(r=>r.body.channel.id===value(channel)&&r.body.status!=='cancelled').map(r=>({platformOrderId:r.body.delivery.platformOrderId,totalMinor:r.body.finance.payableMinor,feeMinor:r.commission.feeMinor===null?null:r.commission.feeMinor+r.commission.feeVatMinor})),result=reconcileStatement(system,rows,mapping),labels={match:'일치',difference:'금액 차이',missing_system:'시스템에 없음',missing_statement:'정산서에 없음',invalid:'오류'};view.append(table(['플랫폼 주문번호','결과','시스템 금액','정산서 금액','수수료'],result.map(r=>[r.id,labels[r.status]+(r.feeUnconfigured?' · 수수료율 입력 필요':''),r.systemMinor==null?'—':money(r.systemMinor),r.statementMinor==null?'—':money(r.statementMinor),r.feeMinor==null?'—':money(r.feeMinor)])),btn('대조 CSV 다운로드',()=>downloadCSV('reconciliation.csv',['주문번호','결과','시스템 THB','정산서 THB','수수료 THB'],result.map(r=>[r.id,labels[r.status],r.systemMinor==null?'':r.systemMinor/100,r.statementMinor==null?'':r.statementMinor/100,r.feeMinor==null?'':r.feeMinor/100]))))})));}catch(e){view.textContent=e.message}}}
