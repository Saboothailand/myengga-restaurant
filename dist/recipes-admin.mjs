import {ingredientCategories} from './ingredient-categories.mjs';
import {missingCounts,translatableFields} from './recipe-languages.mjs';
import {importButton} from './csv-import.mjs';
import {ot} from './operations-i18n.mjs';
import {recipeCostSummary} from './recipe-costing.mjs?v=20261211-cost-summary';
import {TASTE,recipeDate,recipeReading} from './recipe-reading.mjs?v=20261211-m-codes';
import {recipePrintButton} from './recipe-print.mjs?v=20261211-clear-codes';
// Admin recipe editor. Admin session only; every save and archive asks first and reports the result.
const root=document.querySelector('#rc-root'),status=document.querySelector('#rc-status');
const logoutButton=document.querySelector('#rc-logout');
logoutButton.onclick=async()=>{if(!await leaveEditor())return;logoutButton.disabled=true;const signInURL=recipeSignInURL();try{await api('/api/auth/logout',{});state=null;editing=null;root.replaceChildren();logoutButton.hidden=true;location.replace(signInURL)}catch(e){notify('로그아웃하지 못했습니다. '+e.message,true);logoutButton.disabled=false}};
const LANGS=[['ko','한국어'],['th','ไทย'],['en','English'],['my','မြန်မာ']];
const ING_CATEGORIES=ingredientCategories.map(([id,ko])=>[id,ko]);
let ingredientCategory='',pendingUploads=0,saving=false,observedEditor=null,draftBaseline='';
const unitCostText=n=>n==null?'단가 미등록':'฿'+(n/100).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:4});
const UNITS=[['g','g'],['ml','ml'],['ea','개']];
const STATUS=[['selling','판매 중'],['seasonal','시즌'],['stopped','판매 중단']];
const SIDE_STATUS=[['selling','사용 중'],['seasonal','계절 반찬'],['stopped','사용 중단']];
const KIND_LABEL={ingredient:'재료',prep:'공통 소스·육수',recipe:'메뉴 레시피'};
let state=null,tab='recipes',query='',categoryFilter=new URLSearchParams(location.search).get('category')||'',statusFilter='',categoryScroll=0,tabScroll=0,editing=null,editLang='ko';
const unitLabel=u=>UNITS.find(x=>x[0]===u)?.[1]||u;
const baht=minor=>minor===null||minor===undefined?'-':'฿'+(minor/100).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=n=>n===null||n===undefined?'-':n.toFixed(1)+'%';
const blankWords=()=>({ko:'',th:'',en:'',my:''});
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined&&text!==null)e.textContent=text;return e}
function scroll(table){const w=node('div','rc-scroll');w.append(table);return w}
function button(text,fn,cls){const b=node('button',cls,text);b.type='button';b.onclick=fn;return b}
function field(label,input){const l=node('label');l.append(label,input);return l}
function input(value,{type='text',step,min,width}={},onInput){const i=node('input');i.type=type;i.value=value??'';if(step)i.step=step;if(min!==undefined)i.min=min;if(width)i.style.width=width;i.oninput=()=>onInput(i.value);return i}
function select(options,value,onChange){const s=node('select');for(const [v,l] of options){const o=node('option',null,l);o.value=v;s.append(o)}s.value=value??'';s.onchange=()=>onChange(s.value);return s}
const notify=(m,e)=>window.MGAdmin?window.MGAdmin.notify(m,e):(status.textContent=m);
const confirmAction=(m,o)=>window.MGAdmin?window.MGAdmin.confirm(m,o):Promise.resolve(confirm(m));
const hasUnsavedChanges=()=>!!editing&&JSON.stringify(editing.draft)!==draftBaseline;
window.addEventListener('beforeunload',event=>{if(hasUnsavedChanges()||pendingUploads||saving){event.preventDefault();event.returnValue=''}});
async function leaveEditor(){
 if(saving||pendingUploads){notify('저장 또는 사진 업로드가 끝날 때까지 기다려 주세요.',true);return false}
 return !hasUnsavedChanges()||await confirmAction('아직 저장하지 않은 내용이 있습니다. 저장하지 않고 나갈까요?',{title:'미저장 내용 확인',accept:'저장하지 않고 나가기',danger:true});
}
async function api(path,data){
 const r=await fetch(path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json','X-Myengga-Device':window.__MG_DEVICE?.id||''},body:data?JSON.stringify(data):undefined});
 const d=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(d.error||'요청을 처리하지 못했습니다.');e.status=r.status;throw e}return d;
}
function recipeSignInURL(){
 const params=new URLSearchParams(location.search);if(categoryFilter)params.set('category',categoryFilter);else params.delete('category');if(editing?.menuId)params.set('menu',editing.menuId);
 const query=params.toString(),returnTo=location.pathname+(query?'?'+query:'')+(location.hash||'');return '/admin?returnTo='+encodeURIComponent(returnTo);
}
async function load(){
 status.textContent='불러오는 중…';
 try{state=await api('/api/admin/recipes');logoutButton.hidden=false;status.textContent='';const menuId=new URLSearchParams(location.search).get('menu');if(!editing&&menuId){const item=items().find(i=>i.id===menuId);if(item){const record=recipeFor(menuId);editing={kind:'recipe',menuId,record:record?structuredClone(record):null,draft:record?draftFromRecipe(record,item):newRecipe(item)}}}render()}
 catch(e){state=null;logoutButton.hidden=true;root.replaceChildren();if(e.status===401){status.textContent='관리자 로그인이 필요합니다. ';const a=node('a',null,'관리자 화면에서 로그인');a.href=recipeSignInURL();status.append(a)}else status.textContent=e.message;status.append(button('다시 시도',()=>load()))}
}
const items=()=>state.menu.flatMap(c=>c.items);
const recipeFor=menuId=>state.recipes.find(r=>r.menuId===menuId);
const ingredient=id=>state.ingredients.find(i=>i.id===id),prep=id=>state.preps.find(p=>p.id===id);
const refName=l=>(l.type==='ingredient'?ingredient(l.refId):prep(l.refId))?.name?.ko||'(보관됨)';
const refUnit=l=>l.type==='ingredient'?ingredient(l.refId)?.unit:prep(l.refId)?.yieldUnit;
function linesCost(lines){let total=0,complete=lines.length>0;for(const l of lines){const u=l.type==='ingredient'?ingredient(l.refId)?.unitCostMinor:prep(l.refId)?.cost?.unitMinor;if(u===null||u===undefined||!(Number(l.quantity)>0)){complete=false;continue}total+=u*Number(l.quantity)}return {total,complete}}
const resolveCostLine=line=>{const ref=line.type==='ingredient'?ingredient(line.refId):prep(line.refId);return ref?{name:ref.name,unit:ref.unit||ref.yieldUnit,unitCostMinor:line.type==='ingredient'?ref.unitCostMinor:ref.cost?.unitMinor}:null};
const ratioClass=r=>r!==null&&r>=40?'rc-high':'';

// ---------- lists ----------
function render(){
 if(!state)return;
 const firstRender=editing!==observedEditor;if(firstRender)observedEditor=editing;
 const tabs=node('nav','rc-tabs');tabs.setAttribute('aria-label','레시피 관리 메뉴');tabs.onscroll=()=>{tabScroll=tabs.scrollLeft};
 for(const [k,l] of [['recipes','레시피'],['costs','레시피 집계'],['ingredients','재료 관리'],['preps','소스·육수'],['archive','보관함']]){const b=button(l,async()=>{if(k===tab)return;const keep=editing?.kind==='recipe'&&['recipes','costs'].includes(k)&&['recipes','costs'].includes(tab);if(!keep){if(!await leaveEditor())return;editing=null}tab=k;query='';render()});b.setAttribute('aria-pressed',String(tab===k));tabs.append(b)}
 if(!editing&&['recipes','ingredients'].includes(tab))tabs.append(importButton(tab==='recipes'?'recipes':'ingredients',async()=>{state=await api('/api/admin/recipes');render()}));
 const body=node('div');
 if(editing)body.append(editing.kind==='recipe'?recipeEditor():editing.kind==='prep'?prepEditor():ingredientEditor());
 else if(tab==='recipes'||tab==='costs')body.append(recipeList());
 else if(tab==='preps')body.append(prepList());
 else if(tab==='ingredients')body.append(ingredientList());
 else body.append(archiveList());
 root.replaceChildren(tabs,body);if(firstRender)draftBaseline=editing?JSON.stringify(editing.draft):'';tabs.scrollLeft=tabScroll;const categoryNav=root.querySelector('.rc-category-nav');if(categoryNav)categoryNav.scrollLeft=categoryScroll;
}
function tools(extra=[]){const t=node('div','rc-tools'),q=input(query,{type:'search'},v=>{query=v;const at=q.selectionStart;render();const again=root.querySelector('input[type=search]');again?.focus();again?.setSelectionRange(at,at)});q.placeholder=tab==='ingredients'?'재료 이름으로 찾기':tab==='preps'?'소스·육수 이름으로 찾기':'이름·코드로 찾기 (M-0001)';t.append(q,...extra);return t}
const matches=(name,number,code)=>{const q=query.trim().toLowerCase();return !q||Object.values(name||{}).some(v=>String(v).toLowerCase().includes(q))||String(number||'')===q||String(code||'').toLowerCase().includes(q)};
function recipeList(){
 const box=node('div','rc-menu-list');
 const nav=node('nav','rc-category-nav');nav.setAttribute('aria-label','메뉴 카테고리');nav.onscroll=()=>{categoryScroll=nav.scrollLeft};
 for(const [id,label] of [['','전체'],...state.menu.map(c=>[c.id,c.name.ko])]){const b=button(label,()=>{categoryFilter=id;query='';statusFilter='';render();root.querySelector('.rc-category-nav')?.scrollIntoView({block:'start'})});b.setAttribute('aria-pressed',String(categoryFilter===id));nav.append(b)}
 box.append(nav);
 const filter=select([['','모든 상태'],['none','레시피 없음'],...(state.menu.find(c=>c.id===categoryFilter)?.recipeOnly?SIDE_STATUS:STATUS)],statusFilter,v=>{statusFilter=v;render()});
 filter.setAttribute('aria-label','레시피 상태');box.append(tools([filter]));
 for(const c of state.menu){
  if(categoryFilter&&c.id!==categoryFilter)continue;
  const rows=c.items.filter(i=>{const r=recipeFor(i.id);if(statusFilter==='none'&&r)return false;if(statusFilter&&statusFilter!=='none'&&r?.status!==statusFilter)return false;return matches(i.name,i.number,i.code)});
  if(!rows.length&&(query||statusFilter))continue;
  const section=node('section','rc-menu-section'),heading=node('div','rc-category-heading'),name=node('h3','rc-cat',c.name.ko);name.append(node('span','rc-count',String(rows.length)));heading.append(name,button('+ 메뉴 추가',()=>addMenu(c),'rc-add-menu'));section.append(heading);
  const cards=node('div','rc-recipe-grid');
  for(const i of rows){
   const r=recipeFor(i.id),card=node('article','rc-recipe-card'),top=node('div','rc-card-top'),identity=node('div','rc-card-identity');
   if(i.code)identity.append(node('span','rc-recipe-code',i.code));if(i.number)identity.append(node('span','rc-menu-number','NO. '+i.number));identity.append(node('h4',null,i.name.ko));
   const version=r?button('V'+r.revision,()=>history('recipe',r),'rc-card-version'):node('span','rc-card-version rc-unwritten','미작성');if(r)version.setAttribute('aria-label',i.name.ko+' V'+r.revision+' 버전 관리');top.append(identity,version);card.append(top);
   const badges=node('div','rc-card-badges');badges.append(r?node('span','rc-badge '+r.status,(i.recipeOnly?SIDE_STATUS:STATUS).find(s=>s[0]===r.status)[1]):node('span','rc-badge none','레시피 없음'));
   if(r)badges.append(node('span','rc-release '+(r.confirmed?'confirmed':''),r.confirmed?'확정 V'+r.confirmed.version:'미확정'));if(r)badges.append(node('small',null,LANGS.map(([k])=>k.toUpperCase()+' '+(translatableFields(r).length&&missingCounts(r)[k]===0?'✓':'–')).join('  ')));card.append(badges);
   const content=node('div','rc-card-content');
   if(r){const date=node('p','rc-card-date','최근 저장 · '+recipeDate(r.updatedAt));content.append(date);
    if(tab==='costs')for(const v of i.variants){const summary=recipeCostSummary(r.variants.find(x=>x.variantId===v.id)?.lines||[],resolveCostLine);content.append(node('p','rc-card-cost',(v.label?v.label+' · ':'')+(summary.complete?'원가 '+baht(summary.totalMinor):'계산 미완료')))}
    if(r.confirmed)content.append(node('p','rc-card-hint','주방에는 확정 V'+r.confirmed.version+'이 표시됩니다.'));else content.append(node('p','rc-card-hint','버전을 확정하면 주방에서 볼 수 있습니다.'));
   }else content.append(node('p','rc-card-hint','재료와 조리법을 작성해 주세요.'));
   card.append(content);
   const actions=node('div','rc-card-actions');actions.append(button(tab==='costs'?'집계 보기':r?'수정':'레시피 작성',()=>{editing={kind:'recipe',menuId:i.id,record:r?structuredClone(r):null,draft:r?draftFromRecipe(r,i):newRecipe(i)};render();scrollTo(0,0)},'primary'));
   if(r)actions.append(button('보기',()=>showRecipe(r)),printButton(r,{revision:r.revision,date:r.updatedAt,edition:r.confirmed?.version===r.revision?'confirmed':'saved',buttonLabel:'인쇄'}));
   const more=node('details','rc-card-more'),summary=node('summary',null,'더보기'),menu=node('div','rc-card-menu');
   if(r){if(r.confirmed)menu.append(button('확정본 보기',()=>{more.open=false;showConfirmed(r)}));menu.append(button('버전 관리',()=>{more.open=false;history('recipe',r)}))}
   more.ontoggle=()=>{if(more.open)for(const other of root.querySelectorAll('.rc-card-more[open]'))if(other!==more)other.open=false};menu.append(button('메뉴 삭제',()=>{more.open=false;deleteMenu(i)},'danger'));more.append(summary,menu);actions.append(more);card.append(actions);cards.append(card);
  }
  if(!rows.length)cards.append(node('p','rc-empty','아직 메뉴가 없습니다. 메뉴를 추가해 주세요.'));
  section.append(cards);box.append(section);
 }
 if(!box.querySelector('.rc-menu-section'))box.append(node('p','rc-empty','검색 조건에 맞는 메뉴가 없습니다.'));

 const orphan=state.recipes.filter(r=>!items().some(i=>i.id===r.menuId)&&!state.archived.menuItems?.some(i=>i.menuId===r.menuId));
 if(orphan.length){box.append(node('h3','rc-cat','차림표에서 빠진 메뉴의 레시피'));for(const r of orphan){const row=node('p');row.append('레시피 '+r.id.slice(0,8)+' ',button('보관하기',()=>archive('recipe',r)));box.append(row)}}
 return box;
}
function addMenu(category){
 const d=dialog('카테고리에 메뉴 추가'),name=blankWords(),fields=wordsEditor('메뉴 이름',name);
 d.append(node('p','rc-help',category.name.ko+' 카테고리에 레시피용 메뉴를 추가합니다.'),fields,button('추가',async()=>{
  if(!name.ko.trim()){notify('메뉴 이름(한국어)을 입력해 주세요.',true);return}
  if(!await confirmAction(name.ko+' 메뉴를 '+category.name.ko+'에 추가할까요?',{title:'메뉴 추가 확인',accept:'추가'}))return;
  try{await api('/api/admin/recipes/menu-item',{categoryId:category.id,name});d.close();categoryFilter=category.id;query='';statusFilter='';await load();notify('메뉴를 추가했습니다.')}catch(e){notify(e.message,true)}
 },'primary'),button('취소',()=>d.close()));d.showModal();
}
async function deleteMenu(item){
 if(!await confirmAction(item.name.ko+' 메뉴를 삭제할까요? 레시피 목록과 주방 보기에서 제외됩니다. 레시피·확정본·버전 이력은 보존되며 보관함의 삭제한 메뉴에서 복원할 수 있습니다.',{title:'메뉴 삭제 경고',danger:true,accept:'삭제'}))return;
 try{await api('/api/admin/recipes/menu-item/archive',{menuId:item.id,revision:item.menuRevision||0,reason:'관리자 화면에서 메뉴 삭제'});await load();notify('메뉴를 삭제했습니다. 보관함에서 복원할 수 있습니다.')}catch(e){notify(e.message,true)}
}
async function restoreMenu(item){
 if(!await confirmAction(item.name.ko+' 메뉴를 원래 카테고리로 복원할까요?',{title:'메뉴 복원 확인',accept:'복원'}))return;
 try{await api('/api/admin/recipes/menu-item/restore',{id:item.id,revision:item.revision});await load();notify('메뉴와 기존 레시피 연결을 복원했습니다.')}catch(e){notify(e.message,true)}
}
function prepList(){
 const box=node('div');box.append(node('p',null,'여러 메뉴에 함께 쓰는 양념장·소스·육수를 한 번만 만들어 두고 메뉴 레시피에서 골라 씁니다.'),tools([button('+ 새 소스·육수',()=>{editing={kind:'prep',record:null,draft:{name:blankWords(),yieldQuantity:1000,yieldUnit:'ml',lines:[],steps:[],image:'',note:blankWords()}};render()},'primary')]));
 const table=node('table','rc-table');table.append(headRow(['이름','완성량','원가 (전체 / 단위당)','']));
 for(const p of state.preps.filter(p=>matches(p.name))){const tr=node('tr');tr.append(node('td',null,p.name.ko),node('td',null,p.yieldQuantity+' '+unitLabel(p.yieldUnit)));const c=node('td','rc-cost',p.cost?.complete?baht(p.cost.totalMinor)+' / '+baht(p.cost.unitMinor)+' per '+unitLabel(p.yieldUnit):'단가 없는 재료 있음');if(!p.cost?.complete)c.classList.add('rc-warn');tr.append(c);const a=node('td');a.append(button('편집',()=>{editing={kind:'prep',record:structuredClone(p),draft:structuredClone({name:p.name,yieldQuantity:p.yieldQuantity,yieldUnit:p.yieldUnit,lines:p.lines,steps:p.steps,image:p.image,note:p.note})};render();scrollTo(0,0)}));tr.append(a);table.append(tr)}
 box.append(scroll(table));return box;
}
function ingredientList(){
 const box=node('div'),filter=select([['','전체 재료'],...ING_CATEGORIES],ingredientCategory,v=>{ingredientCategory=v;render()});filter.setAttribute('aria-label','재료 분류');
 box.append(node('p','rc-help','재료를 등록하면 레시피에서 선택해 사용할 수 있습니다.'),tools([filter,button('+ 재료 등록',()=>{editing={kind:'ingredient',record:null,draft:{name:blankWords(),category:ingredientCategory||'vegetable',unit:'g',packQuantity:1000,packPriceMinor:null,supplier:'',note:''}};render()},'primary')]));
 const list=node('div','rc-recipe-grid');
 for(const i of state.ingredients.filter(i=>matches(i.name)&&(!ingredientCategory||(i.category||'other')===ingredientCategory))){const card=node('article','rc-recipe-card'),top=node('div','rc-card-top');top.append(node('strong',null,i.name.ko),node('span','rc-badge',ING_CATEGORIES.find(([k])=>k===(i.category||'other'))?.[1]||'기타'));card.append(top,node('p','rc-card-cost',unitCostText(i.unitCostMinor)+' / '+unitLabel(i.unit)),node('p','rc-help',i.packQuantity+' '+unitLabel(i.unit)+' · 구매가 '+baht(i.packPriceMinor)));
 const actions=node('div','rc-card-actions');actions.append(button('편집',()=>{editing={kind:'ingredient',record:structuredClone(i),draft:structuredClone({name:i.name,category:i.category||'other',unit:i.unit,packQuantity:i.packQuantity,packPriceMinor:i.packPriceMinor,supplier:i.supplier,note:i.note})};render();scrollTo(0,0)},'primary'),button('가격 기록',()=>history('ingredient',i)));card.append(actions);list.append(card)}
 if(!list.children.length)list.append(node('p','rc-empty','등록된 재료가 없습니다. 재료를 먼저 등록해 주세요.'));box.append(list);return box;
}

function archiveList(){
 const box=node('div');box.append(node('p',null,'보관한 항목은 지워지지 않고 여기 남습니다. 복원하면 새 버전으로 다시 쓰입니다.'));
 const deletedMenus=state.archived.menuItems||[];box.append(node('h3','rc-cat','삭제한 메뉴 ('+deletedMenus.length+')'));const menuTable=node('table','rc-table');
 for(const item of deletedMenus){const row=node('tr'),actions=node('td');actions.append(button('메뉴 복원',()=>restoreMenu(item)));row.append(node('td',null,(item.code?item.code+' · ':'')+item.name.ko),node('td',null,item.categoryName?.ko||item.categoryId),node('td',null,'삭제일 '+recipeDate(item.deletedAt)),actions);menuTable.append(row)}box.append(scroll(menuTable));
 for(const [kind,list] of [['recipe',state.archived.recipes],['prep',state.archived.preps],['ingredient',state.archived.ingredients]]){
  box.append(node('h3','rc-cat',KIND_LABEL[kind]+' ('+list.length+')'));const table=node('table','rc-table');
  for(const a of list){const tr=node('tr'),name=kind==='recipe'?(items().find(i=>i.id===a.menuId)?.name.ko||'차림표에 없는 메뉴'):a.name?.ko||'';tr.append(node('td',null,(a.code?a.code+' · ':'')+name),node('td',null,'보관일 '+(a.deletedAt||'').slice(0,10)));const act=node('td');act.append(button('복원',()=>restore(kind,a)));tr.append(act);table.append(tr)}
  box.append(scroll(table));
 }
 return box;
}
function headRow(names){const tr=node('tr');for(const n of names)tr.append(node('th',null,n));return tr}

// ---------- shared editors ----------
function langSwitch(){const box=node('div','rc-langs');box.setAttribute('role','group');box.setAttribute('aria-label','입력 언어');box.append(node('span','rc-lang-label','입력 언어'));for(const [k,l] of LANGS){const b=button(l,()=>{editLang=k;render()});b.setAttribute('data-recipe-language',k);b.textContent=l+' · '+ot('missing')+' '+(editing?missingCounts(editing.draft)[k]:0);b.setAttribute('aria-pressed',String(k===editLang));box.append(b)}return box}
function wordsEditor(label,words,{area=false,skipKo=false}={}){const box=node('div','rc-row');for(const [k,l] of LANGS.filter(([k])=>!skipKo||k!=='ko')){const el=area?node('textarea'):node('input');el.lang=k;el.value=words[k]||'';el.oninput=()=>{words[k]=el.value;updateMissingCounts()};if(area)el.rows=2;box.append(field(label+' · '+l+(k==='ko'&&!area?' *':''),el))}return box}
function partOptions(){return [['','공통'],...(editing.kind==='recipe'?editing.draft.parts:[{id:'A',name:''},{id:'B',name:''}]).map(p=>[p.id,p.id+'파트'+(p.name?' · '+p.name:'')])]}
function partControl(value,onChange){
 const wrap=node('div','rc-part-control'),display=node('span','rc-part-fulltext'),picker=select(partOptions(),value,v=>{onChange(v);picker._syncPartLabel()});
 picker.className='rc-part-select';display.setAttribute('aria-hidden','true');picker._syncPartLabel=()=>{display.textContent=[...picker.options].find(o=>o.value===picker.value)?.textContent||'공통'};picker._syncPartLabel();wrap.append(display,picker);return wrap;
}
function partsEditor(draft){
 const box=node('div','rc-parts-editor');
 for(const p of draft.parts){const row=node('div','rc-part-row'),name=input(p.name,{},v=>{p.name=v;p.names={...p.names,ko:v};updateMissingCounts();for(const select of root.querySelectorAll('.rc-part-select')){for(const option of select.options)if(option.value===p.id)option.textContent=p.id+'파트'+(v?' · '+v:'');select._syncPartLabel?.()}});name.placeholder='이름 (예: 양념 준비)';name.maxLength=80;name.setAttribute('aria-label',p.id+'파트 이름');
  row.append(node('strong',null,p.id+'파트'),name,button('삭제',()=>{if([...draft.variants.flatMap(v=>v.lines),...draft.steps].some(l=>l.part===p.id)){notify('이 파트의 재료·단계를 공통이나 다른 파트로 옮긴 후 삭제해 주세요.',true);return}draft.parts.splice(draft.parts.indexOf(p),1);render()}));p.names??={ko:p.name||'',th:'',en:'',my:''};box.append(row,wordsEditor('파트 이름',p.names,{skipKo:true}),partContents(draft,p.id))}
 if(draft.parts.length<26)box.append(button('+ 파트 추가',()=>{const id='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(id=>!draft.parts.some(p=>p.id===id));draft.parts.push({id,name:''});render();root.querySelector('[aria-label="'+id+'파트 이름"]')?.focus()}));return box;
}
function partContents(draft,part){
 const box=node('section','rc-part-content');box.setAttribute('aria-label',part?part+'파트 재료와 과정':'공통 재료와 과정');
 for(const variant of draft.variants){const meta=items().find(i=>i.id===editing.menuId)?.variants.find(v=>v.id===variant.variantId);box.append(node('h4',null,'사용 재료'+(draft.variants.length>1?' · '+(meta?.label||'기본'):'')),linesEditor(variant.lines,()=>{},{part}))}
 box.append(node('h4',null,'조리 과정'),stepsEditor(draft.steps,{part}));return box;
}
function ingredientPicker(line,onPick){
 const dropdown=node('details','rc-ingredient-picker'),summary=node('summary',null,line.refId?refName(line):'재료 선택'),panel=node('div','rc-picker-panel'),search=node('input'),results=node('div','rc-picker-results');
 search.type='search';search.placeholder='재료 이름 검색';search.setAttribute('aria-label','재료 이름 검색');
 const category=select([['','전체'],...ING_CATEGORIES],'',draw);category.setAttribute('aria-label','선택 재료 분류');
 const choices=[...state.ingredients.map(i=>({type:'ingredient',id:i.id,name:i.name,category:i.category||'other',unit:i.unit,cost:i.unitCostMinor})),...state.preps.filter(p=>!(editing.kind==='prep'&&editing.record?.id===p.id)).map(p=>({type:'prep',id:p.id,name:p.name,category:'sauce',unit:p.yieldUnit,cost:p.cost?.unitMinor}))];
 function draw(){const term=search.value.trim().toLowerCase();results.replaceChildren();for(const i of choices.filter(i=>(!category.value||i.category===category.value)&&(!term||Object.values(i.name).some(n=>String(n).toLowerCase().includes(term))))){const choose=button('',()=>{line.type=i.type;line.refId=i.id;dropdown.open=false;onPick()}),title=node('strong',null,i.name.ko),cost=node('small',null,i.cost==null?'단가 미등록':unitCostText(i.cost)+' / '+unitLabel(i.unit));choose.append(title,cost);results.append(choose)}if(!results.children.length)results.append(node('p','rc-help',choices.length?'검색 조건에 맞는 재료가 없습니다. 검색어나 분류를 바꿔 주세요.':'등록된 재료를 불러오지 못했습니다. 잠시 후 다시 열어 주세요.'))}
 search.oninput=draw;panel.append(search,category,results);dropdown.append(summary,panel);dropdown.ontoggle=()=>{if(dropdown.open){for(const other of root.querySelectorAll('.rc-ingredient-picker[open]'))if(other!==dropdown)other.open=false;draw();search.focus()}};return dropdown;
}
function linesEditor(lines,onChange,{part:scopedPart}={}){
 const box=node('div','rc-selected-ingredients');
 lines.forEach((l,idx)=>{if(scopedPart!==undefined&&(l.part||'')!==scopedPart)return;const row=node('div','rc-selected-line');row.append(ingredientPicker(l,()=>{onChange();render()}));
 const controls=node('div','rc-ingredient-controls'),quantity=input(l.quantity||'',{type:'number',step:'any',min:0},v=>{l.quantity=Number(v);onChange()});quantity.setAttribute('aria-label','사용량 '+(idx+1));const quantityField=field('사용량'+(refUnit(l)?' ('+unitLabel(refUnit(l))+')':''),quantity);quantityField.className='rc-line-quantity';controls.append(quantityField);
 if(partOptions().length>1){const partField=field('파트',partControl(l.part||'',v=>{l.part=v;render()}));partField.className='rc-line-part';controls.append(partField)}
 const remove=button('빼기',()=>{lines.splice(idx,1);render()});remove.setAttribute('aria-label','재료 '+(idx+1)+' 빼기');remove.className='rc-line-remove';controls.append(remove);row.append(controls);
 const memo=node('details','rc-ingredient-memo'),title=node('summary',null,'메모'),note=input(l.note||'',{},v=>{l.note=v});note.setAttribute('aria-label','재료 '+(idx+1)+' 메모');memo.open=!!l.note;memo.append(title,note);row.append(memo);box.append(row)});
 box.append(button('+ 재료 불러오기',()=>{lines.push({type:'ingredient',refId:'',quantity:0,note:'',part:scopedPart||''});render()},'rc-add-menu'));return box;
}

function timingEditor(step){
 const box=node('div','rc-row');
 box.append(field('넣는 시간',select([['','미지정'],['immediate','바로 넣기'],['duration','대기·숙성 후 넣기']],step.timing?.mode||'',v=>{step.timing=v==='duration'?{mode:v,amount:1,unit:'hour'}:v?{mode:v}:null;render()})));
 if(step.timing?.mode==='duration'){
  box.append(field('대기·숙성 시간',input(step.timing.amount,{type:'number',step:'1',min:1},v=>{step.timing.amount=Number(v)})),field('시간 단위',select([['minute','분'],['hour','시간'],['day','일']],step.timing.unit,v=>{step.timing.unit=v})));
 }

 return box;
}
function stepsEditor(steps,{part:scopedPart}={}){
 const box=node('div');box.append(langSwitch());
 let localIndex=0;steps.forEach((s,idx)=>{if(scopedPart!==undefined&&(s.part||'')!==scopedPart)return;localIndex++;const row=node('div','rc-step'),ta=node('textarea');ta.lang=editLang;ta.value=s.text[editLang]||'';ta.placeholder=ot('stepPlaceholder')+' · '+LANGS.find(x=>x[0]===editLang)[1];ta.oninput=()=>{s.text[editLang]=ta.value;updateMissingCounts()};
  const filled=node('small',null,LANGS.filter(([k])=>s.text[k]).map(([,l])=>l).join(' · ')||'아직 비어 있음');const mid=node('div');mid.append(field('파트',partControl(s.part||'',v=>{s.part=v;render()})),timingEditor(s),ta,filled);
  if(s.image){const img=node('img');img.src=s.image;img.style.height='70px';img.style.display='block';mid.append(img)}
  const side=node('div','rc-step-side');side.append(uploadButton('카메라 촬영',url=>{s.image=url;render()},{camera:true}),uploadButton('사진첩에서 선택',url=>{s.image=url;render()}));if(s.image)side.append(button('사진 빼기',()=>{s.image='';render()}));
  side.append(button('↑',()=>{const previous=steps.findLastIndex((step,i)=>i<idx&&(scopedPart===undefined||(step.part||'')===scopedPart));if(previous>=0){[steps[previous],steps[idx]]=[steps[idx],steps[previous]];render()}}),button('삭제',()=>{steps.splice(idx,1);render()}));
  row.append(node('strong',null,String(localIndex)),mid,side);box.append(row)});
 box.append(button('+ 단계 추가',()=>{steps.push({part:scopedPart||'',text:blankWords(),image:'',timing:null});render()},'rc-add-step'));return box;
}
function updateMissingCounts(){if(!editing)return;const counts=missingCounts(editing.draft);for(const b of root.querySelectorAll('[data-recipe-language]')){const k=b.getAttribute('data-recipe-language');b.textContent=LANGS.find(x=>x[0]===k)[1]+' · '+ot('missing')+' '+counts[k]}}
function kitchenNotesEditor(notes){
 const box=node('div');box.append(langSwitch());const translated=editing.draft.kitchenNotesI18n??=notes.map(ko=>({ko,th:'',en:'',my:''}));
 notes.forEach((text,i)=>{
  const row=node('div','rc-kitchen-note'),memo=node('textarea');translated[i]??={ko:text,th:'',en:'',my:''};memo.lang=editLang;memo.value=translated[i][editLang]||'';memo.rows=2;memo.maxLength=2000;memo.setAttribute('aria-label','주방 메모 '+(i+1));memo.oninput=()=>{translated[i][editLang]=memo.value;if(editLang==='ko')notes[i]=memo.value;updateMissingCounts()};
  const actions=node('div','rc-note-actions');
  if(i)actions.append(button('↑',()=>{[notes[i-1],notes[i]]=[notes[i],notes[i-1]];[translated[i-1],translated[i]]=[translated[i],translated[i-1]];render()}));
  if(i<notes.length-1)actions.append(button('↓',()=>{[notes[i+1],notes[i]]=[notes[i],notes[i+1]];[translated[i+1],translated[i]]=[translated[i],translated[i+1]];render()}));
  const remove=button('삭제',()=>{notes.splice(i,1);translated.splice(i,1);render()});remove.setAttribute('aria-label','주방 메모 '+(i+1)+' 삭제');actions.append(remove);
  row.append(node('strong',null,(i+1)+'.'),memo,actions);box.append(row);
 });
 if(notes.length<40)box.append(button('+ 주방 메모 추가',()=>{notes.push('');render();const inputs=root.querySelectorAll('.rc-kitchen-note textarea');inputs[inputs.length-1]?.focus()}));return box;
}
function uploadButton(label,onUrl,{camera=false}={}){
 const wrap=node('label','button');wrap.setAttribute('role','button');wrap.tabIndex=0;const file=node('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true;if(camera)file.setAttribute('capture','environment');file.setAttribute('aria-label',label);wrap.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();file.click()}};wrap.append(label,file);
 file.onchange=async()=>{const f=file.files[0];if(!f)return;if(f.size>8*1024*1024){notify('사진은 8MB 이하로 올려 주세요.',true);return}pendingUploads++;status.textContent='사진 올리는 중…';try{const r=await fetch('/api/admin/upload',{method:'POST',body:new Uint8Array(await f.arrayBuffer()),headers:{'Content-Type':f.type,'X-Myengga-Device':window.__MG_DEVICE?.id||''}});const d=await r.json();if(!r.ok)throw new Error(d.error||'사진을 올리지 못했습니다.');status.textContent='';onUrl(d.url)}catch(e){status.textContent='';notify(e.message,true)}finally{pendingUploads--;file.value=''}};
 return wrap;
}
function editorShell(title,parts,onSave,record,kind){
 const box=node('div','rc-editor'),heading=node('h2',null,title);if(kind==='recipe')heading.append(node('span','rc-heading-version',record?'V'+record.revision:'미작성'));box.append(heading,...parts);
 const actions=node('div','rc-actions');actions.append(button('저장',onSave,'primary'),button('취소',async()=>{if(!await leaveEditor())return;editing=null;render()}));
 if(record){if(kind==='recipe')actions.append(button('저장된 내용 보기',()=>showRecipe(record)));actions.append(button('버전 관리',()=>history(kind,record)),button('보관(삭제)',()=>archive(kind,record),'danger'))}
 box.append(actions);return box;
}
async function save(path,payload,label){
 if(saving)return;
 if(pendingUploads){notify('사진 업로드가 끝난 뒤 저장해 주세요.',true);return}
 const rows=payload.data.variants?payload.data.variants.flatMap(v=>v.lines):payload.data.lines||[];
 if(rows.some(l=>!l.refId)){notify('재료를 선택하지 않은 줄이 있습니다. 재료를 선택하거나 해당 줄을 빼 주세요.',true);return}
 const snapshot=structuredClone(payload),locks=[];
 saving=true;
 for(const selector of ['button','input','select','textarea'])for(const control of root.querySelectorAll(selector)){locks.push([control,control.disabled]);control.disabled=true}
 try{
  if(!await confirmAction(label+'을(를) 저장할까요?'))return;
  await api(path,snapshot);notify(label+'을(를) 저장했습니다.');editing=null;await load();
 }catch(e){notify(e.message,true)}finally{saving=false;for(const [control,disabled] of locks)control.disabled=disabled}
}

async function archive(kind,record){
 if(editing&&!await leaveEditor())return;
 if(!await confirmAction(KIND_LABEL[kind]+'을(를) 보관함으로 옮길까요? 지워지지 않고 보관함에서 다시 복원할 수 있습니다.',{danger:true,title:'보관 전 확인',accept:'보관'}))return;
 try{await api('/api/admin/recipes/archive',{kind,id:record.id,revision:record.revision,reason:'관리자 화면에서 보관'});notify('보관함으로 옮겼습니다.');editing=null;await load()}catch(e){notify(e.message,true)}
}
async function restore(kind,record){
 if(!await confirmAction(KIND_LABEL[kind]+'을(를) 복원할까요?',{title:'복원 전 확인',accept:'복원'}))return;
 try{await api('/api/admin/recipes/restore',{kind,id:record.id,revision:record.revision,reason:'관리자 화면에서 복원'});notify('복원했습니다.');await load()}catch(e){notify(e.message,true)}
}
function readingOptions(data,meta={}){
 return {code:data.code||items().find(i=>i.id===data.menuId)?.code,title:data.title||items().find(i=>i.id===data.menuId)?.name,resolve:l=>{const r=l.type==='ingredient'?ingredient(l.refId):prep(l.refId);return r?{name:r.name,unit:r.unit||r.yieldUnit}:null},...meta};
}
function reader(data,meta={}){return recipeReading(data,readingOptions(data,meta))}
function printButton(data,meta={}){return recipePrintButton(data,readingOptions(data,meta))}

function dialog(title){const d=node('dialog','rc-history');d.append(node('h2',null,title));d.addEventListener('close',()=>d.remove());document.body.append(d);return d}
function showRecipe(record){const d=dialog('레시피 보기');d.append(reader(record,{revision:record.revision,date:record.updatedAt}),printButton(record,{revision:record.revision,date:record.updatedAt,edition:record.confirmed?.version===record.revision?'confirmed':'saved'}),button('버전 관리',()=>history('recipe',record)),button('닫기',()=>d.close()));d.showModal()}
function showConfirmed(record){const d=dialog('확정 레시피');d.append(node('p','rc-help','확정일 '+recipeDate(record.confirmed.date)),reader(record.confirmed.snapshot,{revision:record.confirmed.version,date:record.confirmed.sourceDate}),printButton(record.confirmed.snapshot,{revision:record.confirmed.version,date:record.confirmed.sourceDate,edition:'confirmed'}),button('닫기',()=>d.close()));d.showModal()}
async function confirmVersion(record,h,current,dialogNode){
 if(!await leaveEditor())return;
 if(!await confirmAction('v'+h.revision+'을 확정 레시피로 지정할까요? 주방 보기에는 이 버전이 표시되며, 이후 초안 수정은 확정본에 영향을 주지 않습니다.',{title:'확정 레시피 지정',accept:'확정'}))return;
 try{await api('/api/admin/recipes/confirm',{id:record.id,revision:record.revision,version:h.revision,releaseRevision:current?.releaseRevision||0});dialogNode.close();editing=null;await load();notify('v'+h.revision+'을 확정 레시피로 지정했습니다.')}catch(e){notify(e.message,true)}
}
async function history(kind,record){
 try{
  const {history:list,confirmed}=await api('/api/admin/recipes/history?kind='+kind+'&id='+encodeURIComponent(record.id));
  const d=dialog('버전 관리 · 날짜별 기록'),detail=node('div'),table=node('table','rc-table');
  table.append(headRow(['버전','저장 날짜 (태국 시간)','변경 내용',kind==='ingredient'?'구매 단위·가격':'보기']));
  for(const h of list.slice().sort((a,b)=>b.revision-a.revision)){
   const tr=node('tr');tr.append(node('td',null,'V'+h.revision+(confirmed?.version===h.revision?' · 확정 레시피':'')),node('td',null,recipeDate(h.recordedAt)),node('td',null,h.reason));
   const cell=node('td');
   if(kind==='ingredient')cell.textContent=h.after.packQuantity+' '+unitLabel(h.after.unit)+' · '+baht(h.after.packPriceMinor);
   else cell.append(button('이 버전 보기',()=>{
    if(kind==='recipe')detail.replaceChildren(node('p','rc-help','이전 버전 보기 · 읽기 전용'),reader(h.after,{revision:h.revision,date:h.recordedAt}),printButton(h.after,{revision:h.revision,date:h.recordedAt,edition:confirmed?.version===h.revision?'confirmed':'saved'}));
    else{const pre=node('pre',null,JSON.stringify(h.after,null,2));pre.style.whiteSpace='pre-wrap';detail.replaceChildren(pre)}
   }));
   if(kind==='recipe'&&confirmed?.version!==h.revision)cell.append(button('이 버전을 확정',()=>confirmVersion(record,h,confirmed,d)));
   tr.append(cell);table.append(tr);
  }
  if(kind==='recipe')d.append(node('p','rc-help',confirmed?'현재 확정: v'+confirmed.version+' · 확정일 '+recipeDate(confirmed.date):'아직 확정 레시피가 없습니다. 버전을 선택해 확정해 주세요.'));
  d.append(node('p','rc-help','저장할 때마다 새 버전으로 기록됩니다. 예전 버전은 그대로 보존되며 열어봐도 현재 레시피는 바뀌지 않습니다.'),scroll(table),detail,button('닫기',()=>d.close()));d.showModal();
 }catch(e){notify(e.message,true)}
}

// ---------- ingredient ----------
function ingredientEditor(){
 const {draft,record}=editing;const price=input(draft.packPriceMinor==null?'':draft.packPriceMinor/100,{type:'number',step:'0.01',min:0},v=>{draft.packPriceMinor=v.trim()===''?null:Math.round(Number(v)*100)});
 const row=node('div','rc-row');row.append(field('재료 분류',select(ING_CATEGORIES,draft.category||'other',v=>{draft.category=v})),field('단위',select(UNITS,draft.unit,v=>{draft.unit=v;render()})),field('구매 단위 양 ('+unitLabel(draft.unit)+')',input(draft.packQuantity,{type:'number',step:'any',min:0},v=>{draft.packQuantity=Number(v)})),field('구매 가격 (바트 · 나중에 입력 가능)',price),field('공급처 (관리자만 봄)',input(draft.supplier,{},v=>{draft.supplier=v})));
 const note=node('textarea');note.value=draft.note||'';note.oninput=()=>{draft.note=note.value};
 return editorShell(record?'재료 편집':'새 재료',[wordsEditor('이름',draft.name),row,node('p','rc-cost','예: 삼겹살 1kg에 317바트 → 단위 g, 구매 단위 양 1000, 구매 가격 317'),field('메모',note)],()=>save('/api/admin/recipes/ingredient',{id:record?.id,revision:record?.revision,data:draft},'재료'),record,'ingredient');
}

// ---------- prep ----------
function prepEditor(){
 const {draft,record}=editing;const costLine=node('p','rc-cost');
 const refresh=()=>{const c2=linesCost(draft.lines);costLine.textContent='예상 원가: 전체 '+baht(c2.total)+(draft.yieldQuantity>0?' · '+unitLabel(draft.yieldUnit)+'당 '+baht(c2.total/draft.yieldQuantity):'')+(c2.complete?'':' (단가 없는 재료 있음)')};refresh();
 const row=node('div','rc-row');row.append(field('완성량',input(draft.yieldQuantity,{type:'number',step:'any',min:0},v=>{draft.yieldQuantity=Number(v);refresh()})),field('단위',select(UNITS,draft.yieldUnit,v=>{draft.yieldUnit=v;render()})));
 const img=node('div','rc-row');if(draft.image){const i=node('img');i.src=draft.image;i.style.height='90px';img.append(i,button('사진 빼기',()=>{draft.image='';render()}))}img.append(uploadButton(draft.image?'사진 바꾸기':'사진 넣기',url=>{draft.image=url;render()}));
 const fs=(legend,...kids)=>{const f=node('fieldset');f.append(node('legend',null,legend),...kids);return f};
 return editorShell(record?'소스·육수 편집':'새 소스·육수',[wordsEditor('이름',draft.name),row,fs('들어가는 재료 (완성량 전체 기준)',linesEditor(draft.lines,refresh),costLine),fs('만드는 법',stepsEditor(draft.steps)),fs('사진',img),fs('메모',wordsEditor('메모',draft.note,{area:true}))],()=>save('/api/admin/recipes/prep',{id:record?.id,revision:record?.revision,data:draft},'소스·육수'),record,'prep');
}

// ---------- menu recipe ----------
function newRecipe(item){return {menuId:item.id,status:'selling',prepTimeMinutes:0,variants:item.variants.map(v=>({variantId:v.id,lines:[]})),steps:[],parts:[],images:[],note:blankWords(),kitchenNotes:[],content:blankWords(),tasting:{}}}
function draftFromRecipe(r,item){const d=structuredClone({menuId:r.menuId,status:r.status,prepTimeMinutes:r.prepTimeMinutes,variants:r.variants,steps:r.steps,parts:r.parts??[...new Set([...r.variants.flatMap(v=>v.lines),...r.steps].map(l=>l.part).filter(Boolean))].map(id=>({id,name:''})),images:r.images,note:r.note,kitchenNotesI18n:r.kitchenNotesI18n,kitchenNotes:r.kitchenNotes??[r.note?.ko||r.note?.en||r.note?.th||r.note?.my||''].filter(Boolean),content:r.content||blankWords(),tasting:r.tasting||{}});for(const v of item.variants)if(!d.variants.some(x=>x.variantId===v.id))d.variants.push({variantId:v.id,lines:[]});d.variants=d.variants.filter(x=>item.variants.some(v=>v.id===x.variantId));return d}
function recipeCostView(draft,item){
 const box=node('section','rc-editor');box.append(node('h2',null,(item.code?item.code+' · ':'')+item.name.ko+' · 레시피 집계'),node('p','rc-help','1접시 기준 · 현재 등록 단가 × 레시피 사용량'),button('레시피로 돌아가기',()=>{tab='recipes';render()}));

 for(const variant of draft.variants){
  const meta=item.variants.find(v=>v.id===variant.variantId),summary=recipeCostSummary(variant.lines,resolveCostLine),section=node('section','rc-cost-summary');
  if(draft.variants.length>1)section.append(node('h3',null,meta?.label||'기본'));
  for(const line of summary.rows){const row=node('div','rc-cost-breakdown'),title=node('strong',null,line.name?.ko||'재료 선택 필요');row.append(title,node('span',null,line.quantity+' '+unitLabel(line.unit)+' × '+unitCostText(line.unitCostMinor)),node('strong',null,line.totalMinor===null?'확인 필요':baht(line.totalMinor)));if(line.parts.length)row.append(node('small',null,line.parts.map(id=>{const part=draft.parts?.find(p=>p.id===id);return id+'파트'+(part?.name?' · '+part.name:'')}).join(' / ')));section.append(row)}
  if(!summary.rows.length)section.append(node('p','rc-help','레시피에서 재료를 먼저 선택해 주세요.'));
  const final=node('div','rc-final-cost');final.append(node('span',null,'최종 원가 · 1접시'),node('strong',null,summary.complete?baht(summary.totalMinor):'계산 미완료'));
  if(!summary.complete)final.append(node('p',null,'재료 선택·사용량·등록 단가를 확인해 주세요.'));else if(meta?.priceMinor>0)final.append(node('p',null,'판매가 '+baht(meta.priceMinor)+' · 원가율 '+pct(summary.totalMinor/meta.priceMinor*100)));
  section.append(final);box.append(section);
 }
 return box;
}

function recipeEditor(){
 const {draft,record}=editing,item=items().find(i=>i.id===editing.menuId);
 if(!item)return node('p','rc-warn','차림표에서 이 메뉴를 찾을 수 없습니다.');
 if(tab==='costs')return recipeCostView(draft,item);
 const fs=(legend,...kids)=>{const f=node('fieldset');f.append(node('legend',null,legend),...kids);return f};
 const head=node('div','rc-row');head.append(field('조리 시간 (분)',input(draft.prepTimeMinutes,{type:'number',min:0,width:'7rem'},v=>{draft.prepTimeMinutes=Math.max(0,Math.round(Number(v)||0))})));
 draft.content??=blankWords();draft.tasting??={};
 const parts=[fs('파트별 재료·과정',partsEditor(draft)),head];
 const common=node('details','rc-common-content');common.open=!draft.parts.length||draft.variants.some(v=>v.lines.some(l=>!l.part))||draft.steps.some(s=>!s.part);common.append(node('summary',null,'공통 재료·과정'),partContents(draft,''));parts.push(common);
 const body=node('details','rc-common-content');body.open=Object.values(draft.content).some(Boolean);body.append(node('summary',null,'전체 설명 (선택)'),wordsEditor('본문',draft.content,{area:true}));parts.push(body);
 const imgs=node('div','rc-thumbs');draft.images.forEach((src,i)=>{const f=node('figure'),im=node('img');im.src=src;f.append(im,button('×',()=>{draft.images.splice(i,1);render()}));imgs.append(f)});
 const addFinishedPhoto=url=>{if(draft.images.length>=6){notify('완성 사진은 6장까지 추가할 수 있습니다.',true);return}draft.images.push(url);render()};const imgBox=node('div');imgBox.append(node('p','rc-cost','완성 사진을 추가합니다 (최대 6장).'),imgs);if(draft.images.length<6)imgBox.append(uploadButton('카메라 촬영',addFinishedPhoto,{camera:true}),uploadButton('사진첩에서 선택',addFinishedPhoto));
 parts.push(fs('완성 사진',imgBox),fs('주방 메모',kitchenNotesEditor(draft.kitchenNotes)));
 const taste=node('div','rc-row');
 for(const [key,label] of TASTE){taste.append(field(label+' (1–10점)',select([['','미평가'],...Array.from({length:10},(_,i)=>[String(i+1),String(i+1)+'점'])],draft.tasting[key]==null?'':String(draft.tasting[key]),v=>{draft.tasting[key]=v?Number(v):null})))}
 const memo=node('textarea');memo.value=draft.tasting.note||'';memo.rows=4;memo.oninput=()=>{draft.tasting.note=memo.value};
 parts.push(fs('맛의 평가 · 1–10점',node('p','rc-help','종합 평가는 1점(낮음)–10점(높음), 맛 항목은 1점(약함)–10점(강함)입니다. 미평가는 점수로 계산하지 않습니다.'),taste,field('평가 메모',memo)));
 return editorShell((item.code?item.code+' · ':'')+item.name.ko+' 레시피',parts,()=>save('/api/admin/recipes/recipe',{id:record?.id,revision:record?.revision,data:draft},'레시피'),record,'recipe');
}

load();
