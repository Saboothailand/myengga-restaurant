// Gemini key for the translation desk. The saved key never comes back to the browser.
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const path='/api/admin/gemini-connection';
export async function mountGeminiSettings(host,api){
 const section=el('section','card settings-card');section.id='gemini-connection';section.style.scrollMarginTop='230px';
 const state=el('p','muted'),label=el('label',null,'Gemini API key'),input=el('input'),save=el('button',null,'Gemini 키 저장'),row=el('div','settings-key-row');
 input.type='password';input.autocomplete='new-password';save.type='button';label.append(input);row.append(label,save);
 const unchecked='키를 저장했지만 Google 사용량 제한으로 아직 확인하지 못했습니다. 잠시 후 키를 다시 저장해 확인해 주세요.';
 const show=({saved,checked})=>{state.textContent=saved?checked?'저장된 키가 있습니다. 새 키를 입력하면 교체됩니다.':unchecked:'저장된 키가 없습니다. 번역과 음성 기능을 쓰려면 키를 등록해 주세요.'};
 save.onclick=async()=>{
  if(save.disabled)return;save.disabled=true;
  try{const {checked}=await api(path,{method:'POST',body:JSON.stringify({apiKey:input.value.trim()})});input.value='';show({saved:true,checked});if(!checked)window.MGAdmin.notify(unchecked,true)}
  catch{/* api() already shows the reason */}finally{save.disabled=false}
 };
 section.append(el('h2',null,'번역 · Google Gemini'),el('p','muted','번역 화면의 번역·음성 입력·읽어 주기에 사용합니다. 키는 암호화해 저장하며 다시 표시하지 않습니다.'),state,row);
 host.replaceChildren(section);
 if(location.hash==='#gemini-connection')section.scrollIntoView({block:'start'});
 show(await api(path));
}
