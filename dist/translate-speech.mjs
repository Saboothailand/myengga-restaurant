// Browser streaming speech: optional, with the existing Gemini recorder as fallback.
export const liveSpeechLocales={ko:'ko-KR',th:'th-TH',en:'en-US'};
export function createLiveSpeech({Recognition,locale,initial='',maxLength=3000,maxMs=30000,isCurrent=()=>true,onText,onState,onError}){
 const recognition=new Recognition();recognition.lang=locale;recognition.continuous=true;recognition.interimResults=true;
 let active=false,timer,watch,grace;
 const finish=()=>{if(!active)return;active=false;clearTimeout(timer);clearTimeout(grace);clearInterval(watch);onState('idle')};
 const control={
  start(){active=true;onState('connecting');timer=setTimeout(()=>control.stop(),maxMs);watch=setInterval(()=>{if(!isCurrent())control.cancel()},250);try{recognition.start()}catch{finish();onError('start-failed')}},
  stop(){if(!active)return;onState('processing');grace=setTimeout(()=>control.cancel(),4000);try{recognition.stop()}catch{finish()}},
  cancel(){if(!active)return;finish();try{recognition.abort()}catch{}}
 };
 recognition.onstart=()=>{if(active)onState('listening')};
 recognition.onresult=event=>{if(!active||!isCurrent())return;const text=Array.from(event.results).map(r=>r[0]?.transcript||'').join(' ').trim();onText([initial.trim(),text].filter(Boolean).join(' ').slice(0,maxLength))};
 recognition.onerror=event=>{if(!active)return;finish();if(event.error!=='aborted')onError(event.error)};
 recognition.onend=finish;
 return control;
}
