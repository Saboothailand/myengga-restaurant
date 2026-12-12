import {modal,el,field,select,value,btn} from './pos-admin.mjs';
import {opsLanguage} from './operations-i18n.mjs';
import {requestGroups,requestText} from './request-buttons.mjs';
import {translateAdminText} from './admin-translations.mjs';
export async function openRequestButtonManager(api){
 const config=await api('/api/admin/request-buttons'),draft=structuredClone(config.buttons),{h,d}=modal('요청 버튼 관리'),list=el('div'),error=el('p');error.setAttribute('role','alert');
 const lang=opsLanguage(),tr=text=>translateAdminText(text,lang);
 h.append(el('p','모든 메뉴에 같은 요청 버튼을 표시합니다. 가격은 추가되지 않습니다.'),list,error);
 function draw(){list.replaceChildren();for(const [i,item]of draft.entries()){
  const row=el('details',undefined,'card'),group=select('분류',Object.entries(requestGroups).filter(([id])=>item.id==='allergy'?id==='allergy':id!=='allergy').map(([id,text])=>[id,requestText(text,lang)]),item.group),hidden=select('표시',[['false','표시'],['true','숨김']],String(item.hidden));
  row.append(el('summary',String(i+1)+' · '+requestText(item,lang)),group.node,hidden.node);if(!item.ko)row.open=true;group.input.onchange=()=>item.group=value(group);hidden.input.onchange=()=>item.hidden=value(hidden)==='true';
  for(const [code,label]of [['ko','한국어'],['th','ไทย'],['en','English'],['my','미얀마어']]){const name=field(label,item[code]);name.input.required=true;name.input.maxLength=100;name.input.oninput=()=>item[code]=value(name);row.append(name.node)}
  for(const [text,offset]of [['위로',-1],['아래로',1]]){const move=btn(text,()=>{const next=i+offset;if(next<0||next>=draft.length)return;[draft[i],draft[next]]=[draft[next],draft[i]];draw()});move.disabled=i+offset<0||i+offset>=draft.length;row.append(move)}list.append(row);
 }}
 h.append(btn('버튼 추가',()=>{if(draft.length>=64)return;draft.push({id:crypto.randomUUID(),group:'other',ko:'',th:'',en:'',my:'',hidden:false});draw()}));
 h.append(btn('요청 버튼 저장',async()=>{error.textContent='';if(draft.some(b=>['ko','th','en','my'].some(l=>!b[l].trim()))){error.textContent=tr('4개 언어 이름을 모두 입력하세요.');return}if(window.MGAdmin?.confirm&&!await window.MGAdmin.confirm(tr('요청 버튼을 저장할까요?')))return;try{await api('/api/admin/request-buttons',{method:'POST',body:JSON.stringify({revision:config.revision,buttons:draft})});d.close();window.MGAdmin?.notify(tr('요청 버튼을 저장했습니다.'))}catch(e){error.textContent=e.message}},'primary'));draw();
}
