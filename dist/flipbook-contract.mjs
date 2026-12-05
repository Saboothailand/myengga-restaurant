// Function contract adapted from the user's saboo-flipbook-handoff (2026-12-05).
export const SOUND_IDS=['none','page-turn-soft-1','page-turn-soft-2','page-turn-heavy-1','page-turn-magazine-1','page-turn-chime-1','random'];
export const DEFAULT_AUDIO={pageTurnSoundEnabled:true,pageTurnSound:'page-turn-soft-1',bgMusicEnabled:false,bgMusicSourceType:'none',bgMusicYoutubeId:null,bgMusicFileUrl:null,bgMusicStartAtSeconds:0,bgMusicPlayDelaySeconds:0,bgMusicLoopSeconds:120};
export function audioFromRow(row={}){
 row=row||{};
 const value=(snake,camel,fallback)=>row[snake]??row[camel]??fallback;
 const number=(s,c,d,min=0)=>{const n=Number(value(s,c,d));return Number.isFinite(n)?Math.min(86400,Math.max(min,Math.floor(n))):d;};
 const sound=value('page_turn_sound','pageTurnSound','page-turn-soft-1'),source=value('bg_music_source_type','bgMusicSourceType','none');
 return {pageTurnSoundEnabled:value('page_turn_sound_enabled','pageTurnSoundEnabled',true)!==false,pageTurnSound:SOUND_IDS.includes(sound)?sound:'none',bgMusicEnabled:value('bg_music_enabled','bgMusicEnabled',false)===true,bgMusicSourceType:['upload','youtube'].includes(source)?source:'none',bgMusicYoutubeId:value('bg_music_youtube_id','bgMusicYoutubeId',null),bgMusicFileUrl:value('bg_music_file_url','bgMusicFileUrl',null),bgMusicStartAtSeconds:number('bg_music_start_at_seconds','bgMusicStartAtSeconds',0),bgMusicPlayDelaySeconds:number('bg_music_play_delay_seconds','bgMusicPlayDelaySeconds',0),bgMusicLoopSeconds:number('bg_music_loop_seconds','bgMusicLoopSeconds',120,1)};
}
export function documentAvailable(doc,now=Date.now()){
 if(!doc||doc.visibility!=='public')return false;
 for(const [field,isStart]of [['starts_at',true],['expires_at',false]])if(doc[field]){const time=Date.parse(doc[field]);if(!Number.isFinite(time)||(isStart?now<time:now>time))return false;}
 return true;
}
export function computeBookLayout(width,height,{padding=8,headerHeight=0,spreadBreakpoint=1024,ratio=210/297}={}){
 const w=Math.max(1,width-padding*2),h=Math.max(1,height-padding*2-headerHeight),isSpread=width>=spreadBreakpoint;
 const pageWidth=Math.max(1,Math.min(w/(isSpread?2:1),h*ratio));
 return {pageWidth,pageHeight:pageWidth/ratio,bookWidth:pageWidth*(isSpread?2:1),bookHeight:pageWidth/ratio,isSpread};
}
export function visiblePages(index,total,spread){const start=spread?Math.floor(index/2)*2:index;return Array.from({length:Math.min(spread?2:1,total-start)},(_,i)=>start+i);}
export function pageIndicator(index,total,spread){const pages=visiblePages(index,total,spread);return (pages.length>1?`${pages[0]+1}–${pages.at(-1)+1}`:`${index+1}`)+` / ${total}`;}
export const clampZoom=value=>Math.max(1,Math.min(2,value));
export const nextZoom=value=>value<1.45?1.5:2;
export const isTap=(dx,dy)=>Math.abs(dx)<12&&Math.abs(dy)<12;
export function downloadFileName(title){const text=String(title||'document').replace(/[‐-―−﹘﹣－]/g,'-').replace(/[\\/:*?"<>|]/g,'').replace(/\s+/g,' ').trim().slice(0,100);return (text||'document')+'.pdf';}
export function safeURL(value,origin){if(typeof value!=='string'||!value.trim())return null;try{const u=new URL(value,origin);return u.protocol==='https:'||(u.protocol==='http:'&&u.origin===new URL(origin).origin)?u.href:null;}catch{return null;}}
export function overlayBox(o){
 const finite=v=>Number.isFinite(Number(v));if(!['x_pct','y_pct','w_pct','h_pct'].every(k=>finite(o[k])))return null;
 const x=Math.max(0,Math.min(99,Number(o.x_pct))),y=Math.max(0,Math.min(99,Number(o.y_pct)));
 return {left:x+'%',top:y+'%',width:Math.max(1,Math.min(100-x,Number(o.w_pct)))+'%',height:Math.max(1,Math.min(100-y,Number(o.h_pct)))+'%',zIndex:String(Math.max(0,Math.min(1000,Number(o.z_index)||0)))};
}

export function touchNavigation(dx,dy,x,width){if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy))return dx<0?1:-1;if(Math.abs(dx)<12&&Math.abs(dy)<12){if(x<width*.25)return -1;if(x>width*.75)return 1;}return 0;}
