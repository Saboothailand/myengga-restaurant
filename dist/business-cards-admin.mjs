import {btn,el,field,today} from './pos-admin.mjs';

const endpoint='/api/admin/business-cards';
const contactFields=[
 ['name','이름','text',120],['company','회사명','text',180],['position','직책','text',120],
 ['phone','전화번호','tel',80],['email','이메일','email',254],
];

export async function mountBusinessCards({host,api,isCurrent}){
 const root=el('section',undefined,'business-cards');
 const form=el('form',undefined,'card business-card-form');
 const formTitle=el('h2','명함 등록');
 const inputs=el('div',undefined,'business-card-fields');
 const date=field('받은 날짜',today(),'date');
 date.input.name='date';date.input.required=true;
 const fields={};
 for(const [key,label,type,max] of contactFields){
  const control=field(label,'',type);
  control.input.name=key;control.input.maxLength=max;
  fields[key]=control.input;inputs.append(control.node);
 }
 inputs.append(date.node);
 const note=el('textarea');
 note.name='note';note.rows=2;note.maxLength=1000;
 const noteLabel=el('label','메모');
 noteLabel.append(note);
 const image=field('명함 이미지 · JPG, PNG, WebP · 5MB 이하','','file');
 image.input.name='image';image.input.accept='image/jpeg,image/png,image/webp';
 const actions=el('div',undefined,'actions');
 const save=el('button','저장','primary');save.type='submit';save.disabled=true;
 const cancel=btn('수정 취소',resetForm);cancel.hidden=true;
 const feedback=el('p');feedback.setAttribute('role','status');
 actions.append(save,cancel,feedback);
 form.append(formTitle,inputs,image.node,noteLabel,actions);

 const archive=el('section',undefined,'card business-card-archive');
 const list=el('ul',undefined,'business-card-list');
 const search=field('명함 검색','','search');
 search.input.placeholder='이름, 회사 또는 연락처';
 const listHeading=el('div',undefined,'business-card-list-heading');
 listHeading.append(el('h2','보관된 명함'),search.node);
 archive.append(listHeading,list);
 root.append(form,archive);host.replaceChildren(root);

 let cards=[],activeCard=null,id=crypto.randomUUID(),saving=false;
 function resetForm(){
  form.reset();date.input.value=today();
  id=crypto.randomUUID();activeCard=null;
  formTitle.textContent='명함 등록';cancel.hidden=true;
 }
 function edit(card){
  activeCard=card;formTitle.textContent='명함 수정';cancel.hidden=false;
  for(const [key,input] of Object.entries(fields))input.value=card[key]||'';
  date.input.value=card.date;note.value=card.note||'';image.input.value='';
  feedback.textContent='';
  fields.name.focus();
 }
 function drawList(){
  const query=search.input.value.trim().toLowerCase();
  const visible=cards.filter(card=>[card.name,card.company,card.position,card.phone,card.email,card.date]
   .some(text=>String(text||'').toLowerCase().includes(query)));
  list.replaceChildren();
  if(!visible.length){
   list.append(el('li',cards.length?'검색 결과가 없습니다.':'보관된 명함이 없습니다.'));
   return;
  }
  for(const card of visible){
   const row=el('li',undefined,'business-card-row');
   const title=card.name||card.company;
   const thumbnail=el('div',undefined,'business-card-thumbnail');
   if(card.imageURL){
    const link=el('a'),img=el('img');
    link.href=card.imageURL;link.target='_blank';link.rel='noopener';
    link.setAttribute('aria-label',title+' 명함 이미지 열기');
    img.src=card.imageURL;img.alt=title+' 명함';img.loading='lazy';
    link.append(img);thumbnail.append(link);
   }
   const identity=el('div');
   identity.append(el('strong',title));
   const subtitle=[card.name&&card.company,card.position].filter(Boolean).join(' · ');
   if(subtitle)identity.append(el('div',subtitle,'muted'));
   if(card.note)identity.append(el('div',card.note,'business-card-note'));
   const contact=el('div',undefined,'business-card-contact');
   for(const text of [card.phone,card.email].filter(Boolean))contact.append(el('div',text));
   const received=el('time',card.date);received.dateTime=card.date;
   const update=btn('수정',()=>{if(!saving)edit(card)});
   update.setAttribute('aria-label',title+' 명함 수정');
   row.append(thumbnail,identity,contact,received,update);list.append(row);
  }
 }

 form.onsubmit=async event=>{
  event.preventDefault();
  if(saving)return;
  feedback.textContent='';
  if(!fields.name.value.trim()&&!fields.company.value.trim()){
   feedback.textContent='이름 또는 회사명을 입력해 주세요.';
   fields.name.focus();return;
  }
  if(image.input.files[0]?.size>5*1024*1024){
   feedback.textContent='명함 이미지는 5MB 이하로 첨부해 주세요.';
   return;
  }
  saving=true;save.disabled=true;cancel.disabled=true;
  try{
   if(!await (window.MGAdmin?.confirm('명함을 저장할까요?')??window.confirm('명함을 저장할까요?')))return;
   const body=new FormData(form);
   body.set('id',activeCard?.id||id);
   body.set('revision',String(activeCard?.revision||0));
   const card=await api(endpoint,{method:'POST',body});
   if(!isCurrent()||!root.isConnected)return;
   cards=[card,...cards.filter(row=>row.id!==card.id)].sort((a,b)=>b.date.localeCompare(a.date));
   resetForm();drawList();
   feedback.textContent='명함을 저장했습니다.';
  }catch(error){feedback.textContent=error.message}
  finally{saving=false;save.disabled=false;cancel.disabled=false}
 };
 search.input.oninput=drawList;
 try{
  ({cards}=await api(endpoint));
  if(isCurrent()&&root.isConnected){drawList();save.disabled=false}
 }catch(error){
  if(isCurrent()&&root.isConnected)list.append(el('li',error.message));
 }
}
