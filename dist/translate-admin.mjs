import {translateLanguages,languageLabel,detectLanguage} from './translate-languages.mjs';
import {playable,recordingToWav,toBase64} from './translate-audio.mjs';
import {escapeHtml,printFontCss} from './kitchen-ticket.mjs';
const path='/api/admin/translate',maxRecordingMs=30000;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(text,fn,cls)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b};
export function slipHtml(item){
 const block=(text,cls)=>`<div class="${cls}">${escapeHtml(text)}</div>`;
 return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Translation</title><style>${printFontCss}
 @page{margin:0;size:80mm auto}*{margin:0;padding:0;box-sizing:border-box;color:#000}
 body{width:72mm;margin:0 auto;padding:4mm 1mm;font-family:'Noto Sans','Noto Sans KR','Noto Sans Thai','Noto Sans Myanmar',sans-serif;font-weight:700;overflow-wrap:anywhere}
 .input{font-size:11pt;line-height:1.5;border-bottom:2px solid #000;padding-bottom:3mm;margin-bottom:3mm}.output{font-size:14pt;line-height:1.6}
 </style></head><body>${block(item.input,'input')}${block(item.output,'output')}</body></html>`;
}
// The admin translator skips textareas (they hold user text), so their hints are set here.
export function localizeInput(input,label,hint){
 const apply=()=>{const t=window.MGAdminLanguage?.t||(s=>s);input.placeholder=t(hint);input.setAttribute('aria-label',t(label))};
 const onLanguage=()=>{if(input.isConnected)apply();else document.removeEventListener('adminlanguagechange',onLanguage)};
 apply();document.addEventListener('adminlanguagechange',onLanguage);
}
export function openSlip(html,notify){
 const w=window.open('','_blank','width=420,height=640');
 if(!w){notify('인쇄 창이 차단되었습니다. 팝업을 허용해 주세요.',true);return false}
 w.document.write(html);w.document.close();
 w.document.fonts.ready.then(()=>{w.focus();w.print()});
 return true;
}
export async function mountTranslate({host,api,isCurrent}){
 const notify=(message,error)=>window.MGAdmin.notify(message,error);
 const state=await api(path);if(!isCurrent())return;
 let result=null,recorder=null,player=null;
 const post=data=>api(path,{method:'POST',body:JSON.stringify(data)});
 // One request at a time: a second press must not start another paid call.
 const run=(b,busy,work)=>async()=>{if(b.disabled)return;const label=b.textContent;b.disabled=true;b.textContent=busy;try{await work()}catch(error){notify(error.message,true)}finally{b.disabled=false;b.textContent=label}};
 const picker=(label,auto,value)=>{const l=el('label',null,label),s=el('select');s.setAttribute('data-admin-data','');if(auto)s.append(new Option('Auto','auto'));for(const x of translateLanguages)s.append(new Option(x.label,x.code));s.value=value;l.append(s);return [l,s]};
 const [fromLabel,from]=picker('입력 언어',true,'auto'),[toLabel,to]=picker('번역 언어',false,'th');
 const swap=button('언어 바꾸기',()=>{const typed=detectLanguage(input.value),current=from.value==='auto'?(typed==='auto'?'ko':typed):from.value;if(current===to.value)return;from.value=to.value;to.value=current;if(result){input.value=result.output;show(null)}});
 const bar=el('div','translate-bar');bar.append(fromLabel,swap,toLabel);
 const input=el('textarea');input.rows=6;input.maxLength=state.limits.text;localizeInput(input,'번역할 내용','번역할 내용을 입력하세요');
 const output=el('div','translate-output');output.setAttribute('data-admin-data','');output.setAttribute('aria-live','polite');
 const translate=button('번역',null,'primary'),voice=button('음성 입력'),speak=button('읽어 주기'),copy=button('복사'),print=button('80mm 인쇄'),clear=button('지우기',()=>{input.value='';show(null);input.focus()});
 const history=el('div','translate-history');
 function show(item){result=item;output.textContent=item?.output||'';for(const b of [speak,copy,print])b.hidden=!item}
 translate.onclick=run(translate,'번역 중…',async()=>{
  const text=input.value.trim();if(!text)throw Error('번역할 내용을 입력해 주세요.');
  const request={source:from.value,target:to.value},r=await post({action:'translate',text,...request});
  show({input:text,output:r.output,...request});
  if(!r.saved)notify('번역했지만 기록은 저장하지 못했습니다.',true);
  await refresh();
 });
 speak.onclick=run(speak,'준비 중…',async()=>{
  const r=await post({action:'speak',text:result.output}),url=URL.createObjectURL(playable(r.audio));
  player?.pause();player=new Audio(url);player.onended=()=>URL.revokeObjectURL(url);
  if(isCurrent())await player.play();
 });
 copy.onclick=run(copy,'복사 중…',async()=>{await navigator.clipboard.writeText(result.output);notify('복사했습니다.')});
 print.onclick=()=>printSlip(result);
 const printSlip=item=>openSlip(slipHtml(item),notify);
 voice.onclick=async()=>{
  if(recorder){recorder.stop();return}
  const spoken=from.value;if(spoken==='auto'){notify('말할 언어를 입력 언어에서 먼저 선택해 주세요.',true);return}
  let stream;voice.disabled=true;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch{notify('마이크를 사용할 수 없습니다. 브라우저의 마이크 권한을 확인해 주세요.',true);return}finally{voice.disabled=false}
  const stopTracks=()=>stream.getTracks().forEach(t=>t.stop());
  if(!isCurrent()){stopTracks();return}
  const chunks=[];recorder=new MediaRecorder(stream);
  const timer=setTimeout(()=>recorder?.stop(),maxRecordingMs);
  // Leaving the screen ends the recording and drops the audio.
  const watch=setInterval(()=>{if(!isCurrent())recorder?.stop()},500);
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onstop=async()=>{
   clearTimeout(timer);clearInterval(watch);stopTracks();recorder=null;voice.classList.remove('danger');if(!isCurrent())return;
   voice.disabled=true;voice.textContent='음성 인식 중…';
   try{const r=await post({action:'transcribe',lang:spoken,audio:toBase64(await recordingToWav(new Blob(chunks,{type:chunks[0]?.type})))});input.value=(input.value.trim()+' '+r.text).trim().slice(0,state.limits.text)}
   catch(error){notify(error.message,true)}finally{voice.disabled=false;voice.textContent='음성 입력'}
  };
  recorder.start();voice.textContent='녹음 끝내기';voice.classList.add('danger');
 };
 async function refresh(){const next=await api(path);if(isCurrent())draw(next.items)}
 function draw(items){
  history.replaceChildren(el('h2',null,'최근 번역'));
  if(!items.length)history.append(el('p','muted','아직 번역 기록이 없습니다.'));
  for(const item of items){
   const card=el('article','translate-item'),text=el('div');text.setAttribute('data-admin-data','');
   text.append(el('small','muted',languageLabel(item.source)+' → '+languageLabel(item.target)+' · '+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',dateStyle:'short',timeStyle:'short'}).format(new Date(item.at))),el('p',null,item.input),el('p','translate-result',item.output));
   const actions=el('div','actions');
   actions.append(button('다시 열기',()=>{input.value=item.input;from.value=item.source;to.value=item.target;show(item);input.scrollIntoView({block:'center'})}),button('80mm 인쇄',()=>printSlip(item)),
    button('삭제',async()=>{if(!await window.MGAdmin.confirm('이 번역 기록을 삭제하시겠습니까?',{danger:true}))return;try{await post({action:'delete',id:item.id});notify('번역 기록을 삭제했습니다.');await refresh()}catch(error){notify(error.message,true)}},'danger'));
   card.append(text,actions);history.append(card);
  }
 }
 const actions=el('div','actions');actions.append(translate,voice,clear);
 const resultActions=el('div','actions');resultActions.append(speak,copy,print);
 const box=el('div','translate-desk');
 if(!state.ready){box.append(el('p','allergy-banner','번역 연결 설정이 필요합니다. (GEMINI_API_KEY)'));translate.disabled=voice.disabled=true}
 box.append(el('p','muted','입력한 내용은 번역을 위해 Google Gemini로 전송됩니다. 비밀번호나 급여 같은 정보는 입력하지 마세요.'),bar,input,actions,output,resultActions,history);
 show(null);draw(state.items);host.replaceChildren(box);
}
