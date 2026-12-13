import {requestPresets} from './menu-requests.mjs';
export const requestGroups={taste:{ko:'맛',th:'รสชาติ',en:'Taste',my:'အရသာ'},omit:{ko:'빼기',th:'ไม่ใส่',en:'Leave out',my:'မထည့်ရန်'},separate:{ko:'따로',th:'แยก',en:'On the side',my:'သီးသန့်'},other:{ko:'기타',th:'อื่น ๆ',en:'Other',my:'အခြား'},allergy:{ko:'알레르기',th:'แพ้อาหาร',en:'Allergy',my:'ဓာတ်မတည့်မှု'}};
const presetsById=new Map(requestPresets.map(option=>[option.id,option]));
const row=(id,group,ko,th,en,my)=>{const old=presetsById.get(id)||{};return {id,group,ko:ko??old.ko,th:th??old.th,en:en??old.en,my:my??old.my,hidden:false}};
export const defaultRequestButtons=[
 row('not-spicy','taste'),
 row('less-spicy','taste'),
 row('more-spicy','taste','더 맵게','เผ็ดมากขึ้น','More spicy','ပိုစပ်အောင် ချက်ပေးပါ'),
 row('less-salty','taste','덜 짜게','เค็มน้อย','Less salty','အငန်လျှော့ပါ'),
 row('without-meat','omit','고기 빼기','ไม่ใส่เนื้อสัตว์','No meat','အသား မထည့်ပါနှင့်'),
 row('without-scallions','omit'),
 row('without-garlic','omit','마늘 빼기','ไม่ใส่กระเทียม','No garlic','ကြက်သွန်ဖြူ မထည့်ပါနှင့်'),
 row('without-egg','omit','계란 빼기','ไม่ใส่ไข่','No egg','ကြက်ဥ မထည့်ပါနှင့်'),
 row('without-coriander','omit','고수 빼기','ไม่ใส่ผักชี','No coriander','နံနံပင် မထည့်ပါနှင့်'),
 row('sauce-on-side','separate'),
 row('broth-on-side','separate','국물 따로'),
 row('rice-on-side','separate','밥 따로','แยกข้าว','Rice on the side','ထမင်း သီးသန့်ထည့်ပါ'),
 row('serve-quickly','other','빨리 주세요','ขออาหารเร็วหน่อย','As soon as possible','အမြန်ချပေးပါ'),
 row('child-friendly','other','아이용(덜 맵게·작게)','สำหรับเด็ก (เผ็ดน้อย ชิ้นเล็ก)','For children (mild, small pieces)','ကလေးအတွက် (အစပ်လျှော့၊ သေးသေးလှီး)'),
 row('takeaway','other','포장','ใส่กล่องกลับบ้าน','Takeaway','ပါဆယ်ထုပ်ပေးပါ'),
 row('allergy','allergy','알레르기','แพ้อาหาร','Allergy','ဓာတ်မတည့်မှု'),
];
export const requestText=(values,language='ko')=>values?.[language]||values?.ko||values?.en||'';
export const requestUi={
 requests:{ko:'요청 사항',th:'คำขอพิเศษ',en:'Special requests',my:'အထူးမှာကြားချက်များ'},
 whole:{ko:'주문 전체 요청',th:'คำขอสำหรับทั้งออเดอร์',en:'Whole-order requests',my:'အော်ဒါတစ်ခုလုံးအတွက် မှာကြားချက်'},
 question:{ko:'무엇에 알레르기가 있나요?',th:'แพ้อาหารอะไรบ้าง?',en:'What are you allergic to?',my:'မည်သည့်အစားအစာနှင့် ဓာတ်မတည့်ပါသလဲ။'},
 required:{ko:'알레르기 내용을 입력해 주세요.',th:'โปรดระบุอาหารที่แพ้',en:'Enter the allergy details.',my:'ဓာတ်မတည့်သည့်အစားအစာကို ဖြည့်ပါ။'},
 note:{ko:'메모 (최대 100자 · 번역하지 않음)',th:'หมายเหตุ (สูงสุด 100 ตัวอักษร ไม่แปล)',en:'Note (100 characters, not translated)',my:'မှတ်ချက် (စာလုံး ၁၀၀ အထိ၊ ဘာသာမပြန်ပါ)'},
 guest:{ko:'알레르기가 있으면 직원에게도 꼭 말씀해 주세요.',th:'หากแพ้อาหาร โปรดแจ้งพนักงานด้วย',en:'If you have an allergy, please also tell a member of staff.',my:'အစားအစာနှင့် ဓာတ်မတည့်ပါက ဝန်ထမ်းကိုလည်း အသိပေးပါ။'},
};
export const allergens=[
 {id:'pn',ko:'땅콩',th:'ถั่วลิสง',en:'Peanuts',my:'မြေပဲ'},
 {id:'cr',ko:'갑각류(새우·게)',th:'สัตว์น้ำเปลือกแข็ง (กุ้ง ปู)',en:'Crustaceans (shrimp, crab)',my:'ပုစွန်၊ ကဏန်း'},
 {id:'sf',ko:'해산물',th:'อาหารทะเล',en:'Seafood',my:'ပင်လယ်စာ'},
 {id:'eg',ko:'계란',th:'ไข่',en:'Eggs',my:'ကြက်ဥ'},
 {id:'mk',ko:'우유',th:'นม',en:'Milk',my:'နို့'},
 {id:'wh',ko:'밀',th:'ข้าวสาลี',en:'Wheat',my:'ဂျုံ'},
 {id:'sy',ko:'콩',th:'ถั่วเหลือง',en:'Soy',my:'ပဲပုပ်'},
 {id:'ss',ko:'참깨',th:'งา',en:'Sesame',my:'နှမ်း'},
];
export function parseAllergy(value=''){const m=/^@a\[([a-z,]+)\](?: (.*))?$/s.exec(value);if(!m)return {codes:[],text:value};const codes=m[1].split(',');if(codes.some(id=>!allergens.some(a=>a.id===id)))return {codes:[],text:value};return {codes:[...new Set(codes)],text:m[2]||''}}
export function encodeAllergy(codes,text=''){return codes.length?'@a['+[...new Set(codes)].join(',')+']'+(text.trim()?' '+text.trim():''):text.trim()}
export function allergyText(value,language='ko'){const {codes,text}=parseAllergy(value);return [...codes.map(id=>requestText(allergens.find(a=>a.id===id),language)),text].filter(Boolean).join(' / ')}
export function allergyEntries(order,language='ko'){const values=[...(order.orderAllergy?[order.orderAllergy]:[]),...(order.lines||[]).filter(l=>l.allergy).map(l=>l.allergy)].filter((x,i,a)=>a.indexOf(x)===i);return values.map(v=>Array.isArray(language)?[...new Set(language.map(l=>allergyText(v,l)))].join(' / '):allergyText(v,language))}
export const hasAllergy=order=>allergyEntries(order).length>0;
export function validateRequestDetails(input={},whole=false){
 const noteKey=whole?'orderNote':'note',allergyKey=whole?'orderAllergy':'allergy',flagKey=whole?'orderAllergyRequested':'allergyRequested';
 for(const key of [noteKey,allergyKey])if(input[key]!==undefined&&(typeof input[key]!=='string'||input[key].length>100||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(input[key])))throw Object.assign(Error('Request notes must be 100 characters or fewer.'),{status:400});
 if(input[flagKey]!==undefined&&typeof input[flagKey]!=='boolean')throw Object.assign(Error('Invalid allergy request.'),{status:400});
 const note=input[noteKey]||'',allergy=(input[allergyKey]||'').trim();
 if(input[flagKey]&&!allergy)throw Object.assign(Error('Enter the allergy details.'),{status:400});
 return {[noteKey]:note,[allergyKey]:allergy};
}
