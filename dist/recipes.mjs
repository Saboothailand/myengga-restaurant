import {translated,recipeLabel} from './recipe-languages.mjs';
import {tastingView,recipeDate,timingText,partLabel} from './recipe-reading.mjs?v=20261211-m-codes';
import {recipePrintButton} from './recipe-print.mjs?v=20261211-clear-codes';
// Kitchen recipe viewer: read-only, 4 languages, no prices.
const LANGS=[['ko','한국어'],['th','ไทย'],['en','English'],['my','မြန်မာ']];
const T={
 title:{ko:'주방 레시피',th:'สูตรอาหารในครัว',en:'Kitchen recipes',my:'မီးဖိုချောင် ချက်နည်းများ'},
 login:{ko:'관리자 계정으로 로그인',th:'เข้าสู่ระบบด้วยบัญชีผู้ดูแล',en:'Sign in with your administrator account',my:'စီမံခန့်ခွဲသူအကောင့်ဖြင့် ဝင်ပါ'},
 id:{ko:'아이디',th:'รหัสบัญชี',en:'Account ID',my:'အကောင့် ID'},
 password:{ko:'비밀번호',th:'รหัสผ่าน',en:'Password',my:'စကားဝှက်'},
 signIn:{ko:'로그인',th:'เข้าสู่ระบบ',en:'Sign in',my:'ဝင်မည်'},
 logout:{ko:'로그아웃',th:'ออกจากระบบ',en:'Sign out',my:'ထွက်မည်'},
 search:{ko:'메뉴 이름·관리 코드로 찾기',th:'ค้นหาชื่อเมนูหรือหมายเลข',en:'Search by name, code or menu number',my:'အမည် သို့မဟုတ် နံပါတ်ဖြင့် ရှာရန်'},
 menus:{ko:'메뉴 레시피',th:'สูตรเมนู',en:'Menu recipes',my:'မီနူး ချက်နည်း'},
 preps:{ko:'공통 소스·육수',th:'ซอสและน้ำซุปพื้นฐาน',en:'Sauces & broths',my:'ဆော့စ်နှင့် ဟင်းရည်'},
 all:{ko:'전체',th:'ทั้งหมด',en:'All',my:'အားလုံး'},
 ingredients:{ko:'재료',th:'วัตถุดิบ',en:'Ingredients',my:'ပါဝင်ပစ္စည်း'},
 steps:{ko:'조리 순서',th:'ขั้นตอนการทำ',en:'Steps',my:'ချက်ပြုတ်ပုံ အဆင့်များ'},
 note:{ko:'메모',th:'หมายเหตุ',en:'Notes',my:'မှတ်ချက်'},
 minutes:{ko:'분',th:'นาที',en:'min',my:'မိနစ်'},
 yield:{ko:'완성량',th:'ปริมาณที่ได้',en:'Makes',my:'ထွက်ရှိမှု'},
 selling:{ko:'판매 중',th:'ขายอยู่',en:'On sale',my:'ရောင်းနေသည်'},
 seasonal:{ko:'시즌',th:'ตามฤดูกาล',en:'Seasonal',my:'ရာသီအလိုက်'},
 stopped:{ko:'판매 중단',th:'หยุดขาย',en:'Stopped',my:'ရပ်ထားသည်'},
 showStopped:{ko:'중단 메뉴도 보기',th:'แสดงเมนูที่หยุดขายด้วย',en:'Show stopped items',my:'ရပ်ထားသော မီနူးများကိုလည်း ပြရန်'},
 back:{ko:'← 목록',th:'← กลับ',en:'← Back',my:'← နောက်သို့'},
 empty:{ko:'아직 확정된 레시피가 없습니다.',th:'ยังไม่มีสูตรอาหาร',en:'No confirmed recipes yet.',my:'ချက်နည်း မရှိသေးပါ။'},
 removed:{ko:'(보관된 재료)',th:'(วัตถุดิบที่ถูกเก็บ)',en:'(archived item)',my:'(သိမ်းထားသော ပစ္စည်း)'},
 loadFail:{ko:'불러오지 못했습니다. 다시 시도해 주세요.',th:'โหลดไม่สำเร็จ กรุณาลองใหม่',en:'Could not load. Please try again.',my:'ဖွင့်၍ မရပါ။ ထပ်ကြိုးစားပါ။'},
 print:{ko:'인쇄',th:'พิมพ์',en:'Print',my:'ပုံနှိပ်'}
};
const UNIT={g:{ko:'g',th:'g',en:'g',my:'g'},ml:{ko:'ml',th:'ml',en:'ml',my:'ml'},ea:{ko:'개',th:'ชิ้น',en:'pcs',my:'ခု'}};
let lang=localStorage.getItem('mg-recipe-lang')||(navigator.language||'').slice(0,2);if(!LANGS.some(([c])=>c===lang))lang='ko';
let data=null,view={tab:'menus',category:'',query:'',stopped:false,open:null,variant:0};
const root=document.querySelector('#root'),status=document.querySelector('#status'),logout=document.querySelector('#logout');
const t=k=>T[k]?.[lang]||T[k]?.ko||k;
const pick=w=>translated(w,lang);
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
const qty=n=>Number(n).toLocaleString(lang==='my'?'en':lang,{maximumFractionDigits:2});
async function api(path,body){
 const r=await fetch(path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Myengga-Device':window.__MG_DEVICE?.id||''},body:body?JSON.stringify(body):undefined});
 const d=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(d.error||t('loadFail'));e.status=r.status;throw e}return d;
}
function langs(){const box=document.querySelector('#langs');box.replaceChildren(...LANGS.map(([c,n])=>{const b=el('button',null,n);b.setAttribute('aria-pressed',String(c===lang));b.onclick=()=>{lang=c;localStorage.setItem('mg-recipe-lang',c);render()};return b}))}
function login(){
 logout.hidden=true;const f=el('form','login'),h=el('h2',null,t('login'));
 const id=el('label',null,t('id')),idIn=el('input');idIn.name='username';idIn.value='admin';idIn.autocapitalize='none';idIn.required=true;idIn.autocomplete='username';id.append(idIn);
 const pw=el('label',null,t('password')),pwIn=el('input');pwIn.type='password';pwIn.required=true;pwIn.autocomplete='current-password';pw.append(pwIn);
 const go=el('button','primary',t('signIn'));go.type='submit';
 f.append(h,id,pw,go);f.onsubmit=async e=>{e.preventDefault();go.disabled=true;status.textContent='';try{await api('/api/auth/password',{username:idIn.value.trim(),password:pwIn.value});await load()}catch(err){status.textContent=err.message;go.disabled=false}};
 root.replaceChildren(f);
}
function badge(s,recipeOnly=false){const labels={selling:{ko:'사용 중',th:'ใช้งานอยู่',en:'In use',my:'အသုံးပြုနေသည်'},seasonal:{ko:'계절 반찬',th:'เครื่องเคียงตามฤดูกาล',en:'Seasonal side dish',my:'ရာသီအလိုက်'},stopped:{ko:'사용 중단',th:'หยุดใช้งาน',en:'Not in use',my:'ရပ်ထားသည်'}};return el('span','badge '+s,recipeOnly?(labels[s]?.[lang]||labels[s]?.ko||t(s)):t(s))}
function lineRows(lines,parts=[]){
 const table=el('table');
 for(const l of lines){const tr=el('tr'),name=el('td');name.textContent=(l.part?partLabel(l.part,parts,lang)+' · ':'')+(l.name?pick(l.name):t('removed'));if(l.type==='prep')name.append(' ',el('small',null,'· '+t('preps')));if(l.note)name.append(el('br'),el('small',null,l.note));tr.append(name,el('td','q',qty(l.quantity)+' '+(UNIT[l.unit]?.[lang]||l.unit)));table.append(tr)}
 return table;
}
function stepList(steps,parts=[]){const ol=el('ol','steps');for(const s of steps||[]){const li=el('li');if(s.part)li.append(el('strong',null,partLabel(s.part,parts,lang)+' · '));if(s.timing)li.append(el('strong',null,timingText(s.timing,lang)));li.append(el('div',null,pick(s.text)));if(s.image){const img=el('img');img.src=s.image;img.alt='';img.loading='lazy';li.append(img)}ol.append(li)}return ol}
function detailMenu(item){
 const box=el('div','detail'),back=el('button','back',t('back'));back.onclick=()=>{view.open=null;render()};
 const h=el('h2',null,(item.number?item.number+'. ':'')+pick(item.name));h.append(el('span','recipe-version','V'+item.revision),badge(item.status,item.recipeOnly));
 box.append(back,...(item.code?[el('p','recipe-menu-code',item.code)]:[]),h,el('p','muted',recipeLabel('확정 레시피',lang)+' v'+(item.revision||'')+' · '+recipeDate(item.updatedAt,lang)));
 if(item.confirmedAt)box.append(el('p','muted',recipeLabel('확정일',lang)+' '+recipeDate(item.confirmedAt,lang)));
 const actions=el('div','recipe-actions');if(data.canManageRecipes===true){const manage=el('a','recipe-action',recipeLabel('글쓰기 · 버전 관리',lang));manage.href='/admin/recipes?menu='+encodeURIComponent(item.id);actions.append(manage)}const print=recipePrintButton(item,{title:item.name,revision:item.revision,date:item.updatedAt,language:lang,edition:'confirmed',buttonLabel:recipeLabel('인쇄 · PDF',lang)});print.classList.add('recipe-action');actions.append(print);box.append(actions);
 if(pick(item.content)){const content=el('div','note',pick(item.content));box.append(el('h3',null,recipeLabel('레시피 본문',lang)),content)}
 if(item.prepTimeMinutes)box.append(el('p','muted','⏱ '+item.prepTimeMinutes+' '+t('minutes')));
 const pics=[item.image,...(item.images||[])].filter(Boolean);if(pics.length){const p=el('div','photos');for(const s of pics){const i=el('img');i.src=s.startsWith('assets/')?'/'+s:s;i.alt='';i.loading='lazy';p.append(i)}box.append(p)}
 if(item.variants.length){
  if(item.variants.length>1){const v=el('div','variants');item.variants.forEach((x,i)=>{const b=el('button',null,x.label||String(i+1));b.setAttribute('aria-pressed',String(i===view.variant));b.onclick=()=>{view.variant=i;render()};v.append(b)});box.append(v)}
  const variant=item.variants[Math.min(view.variant,item.variants.length-1)];box.append(el('h3',null,t('ingredients')),lineRows(variant.lines,item.parts));
 }
 if(item.steps?.length)box.append(el('h3',null,t('steps')),stepList(item.steps,item.parts));
 if(Array.isArray(item.kitchenNotes)){if(item.kitchenNotes.length){const notes=el('ol','note');for(const [index,memo] of item.kitchenNotes.entries())notes.append(el('li',null,pick(item.kitchenNotesI18n?.[index]||{ko:memo})));box.append(el('h3',null,t('note')),notes)}}else if(pick(item.note))box.append(el('h3',null,t('note')),el('div','note',pick(item.note)));
 box.append(tastingView(item.tasting,lang));

 return box;
}
function detailPrep(p){
 const box=el('div','detail'),back=el('button','back',t('back'));back.onclick=()=>{view.open=null;render()};
 box.append(back,el('h2',null,pick(p.name)),el('p','muted',t('yield')+': '+qty(p.yieldQuantity)+' '+(UNIT[p.yieldUnit]?.[lang]||p.yieldUnit)));
 if(p.image){const i=el('img');i.src=p.image;i.alt='';i.style.maxWidth='420px';i.style.width='100%';i.style.borderRadius='8px';box.append(i)}
 box.append(el('h3',null,t('ingredients')),lineRows(p.lines));
 if(p.steps?.length)box.append(el('h3',null,t('steps')),stepList(p.steps));
 if(pick(p.note))box.append(el('h3',null,t('note')),el('div','note',pick(p.note)));
 return box;
}
function render(){
 document.documentElement.lang=lang;document.title='명가 · '+t('title');document.querySelector('#title').textContent=t('title');logout.textContent=t('logout');langs();
 if(!data)return;
 logout.hidden=false;
 if(view.open){const found=view.open.kind==='prep'?data.preps.find(p=>p.id===view.open.id):data.categories.flatMap(c=>c.items).find(i=>i.id===view.open.id);if(found){root.replaceChildren(view.open.kind==='prep'?detailPrep(found):detailMenu(found));return}view.open=null}
 const tabs=el('div','tabs chips');for(const k of ['menus','preps']){const b=el('button',null,t(k));b.setAttribute('aria-pressed',String(view.tab===k));b.onclick=()=>{view.tab=k;render()};tabs.append(b)}
 const tools=el('div','tools'),q=el('input');q.type='search';q.placeholder=t('search');q.value=view.query;q.oninput=()=>{view.query=q.value;drawGrid()};tools.append(q);
 const nodes=[tabs,tools];
 const grid=el('div','grid');
 if(view.tab==='menus'){
  const stop=el('label');const cb=el('input');cb.type='checkbox';cb.checked=view.stopped;cb.onchange=()=>{view.stopped=cb.checked;drawGrid()};stop.append(cb,' '+t('showStopped'));tools.append(stop);
  const chips=el('nav','chips categories');chips.setAttribute('aria-label',t('menus'));const all=el('button',null,t('all'));all.setAttribute('aria-pressed',String(!view.category));all.onclick=()=>{view.category='';render()};chips.append(all);
  for(const c of data.categories){const b=el('button',null,pick(c.name));b.setAttribute('aria-pressed',String(view.category===c.id));b.onclick=()=>{view.category=c.id;view.query='';render();root.querySelector('.chips.categories')?.scrollIntoView({block:'start'})};chips.append(b)}
  nodes.push(chips);
 }
 nodes.push(grid);root.replaceChildren(...nodes);
 function drawGrid(){
  const term=view.query.trim().toLowerCase(),match=(names,number,code)=>!term||Object.values(names||{}).some(n=>String(n).toLowerCase().includes(term))||String(number||'')===term||String(code||'').toLowerCase().includes(term);
  const cards=[];
  if(view.tab==='menus'){for(const c of data.categories){if(view.category&&c.id!==view.category)continue;for(const i of c.items){if(i.status==='stopped'&&!view.stopped)continue;if(!match(i.name,i.number,i.code))continue;const b=el('button','card'),img=el('img');img.alt='';img.loading='lazy';if(i.image)img.src=i.image.startsWith('assets/')?'/'+i.image:i.image;const d=el('div'),s=el('strong',null,(i.number?i.number+'. ':'')+pick(i.name));s.append(el('span','recipe-version','V'+i.revision));if(i.code)d.append(el('small','recipe-menu-code',i.code));d.append(s,badge(i.status,i.recipeOnly));b.append(img,d);b.onclick=()=>{view.open={kind:'menu',id:i.id};view.variant=0;render();scrollTo(0,0)};cards.push(b)}}}
  else for(const p of data.preps){if(!match(p.name))continue;const b=el('button','card'),d=el('div');d.append(el('strong',null,pick(p.name)),el('small',null,t('yield')+' '+qty(p.yieldQuantity)+' '+(UNIT[p.yieldUnit]?.[lang]||p.yieldUnit)));b.append(d);b.onclick=()=>{view.open={kind:'prep',id:p.id};render();scrollTo(0,0)};cards.push(b)}
  grid.replaceChildren(...(cards.length?cards:[el('p','muted',t('empty'))]));
 }
 drawGrid();
}
async function load(){
 status.textContent='';
 try{data=await api('/api/recipes');render()}catch(e){data=null;render();if(e.status===401||e.status===403){login();if(e.status===403)status.textContent=e.message}else status.textContent=e.message||t('loadFail')}
}
logout.onclick=async()=>{if(logout.disabled)return;logout.disabled=true;try{await api('/api/auth/logout',{});data=null;status.textContent='';render();login()}catch(e){status.textContent=e.message||t('loadFail')}finally{logout.disabled=false}};
render();load();
