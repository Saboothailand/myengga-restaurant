import {audioFromRow,safeURL} from './flipbook-contract.mjs';
const sounds=['page-turn-soft-1','page-turn-soft-2','page-turn-heavy-1','page-turn-magazine-1','page-turn-chime-1'];
let youtubePromise;
function youtubeAPI(){
 if(globalThis.YT?.Player)return Promise.resolve(globalThis.YT);
 if(!youtubePromise)youtubePromise=new Promise((resolve,reject)=>{
  const previous=globalThis.onYouTubeIframeAPIReady;
  globalThis.onYouTubeIframeAPIReady=()=>{previous?.();resolve(globalThis.YT);};
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{youtubePromise=null;reject(Error('Video audio unavailable'));};document.head.append(script);
 });return youtubePromise;
}
export function createPageTurnPlayer(getId,isOn,{makeAudio=url=>new Audio(url),now=Date.now,createContext=()=>{const C=globalThis.AudioContext||globalThis.webkitAudioContext;return C?new C():null;},fetchAudio=globalThis.fetch,onState=()=>{},preferMedia=false}={}){
 let last=-Infinity,context,destroyed=false;const pool=new Map(),buffers=new Map(),pending=new Map(),sources=new Set();
 const selected=()=>{let id=getId();if(id==='random')id=sounds[Math.floor(Math.random()*sounds.length)];return sounds.includes(id)?id:null;};
 function load(id){if(!context||!id)return Promise.resolve(null);if(buffers.has(id))return Promise.resolve(buffers.get(id));if(pending.has(id))return pending.get(id);const task=fetchAudio('/sounds/pb/'+id+'.mp3?v=20261205-sound5').then(r=>{if(!r.ok)throw Error('Sound unavailable');return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(buffer=>{if(!destroyed)buffers.set(id,buffer);return buffer;}).catch(()=>null);pending.set(id,task);return task;}
 function media(id){const url='/sounds/pb/'+id+'.mp3?v=20261205-sound5';let a=pool.get(url);if(!a){a=makeAudio(url);a.preload='auto';a.setAttribute?.('playsinline','');a.setAttribute?.('webkit-playsinline','');if(globalThis.HTMLMediaElement&&a instanceof globalThis.HTMLMediaElement){a.hidden=true;a.dataset.pageTurnAudio='true';globalThis.document?.body?.append(a);}a.load?.();pool.set(url,a);}return a;}
 function prepare(){if(destroyed)return;try{if(preferMedia){if(getId()==='random')sounds.forEach(media);else{const id=selected();if(id)media(id);}}if(context===undefined)context=createContext();if(context){const id=selected();if(getId()==='random')sounds.forEach(load);else load(id);}}catch{context=null;}}
 function unlock(){prepare();if(context&&context.state!=='running'){try{context.resume()?.catch(()=>{if(!preferMedia)onState('blocked');});}catch{if(!preferMedia)onState('blocked');}}}
 function fallback(id,onFailure){try{const a=media(id);a.volume=.55;a.muted=false;try{a.currentTime=0;}catch{}const result=a.play();result?.then(()=>onState('playing')).catch(e=>{if(onFailure)onFailure(e);else onState(e.name==='NotAllowedError'?'blocked':'error');});}catch(e){if(onFailure)onFailure(e);else onState('error');}}
 function render(buffer){if(destroyed||!isOn())return;try{const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;gain.gain.value=.55;source.connect(gain);gain.connect(context.destination);sources.add(source);source.onended=()=>{sources.delete(source);source.disconnect();gain.disconnect();};source.start();onState('playing');}catch{onState('error');}}
 prepare();
 function web(id,attemptedMedia=false){if(!context){if(attemptedMedia)onState('blocked');else fallback(id);return;}const ready=load(id);let resumed;try{resumed=context.state==='running'?undefined:context.resume();}catch{if(attemptedMedia)onState('blocked');else fallback(id);return;}Promise.resolve(resumed).then(()=>ready).then(buffer=>{if(destroyed||!isOn())return;if(buffer&&context.state==='running')render(buffer);else if(!attemptedMedia)fallback(id);else onState('blocked');}).catch(()=>{if(!destroyed&&isOn()){if(!attemptedMedia)fallback(id);else onState('blocked');}});}
 return {unlock,play(){if(destroyed||!isOn()||now()-last<120)return;const id=selected();if(!id)return;last=now();unlock();if(preferMedia)fallback(id,()=>web(id,true));else web(id);},destroy(){destroyed=true;for(const source of sources){try{source.stop();}catch{}}sources.clear();context?.close?.()?.catch(()=>{});for(const a of pool.values()){a.pause();a.removeAttribute?.('src');a.remove?.();}pool.clear();buffers.clear();pending.clear();}};
}
export function createBookAudio(row,{AudioClass=globalThis.Audio,timers=globalThis,loadYouTube=youtubeAPI,origin=globalThis.location?.origin||'https://myengga.m31.app',onSoundState=()=>{}}={}){
 const config=audioFromRow(row);let soundOn=true,activated=false,armed=false,started=false,destroyed=false,delay,loop,music,player,holder,generation=0;
 const effect=createPageTurnPlayer(()=>config.pageTurnSound,()=>soundOn&&config.pageTurnSoundEnabled&&activated,{makeAudio:url=>new AudioClass(url),onState:onSoundState,preferMedia:true});
 async function start(){
  if(destroyed||started||!config.bgMusicEnabled)return;started=true;const token=generation;
  try{
   const startAt=config.bgMusicStartAtSeconds;
   if(config.bgMusicSourceType==='upload'){
    const url=safeURL(config.bgMusicFileUrl,origin);if(!url){started=false;return;}
    const track=new AudioClass(url);music=track;track.volume=.45;try{track.currentTime=startAt;}catch{}
    await track.play();if(destroyed||token!==generation){track.pause();return;}
    loop=timers.setInterval(()=>{track.currentTime=startAt;track.play()?.catch(()=>{});},config.bgMusicLoopSeconds*1000);
   }else if(config.bgMusicSourceType==='youtube'&&/^[A-Za-z0-9_-]{11}$/.test(config.bgMusicYoutubeId||'')){
    const YT=await loadYouTube();if(destroyed||token!==generation)return;
    holder=document.createElement('div');holder.className='book-audio-player';document.body.append(holder);
    player=new YT.Player(holder,{height:'1',width:'1',videoId:config.bgMusicYoutubeId,playerVars:{autoplay:1,controls:0,disablekb:1,fs:0,playsinline:1,rel:0,start:startAt},events:{onReady:e=>{
     if(destroyed||token!==generation){e.target.destroy();return;}e.target.setVolume?.(45);e.target.playVideo();loop=timers.setInterval(()=>{e.target.seekTo(startAt,true);e.target.playVideo();},config.bgMusicLoopSeconds*1000);
    }}});
   }else started=false;
  }catch{if(token===generation){started=false;armed=false;}}
 }
 function activate(){activated=true;if(soundOn&&config.pageTurnSoundEnabled)effect.unlock();if(!armed&&config.bgMusicEnabled&&config.bgMusicSourceType!=='none'){armed=true;delay=timers.setTimeout(start,config.bgMusicPlayDelaySeconds*1000);}}
 function pause(){generation++;timers.clearTimeout(delay);timers.clearInterval(loop);music?.pause();music?.removeAttribute?.('src');music=null;player?.destroy?.();player=null;holder?.remove();holder=null;started=false;armed=false;}
 return {config,soundAvailable:config.pageTurnSoundEnabled&&config.pageTurnSound!=='none',activate,pageTurn:()=>effect.play(),get soundOn(){return soundOn;},toggleSound(){soundOn=!soundOn;return soundOn;},pause,destroy(){destroyed=true;pause();effect.destroy();music?.removeAttribute?.('src');player?.destroy?.();holder?.remove();}};
}
