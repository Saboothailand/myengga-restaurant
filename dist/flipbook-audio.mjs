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
export function createPageTurnPlayer(getId,isOn,{makeAudio=url=>new Audio(url),now=Date.now}={}){
 let last=-Infinity;const pool=new Map();
 return {play(){if(!isOn()||now()-last<120)return;let id=getId();if(id==='random')id=sounds[Math.floor(Math.random()*sounds.length)];if(!sounds.includes(id))return;last=now();
  try{const url='/sounds/pb/'+id+'.mp3';let a=pool.get(url);if(!a){a=makeAudio(url);pool.set(url,a);}a.volume=.55;a.currentTime=0;a.play()?.catch(()=>{});}catch{}
 },destroy(){for(const a of pool.values()){a.pause();a.removeAttribute?.('src');}pool.clear();}};
}
export function createBookAudio(row,{AudioClass=globalThis.Audio,timers=globalThis,loadYouTube=youtubeAPI,origin=globalThis.location?.origin||'https://myengga.m31.app'}={}){
 const config=audioFromRow(row);let soundOn=true,activated=false,armed=false,started=false,destroyed=false,delay,loop,music,player,holder,generation=0;
 const effect=createPageTurnPlayer(()=>config.pageTurnSound,()=>soundOn&&config.pageTurnSoundEnabled&&activated,{makeAudio:url=>new AudioClass(url)});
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
 function activate(){activated=true;if(!armed&&config.bgMusicEnabled&&config.bgMusicSourceType!=='none'){armed=true;delay=timers.setTimeout(start,config.bgMusicPlayDelaySeconds*1000);}}
 function pause(){generation++;timers.clearTimeout(delay);timers.clearInterval(loop);music?.pause();music?.removeAttribute?.('src');music=null;player?.destroy?.();player=null;holder?.remove();holder=null;started=false;armed=false;}
 return {config,soundAvailable:config.pageTurnSoundEnabled&&config.pageTurnSound!=='none',activate,pageTurn:()=>effect.play(),get soundOn(){return soundOn;},toggleSound(){soundOn=!soundOn;return soundOn;},pause,destroy(){destroyed=true;pause();effect.destroy();music?.removeAttribute?.('src');player?.destroy?.();holder?.remove();}};
}
