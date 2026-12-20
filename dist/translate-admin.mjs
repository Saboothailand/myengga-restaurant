import {mountPosPrinterConnection} from './pos-printer-client.mjs?v=20261220-pos-bridge-1';
import {openRasterSlip,slipPageCss} from './slip-print.mjs?v=20261220-pos-bridge-1';
import {translateLanguages,languageLabel,pairCode,pairLanguages,pairLabel} from './translate-languages.mjs';
import {playable,recordingToWav,toBase64,recordingProgress,recordingTime} from './translate-audio.mjs';
import {escapeHtml,printFontCss} from './kitchen-ticket.mjs';
const path='/api/admin/translate',maxRecordingMs=30000;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(text,fn,cls)=>{const b=el('button',cls,text);b.type='button';b.label=text;b.onclick=fn;return b};
const icons={
 close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>',
 speaker:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>',
 trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>'
};
function iconLabel(b,label){b.iconLabel=label;const text=window.MGAdminLanguage?.t(label)||label;b.setAttribute('aria-label',text);b.title=text;b.innerHTML=icons[b.icon];const hint=el('span','translate-icon-label',text);b.append(hint)}
function iconButton(label,icon,action){const b=button(label,action,'translate-icon-button');b.icon=icon;b.setAttribute('data-admin-data','');iconLabel(b,label);const update=()=>{if(b.isConnected)iconLabel(b,b.iconLabel);else document.removeEventListener('adminlanguagechange',update)};document.addEventListener('adminlanguagechange',update);return b}
export function slipHtml(item){
 const block=(text,cls)=>`<div class="${cls}">${escapeHtml(text)}</div>`;
 return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Translation</title><style>${printFontCss}
 ${slipPageCss}*{margin:0;padding:0;box-sizing:border-box;color:#000}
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
export const openSlip=openRasterSlip;

export async function mountTranslate({host,api,isCurrent}){
 const notify=(message,error)=>window.MGAdmin.notify(message,error);
 const state=await api(path);if(!isCurrent())return;
 let pairs=state.pairs,pair=pairs[0],managing=false,result=null,recorder=null,player=null,speechGeneration=0;
 const post=data=>api(path,{method:'POST',body:JSON.stringify(data)});
 // One request at a time: a second press must not start another paid call.
 const run=(b,busy,work)=>async()=>{if(b.disabled)return;b.disabled=true;b.textContent=busy;try{await work()}catch(error){notify(error.message,true)}finally{b.disabled=false;b.textContent=b.label}};
 const choice=(text,active,fn)=>{const b=button(text,fn,active?'primary':'');b.setAttribute('aria-pressed',String(active));return b};

 const pairBar=el('div','actions translate-pairs'),manageToggle=button('언어쌍 관리',()=>{if(!managing)cancelSpeech();managing=!managing;drawPairs()},'translate-manage-toggle');
 function drawPairs(){
  // A reopened record may use a pair that has since been removed; show it while it is in use.
  pairBar.replaceChildren(...(pairs.includes(pair)?pairs:[...pairs,pair]).map(p=>{const b=choice(pairLabel(p),!managing&&p===pair,()=>{managing=false;selectPair(p)});b.setAttribute('data-admin-data','');return b}));manageToggle.setAttribute('aria-expanded',String(managing));
  desk.hidden=managing;manage.hidden=!managing;manageToggle.hidden=managing;help.hidden=managing;history.hidden=managing;if(managing)drawManage();
 }
 function selectPair(next){if(next!==pair)cancelSpeech();if(next!==pair){pair=next}drawPairs()}

 // Open a record in its own languages, so translating again goes the same way.
 function reopen(item){selectPair(pairCode(item.source,item.target));drawPairs();input.value=item.input;show(item);input.scrollIntoView({block:'center'})}

 const input=el('textarea');input.rows=5;input.maxLength=state.limits.text;localizeInput(input,'번역할 내용','두 언어 중 아무 언어로 입력하면 다른 언어로 번역합니다');
 const output=el('div','translate-output');output.setAttribute('data-admin-data','');output.setAttribute('aria-live','polite');
 const translate=button('번역하기',null,'primary translate-submit'),voice=iconButton('음성 입력','speaker'),speak=button('읽어 주기'),copy=button('복사'),print=button('인쇄하기'),clear=iconButton('지우기','trash',()=>{cancelSpeech();input.value='';show(null);input.focus()});
 const history=el('div','translate-history'),resultBox=el('div','translate-result-box'),voiceStatus=el('p','translate-voice-status');voiceStatus.hidden=true;voiceStatus.setAttribute('role','status');voiceStatus.setAttribute('aria-live','polite');
 const recordingMeter=el('div','translate-recording-meter'),recordingCaption=el('span','translate-recording-caption','녹음 중'),recordingClock=el('span','translate-recording-clock'),recordingBar=el('progress');recordingMeter.hidden=true;recordingMeter.setAttribute('aria-live','off');recordingClock.setAttribute('role','timer');recordingClock.setAttribute('data-admin-data','');recordingBar.max=1;recordingBar.value=0;recordingMeter.append(recordingCaption,recordingClock,recordingBar);let recordingStarted=0,recordingTick=null,previousSecond=-1;
 function stopRecordingClock(){clearInterval(recordingTick);recordingTick=null;recordingMeter.hidden=true;recordingMeter.classList.remove('is-recording')}
 function finishRecordingClock(){clearInterval(recordingTick);recordingTick=null;drawRecordingClock();recordingMeter.hidden=false;recordingMeter.classList.remove('is-recording');recordingCaption.textContent=window.MGAdminLanguage?.t('녹음 완료')||'녹음 완료'}
 function drawRecordingClock(){const p=recordingProgress(recordingStarted,performance.now(),maxRecordingMs);recordingBar.value=p.ratio;if(p.seconds!==previousSecond){recordingClock.textContent=recordingTime(p.seconds)+' / '+recordingTime(p.totalSeconds);previousSecond=p.seconds}}
 function startRecordingClock(){stopRecordingClock();recordingStarted=performance.now();previousSecond=-1;recordingMeter.hidden=false;recordingMeter.classList.add('is-recording');recordingCaption.textContent=window.MGAdminLanguage?.t('녹음 중')||'녹음 중';recordingBar.setAttribute('aria-label',window.MGAdminLanguage?.t('녹음 진행')||'녹음 진행');drawRecordingClock();recordingTick=setInterval(drawRecordingClock,250)}
 function voiceState(phase){if(phase==='listening')startRecordingClock();else if(phase==='processing')finishRecordingClock();else stopRecordingClock();const source=({connecting:'마이크 연결 중…',listening:'말씀하세요. 다시 누르면 끝납니다.',processing:'음성 인식 중…',idle:''})[phase];voiceStatus.hidden=!source;voiceStatus.textContent=window.MGAdminLanguage?.t(source)||source;voice.disabled=!state.ready||['connecting','processing'].includes(phase);voice.classList.toggle('is-waiting',voice.disabled);voice.classList.toggle('danger',phase==='listening');voice.setAttribute('aria-pressed',String(phase==='listening'));iconLabel(voice,phase==='listening'?'녹음 끝내기':source||'음성 입력')}
 function cancelSpeech(){speechGeneration++;if(recorder?.cancel)recorder.cancel();else if(recorder&&recorder.state!=='inactive')recorder.stop();recorder=null;input.readOnly=false;voiceState('idle')}
 function show(item){result=item;output.textContent=item?.output||'';resultBox.hidden=!item}
 translate.onclick=run(translate,'번역 중…',async()=>{
  const text=input.value.trim();if(!text)throw Error('번역할 내용을 입력해 주세요.');
  const r=await post({action:'translate',text,pair});
  show({input:text,output:r.output,source:r.source,target:r.target});
  if(!r.saved)notify('번역했지만 기록은 저장하지 못했습니다.',true);
  await refresh();
 });
 input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!translate.disabled){e.preventDefault();translate.onclick()}};
 // A second press stops the speech, as in the ERP.
 const speakItem=(b,text)=>{const start=run(b,'준비 중…',async()=>{
  const r=await post({action:'speak',text:text()}),url=URL.createObjectURL(playable(r.audio));if(!isCurrent())return;
  player?.pause();const own=player=new Audio(url);own.owner=b;
  own.onended=own.onpause=()=>{URL.revokeObjectURL(url);if(player===own)player=null;b.textContent=b.label};
  // Leaving the screen stops the speech.
  const watch=setInterval(()=>{if(player!==own)clearInterval(watch);else if(!isCurrent())own.pause()},250);
  try{await own.play()}catch(error){own.onpause();throw error}
 });b.onclick=async()=>{if(player?.owner===b){player.pause();return}await start();if(player?.owner===b)b.textContent='읽기 중지'}};
 speakItem(speak,()=>result.output);
 copy.onclick=run(copy,'복사 중…',async()=>{await navigator.clipboard.writeText(result.output);notify('복사했습니다.')});
 print.onclick=()=>printSlip(result);
 const printSlip=item=>openSlip(slipHtml(item),notify);
 voice.onclick=async()=>{
  if(recorder){recorder.stop();return}
  const selectedPair=pair,generation=++speechGeneration;
  voiceState('connecting');
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch{voiceState('idle');notify('마이크를 사용할 수 없습니다. 브라우저의 마이크 권한을 확인해 주세요.',true);return}
  const stopTracks=()=>stream.getTracks().forEach(t=>t.stop());
  if(!isCurrent()||generation!==speechGeneration){stopTracks();return}
  const chunks=[];let own;
  try{own=new MediaRecorder(stream);recorder=own}catch{stopTracks();voiceState('idle');notify('마이크를 사용할 수 없습니다. 브라우저의 마이크 권한을 확인해 주세요.',true);return}
  let timer;
  const watch=setInterval(()=>{if((!isCurrent()||generation!==speechGeneration)&&own.state!=='inactive')own.stop()},250);
  own.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  own.onstop=async()=>{
   clearTimeout(timer);clearInterval(watch);stopRecordingClock();stopTracks();if(recorder===own)recorder=null;
   if(!isCurrent()||generation!==speechGeneration)return;
   voiceState('processing');
   try{const r=await post({action:'transcribe',pair:selectedPair,audio:toBase64(await recordingToWav(new Blob(chunks,{type:chunks[0]?.type})))});if(isCurrent()&&generation===speechGeneration)input.value=(input.value.trim()+' '+r.text).trim().slice(0,state.limits.text)}
   catch(error){if(isCurrent()&&generation===speechGeneration)notify(error.message,true)}finally{if(generation===speechGeneration)voiceState('idle')}
  };
  try{own.start();voiceState('listening');timer=setTimeout(()=>{if(own.state!=='inactive')own.stop()},maxRecordingMs)}catch{clearTimeout(timer);clearInterval(watch);stopTracks();recorder=null;voiceState('idle');notify('마이크를 사용할 수 없습니다. 브라우저의 마이크 권한을 확인해 주세요.',true)}
 };
 async function refresh(){const next=await api(path);if(isCurrent())draw(next.items)}
 function draw(items){
  const head=el('div','translate-history-head');head.append(el('h2',null,'최근 번역'),button('새로고침',()=>refresh().catch(error=>notify(error.message,true))));
  history.replaceChildren(head);
  if(!items.length)history.append(el('p','muted','아직 번역 기록이 없습니다.'));
  for(const item of items){
   const card=el('article','translate-item'),text=el('div');text.setAttribute('data-admin-data','');
   text.append(el('small','muted',languageLabel(item.source)+' → '+languageLabel(item.target)+' · '+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',dateStyle:'short',timeStyle:'short'}).format(new Date(item.at))),el('p',null,item.input),el('p','translate-result',item.output));
   const actions=el('div','actions'),listen=button('읽어 주기');speakItem(listen,()=>item.output);listen.disabled=!state.ready;
   actions.append(listen,button('다시 열기',()=>reopen(item)),button('인쇄하기',()=>printSlip(item)),
    button('삭제',async()=>{if(!await window.MGAdmin.confirm('이 번역 기록을 삭제하시겠습니까?',{danger:true}))return;try{await post({action:'delete',id:item.id});notify('번역 기록을 삭제했습니다.');await refresh()}catch(error){notify(error.message,true)}},'danger'));
   card.append(text,actions);history.append(card);
  }
 }

 const manage=el('div','translate-manage');
 function closeManage(){managing=false;drawPairs();manageToggle.focus({preventScroll:true});input.scrollIntoView({block:'center'})}
 function drawManage(){
  const picker=(label,value)=>{const l=el('label',null,label),s=el('select');s.setAttribute('data-admin-data','');for(const x of translateLanguages)s.append(new Option(x.label,x.code));s.value=value;l.append(s);return [l,s]};
  const [labelA,a]=picker('언어 A','ko'),[labelB,b]=picker('언어 B','my'),bar=el('div','translate-bar');
  const change=async(action,first,second,done)=>{pairs=(await post({action,a:first,b:second})).pairs;if(!pairs.includes(pair)){pair=pairs[0]}notify(done);drawPairs()};
  const add=button('언어쌍 추가',null,'primary');add.onclick=run(add,'추가 중…',()=>change('add-pair',a.value,b.value,'언어쌍을 추가했습니다.'));
  bar.append(labelA,labelB,add);
  const heading=el('div','translate-manage-heading');heading.append(el('h2',null,'언어쌍 관리'),iconButton('닫기','close',closeManage));
  manage.replaceChildren(heading,button('번역으로 돌아가기',closeManage),el('p','muted','언어쌍을 고르면 두 언어 중 아무 언어로 입력해도 다른 언어로 번역합니다.'),bar,...pairs.map(p=>{
   const row=el('div','translate-pair'),name=el('strong',null,pairLabel(p));name.setAttribute('data-admin-data','');
   row.append(name,button('삭제',async()=>{if(!await window.MGAdmin.confirm('이 언어쌍을 삭제하시겠습니까?',{danger:true}))return;try{await change('remove-pair',...pairLanguages(p),'언어쌍을 삭제했습니다.')}catch(error){notify(error.message,true)}},'danger'));
   return row;
  }));
 }

 const desk=el('div','translate-work'),actions=el('div','actions translate-main-actions'),resultActions=el('div','actions');
 actions.append(translate,voice,clear);resultActions.append(speak,copy,print);resultBox.append(output,resultActions);
 const help=el('details','translate-help'),summary=el('summary',null,'번역 안내');help.append(summary,el('p','muted','입력한 내용은 번역을 위해 Google Gemini로 전송됩니다. 비밀번호나 급여 같은 정보는 입력하지 마세요.'),el('p','muted','음성은 선택한 언어쌍에서 자동 인식하며 녹음 종료 후 글자로 표시됩니다.'));
 desk.append(input,actions,recordingMeter,voiceStatus,resultBox);
 const box=el('div','translate-desk translation-desk');
 if(!state.ready){
  const link=el('a',null,'Gemini API 키 등록하기');link.href='/admin?section=settings#gemini-connection';
  const notice=el('p','translate-notice');notice.append(el('span',null,'번역을 쓰려면 관리자 사이트 설정에서 Gemini API 키를 등록해 주세요.'),' ',link);actions.after(notice);translate.disabled=voice.disabled=speak.disabled=true;
 }
 box.append(pairBar,desk,manage,manageToggle,help,history);
 const connection=el('div','pos-print-connection');box.append(connection);
 show(null);draw(state.items);drawPairs();host.replaceChildren(box);mountPosPrinterConnection(connection,notify);
}
