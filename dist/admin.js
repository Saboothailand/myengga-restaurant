(()=>{const returnToRecipe=import('/login-return.mjs?v=20261211').then(({recipeLoginReturn})=>recipeLoginReturn(new URLSearchParams(location.search).get('returnTo'),location.origin)).catch(()=>null);let state,tab=new URLSearchParams(location.search).get('section')||'today',dirty=false,dirtyKeys=new Set(),filterPage='index.html',query='',selectedCategory=-1;
if(tab==='documents'){const url=new URL(location.href);tab='tax-invoices';url.searchParams.set('section',tab);history.replaceState(history.state,'',url)}
const $=s=>document.querySelector(s),node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n},edit=$('#editor'),status=$('#status');
async function api(path,options={}){const action=await window.MGAdmin?.before(path,options);const r=await fetch(path,{...options,headers:{'X-Myengga-Device':window.__MG_DEVICE?.id||'',...((options.body instanceof Uint8Array||options.body instanceof FormData)?{}:{'Content-Type':'application/json'}),...options.headers}}).catch(error=>{if(action)window.MGAdmin?.notify('서버에 연결하지 못했습니다. 다시 시도해 주세요.',true);throw error});const d=await r.json();if(!r.ok){if(r.status===401){document.querySelectorAll('[data-admin-auth]').forEach(e=>e.hidden=true);$('#workspace').hidden=true;$('#login').hidden=false}const message=path.replace('/api/admin/pos/','/api/pos/').split('?')[0]==='/api/pos/fiscal'?(await import('./fiscal-i18n.mjs')).fiscalErrorMessage(d.error,d):action?.formatError?.(d.error)||d.error||'요청을 처리하지 못했습니다.';if(action)window.MGAdmin?.notify(message,true);const error=Error(message);error.code=d.error;error.invoiceNumber=d.invoiceNumber;error.refunded=d.refunded;throw error}if(action){status.textContent=action.success;window.MGAdmin?.notify(action.success)}return d}
const adminText=source=>window.MGAdminLanguage?.t(source)||source;
function checklistNotice(box,dashboard){
 box.className='admin-checklist-notice';box.hidden=tab!=='checklists';box.replaceChildren();box.append(node('strong','admin-notice-label',adminText('오픈·마감·위생')));const states=node('span','admin-notice-states');
 for(const item of dashboard){const part=node('span','admin-notice-state'+(item.complete?' is-complete':''));part.setAttribute('data-admin-content','');for(const lang of ['ko','en','th']){const state=({ko:['미완료','완료'],en:['Pending','Complete'],th:['ยังไม่เสร็จ','เสร็จแล้ว']})[lang][item.complete?1:0];part.setAttribute('data-admin-'+lang,(item.name[lang]||item.name.ko)+' · '+state+(item.alerts.length?' ⚠ '+item.alerts.length:''))}part.textContent=part.getAttribute('data-admin-'+(document.documentElement.lang||'ko'))||part.getAttribute('data-admin-ko');states.append(part)}box.append(states)
}
const change=()=>{dirty=true;dirtyKeys.add(tab==='menu'?'menu':tab==='magazine'?'magazine':'site');status.textContent='저장하지 않은 변경 사항이 있습니다.'};const data=k=>state.documents[k].body;
function input(label,value,onchange,type='text',onEdit=change){const l=node('label',null,label),e=node(type==='textarea'?'textarea':'input');if(type!=='textarea')e.type=type;e.value=value??'';e.oninput=()=>{onchange(e.value);onEdit()};l.append(e);return l}
function languages(object,type='textarea'){const g=node('div','languages');for(const [code,label] of [['ko','한국어'],['en','English'],['th','ไทย']])g.append(input(label,object[code]||'',v=>object[code]=v,type));return g}
function button(text,fn,cls){const b=node('button',cls,text);b.type='button';b.onclick=fn;return b}
function imageEditor(value,set,{draft=false}={}){const box=node('div','image-edit'),img=node('img');img.src=value;img.alt='현재 이미지';const controls=node('div');const address=input('이미지 주소',value,v=>{set(v);img.src=v},'text',draft?()=>{}:change);controls.append(address);const label=node('label',null,'이미지 추가 · JPG / PNG / WebP · 최대 8MB'),file=node('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.onchange=async()=>{const f=file.files[0];if(!f)return;if(f.size>8*1024*1024){status.textContent='8MB 이하 파일을 선택해 주세요.';return}file.disabled=true;try{const r=await api('/api/admin/upload',{method:'POST',body:new Uint8Array(await f.arrayBuffer()),headers:{'Content-Type':f.type}});set(r.url);img.src=r.url;address.querySelector('input').value=r.url;if(!draft){change();render();status.textContent='이미지를 추가했습니다. 변경 내용 저장을 눌러 적용해 주세요.'}}catch(e){status.textContent=e.message}finally{file.disabled=false}};label.append(file);controls.append(label);box.append(img,controls);return box}
function select(label,choices,value,fn){const l=node('label',null,label),s=node('select');for(const [v,t]of choices){const o=node('option',null,t);o.value=v;s.append(o)}s.value=value;s.onchange=()=>fn(s.value);l.append(s);return l}
function pages(){const filters=node('div','filters');filters.append(select('페이지',[['shared','공통 헤더 · 푸터'],['index.html','홈 · 매장 소개'],['menu.html','차림표'],['events.html','포트폴리오 · 매거진'],['privacy.html','개인정보 · 쿠키 정책'],['book.html','A4 메뉴북']],filterPage,v=>{filterPage=v;render()}),input('문구 검색',query,v=>{query=v;renderRows()}));edit.append(filters,node('p','muted','문구와 이미지를 언어별로 수정할 수 있습니다. 히어로 배너는 전용 메뉴에서 편집합니다.'));const rows=node('div');rows.id='page-rows';edit.append(rows);renderRows()}
function renderRows(){const host=$('#page-rows');host.replaceChildren();const list=data('site').fields.filter(f=>f.page===filterPage&&(!query||JSON.stringify(f).toLowerCase().includes(query.toLowerCase())));for(const f of list){const row=node('section','row');row.append(node('h3',null,f.label));if(f.type==='image')row.append(imageEditor(f.value.ko,v=>{for(const k of ['ko','en','th'])f.value[k]=v}));else row.append(languages(f.value));host.append(row)}}
async function deleteContent(key,label,remove){if(!await window.MGAdmin.confirm(label+'을(를) 삭제하시겠습니까?\n삭제한 내용은 이전 버전에서 복원할 수 있습니다. 이 화면에서 수정한 내용도 함께 저장됩니다.',{danger:true}))return;const before=structuredClone(state.documents[key]);edit.inert=true;$('#save').disabled=true;try{remove();const r=await api('/api/admin/document',{method:'PUT',body:JSON.stringify({key,...state.documents[key]}),skipConfirmation:true});state.documents[key].revision=r.revision;dirtyKeys.delete(key);dirty=dirtyKeys.size>0;status.textContent='삭제하고 저장했습니다. 이전 버전에서 복원할 수 있습니다.';window.MGAdmin.notify(status.textContent);render()}catch(e){state.documents[key]=before;status.textContent=e.message;window.MGAdmin.notify(e.message,true);render()}finally{edit.inert=false;$('#save').disabled=false}}
function hero(){edit.append(node('p','muted','위에서부터 표시합니다. 이미지·제목·설명은 저장 후 홈페이지에 반영됩니다.'));data('site').hero.forEach((h,i)=>{const card=node('section','card');card.append(node('h2',null,'배너 '+(i+1)),imageEditor(h.image,v=>h.image=v));for(const [key,title]of [['eyebrow','작은 제목'],['title','제목'],['description','설명']]){card.append(node('h3',null,title),languages(h[key]))}const actions=node('div','actions');if(i>0)actions.append(button('위로',()=>{const a=data('site').hero;[a[i-1],a[i]]=[a[i],a[i-1]];change();render()}));if(data('site').hero.length>1)actions.append(button('배너 삭제',()=>deleteContent('site','배너 '+(i+1),()=>data('site').hero.splice(i,1)),'danger'));card.append(actions);edit.append(card)});edit.append(button('＋ 배너 추가',()=>{const blank=()=>({ko:'',en:'',th:''});data('site').hero.push({image:'assets/storefront-original.jpg',eyebrow:blank(),title:blank(),description:blank()});change();render()}))}
let menuRequests,menuDefaults;
const menuLanguages=[['ko','Korean'],['en','English'],['th','Thai'],['my','Burmese']];
async function menu(){
 try{
  [menuRequests,menuDefaults]=await Promise.all([
   menuRequests||import('./menu-requests.mjs'),menuDefaults||api('/api/admin/menu-copy'),
  ]);
 }catch(error){if(tab==='menu')status.textContent=error.message;return}
 if(tab!=='menu')return;
 const filters=node('div','filters');
 filters.append(
  select('음식 분류',[['-1','전체메뉴'],...data('menu').map((c,i)=>[String(i),c.label])],String(selectedCategory),v=>{selectedCategory=Number(v);render()}),
  input('메뉴 검색',query,v=>{query=v;renderMenuRows()},'search',()=>{}),
 );
 const host=node('div');
 host.id='menu-rows';
 filters.append(button('요청 버튼 관리',async()=>{const {openRequestButtonManager}=await import('./request-button-admin.mjs');await openRequestButtonManager(api)}));
 edit.append(filters,host);
 edit.append(button('검토 CSV 번역 가져오기 · 미리보기',()=>importMenuTranslations()));
 renderMenuRows();
 edit.append(button('＋ 분류 추가',()=>{
  const name=prompt(adminText('새 분류 이름'));
  if(name?.trim()){data('menu').push({label:name.trim(),slug:'category-'+crypto.randomUUID().slice(0,8),items:[]});change();render()}
 }));
}
async function importMenuTranslations(){
 try{
  if(dirtyKeys.has('menu'))throw Error('기존 메뉴 변경을 먼저 저장한 뒤 번역 미리보기를 여세요.');
  const seed=await fetch('/menu-translations.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('번역 자료를 읽을 수 없습니다.');return r.json()});
  const {previewTranslationImport}=await import('./menu-translation-import.mjs');
  const preview=previewTranslationImport(data('menu'),seed);
  const dialog=node('dialog','pos-dialog'),title=node('h2',null,'번역 가져오기 미리보기'),list=node('pre',null,JSON.stringify(preview.changes,null,2));
  list.style.cssText='max-height:55vh;overflow:auto;white-space:pre-wrap';
  const close=button('닫기',()=>dialog.close()),save=button('현재 revision에 번역 반영',async()=>{
   if(!await window.MGAdmin.confirm('미리본 번역만 저장할까요? 메뉴 번호·가격·사진·ID는 유지합니다.',{title:'번역 가져오기',accept:'반영'}))return;
   save.disabled=true;try{const current=state.documents.menu;if(current.revision!==previewRevision)throw Error('메뉴가 바뀌었습니다. 미리보기를 다시 여세요.');const result=await api('/api/admin/document',{method:'PUT',body:JSON.stringify({key:'menu',revision:previewRevision,body:preview.menu})});state.documents.menu={revision:result.revision,body:preview.menu};dirtyKeys.delete('menu');dirty=dirtyKeys.size>0;dialog.close();renderMenuRows();status.textContent='번역을 revision 이력과 함께 저장했습니다.'}catch(e){status.textContent=e.message;save.disabled=false}
  },'primary');
  const previewRevision=state.documents.menu.revision;
  dialog.append(title,node('p',null,'변경 '+preview.changes.length+'건 · 미일치 '+preview.unmatched.length+'건'),list,node('pre',null,JSON.stringify(preview.unmatched)),close,save);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 }catch(e){status.textContent=e.message}
}
function menuCopyNode(tag,copy){
 const item=node(tag,null,copy.ko||copy.en||copy.th||'');
 item.dataset.adminData='';
 item.dataset.adminContent='';
 for(const language of ['ko','en','th']){
  if(copy[language])item.setAttribute('data-admin-'+language,copy[language]);
 }
 return item;
}
function menuCard(category,index,product,defaults){
 const card=node('article','menu-product-card');
 const image=node('img');
 image.src=product.image;
 image.alt='';
 image.loading='lazy';
 const body=node('div','menu-product-summary');
 const heading=node('div','menu-product-heading');
 const productName=menuCopyNode('h3',product);
 heading.append(productName,node('strong','menu-product-price',product.price+' ฿'));
 const description={...defaults?.description,...product.description};
 body.append(heading);
 if(description.ko||description.en||description.th)body.append(menuCopyNode('p',description));
 const actions=node('div','menu-product-actions');
 actions.append(button('Edit product',()=>editMenuProduct(category,index,product),'primary'));
 body.append(actions);
 card.append(image,body);
 return card;
}
function renderMenuRows(){
 const host=$('#menu-rows');
 host.replaceChildren();
 const term=query.trim().normalize('NFC').toLowerCase();
 let matchCount=0;
 data('menu').forEach((category,ci)=>{
  if(selectedCategory!==-1&&ci!==selectedCategory)return;
  const cards=node('div','menu-product-grid');
  category.items.forEach((product,index)=>{
   const defaults=menuDefaults.items[product.ko];
   const names=[product.no,product.ko,product.en,product.th,product.my||defaults?.my,category.label,category.my||menuDefaults.categories[category.label]];
   const descriptions=Object.values({...defaults?.description,...product.description});
   if(term&&![...names,...descriptions].some(value=>value?.normalize('NFC').toLowerCase().includes(term)))return;
   cards.append(menuCard(category,index,product,defaults));
   matchCount++;
  });
  if(term&&!cards.childElementCount)return;
  const section=node('section','card menu-category-editor');
  const categoryBar=node('div','menu-category-toolbar');
  categoryBar.append(node('h2',null,category.label));
  const categoryFields=node('details','menu-category-settings');
  categoryFields.append(node('summary',null,'Edit category'));
  const fields=node('div','menu-meta-fields');
  fields.append(
   ...menuLanguages.map(([lang,label])=>input(label+' category',category.names?.[lang]||(lang==='ko'?category.label:lang==='my'?category.my||menuDefaults.categories[category.label]:''),v=>{category.names??={ko:category.label};category.names[lang]=v;if(lang==='ko'){category.my??=menuDefaults.categories[category.label];category.label=v}if(lang==='my')category.my=v})),
  );
  categoryFields.append(fields);
  const add=button('Add product',()=>editMenuProduct(category,category.items.length));
  categoryBar.append(add);
  section.append(categoryBar,categoryFields,cards);
  host.append(section);
 });
 if(term&&!matchCount)host.append(node('p',null,'No matching products.'));
}
function editMenuProduct(category,index,source){
 const initial=source||{commerceId:crypto.randomUUID(),no:String(Date.now()),ko:'',en:'',th:'',my:'',price:'0',image:'assets/galbi-plated-v2.jpg'};
 const draft=structuredClone(initial);
 const defaults=menuDefaults.items[initial.ko];
 const dialog=node('dialog','pos-dialog menu-product-dialog');
 const heading=source?menuCopyNode('h2',source):node('h2',null,'Add product');
 heading.id='menu-product-title';
 dialog.setAttribute('aria-labelledby',heading.id);
 const form=node('form');
 const overview=node('div','menu-edit-overview');
 overview.append(imageEditor(draft.image,value=>draft.image=value,{draft:true}));
 const meta=node('div','menu-meta-fields');
 const editInput=(label,value,onchange,type='text')=>input(label,value,onchange,type,()=>{});
 meta.append(editInput('Number',draft.no,v=>draft.no=v),editInput('Price · THB',draft.price,v=>draft.price=v));
 const names=node('div','menu-fields');
 for(const [key,label]of menuLanguages){
  names.append(editInput(label+' name',key==='my'?draft.my||defaults?.my:draft[key],value=>draft[key]=value));
 }
 const information=node('div');
 information.append(meta,names);
 overview.append(information);
 const descriptions=node('details','menu-copy-editor');
 descriptions.append(node('summary',null,'Product descriptions'));
 const descriptionFields=node('div','menu-fields');
 for(const [key,label]of menuLanguages){
  const control=editInput(label,draft.description?.[key]??defaults?.description?.[key],value=>{
   (draft.description??={})[key]=value;
  },'textarea');
  control.querySelector('textarea').maxLength=600;
  descriptionFields.append(control);
 }
 descriptions.append(descriptionFields);
 const actions=node('div','menu-product-actions');
 const error=node('p');
 error.setAttribute('role','alert');
 const save=node('button','primary','Save product');
 save.type='submit';
 const cancel=button('Cancel',()=>dialog.close());
 actions.append(cancel,save);
 const remove=source?button('Delete product',()=>{
  dialog.close();
  deleteContent('menu',source.ko+' 메뉴',()=>category.items.splice(index,1));
 },'danger'):null;
 if(remove)actions.prepend(remove);
 dialog.addEventListener('cancel',event=>{if(save.disabled)event.preventDefault()});
 form.append(overview,descriptions,variantLabelsEditor(draft),error,actions);
 form.onsubmit=async event=>{
  event.preventDefault();
  if(save.disabled)return;
  save.disabled=cancel.disabled=true;
  if(remove)remove.disabled=true;
  error.textContent='';
  if(defaults&&draft.ko!==initial.ko){
   draft.my||=defaults.my;
   draft.description={...defaults.description,...draft.description};

  }
  const documentState=state.documents.menu;
  category.items.splice(index,source?1:0,draft);
  try{
   const result=await api('/api/admin/document',{method:'PUT',body:JSON.stringify({key:'menu',...documentState})});
   documentState.revision=result.revision;
   dirtyKeys.delete('menu');
   dirty=dirtyKeys.size>0;
   dialog.close();
   renderMenuRows();
  }catch(failure){
   category.items.splice(index,1,...(source?[source]:[]));
   error.textContent=failure.message;
  }finally{
   save.disabled=cancel.disabled=false;
   if(remove)remove.disabled=false;
  }
 };
 dialog.append(heading,form);
 document.body.append(dialog);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.showModal();
}
function variantLabelsEditor(item){
 const section=node('details','menu-copy-editor');section.append(node('summary',null,'옵션명 · Variant labels (가격 순서)'));
 const amounts=[...item.price.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)];
 amounts.forEach((amount,index)=>{const fields=node('div','menu-fields');fields.append(node('strong',null,(index+1)+'. '+amount[0]+' THB'));for(const [lang,label]of menuLanguages)fields.append(input(label,item.variantLabels?.[index]?.[lang]||'',v=>{item.variantLabels??=[];item.variantLabels[index]??={};item.variantLabels[index][lang]=v},'text',()=>{}));section.append(fields)});
 section.append(node('p',null,'가격의 옵션 수·순서를 바꾸면 저장 후 옵션 번역도 다시 확인하세요.'));return section;
}
function requestOptionsEditor(item,onEdit=change){
 const section=node('details','menu-request-editor');
 const summary=node('summary');
 const editor=node('div');
 const languageLabels={ko:'한국어',th:'ไทย',en:'English',my:'မြန်မာ'};
 const options=()=>menuRequests.menuRequestOptions(item);
 const updateSummary=()=>{summary.textContent='Special requests · '+options().length};
 const replace=value=>{item.requestOptions=value;onEdit();draw()};
 function draw(){
  updateSummary();
  editor.replaceChildren();
  const current=options();
  for(const [index,option]of current.entries()){
   const row=node('div','menu-request-row');
   for(const lang of menuRequests.requestLanguages){
    const label=input(languageLabels[lang],option[lang],value=>{
     item.requestOptions??=current;
     option[lang]=value;
    },'text',onEdit);
    label.querySelector('input').maxLength=100;
    row.append(label);
   }
   row.append(button('Remove',()=>replace(current.filter((_,i)=>i!==index))));
   editor.append(row);
  }
  if(current.length>=menuRequests.maxRequestOptions)return;
  const available=menuRequests.requestPresets.filter(preset=>!current.some(option=>option.id===preset.id));
  const actions=node('div','menu-request-actions');
  if(available.length){
   let selected=available[0];
   actions.append(
    select('Preset',available.map(preset=>[preset.id,preset.ko+' / '+preset.th+' / '+preset.my]),selected.id,id=>{selected=available.find(preset=>preset.id===id)}),
    button('Add preset',()=>replace([...current,{...selected}])),
   );
  }
  actions.append(button('Add custom request',()=>{
   replace([...current,{id:crypto.randomUUID(),ko:'',th:'',en:'',my:''}]);
   editor.querySelectorAll('.menu-request-row')[current.length]?.querySelector('input').focus();
  }));
  editor.append(actions);
 }
 section.append(summary,editor);
 updateSummary();
 section.addEventListener('toggle',()=>{if(section.open)draw()});
 return section;
}
function magazine(){edit.append(button('＋ 글 작성',()=>{const blank=()=>({ko:'',en:'',th:''});data('magazine').unshift({id:'article-'+Date.now(),date:new Date().toISOString().slice(0,10),publishedAt:new Date().toISOString().slice(0,10),year:new Date().getFullYear(),status:'draft',title:blank(),summary:blank(),body:blank(),publisher:{ko:'명가',en:'Myeongga',th:'มยองกา'},source:'',image:''});change();render()}));data('magazine').forEach((p,i)=>{const c=node('section','card');c.append(p.title.ko||p.title.en||p.title.th?menuCopyNode('h2',p.title):node('h2',null,'새 글'),select('공개 상태',[['draft','비공개 초안'],['published','발행']],p.status||'published',v=>{p.status=v;change()}),input('영문 주소 slug · 발행 후에는 유지하세요',p.slug||p.id,v=>p.slug=v),input('활동 날짜',p.date,v=>{p.date=v;p.year=Number(v.slice(0,4));p.publishedAt=v},'date'));for(const[key,label]of [['title','제목'],['summary','요약'],['body','본문']]){p[key]||={ko:'',en:'',th:''};c.append(node('h3',null,label),languages(p[key]))}p.imageCaption||={ko:'',en:'',th:''};c.append(node('h3',null,'사진 설명'),languages(p.imageCaption));c.append(imageEditor(p.image||'',v=>p.image=v),input('관련 기사 주소 · 선택',p.source,v=>p.source=v));const a=node('div','actions');const preview=node('a',null,'게시글 보기 ↗');preview.href='events.html#article='+encodeURIComponent(p.id);preview.target='_blank';a.append(preview,button('글 삭제',()=>deleteContent('magazine',p.title.ko||'매거진 글',()=>data('magazine').splice(i,1)),'danger'));c.append(a);edit.append(c)})}
function settings(){
 const fiscalHost=node('div');edit.append(fiscalHost);import('./fiscal-ui.mjs?v=20261228-invoice-page-fill').then(m=>m.mountFiscalSettings(fiscalHost,api,status)).catch(e=>status.textContent=e.message);
 const s=data('site').settings;
 const purchasing=node('section','card settings-card');purchasing.append(node('h2',null,'발주 담당자 이름'),input('발주 담당자 이름',s.purchaseContactName||'',v=>s.purchaseContactName=v),select('발주 끝인사 존칭',[['ครับ','ครับ'],['ค่ะ','ค่ะ']],s.purchasePoliteness||'ครับ',v=>s.purchasePoliteness=v),node('p','muted','이름은 선택입니다. 존칭 기본값은 ครับ입니다.'));edit.append(purchasing);
 const geminiHost=node('div');edit.append(geminiHost);import('./gemini-settings.mjs').then(m=>m.mountGeminiSettings(geminiHost,api)).catch(e=>status.textContent=e.message);
 if(location.hash==='#resend-connection')document.getElementById('resend-connection').scrollIntoView({block:'start'});
 s.brand||={ko:'명가',en:'Myeongga',th:'มยองกา'};
 s.description||={ko:'',en:'',th:''};
 const identity=node('section','card settings-card');
 identity.append(node('h2',null,'매장 이름 · 검색 소개'));
 for(const [label,values,type] of [['Restaurant name',s.brand,'text'],['Search description',s.description,'textarea']]){
  const fields=node('fieldset','settings-language-fields');
  fields.append(node('legend',null,label),languages(values,type));
  identity.append(fields);
 }
 edit.append(identity);
 const hoursSlot=node('div');edit.append(hoursSlot);import('/business-hours-admin.mjs').then(({hoursEditor})=>{if(hoursSlot.isConnected)hoursSlot.append(hoursEditor(s,change))});

 const provenance=node('section','card');provenance.append(node('h2',null,'이미지 출처 · 관리자 자료'));edit.append(provenance);api('/api/admin/photo-provenance').then(items=>{if(tab!=='settings')return;s.photoReplacements||={};for(const item of items){const details=node('details'),title=node('summary',null,item.file);details.append(title,node('p',null,[item.title,item.license,item.source].filter(Boolean).join(' · ')));if(!/Generated/i.test(item.license||'')){details.append(imageEditor(s.photoReplacements[item.file]||'assets/'+item.file,v=>s.photoReplacements[item.file]=v),button('원본 사진으로 복원',()=>{delete s.photoReplacements[item.file];change();render()}))}provenance.append(details)}}).catch(e=>provenance.append(node('p',null,e.message)));
 const iconCard=node('section','card');iconCard.append(node('h2',null,'사이트 아이콘 · 파비콘'),node('p','muted','브라우저 탭에 표시되는 작은 아이콘입니다. 정사각형 PNG를 권장합니다. 업로드 후 변경 내용 저장을 눌러 적용하세요.'),imageEditor(s.faviconURL||'/favicon.svg?v=3',v=>s.faviconURL=v),button('기본 금색 名 아이콘으로 복원',()=>{s.faviconURL='/favicon.svg?v=3';change();render()}));edit.append(iconCard);const printLogo=node('section','card');printLogo.append(node('h2',null,'급여 인쇄 로고'),imageEditor(s.payrollLogoURL||'/assets/myeongga-calligraphy-gold.svg?v=2',v=>s.payrollLogoURL=v));edit.append(printLogo);for(const [key,title]of [['address','매장 주소'],['phone','대표 전화'],['kakaoId','카카오톡 ID'],['lineId','LINE ID']])edit.append(input(title,s[key],v=>s[key]=v));for(const [key,title]of [['privacyEmail','개인정보 문의 이메일'],['gaId','Google Analytics 측정 ID · G-로 시작'],['searchConsoleVerification','Google Search Console 소유권 인증 코드 · content 값만 입력']]){const field=input(title,s[key],v=>{s[key]=v;badge.hidden=!!v.trim()});const badge=node('strong','required-setting','입력 필요');badge.hidden=!!String(s[key]||'').trim()||key==='gaId';field.append(badge);edit.append(field)}edit.append(input('예약 정보 보관 일수 · 30~365',s.reservationRetentionDays,v=>s.reservationRetentionDays=Number(v),'number'))}
async function bookings(){
 const [{mountReservationCalendar},{mountReservationDrive}]=await Promise.all([
  import('./reservation-admin.mjs?v=20261229-booking-memo'),import('./reservation-drive-admin.mjs?v=20261229-calendar-off')
 ]);
 if(tab!=='bookings')return;
 const archive=node('div'),calendar=node('div');
 edit.append(archive,calendar);
 return Promise.all([mountReservationDrive(archive,api),mountReservationCalendar({host:calendar,api,status,isCurrent:()=>calendar.isConnected&&tab==='bookings'})]);
}
async function stats(){
 try{
  edit.append(node('p','muted','방문 기록을 불러오는 중…'));
  const [list,traffic,exports]=await Promise.all([api('/api/admin/stats'),api('/api/admin/traffic'),import('./admin-export.mjs')]);if(tab!=='stats')return;
  edit.replaceChildren();
  edit.append(node('h2',null,'내부 방문 통계'),node('p','muted','Google Analytics와 별도로 명가 서버에서 직접 집계합니다.'));
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
  const controls=node('div','filters'),result=node('div');let days=30,csvRows=[];
  controls.append(select('조회 기간',[['1','오늘'],['7','최근 7일'],['30','최근 30일']],'30',v=>{days=Number(v);draw()}),button('방문 기록 새로고침',()=>render()),button('CSV 다운로드',()=>exports.downloadCSV('myengga-traffic-'+today+'-'+days+'days.csv',['집계 종류','날짜','페이지','국가','기기','횟수'],csvRows)),button('인쇄',()=>window.print()));
  edit.append(controls,node('p','muted','기본 접속은 동의 여부와 관계없이 공개 페이지 요청 횟수만 집계합니다. 새로고침·검색봇이 포함되며 방문자 수가 아닙니다. 국가·기기 상세 통계는 동의한 방문만 별도로 집계하며 두 수치를 더하지 않습니다. 개인 식별 정보·IP·쿠키는 기본 집계에 저장하지 않습니다. 보관 30일, 태국 시간 기준입니다.'),result);
  function draw(){
   result.replaceChildren();
   const cutoff=new Date(today+'T12:00:00+07:00');cutoff.setUTCDate(cutoff.getUTCDate()-days+1);
   const basic=traffic.filter(r=>r.day>=cutoff.toISOString().slice(0,10));
   csvRows=[...basic.map(r=>['전체 접속',r.day,r.page,'','',r.requests]),...list.filter(r=>r.day>=cutoff.toISOString().slice(0,10)).map(r=>['동의한 방문',r.day,r.page,r.country,r.device,r.views])];
   const basicSummary=node('div','summary');for(const [value,label]of [[traffic.filter(r=>r.day===today).reduce((n,r)=>n+Number(r.requests),0),'오늘 전체 페이지 접속'],[basic.reduce((n,r)=>n+Number(r.requests),0),'선택 기간 전체 페이지 접속']]){const card=node('div','card');card.append(node('strong',null,value.toLocaleString('ko-KR')),node('span',null,label));basicSummary.append(card)}
   result.append(node('h2',null,'전체 접속 기록 · 기본 요청 횟수'),basicSummary);
   if(basic.length){const table=node('table'),head=node('tr');for(const text of ['날짜','페이지','접속 횟수'])head.append(node('th',null,text));table.append(head);for(const r of basic){const tr=node('tr');for(const text of [r.day,r.page,Number(r.requests).toLocaleString('ko-KR')])tr.append(node('td',null,String(text)));table.append(tr)}const wrap=node('div','table-wrap');wrap.append(table);result.append(wrap)}else result.append(node('p','muted','아직 전체 접속 기록이 없습니다. 기능 적용 이후의 공개 페이지 접속부터 집계합니다.'));
   result.append(node('h2',null,'상세 방문 통계 · 동의한 방문'));
   const rows=list.filter(r=>r.day>=cutoff.toISOString().slice(0,10)),countries=new Set(rows.filter(r=>r.country!=='XX').map(r=>r.country));
   const sum=items=>items.reduce((n,r)=>n+Number(r.views),0),summary=node('div','summary');
   for(const [n,l]of [[sum(list.filter(r=>r.day===today)),'오늘 동의한 페이지 조회'],[sum(rows),'선택 기간 동의한 페이지 조회'],[countries.size,'방문 국가 수'],[sum(rows.filter(r=>r.device==='mobile')),'모바일 조회']]){
    const c=node('div','card');c.append(node('strong',null,n.toLocaleString('ko-KR')),node('span',null,l));summary.append(c);
   }
   result.append(summary);
   if(!rows.length){result.append(node('p','card','선택한 기간에 집계된 방문 기록이 없습니다. 방문자가 쿠키 안내에서 방문 통계에 동의하면 기록이 표시됩니다.'));return}
   const table=node('table'),head=node('thead'),tr=node('tr');
   for(const label of ['날짜','국가','방문 페이지','기기','페이지 조회']){const th=node('th',null,label);th.scope='col';tr.append(th)}
   head.append(tr);table.append(head);const body=node('tbody');
   rows.sort((a,b)=>b.day.localeCompare(a.day)||Number(b.views)-Number(a.views));
   for(const r of rows){
    const tr=node('tr');let country=r.country;
    if(country==='XX')country='국가 확인 불가';else try{country=new Intl.DisplayNames(['ko'],{type:'region'}).of(country)+' ('+r.country+')'}catch{}
    for(const value of [r.day,country,r.page,r.device==='mobile'?'모바일':'PC',Number(r.views).toLocaleString('ko-KR')])tr.append(node('td',null,String(value)));
    body.append(tr);
   }
   table.append(body);const wrap=node('div','table-wrap');wrap.append(table);result.append(wrap);
  }
  draw();
 }catch(e){if(tab==='stats'){edit.replaceChildren();status.textContent=e.message}}
}
const orderManagementAPI=(path,options)=>api(path.replace(/^\/api\/pos\//,'/api/admin/pos/'),options);
let orderPreview;
async function orders(){
 const preview=orderPreview;orderPreview=undefined;
 const {mountOrderBoard}=await import('./pos-admin.mjs?v=20261224-paper-form');
 if(tab==='orders')return mountOrderBoard({host:edit,api:orderManagementAPI,status,isCurrent:()=>tab==='orders',preview});
}
async function tableService(section){
 const {mountGuestTables,mountKitchen}=await import('./table-service.mjs?v=20261217-qr');
 if(tab!==section)return;
 await (section==='service'?mountGuestTables:mountKitchen)({host:edit,api:orderManagementAPI,status,isCurrent:()=>tab===section});if(section==='kitchen'&&tab===section){const {mountKitchenSettings}=await import('./kitchen-admin.mjs');await mountKitchenSettings({host:edit,api,status,isCurrent:()=>tab===section})}
}
async function employees(){const {mountEmployees}=await import('./hr-admin.mjs?v=20261228-hr-names');if(tab==='employees')return mountEmployees({host:edit,api,status,isCurrent:()=>tab==='employees'})}
async function tables(){const {mountTables}=await import('./pos-admin.mjs?v=20261204-layout');if(tab==='tables')return mountTables({host:edit,api,status,mode:'tables',isCurrent:()=>tab==='tables'})}
async function payroll(){const {mountPayroll}=await import('./hr-admin.mjs?v=20261228-hr-names');if(tab==='payroll')return mountPayroll({host:edit,api,status,isCurrent:()=>tab==='payroll'})}
async function devices(){edit.append(node('p',null,'기기 관리는 비활성화되었습니다. 주문받기는 직원 계정으로 로그인하면 모든 기기에서 사용할 수 있습니다.'))}
async function sales(){const {mountSales}=await import('./sales-admin.mjs');if(tab==='sales')return mountSales({host:edit,api:orderManagementAPI,status,isCurrent:()=>tab==='sales'})}
async function backups(){const {mountBackups}=await import('./backups-admin.mjs?v=20261130-floors');if(tab==='backups')return mountBackups({host:edit,api,status,isCurrent:()=>tab==='backups'})}
async function attendance(){const {mountAttendance}=await import('./attendance-admin.mjs');if(tab==='attendance')return mountAttendance({host:edit,api,status,isCurrent:()=>tab==='attendance'})}
async function manuals(){const {mountAdminManuals}=await import('./admin-manuals.mjs?v=20261212-domain');if(tab==='manuals')mountAdminManuals({host:edit,status})}
async function promotions(){const {mountAdminPromotions}=await import('./admin-promotions.mjs?v=20261206');if(tab==='promotions')mountAdminPromotions({host:edit})}
async function operations(view){const {mountOperations}=await import('./operations-admin.mjs?v=20261228-erp');return mountOperations({host:edit,api,status,view,isCurrent:()=>tab===view})}
async function textPrintDesk(){const {mountTextPrint}=await import('./text-print-admin.mjs');if(tab==='textprint')return mountTextPrint({host:edit,storage:localStorage})}
async function translateDesk(){const {mountTranslate}=await import('./translate-admin.mjs?v=20261220-button-hierarchy');if(tab==='translate')return mountTranslate({host:edit,api,isCurrent:()=>tab==='translate'})}
async function eighth(view){const {mountEighth}=await import('./eighth-admin.mjs?v=20261229-customer-profile');return mountEighth({host:edit,api,status,view,isCurrent:()=>tab===view})}
async function todayDashboard(){const {mountToday}=await import('./today-admin.mjs');return mountToday({host:edit,api,status,isCurrent:()=>tab==='today'})}
async function fiscalCategory(category){
 const {mountFiscalBoard}=await import('./fiscal-board.mjs?v=20261229-document-categories');
 if(tab===category)await mountFiscalBoard({host:edit,api,status,category,isCurrent:()=>tab===category});
}
let galleryView=null;
async function bannergallery(){const {renderBannerGallery}=await import('./banner-gallery-admin.mjs?v=20261230-bottom-alignment');if(tab!=='bannergallery')return;galleryView=await renderBannerGallery({root:edit,api});if(tab!=='bannergallery'){galleryView?.destroy();galleryView=null}}
async function liquor(){const {mountLiquor}=await import('./liquor-admin.mjs?v=20261229-item-codes');return mountLiquor({host:edit,api,status,isCurrent:()=>tab==='liquor'})}
async function businessCards(){
 const {mountBusinessCards}=await import('./business-cards-admin.mjs?v=20261229-business-cards');
 if(tab==='business-cards')await mountBusinessCards({host:edit,api,isCurrent:()=>tab==='business-cards'});
}
const names={'business-cards':'명함 보관',liquor:'주류 관리',receipts:'영수증','tax-invoices':'부가세 인보이스',bannergallery:'홍보배너 갤러리',today:'오늘',workforce:'근무 스케줄',checklists:'오픈·마감·위생',customers:'고객 기록',translate:'번역',textprint:'문구 인쇄',inventory:'재고·발주',profit:'손익',control:'할인·서비스 통제',promotions:'코스 · 세트 프로모션',manuals:'주방 PC 설치 매뉴얼',service:'Table QR sessions',kitchen:'Kitchen orders',attendance:'출퇴근 · Attendance',devices:'기기관리 · Devices',sales:'정산 · 판매 통계',backups:'백업 · 복원',payroll:'급여 목록 · Payroll',orders:'주문게시판',employees:'직원관리',tables:'테이블관리 · Tables',pages:'페이지 편집',hero:'히어로 배너',menu:'차림표 · 가격',magazine:'매거진',bookings:'예약 관리',stats:'방문 기록 · 통계',settings:'사이트 설정'};
let renderGeneration=0;
function render(){const generation=++renderGeneration,loading=$('#admin-loading');loading.hidden=false;if(!Object.hasOwn(names,tab))tab='today';galleryView?.destroy();galleryView=null;edit.replaceChildren();$('.admin-operational-notices').hidden=!['inventory','checklists'].includes(tab);const stockAlert=$('#stock-alert');if(stockAlert)stockAlert.hidden=tab!=='inventory'||!stockAlert.dataset.count;const checklistAlert=$('#checklist-alert');if(checklistAlert)checklistAlert.hidden=tab!=='checklists';document.querySelector('.admin-help-footer').hidden=!['orders','kitchen','manuals'].includes(tab);$('#title').textContent=names[tab];document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('#save').hidden=['business-cards','liquor','receipts','tax-invoices','bannergallery','today','workforce','checklists','customers','translate','textprint','inventory','profit','control','bookings','stats','orders','employees','tables','payroll','devices','sales','backups','attendance','service','kitchen','manuals','promotions'].includes(tab);Promise.resolve().then(()=>({'business-cards':businessCards,liquor,receipts:()=>fiscalCategory('receipts'),'tax-invoices':()=>fiscalCategory('tax-invoices'),bannergallery,today:todayDashboard,workforce:()=>eighth('workforce'),checklists:()=>eighth('checklists'),customers:()=>eighth('customers'),translate:()=>translateDesk(),textprint:()=>textPrintDesk(),inventory:()=>operations('inventory'),profit:()=>operations('profit'),control:()=>operations('control'),promotions,manuals,service:()=>tableService('service'),kitchen:()=>tableService('kitchen'),pages,hero,menu,magazine,settings,bookings,stats,orders,employees,tables,payroll,devices,sales,backups,attendance})[tab]()).catch(error=>{if(generation===renderGeneration)status.textContent=error.message}).finally(()=>{if(generation===renderGeneration)loading.hidden=true})}
async function load(){try{state=await api('/api/admin/state');const returnTo=await returnToRecipe;if(returnTo){location.replace(returnTo);return}dirty=false;dirtyKeys.clear();document.querySelectorAll('[data-admin-auth]').forEach(e=>e.hidden=false);$('#workspace').hidden=false;$('#login').hidden=true;$('#account').textContent=state.user.name+(state.user.local?' · 로컬 편집':'');status.textContent='';render();api('/api/admin/checklists').then(s=>{let box=document.getElementById('checklist-alert');if(!box){box=document.createElement('a');box.id='checklist-alert';box.href='/admin?section=checklists';document.getElementById('stock-alert')?.after(box)}checklistNotice(box,s.dashboard)}).catch(()=>{});api('/api/admin/stock').then(s=>{const alert=document.querySelector('#stock-alert');if(alert){alert.dataset.count=s.low.length||'';alert.hidden=!s.low.length||tab!=='inventory';alert.textContent=adminText('최소 재고 미달')+' · '+s.low.length}}).catch(()=>{})}catch(e){$('#login').hidden=false;document.querySelectorAll('[data-admin-auth]').forEach(e=>e.hidden=true);$('#workspace').hidden=true;$('#login-message').textContent=e.message}}
$('#password-login').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;try{await api('/api/auth/password',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))});f.reset();await load()}catch(error){$('#login-message').textContent=error.message}finally{b.disabled=false}};$('#save').onclick=async()=>{const key=tab==='menu'?'menu':tab==='magazine'?'magazine':'site';$('#save').disabled=true;status.textContent='저장 중…';try{const r=await api('/api/admin/document',{method:'PUT',body:JSON.stringify({key,...state.documents[key]})});state.documents[key].revision=r.revision;dirtyKeys.delete(key);dirty=dirtyKeys.size>0;status.textContent='저장했습니다. 사이트에 반영되었습니다.'}catch(e){status.textContent=e.message}finally{$('#save').disabled=false}};
function openSection(section,preview){
 if((dirty||galleryView?.isDirty())&&!confirm(adminText('저장하지 않은 변경이 있습니다. 현재 변경을 유지한 채 화면을 이동할까요?')))return false;
 if(section==='documents')section='tax-invoices';
 if(['receipts','tax-invoices'].includes(section)||tab!==section&&['receipts','tax-invoices'].includes(tab)){
  const url=new URL(location.href);url.searchParams.set('section',section);url.searchParams.delete('document');url.searchParams.delete('receipt');history.replaceState(history.state,'',url);
 }
 tab=section;orderPreview=preview;query='';status.textContent='';render();return true
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openSection(b.dataset.tab));
import('./admin-header.mjs?v=20261228-categories').then(({mountAdminHeader})=>mountAdminHeader({workspace:$('#workspace'),api,openSection}));
$('#logout').onclick=async()=>{await api('/api/auth/logout',{method:'POST'}).catch(()=>{});location.href='index.html'};addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});load();})();
