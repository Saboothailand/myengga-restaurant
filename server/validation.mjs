import {defaultBookingRestaurant,validBookingRestaurant} from '../dist/reservation-restaurants.mjs';
import {validBookingPhone,validBookingEmail,bookingValidation} from '../dist/booking-validation.mjs';
import {validBusinessHours} from '../dist/business-hours.mjs';
import {need,safeUrl,email} from './security.mjs';
import {maxRequestOptions,requestLanguages} from '../dist/menu-requests.mjs';
const str=(s,max=10000)=>typeof s==='string'&&s.length<=max;
const localized=v=>v&&['ko','en','th'].every(k=>str(v[k]??''));
function validateRequests(options){
 const message='Each request option needs a unique ID and a label in Korean, Thai, English and Burmese.';
 need(Array.isArray(options)&&options.length<=maxRequestOptions,400,message);
 const ids=new Set();
 for(const option of options){
  need(option&&typeof option.id==='string'&&/^[a-z0-9-]{1,64}$/.test(option.id)&&!ids.has(option.id)
   &&requestLanguages.every(lang=>str(option[lang]??'',100)&&!/[\u0000-\u001f]/.test(option[lang]??'')),400,message);
  ids.add(option.id);
 }
}
export function validate(key,v){
 if(key==='site'){need(v&&Array.isArray(v.fields)&&v.fields.length<1500&&Array.isArray(v.hero)&&v.hero.length>=1&&v.hero.length<=12);for(const f of v.fields){need(/^(text|image|link)-[a-f0-9]{12}$/.test(f.id)&&['shared','index.html','menu.html','events.html','privacy.html','book.html'].includes(f.page)&&['text','image','link'].includes(f.type)&&localized(f.value));if(f.type==='link')for(const val of Object.values(f.value))need(/^(https:\/\/|mailto:|tel:)/.test(val)&&!/[<>\"\u0000-\u001f]/.test(val),400,'링크 주소를 확인해 주세요.');if(f.type==='image')for(const val of Object.values(f.value))need(safeUrl(val),400,'이미지 주소를 확인해 주세요.')}
 for(const h of v.hero)need(safeUrl(h.image)&&localized(h.title)&&localized(h.description)&&localized(h.eyebrow),400,'히어로 이미지와 문구를 확인해 주세요.');const s=v.settings;if(s?.purchaseContactName!==undefined)need(typeof s.purchaseContactName==='string'&&s.purchaseContactName.length<=80&&!/[\u0000-\u001f]/.test(s.purchaseContactName),400,'발주 담당자 이름을 확인하세요.');if(s?.purchasePoliteness!==undefined)need(['ครับ','ค่ะ'].includes(s.purchasePoliteness),400,'발주 끝인사 존칭을 확인하세요.');if(s?.businessHours)need(validBusinessHours(s.businessHours),400,'영업시간·휴무일을 확인해 주세요.');if(s?.photoReplacements)need(typeof s.photoReplacements==='object'&&!Array.isArray(s.photoReplacements)&&Object.entries(s.photoReplacements).length<=100&&Object.entries(s.photoReplacements).every(([k,v])=>/^[A-Za-z0-9._-]+$/.test(k)&&safeUrl(v)),400,'사진 교체 주소를 확인해 주세요.');if(s?.searchConsoleVerification)need(typeof s.searchConsoleVerification==='string'&&/^[A-Za-z0-9_-]{10,200}$/.test(s.searchConsoleVerification),400,'Google 소유권 인증 코드를 확인해 주세요.');if(s?.payrollLogoURL)need(safeUrl(s.payrollLogoURL)||/^\/assets\/[A-Za-z0-9._/-]+\.svg(?:\?v=\d+)?$/.test(s.payrollLogoURL),400,'급여 인쇄 로고 주소를 확인해 주세요.');if(s?.faviconURL)need(safeUrl(s.faviconURL)||/^\/favicon\.svg(?:\?v=\d+)?$/.test(s.faviconURL),400,'파비콘 이미지 주소를 확인해 주세요.');for(const key of ['kakaoId','lineId'])if(s?.[key])need(str(s[key],100)&&!/[\u0000-\u001f]/.test(s[key]),400,'메신저 ID를 확인해 주세요.');if(s?.brand)need(localized(s.brand));if(s?.description)need(localized(s.description));if(s?.mapURL)need(/^https:\/\/www\.google\.com\/maps/.test(s.mapURL)&&s.mapURL.length<2000,400,'Google 지도 주소를 확인해 주세요.');need(s&&(!s.restaurantEmail||email(s.restaurantEmail))&&(!s.fromEmail||email(s.fromEmail))&&(!s.privacyEmail||email(s.privacyEmail))&&(!s.gaId||/^G-[A-Z0-9]{6,15}$/.test(s.gaId))&&Number.isInteger(s.reservationRetentionDays)&&s.reservationRetentionDays>=30&&s.reservationRetentionDays<=365,400,'이메일·측정 ID·보관 기간을 확인해 주세요.');return v}
 if(key==='menu'){need(Array.isArray(v)&&v.length>0&&v.length<=40);let total=0;for(const c of v){need(str(c.label,80)&&(c.my===undefined||str(c.my,80))&&Array.isArray(c.items)&&(!c.slug||/^[a-z0-9-]{1,100}$/.test(c.slug)));if(c.names!==undefined)need(c.names&&typeof c.names==='object'&&!Array.isArray(c.names)&&['ko','th','en','my'].every(k=>str(c.names[k]??'',300)),400,'분류 번역 형식을 확인해 주세요.');for(const m of c.items){if(m.variantLabels!==undefined)need(Array.isArray(m.variantLabels)&&m.variantLabels.length<=20&&m.variantLabels.every(v=>v&&typeof v==='object'&&!Array.isArray(v)&&['ko','th','en','my'].every(k=>str(v[k]??'',300))),400,'옵션 번역 형식을 확인해 주세요.');need(++total<=500&&str(m.no,30)&&(!m.commerceId||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(m.commerceId))&&str(m.ko,150)&&m.ko.trim()&&str(m.en,300)&&str(m.th,300)&&(m.my===undefined||str(m.my,300))&&str(m.price,80)&&/^(?:(?:S|L)\s*)?\d[\d,]*(?:\.\d{1,2})?(?:\s*(?:\/|·|-)\s*(?:(?:S|L)\s*)?\d[\d,]*(?:\.\d{1,2})?)*$/.test(m.price)&&safeUrl(m.image),400,'메뉴 이름·가격·사진을 확인해 주세요.');if(m.requestOptions!==undefined)validateRequests(m.requestOptions);if(m.description!==undefined)need(m.description&&typeof m.description==='object'&&!Array.isArray(m.description)&&Object.entries(m.description).every(([lang,text])=>['ko','en','th','my'].includes(lang)&&str(text,600)),400,'Product descriptions must be 600 characters or fewer per language.')}}return v}
 if(key==='magazine'){need(Array.isArray(v)&&v.length<=300);const ids=new Set();for(const p of v){need((!p.slug||/^[a-z0-9-]{1,100}$/.test(p.slug))&&str(p.id,100)&&/^[a-z0-9-]+$/.test(p.id)&&!ids.has(p.id)&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&localized(p.title)&&localized(p.summary)&&localized(p.publisher||{ko:'',en:'',th:''})&&(!p.body||localized(p.body))&&(!p.imageCaption||localized(p.imageCaption))&&(!p.image||safeUrl(p.image))&&(!p.source||/^https:\/\//.test(p.source))&&(!p.video||/^https:\/\//.test(p.video))&&['draft','published',undefined].includes(p.status),400,'매거진 날짜·제목·주소를 확인해 주세요.');ids.add(p.id)}return v}
 need(false,400,'허용되지 않은 콘텐츠입니다.')}
export function reservationSpecialNotes(value){
 need(value===undefined||typeof value==='string'&&value.length<=1000,400,'특이사항은 1,000자 이하로 입력해 주세요.');
 return value?.trim()||'';
}
export function booking(b,{admin=false}={}){
 const language=['ko','en','th','my'].includes(b?.language)?b.language:'ko';
 const copy=bookingValidation[language]||bookingValidation.ko;
 need(b,400,copy.fields);
 const restaurant=b.restaurant===undefined?defaultBookingRestaurant:b.restaurant;
 need(validBookingRestaurant(restaurant),400,copy.fields);
 const specialNotes=admin?reservationSpecialNotes(b.specialNotes):'';
 const emailValue=typeof b.email==='string'?b.email.trim():b.email==null?'':null;
 const phone=typeof b.phone==='string'?b.phone.trim():admin&&b.phone==null?'':null;
 need(admin&&phone===''||validBookingPhone(b.phone),400,copy.phone);
 need(validBookingEmail(emailValue),400,copy.email);
 need(/^[a-f0-9-]{20,60}$/i.test(b.requestId||'')&&str(b.name,80)&&b.name.trim()&&str(b.notes||'',1000)&&
  (admin?['pending','confirmed'].includes(b.status):b.consent===true)&&['any','room','hall','group'].includes(b.space)&&
  Number.isInteger(Number(b.guests))&&Number(b.guests)>=1&&Number(b.guests)<=100&&/^\d{4}-\d{2}-\d{2}$/.test(b.date)&&
  /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time),400,copy.fields);
 const at=new Date(b.date+'T'+b.time+':00+07:00'),date=new Date(b.date+'T00:00:00Z'),now=Date.now();
 need(Number.isFinite(at.getTime())&&Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===b.date&&
  at.getTime()>now&&at.getTime()<now+366*86400000,400,copy.date);
 return {requestId:b.requestId,name:b.name.trim(),email:emailValue.toLowerCase(),phone,date:b.date,time:b.time,guests:Number(b.guests),
  space:restaurant===defaultBookingRestaurant?b.space:'any',notes:(b.notes||'').trim(),consent:!admin,contactRetentionConsent:!admin&&b.contactRetentionConsent===true,language,
  ...(admin?{source:'admin',initialStatus:b.status,...(specialNotes?{specialNotes}:{})}:{}),restaurant};
}
