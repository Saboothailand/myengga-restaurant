import {allergyText} from './request-buttons.mjs';
import {ew} from './eighth-words.mjs';
import {requestEditor,wholeRequestValue} from './request-controls.mjs';
import {validateRequestDetails} from './request-buttons.mjs';
import {financeAmounts} from './finance-math.mjs';
import {menuNumber,numberedMenuName,compareMenuNumbers} from './menu-number.mjs';
import {layoutText} from './table-layout.mjs?v=20261204';
const messages={
 noFloors:['관리자에서 층을 등록해 주세요.','โปรดเพิ่มชั้นในหน้าผู้ดูแล','စီမံသူထံတွင် အထပ်ထည့်ပါ။'],
 accountId:['아이디','ชื่อผู้ใช้','အသုံးပြုသူအမည်'],orderAccountLogin:['주문받기 로그인','เข้าสู่ระบบรับออเดอร์','အော်ဒါအကောင့် ဝင်ရန်'],orderAccountHelp:['매장 주문 계정으로 로그인해 주세요.','เข้าสู่ระบบด้วยบัญชีรับออเดอร์ของร้าน','ဆိုင်၏ အော်ဒါအကောင့်ဖြင့် ဝင်ပါ'],
 requests:['요청 사항','คำขอพิเศษ','အထူးမှာကြားချက်များ'],start:['시작','เริ่ม','စတင်မည်'],language:['언어를 선택해 주세요','เลือกภาษา','ဘာသာစကား ရွေးပါ'],employee:['직원 선택','เลือกพนักงาน','ဝန်ထမ်း ရွေးပါ'],employeeCode:['직원번호','รหัสพนักงาน','ဝန်ထမ်းနံပါတ်'],floors:['층수 선택','เลือกชั้น','အထပ် ရွေးပါ'],password:['비밀번호','รหัสผ่าน','စကားဝှက်'],next:['다음','ถัดไป','ဆက်သွားမည်'],back:['이전','กลับ','နောက်သို့'],connect:['주문 기기 연결','เชื่อมต่อเครื่องรับออเดอร์','အော်ဒါစက် ချိတ်ဆက်မည်'],pair:['관리자에게 받은 연결번호','รหัสเชื่อมต่อจากผู้ดูแล','စီမံသူထံမှ ချိတ်ဆက်ကုဒ်'],useDevice:['이 기기로 주문받기','ใช้เครื่องนี้รับออเดอร์','ဤစက်ဖြင့် အော်ဒါယူမည်'],photoConfirm:['이 직원으로 시작','ยืนยันพนักงานคนนี้','ဤဝန်ထမ်းဖြင့် စတင်မည်'],tables:['테이블 선택','เลือกโต๊ะ','စားပွဲ ရွေးပါ'],floor1:['1층','ชั้น 1','ပထမထပ်'],floor2:['2층','ชั้น 2','ဒုတိယထပ်'],table:['테이블','โต๊ะ','စားပွဲ'],menu:['메뉴 선택','เลือกอาหาร','ဟင်းလျာ ရွေးပါ'],cart:['바구니','ตะกร้า','ခြင်းတောင်း'],quantity:['수량','จำนวน','အရေအတွက်'],portion:['인분','ที่','ပွဲ'],piece:['개','ชิ้น','ခု'],note:['요청 사항','หมายเหตุ','မှတ်ချက်'],add:['담기','เพิ่มลงตะกร้า','ခြင်းထဲ ထည့်မည်'],cancel:['닫기','ปิด','ပိတ်မည်'],total:['총합','ยอดรวม','စုစုပေါင်း'],subtotal:['이번 주문','ออเดอร์ครั้งนี้','ယခုအော်ဒါ'],previous:['기존 주문','ออเดอร์เดิม','ယခင်အော်ဒါ'],confirm:['주문 확정 · 접수','ยืนยันส่งออเดอร์','အော်ဒါ ပေးပို့မည်'],success:['주문이 접수됐습니다','ส่งออเดอร์แล้ว','အော်ဒါ ပေးပို့ပြီး'],cashierWait:['캐시어 확인 대기','รอแคชเชียร์ยืนยัน','ငွေရှင်းသူ အတည်ပြုရန် စောင့်ပါ'],addon:['추가 주문','สั่งเพิ่ม','ထပ်မံမှာယူမည်'],another:['다른 테이블','โต๊ะอื่น','အခြားစားပွဲ'],logout:['직원 변경','เปลี่ยนพนักงาน','ဝန်ထမ်း ပြောင်းမည်'],empty:['선택한 메뉴가 없습니다','ยังไม่ได้เลือกอาหาร','ဟင်းလျာ မရွေးရသေးပါ'],noTables:['관리자에서 테이블을 등록해 주세요','โปรดเพิ่มโต๊ะในหน้าผู้ดูแล','စီမံသူထံတွင် စားပွဲထည့်ပါ'],error:['처리되지 않았습니다. 확인 후 다시 시도해 주세요.','ทำรายการไม่สำเร็จ โปรดตรวจสอบแล้วลองอีกครั้ง','လုပ်ဆောင်မှု မအောင်မြင်ပါ။ ပြန်လည်စစ်ဆေးပါ'],refresh:['새로 불러오기','โหลดใหม่','ပြန်လည်ဖွင့်မည်'],name:['주문 직원','พนักงานรับออเดอร์','အော်ဒါယူသောဝန်ထမ်း'],remove:['빼기','ลบ','ဖယ်မည်'],size:['종류 · 크기','ตัวเลือก / ขนาด','အမျိုးအစား / အရွယ်'],sending:['접수 중…','กำลังส่ง…','ပေးပို့နေသည်…']};
Object.assign(messages,{
 title:['명가 · 주문받기','มยองกา · รับออเดอร์','မယောင်းဂါ · အော်ဒါလက်ခံရန်'],
 restaurant:['명가','มยองกา','မယောင်းဂါ'],
 languageLabel:['언어','ภาษา','ဘာသာစကား'],
 appearance:['화면 테마','ธีมหน้าจอ','မျက်နှာပြင် အရောင်'],
 light:['밝게','สว่าง','အလင်း'],
 dark:['어둡게','มืด','အမှောင်'],
 staffLogin:['직원 로그인','เข้าสู่ระบบพนักงาน','ဝန်ထမ်း ဝင်ရန်'],
 signIn:['로그인','เข้าสู่ระบบ','ဝင်ရန်'],
 loading:['불러오는 중…','กำลังโหลด…','ဖွင့်နေပါသည်…'],
 tableGuest:['테이블 주문','สั่งอาหารที่โต๊ะ','စားပွဲမှာ အော်ဒါတင်ရန်'],
 tableClosed:['테이블의 활성 QR 코드를 스캔하거나 캐시어에게 문의하세요.','สแกนคิวอาร์โค้ดที่โต๊ะหรือสอบถามแคชเชียร์','စားပွဲရှိ QR ကုဒ်ကို စကင်ဖတ်ပါ သို့မဟုတ် ငွေရှင်းကောင်တာကို မေးပါ။'],
 personalPassword:['개인 비밀번호 (설정된 경우)','รหัสผ่านส่วนตัว (ถ้ามี)','ကိုယ်ပိုင် စကားဝှက် (သတ်မှတ်ထားလျှင်)'],
 signOut:['로그아웃','ออกจากระบบ','ထွက်မည်'],
 small:['소','เล็ก','အသေး'],
 large:['대','ใหญ่','အကြီး'],
 employeeLoginError:['직원번호와 비밀번호를 확인해 주세요.','ตรวจสอบรหัสพนักงานและรหัสผ่าน','ဝန်ထမ်းနံပါတ်နှင့် စကားဝှက်ကို စစ်ဆေးပါ။'],
 tooMany:['잠시 후 다시 시도해 주세요.','โปรดลองอีกครั้งในภายหลัง','ခဏစောင့်ပြီး ထပ်ကြိုးစားပါ။'],
 searchMenu:['메뉴 검색','ค้นหาเมนู','မီနူး ရှာရန်'],
 noMatchingMenu:['검색 결과가 없습니다.','ไม่พบเมนูที่ตรงกัน','ကိုက်ညီသော မီနူး မတွေ့ပါ။'],
 orderChanged:['주문 내용이 바뀌었습니다. 다시 불러와 주세요.','ออเดอร์มีการเปลี่ยนแปลง โปรดโหลดใหม่','အော်ဒါ ပြောင်းလဲထားပါသည်။ ပြန်ဖွင့်ပေးပါ။'],
 sessionEnded:['세션이 종료되었습니다. 직원번호로 다시 로그인해 주세요.','เซสชันสิ้นสุดแล้ว โปรดเข้าสู่ระบบด้วยรหัสพนักงานอีกครั้ง','ဝင်ထားသည့်အချိန် ကုန်ဆုံးပါပြီ။ ဝန်ထမ်းနံပါတ်ဖြင့် ပြန်ဝင်ပါ။'],
});
const guestMode=location.pathname==='/table-order';
const guestKey='myengga-table-order-token';
const draftKey=guestMode?'myengga-table-order-draft':'myengga-order-draft';
const languageKey=guestMode?'myengga-table-order-language':'myengga-order-language';
let guestToken='';
if(guestMode){
 guestToken=location.hash.slice(1)||sessionStorage.getItem(guestKey)||'';
 if(location.hash){
  sessionStorage.setItem(guestKey,guestToken);
  history.replaceState(null,'',location.pathname);
 }
 addEventListener('hashchange',()=>location.reload());
}
const guestEnglish={
 title:'Table order',restaurant:'Myeongga',languageLabel:'Language',appearance:'Appearance',light:'Light',dark:'Dark',
 loading:'Loading menu…',table:'Table',tableGuest:'Table order',tableClosed:'Scan an active QR code at your table or ask the cashier.',
 searchMenu:'Search menu',noMatchingMenu:'No matching dishes.',size:'Size',small:'Small',large:'Large',quantity:'Quantity',
 requests:'Special requests',note:'Note',cancel:'Close',add:'Add to basket',cart:'Basket',remove:'Remove',empty:'Your basket is empty.',
 previous:'Previous order',subtotal:'This order',total:'Total',back:'Back',confirm:'Submit order',success:'Order received',
 cashierWait:'Waiting for the cashier to confirm',addon:'Add another order',sending:'Submitting…',refresh:'Refresh',
 orderChanged:'The order has changed. Refresh and try again.',tooMany:'Please wait and try again.',error:'Unable to complete the request.',
};
messages.cartPreserved=['장바구니는 유지됩니다. 담긴 수량을 확인한 뒤 새로 불러오고 다시 보내세요.','ตะกร้ายังคงอยู่ โปรดตรวจจำนวน โหลดข้อมูลใหม่ แล้วส่งอีกครั้ง','ခြင်းတောင်းကို ထိန်းထားသည်။ အရေအတွက်စစ်ပြီး ပြန်ဖွင့်ကာ ပြန်ပို့ပါ။'];
messages.basketRestored=['저장된 장바구니입니다. 수량을 확인한 뒤 보내세요.','นี่คือตะกร้าที่บันทึกไว้ โปรดตรวจจำนวนก่อนส่ง','သိမ်းထားသောခြင်းတောင်းဖြစ်သည်။ မပို့မီ အရေအတွက်စစ်ပါ။'];
guestEnglish.basketRestored='This is your saved basket. Check the quantities before sending.';
messages.basketQuantity=['장바구니의 이 메뉴 수량: {n}개','จำนวนเมนูนี้ในตะกร้า: {n}','ခြင်းတောင်းရှိ ဤမီနူးအရေအတွက်: {n}'];
guestEnglish.cartPreserved='Your basket is kept. Check the quantities, reload the order, then send again.';guestEnglish.basketQuantity='Quantity of this item in your basket: {n}';
let lang=sessionStorage.getItem(languageKey)||'th',step='loading',config,employee,table,existing=null,cart=[],category='0',menuQuery='',requestId=crypto.randomUUID(),floor=1,busy=false,draftRevision=0,cartSave=Promise.resolve(),orderRequests={},wholeEditor=null;
const root=document.querySelector('#order-screen'),message=document.querySelector('#order-message'),dialog=document.querySelector('#quantity-dialog'),language=document.querySelector('#order-language');
const index=()=>({ko:0,th:1,my:2})[lang],t=k=>(lang==='en'?(guestEnglish[k]??messages[k]?.[1]):messages[k]?.[index()])||k,el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n},button=(text,fn,cls='')=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b};
const floorLabel=n=>lang==='en'?'Floor '+n:n===1||n===2?t('floor'+n):[n+'층','ชั้น '+n,'အထပ် '+n][index()];
const money=n=>new Intl.NumberFormat(lang==='my'?'my-MM':lang==='ko'?'ko-KR':'th-TH',{minimumFractionDigits:0,maximumFractionDigits:2}).format(n/100)+(lang==='my'?' ဘတ်':' ฿'),name=o=>o?.[lang]||o?.th||o?.ko||'';
function localizeHeader(){
 document.title=t('title');
 language.setAttribute('aria-label',t('languageLabel'));
 document.querySelector('#order-app header img').alt=t('restaurant');
 const theme=document.querySelector('#order-app .theme-switch');
 if(theme){
  theme.setAttribute('aria-label',t('appearance'));
  theme.querySelector('[data-color-theme=white]').textContent=t('light');
  theme.querySelector('[data-color-theme=black]').textContent=t('dark');
 }
}
function variantLabel(variant){
 if(variant.label==='S')return t('small');
 if(variant.label==='L')return t('large');
 return /^\d[\d,.]* ฿$/.test(variant.label)?'':variant.label;
}
document.addEventListener('DOMContentLoaded',localizeHeader);
if(guestMode){const option=el('option',null,'English');option.value='en';language.append(option);}
language.value=lang;language.onchange=()=>{lang=language.value;sessionStorage.setItem(languageKey,lang);draw()};
async function api(path,data){
 const headers={'X-Myengga-Device':window.__MG_DEVICE?.id||''};
 if(guestMode){
  path=path.replace('/api/pos/','/api/guest/');
  headers['X-Myengga-Guest']=guestToken;
 }
 const r=await fetch(path,data?{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(data)}:{headers});
 const result=await r.json();
 if(r.status===401&&guestMode){
  employee=null;table=null;cart=[];step='guest-closed';
  sessionStorage.removeItem(guestKey);
  if(dialog.open)dialog.close();
  draw();
  throw Object.assign(Error(t('tableClosed')),{sessionEnded:true});
 }
 if(r.status===401&&employee?.role==='staff'){
  employee=null;
  table=null;
  cart=[];
  step=config?.deviceRequired?'pair':'direct';
  if(dialog.open)dialog.close();
  draw();
  throw Object.assign(Error(t('sessionEnded')),{sessionEnded:true});
 }
 if(!r.ok)throw Object.assign(Error(result.error||t('error')),{status:r.status});
 return result;
}
function field(label,type='text',value=''){const l=el('label',null,label),i=el('input');i.type=type;i.value=value;l.append(i);return {label:l,input:i}}
function report(error){
 if(error.sessionEnded){if(!guestMode)message.textContent=t('sessionEnded');return;}
 if(lang==='ko'){message.textContent=error.message;return;}
 let key='error';
 if(error.status===429)key='tooMany';
 else if(error.status===409)key='orderChanged';
 else if([401,403].includes(error.status)){
  if(step==='employee'||step==='direct')key='employeeLoginError';
 }
 message.textContent=t(key);
}
async function load(){
 try{
  config=await api('/api/pos/config');
  employee=config.employee;
  if(guestMode){await pickTable(config.table);return;}
  if(employee?.role==='staff')step='floors';
  else if(config.deviceRequired&&!config.devicePaired)step='pair';
  else if(config.deviceRequired)step='employee';
  else step='direct';
  draw();
 }catch(error){
  const initial=step==='loading';
  if(initial){step=guestMode?'guest-closed':'direct';draw();}
  if(!(initial&&!guestMode&&[401,403].includes(error.status)))report(error);
 }
}
function draft(){if(!employee||!table)return;sessionStorage.setItem(draftKey,JSON.stringify({employee:employee.id,table:table.id,version:config.catalog.version,cart,requestId,orderRequests}));try{validateRequestDetails(orderRequests,true)}catch{return}if(config.webCommerce){const items=structuredClone(cart),details=structuredClone(orderRequests),tableId=table.id,version=config.catalog.version;cartSave=cartSave.catch(()=>{}).then(async()=>{const r=await api('/api/pos/cart',{tableId,items,catalogVersion:version,revision:draftRevision,...details});draftRevision=r.revision});cartSave.catch(report)}}
async function pickTable(value){try{await cartSave.catch(()=>{});table=value;const tableData=await api('/api/pos/table-order?table='+encodeURIComponent(table.id));existing=tableData.order;table.customerAllergies=tableData.customerAllergies||[];cart=[];orderRequests={};requestId=crypto.randomUUID();draftRevision=0;if(config.webCommerce){const d=await api('/api/pos/cart?table='+encodeURIComponent(table.id));draftRevision=d.revision;if(d.catalogVersion===config.catalog.version){cart=d.items;orderRequests={orderNote:d.orderNote||'',orderAllergy:d.orderAllergy||''}}}else{try{const d=JSON.parse(sessionStorage.getItem(draftKey));if(d.employee===employee.id&&d.table===table.id&&d.version===config.catalog.version){cart=d.cart;requestId=d.requestId;orderRequests=d.orderRequests||{}}}catch{}}step=guestMode&&cart.length?'cart':'menu';draw();if(guestMode&&cart.length)message.textContent=t('basketRestored');showCustomerAllergy()}catch(e){report(e)}}
function currentVariants(){return new Map(config.catalog.categories.flatMap(c=>c.items.flatMap(m=>m.variants.map(v=>[v.id,{...v,item:m}]))))}
function cartTotal(){const variants=currentVariants();return cart.reduce((s,x)=>s+(variants.get(x.menuId)?.priceMinor||0)*x.quantity,0)}
function productImage(item){
 const img=el('img');
 const source=/^https:\/\//.test(item.image)?item.image:'/'+item.image.replace(/^\//,'');
 img.src=/^\/assets\/.*\.jpg$/.test(source)?source.replace(/\.jpg$/,'.thumb.webp'):source;
 if(img.src!==source)img.onerror=()=>{img.onerror=null;img.src=source};
 img.alt='';
 return img;
}
function menuTile(item){
 const tile=button('',()=>quantity(item),'order-menu-item');
 const img=productImage(item);
 img.loading='lazy';
 const price=item.variants.length>1?money(Math.min(...item.variants.map(v=>v.priceMinor)))+' +':money(item.variants[0].priceMinor);
 tile.append(img,el('span','dish-name',numberedMenuName(item,name(item.name))),el('span','dish-price',price));
 return tile;
}
function quantity(item,entry=null,entryIndex=-1){
 const host=document.querySelector('#quantity-content');
 const heading=el('h2',null,numberedMenuName(item,name(item.name)));
 heading.id='quantity-title';
 const form=el('form');
 const options=el('select','order-variant-select');
 options.setAttribute('aria-label',t('size'));
 for(const variant of item.variants){
  const label=variantLabel(variant);
  const option=el('option',null,(label?label+' · ':'')+money(variant.priceMinor));
  option.value=variant.id;
  options.append(option);
 }
 if(entry)options.value=entry.menuId;

 const qty=field(t('quantity'),'number',entry?.quantity??1);
 qty.input.min='1';
 qty.input.max='99';
 qty.input.step='1';
 qty.input.inputMode='numeric';
 qty.input.required=true;

 const actions=el('div','order-actions');
 const add=el('button','primary',t('add'));
 add.type='submit';
 actions.append(button(t('cancel'),()=>dialog.close()),add);
 const productHeader=el('div','order-product-overview');
 const detail=el('div','order-product-detail');
 detail.append(heading);
 const description=item.description?.[lang];
 if(description)detail.append(el('p','order-product-description',description));
 detail.append(options);
 productHeader.append(productImage(item),detail);
 form.append(productHeader,qty.label);
 const requestsEditor=requestEditor({options:config.catalog.requestButtons||item.requestOptions,language:lang,initial:entry||{},guest:guestMode});form.append(requestsEditor.node);
 form.append(actions);
 form.onsubmit=event=>{
  event.preventDefault();
  if(!requestsEditor.valid())return;
  // Keep the order API shape and preserve details on older cart entries.
  const value={menuId:options.value,quantity:qty.input.valueAsNumber,unit:entry?.unit||'portion',...requestsEditor.value()};
  if(entryIndex>=0)cart[entryIndex]=value;
  else cart.push(value);
  requestId=crypto.randomUUID();
  draft();
  dialog.close();
  draw();
  const count=cart.filter(x=>x.menuId===value.menuId).reduce((n,x)=>n+Number(x.quantity),0);message.textContent=t('basketQuantity').replace('{n}',String(count));
 };
 host.replaceChildren(form);
 dialog.showModal();
}
function draw(){
 root.dataset.step=step;
 root.replaceChildren();showCustomerAllergy();if(config?.deliveryAllowed){const deliveryLink=el('a',null,({ko:'배달 주문',th:'ออเดอร์จัดส่ง',en:'Delivery orders',my:'ပို့ဆောင်ရေး အမှာစာများ'})[lang]||'Delivery orders');deliveryLink.href='/cashier#delivery';root.append(deliveryLink);}message.textContent='';document.documentElement.lang=lang;language.value=lang;localizeHeader();
 if(step==='guest-closed'){root.append(el('h1',null,t('tableGuest')),el('p',null,t('tableClosed')));return;}
 if(step==='loading'){root.append(el('p',null,t('loading')));return}
 if(step==='pair'){
  root.append(el('h1',null,t('connect')),el('p','device-number',window.__MG_DEVICE?.number||''));
  const code=field(t('pair'));code.input.inputMode='numeric';code.input.pattern='[0-9]{6}';code.input.maxLength=6;const form=el('form');form.append(code.label);const b=el('button','primary',t('connect'));b.type='submit';form.append(b);form.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await api('/api/pos/pair',{code:code.input.value,clientDeviceId:window.__MG_DEVICE?.id});await load()}catch(e){report(e);b.disabled=false}};root.append(form);return;
 }
 if(step==='direct'||step==='employee'){
  const direct=step==='direct',account=direct&&['account','numbered'].includes(config.orderLoginMode);
  const code=field(t(account?'accountId':'employeeCode')),password=field(t(direct?'password':'personalPassword'),'password');if(account){code.input.placeholder=config.orderLoginMode==='numbered'?'0001': 'staff';}
  code.input.autocomplete='username';
  code.input.autocapitalize='none';
  code.input.required=true;
  code.input.maxLength=30;
  password.input.autocomplete='current-password';
  password.input.required=direct;
  password.input.maxLength=100;
  const form=el('form'),submit=el('button','primary',t(direct?'signIn':'next'));
  submit.type='submit';
  form.append(code.label,password.label,submit);
  form.onsubmit=async event=>{
   event.preventDefault();
   submit.disabled=true;
   try{
    await api('/api/pos/login',{code:code.input.value.trim(),password:password.input.value,direct,clientDeviceId:window.__MG_DEVICE?.id});
    await load();
   }catch(error){report(error);submit.disabled=false}
  };
  root.append(el('h1',null,t(account?'orderAccountLogin':direct?'staffLogin':'employee')));if(account)root.append(el('p','order-login-help',t('orderAccountHelp')));root.append(form);
  return;
 }

 const identity=el('div','order-identity');
 const registeredName=employee.name&&![employee.code,'Employee '+employee.code,'Staff '+employee.code].includes(employee.name)?employee.name:'';
 const displayName='Staff Number '+employee.code+(registeredName?' · '+registeredName:'');
 identity.append(el('span',null,displayName+(config.deviceRequired===false?'':' · '+(config.device?.number||window.__MG_DEVICE?.number||''))),button(t('signOut'),logout));
 if(!guestMode)root.append(identity);
 if(step==='floors'){
  root.append(el('h1',null,t('floors')));const floors=el('div','floor-grid');for(const {number:n} of config.floors||[])floors.append(button(floorLabel(n),()=>{floor=n;step='tables';draw()},'primary'));root.append(floors);if(!config.floors?.length)root.append(el('p',null,t('noFloors')));return;
 }
 if(step==='tables'){
  root.append(el('h1',null,floorLabel(floor)+' · '+t('tables')),button(t('floors'),()=>{step='floors';draw()}));const grid=el('div','table-grid');const tables=config.tables.filter(x=>x.floor===floor).sort((a,b)=>a.number.localeCompare(b.number,undefined,{numeric:true}));for(const x of tables){const b=button(t('table')+' '+x.number,()=>pickTable(x)),info=layoutText(x,lang);if(info)b.append(el('small','table-layout-note',info));grid.append(b)}const quick=field('테이블 번호 / Table number','text');quick.input.inputMode='numeric';const open=()=>{const found=tables.find(x=>x.number.trim()===quick.input.value.trim());if(found)pickTable(found);else message.textContent='테이블 번호를 확인해 주세요.'};quick.input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();open()}};root.append(quick.label,button('테이블 찾기 / Find table',open),grid);if(!tables.length)root.append(el('p',null,t('noTables')));return;
 }
 root.append(el('h1','selected-table',floorLabel(table.floor)+' · '+t('table')+' '+table.number));const seating=layoutText(table,lang);if(seating)root.append(el('p','selected-table-layout',seating));
 if(step==='success'){
  root.append(el('h2',null,t('success')),el('p',null,existing.number),el('p',null,t('cashierWait')),el('strong','bill-total',money(existing.totalMinor)),button(t('addon'),()=>{step='menu';draw()},'primary'));if(!guestMode)root.append(button(t('another'),()=>{step='floors';draw()}));return;
 }
 if(step==='menu'){
  if(!guestMode)root.append(button('테이블 QR 발급·인쇄 / Print table QR',async()=>{try{const session=await api('/api/pos/table-qr',{method:'POST',body:JSON.stringify({tableId:table.id,action:'open'})});const [{buildTableQrTicketHtml},{printHtml80mm}]=await Promise.all([import('./table-qr-ticket.mjs'),import('./print-80mm.mjs')]);await printHtml80mm(buildTableQrTicketHtml(session),{onWarning:warning=>{message.textContent=warning}})}catch(error){message.textContent=error.message}},'primary'));
  const search=field(t('searchMenu'),'search',menuQuery);
  search.label.className='order-menu-search';
  search.input.enterKeyHint='search';
  search.input.autocomplete='off';
  const categories=el('div','order-categories');
  const grid=el('div','order-menu-grid');
  const empty=el('p',null,t('noMatchingMenu'));
  empty.setAttribute('role','status');
  const groups=config.catalog.categories;
  for(const group of groups){
   categories.append(button(name(group.name),()=>{
    category=group.id;
    menuQuery='';
    search.input.value='';
    renderItems();
   }));
  }
  function renderItems(){
   const term=menuQuery.trim().normalize('NFC').toLowerCase();
   const group=groups.find(group=>group.id===category)||groups[0];
   const items=term?groups.flatMap(group=>group.items.filter(item=>{
    if(/^\d+(?:-\d+)?$/.test(term))return menuNumber(item)===term;
    const terms=[menuNumber(item),...Object.values(item.name),...Object.values(item.description||{}),...Object.values(group.name)];
    return terms.some(value=>value?.normalize('NFC').toLowerCase().includes(term));
   })):group?.items||[];
   [...categories.children].forEach((choice,i)=>{
    const active=!term&&groups[i].id===group?.id;
    choice.classList.toggle('primary',active);
    choice.setAttribute('aria-pressed',String(active));
   });
   grid.replaceChildren(...[...items].sort(compareMenuNumbers).map(menuTile));
   empty.hidden=items.length>0;
  }
  search.input.oninput=()=>{menuQuery=search.input.value;renderItems()};
  root.append(search.label,categories,grid,empty);
  renderItems();
  const bar=el('div','cart-bar');if(!guestMode)bar.append(button(t('tables'),()=>{step='tables';draw()}));bar.append(button(t('cart')+' · '+cart.reduce((n,x)=>n+x.quantity,0)+' · '+money(cartTotal()),()=>{step='cart';draw()},'primary'));root.append(bar);return;
 }
 if(step==='cart'){
  root.append(el('h2',null,t('cart')));const variants=currentVariants();cart.forEach((x,i)=>{const v=variants.get(x.menuId);if(!v)return;const row=el('article','cart-row');row.append(el('strong',null,numberedMenuName(v.item,name(v.item.name))+(variantLabel(v)?' · '+variantLabel(v):'')),el('p',null,x.quantity+' × '+money(v.priceMinor)+' · '+money(v.priceMinor*x.quantity)));const requests=v.item.requestOptions.filter(option=>x.requestOptionIds?.includes(option.id)).map(name);
   if(x.allergy)requests.push('⚠ '+allergyText(x.allergy,lang));if(x.note)requests.push(x.note);if(requests.length)row.append(el('small',null,requests.join(' · ')));const actions=el('div','order-actions');actions.append(button(t('quantity'),()=>quantity(v.item,x,i)),button(t('remove'),()=>{cart.splice(i,1);requestId=crypto.randomUUID();draft();draw()}));row.append(actions);root.append(row)});
  if(existing?.orderAllergy)root.append(el('p','allergy-banner','⚠ '+allergyText(existing.orderAllergy,lang)));
  wholeEditor=requestEditor({options:config.catalog.requestButtons,language:lang,whole:true,guest:guestMode,initial:{note:orderRequests.orderNote,allergy:orderRequests.orderAllergy},onChange:()=>{orderRequests=wholeRequestValue(wholeEditor);requestId=crypto.randomUUID();draft()}});root.append(wholeEditor.node);
  if(!cart.length)root.append(el('p',null,t('empty')));if(existing)root.append(el('p',null,t('previous')+' '+money(existing.totalMinor)));root.append(el('p',null,t('subtotal')+' '+money(cartTotal())),el('strong','bill-total',t('total')+' '+money(existing&&!existing.finance?(existing.totalMinor+cartTotal()):financeAmounts((existing?.menuTotalMinor||0)+cartTotal(),existing?.finance?.policy||config.financePolicy).payableMinor)),button(t('back'),()=>{step='menu';draw()}));const send=button(t('confirm'),submit,'primary');send.disabled=!cart.length||busy;root.append(send);
 }
}
async function submit(){if(busy||!cart.length||wholeEditor&&!wholeEditor.valid())return;orderRequests=wholeRequestValue(wholeEditor);busy=true;draw();message.textContent=t('sending');try{draft();await cartSave;const payload={requestId,catalogVersion:config.catalog.version,items:cart,...orderRequests};let r;if(existing)r=await api('/api/pos/order',{...payload,id:existing.id,revision:existing.revision,action:'append'});else r=await api('/api/pos/orders',{...payload,tableId:table.id});existing=r.order;cart=[];orderRequests={};requestId=crypto.randomUUID();sessionStorage.removeItem(draftKey);step='success';draw()}catch(e){if(e.status===409&&!e.sessionEnded){step='cart';draw();message.textContent=t('cartPreserved')}else report(e);if(!e.sessionEnded)root.append(button(t('refresh'),async()=>{try{existing=(await api('/api/pos/table-order?table='+table.id)).order;const updated=await api('/api/pos/config');if(updated.catalog.version!==config.catalog.version){cart=[];requestId=crypto.randomUUID();sessionStorage.removeItem(draftKey)}config=updated;step='cart';draw();message.textContent=t('cartPreserved')}catch(error){report(error)}}))}finally{busy=false;root.querySelectorAll('button').forEach(b=>b.disabled=false)}}
async function logout(){try{await api(config.deviceRequired?'/api/pos/logout':'/api/pos/access/logout',{});employee=null;table=null;cart=[];sessionStorage.removeItem(draftKey);await load()}catch(e){report(e)}}
draw();
load();

function showCustomerAllergy(){document.getElementById('customer-allergy-warning')?.remove();if(!table?.customerAllergies?.length)return;const p=document.createElement('p');p.id='customer-allergy-warning';p.className='allergy-banner';p.textContent='⚠ '+ew('allergy',lang)+' : '+table.customerAllergies.join(' / ');document.body.prepend(p)}
