import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {documentAvailable,audioFromRow,computeBookLayout,visiblePages,pageIndicator,clampZoom,nextZoom,safeURL,overlayBox,isTap,touchNavigation} from './dist/flipbook-contract.mjs';
import {createPageTurnPlayer,createBookAudio} from './dist/flipbook-audio.mjs';
import {guardOverlays} from './dist/flipbook-overlays.mjs';
import {menuBookView} from './server/menu-book.mjs';import worker from './server/worker.mjs';
const original=JSON.parse(await readFile('dist/menu-book-config.json'));
function envWith(config){return {COMPANY_ID:original.company_id,APP_ORIGIN:'https://myengga.m31.app',ASSETS:{fetch:async request=>{const path=new URL(request.url).pathname;if(path==='/menu-book-config.json')return Response.json(config);try{return new Response(await readFile('dist'+path));}catch{return new Response('Not found',{status:404});}}}};}
test('menu publication contract uses own company artwork and optional PDF',async()=>{
 const env=envWith(original);const view=await menuBookView(env);assert.equal(view.pages.length,27);assert.equal(view.pages[0].image_url,'https://myengga.m31.app'+original.pages[0].image_url);assert.equal(view.audio.pageTurnSound,'page-turn-soft-1');assert.equal(view.audio.bgMusicEnabled,false);
 assert.equal(await menuBookView({...env,COMPANY_ID:'other-company'}),null);
 const disabled=structuredClone(original);disabled.allowPdfDownload=false;assert.equal((await menuBookView(envWith(disabled))).download_pdf_url,null);
 const api=await worker.fetch(new Request(env.APP_ORIGIN+'/api/publishing/view/myeongga/menu-book'),env);assert.equal(api.status,200);assert.equal((await api.json()).document.page_count,27);
 assert.equal((await worker.fetch(new Request(env.APP_ORIGIN+'/downloads/Myeongga_Menu_15Pages.pdf'),envWith(disabled))).status,404);
});
test('private, not-started, expired and invalid-date books fail closed',async()=>{
 const now=Date.parse('2026-12-05T10:00:00Z');
 for(const update of [{visibility:'private'},{starts_at:'2027-01-01T00:00:00Z'},{expires_at:'2020-01-01T00:00:00Z'},{starts_at:'invalid'}]){
  const c=structuredClone(original);Object.assign(c.document,update);assert.equal(documentAvailable(c.document,now),false);assert.equal(await menuBookView(envWith(c),now),null);
 }
 const privateConfig=structuredClone(original);privateConfig.document.visibility='private';const env=envWith(privateConfig);
 for(const path of [original.pages[0].image_url,original.pages[1].image_url,original.pages[15].image_url,'/assets/menu-book-20261220-vessels/photos/mb-vessel-01-hero-ai.jpg','/assets/menu-book-20261212-official-domain/page-01.jpg','/assets/menu-book-20261211-photo-batch/page-01.jpg','/assets/menu-book-20261211-bossam-original/page-01.jpg','/assets/menu-book-20261211-yukhoe-original/page-01.jpg','/assets/menu-book-20261211-hwayo/page-01.jpg','/assets/menu-book-20261211-vessel-update/page-01.jpg','/api/menu-book','/downloads/Myeongga_Menu_15Pages.pdf','/assets/menu-book-20261211-white-type/page-01.jpg','/assets/menu-book-20261211-photo-numbers/page-01.jpg','/assets/menu-book-20261211-vessels/page-01.jpg'])assert.equal((await worker.fetch(new Request(env.APP_ORIGIN+path),env)).status,404);
 assert.equal((await worker.fetch(new Request(env.APP_ORIGIN+'/menu-book-config.json'),env)).status,404);assert.equal((await worker.fetch(new Request(env.APP_ORIGIN+'/downloads/Myeongga_Menu_15Pages.pdf',{method:'HEAD'}),env)).status,404);
});
test('handoff pairs begin 1–2 and fit available height; phone stays one page',()=>{
 const desktop=computeBookLayout(1280,700),phone=computeBookLayout(390,600,{padding:4});assert.equal(desktop.isSpread,true);assert.equal(phone.isSpread,false);assert.ok(desktop.bookWidth<=1280&&desktop.bookHeight<=700);assert.ok(phone.bookWidth<=390&&phone.bookHeight<=600);
 assert.deepEqual(visiblePages(0,15,true),[0,1]);assert.equal(pageIndicator(0,15,true),'1–2 / 15');assert.equal(pageIndicator(14,15,true),'15 / 15');assert.equal(pageIndicator(3,15,false),'4 / 15');
 assert.equal(nextZoom(1),1.5);assert.equal(nextZoom(1.5),2);assert.equal(clampZoom(9),2);assert.equal(clampZoom(.5),1);
});
test('audio normalization, safe links and overlay bounds follow the contract',()=>{
 const a=audioFromRow({page_turn_sound_enabled:false,page_turn_sound:'none',bg_music_enabled:true,bg_music_source_type:'upload',bg_music_loop_seconds:0,bg_music_start_at_seconds:-3});assert.equal(a.pageTurnSoundEnabled,false);assert.equal(a.bgMusicEnabled,true);assert.ok(a.bgMusicLoopSeconds>=1);assert.equal(a.bgMusicStartAtSeconds,0);
 for(const url of [null,'','javascript:alert(1)','data:text/html,abc'])assert.equal(safeURL(url,'https://myengga.m31.app'),null);
 assert.equal(safeURL('/ko/menu','https://myengga.m31.app'),'https://myengga.m31.app/ko/menu');
 assert.deepEqual(overlayBox({x_pct:90,y_pct:95,w_pct:50,h_pct:50,z_index:2}),{left:'90%',top:'95%',width:'10%',height:'5%',zIndex:'2'});assert.equal(overlayBox({x_pct:'bad'}),null);assert.equal(isTap(11,11),true);assert.equal(isTap(12,0),false);
});
test('page sound is throttled to 120ms, at .55 volume, and honors mute',()=>{
 let now=0,on=true,plays=0,volume;const player=createPageTurnPlayer(()=> 'page-turn-soft-1',()=>on,{now:()=>now,makeAudio:()=>({set volume(v){volume=v;},currentTime:0,play(){plays++;return Promise.resolve();},pause(){}})});
 player.play();now=119;player.play();assert.equal(plays,1);now=120;player.play();assert.equal(plays,2);assert.equal(volume,.55);on=false;now=300;player.play();assert.equal(plays,2);player.destroy();
});
test('uploaded BGM waits for activation and delay, loops, then releases audio',async()=>{
 const delays=[],loops=[],instances=[];class AudioMock{constructor(url){this.url=url;this.plays=0;this.pauses=0;instances.push(this);}play(){this.plays++;return Promise.resolve();}pause(){this.pauses++;}removeAttribute(){}}
 const timers={setTimeout(fn,ms){delays.push({fn,ms});return 1;},setInterval(fn,ms){loops.push({fn,ms});return 2;},clearTimeout(){},clearInterval(){}};
 const a=createBookAudio({bg_music_enabled:true,bg_music_source_type:'upload',bg_music_file_url:'https://example.com/music.mp3',bg_music_start_at_seconds:5,bg_music_play_delay_seconds:2,bg_music_loop_seconds:30},{AudioClass:AudioMock,timers});
 assert.equal(delays.length,0);a.activate();a.activate();assert.equal(delays.length,1);assert.equal(delays[0].ms,2000);await delays[0].fn();const music=instances.find(a=>a.url==='https://example.com/music.mp3');assert.equal(music.plays,1);assert.equal(music.volume,.45);assert.equal(music.currentTime,5);assert.equal(loops[0].ms,30000);music.currentTime=50;loops[0].fn();assert.equal(music.currentTime,5);a.destroy();assert.ok(music.pauses>0);
});
test('link overlays suppress swipes and engine propagation but allow one tap',()=>{
 const block=new EventTarget(),node={tagName:'A',href:'https://example.com',closest:()=>node},state={swipeUntil:0},opened=[];let now=1000,engineCalls=0;
 const remove=guardOverlays(block,state,{open:(...a)=>opened.push(a),now:()=>now});block.addEventListener('mousedown',()=>engineCalls++);
 const emit=(type,fields={})=>{const e=new Event(type,{bubbles:true,cancelable:true});for(const [k,v]of Object.entries({target:node,...fields}))Object.defineProperty(e,k,{value:v});block.dispatchEvent(e);return e;};
 emit('mousedown');assert.equal(engineCalls,0);
 emit('touchstart',{touches:[{clientX:0,clientY:0}]});emit('touchend',{touches:[],changedTouches:[{clientX:1,clientY:1}]});assert.equal(opened.length,1);
 now=1200;emit('touchstart',{touches:[{clientX:0,clientY:0}]});emit('touchend',{touches:[],changedTouches:[{clientX:50,clientY:0}]});assert.equal(opened.length,1);
 state.swipeUntil=1500;assert.equal(emit('click').defaultPrevented,true);remove();emit('mousedown');assert.equal(engineCalls,1);
});

test('mobile swipe threshold, vertical movement and edge taps stay distinct',()=>{assert.equal(touchNavigation(-40,5,200,390),1);assert.equal(touchNavigation(40,5,200,390),-1);assert.equal(touchNavigation(-30,2,200,390),0);assert.equal(touchNavigation(-40,70,200,390),0);assert.equal(touchNavigation(0,0,20,390),-1);assert.equal(touchNavigation(0,0,370,390),1);assert.equal(touchNavigation(0,0,195,390),0);});

test('page audio preloads PCM and resumes the context on interaction before asynchronous flips',async()=>{
 const states=[],tracks=[];let enabled=true,now=0,resumes=0,fetches=0,closed=0;
 const context={state:'suspended',destination:{},resume(){resumes++;this.state='running';return Promise.resolve();},decodeAudioData:async()=>({duration:.45}),createBufferSource(){const source={connect(){},disconnect(){},start(){tracks.push(this);},stop(){}};return source;},createGain(){return {gain:{value:0},connect(){},disconnect(){}};},close(){closed++;return Promise.resolve();}};
 const player=createPageTurnPlayer(()=> 'page-turn-soft-1',()=>enabled,{now:()=>now,createContext:()=>context,fetchAudio:async()=>{fetches++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};},onState:s=>states.push(s),makeAudio:()=>{throw Error('No fallback expected');}});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(fetches,1);assert.equal(tracks.length,0);player.unlock();assert.equal(resumes,1);player.play();await new Promise(resolve=>setImmediate(resolve));assert.equal(tracks.length,1);assert.equal(states.at(-1),'playing');assert.equal(tracks[0].buffer.duration,.45);
 now=50;player.play();await new Promise(resolve=>setImmediate(resolve));assert.equal(tracks.length,1);enabled=false;now=200;player.play();assert.equal(tracks.length,1);player.destroy();assert.equal(closed,1);
});
test('blocked audio reports the rejection and a later user gesture can retry',async()=>{
 let blocked=true,now=0;const states=[];const player=createPageTurnPlayer(()=> 'page-turn-soft-1',()=>true,{now:()=>now,createContext:()=>null,makeAudio:()=>({play:()=>blocked?Promise.reject(Object.assign(Error(),{name:'NotAllowedError'})):Promise.resolve(),pause(){}}),onState:s=>states.push(s)});
 player.play();await new Promise(resolve=>setImmediate(resolve));assert.equal(states.at(-1),'blocked');blocked=false;now=200;player.play();await new Promise(resolve=>setImmediate(resolve));assert.equal(states.at(-1),'playing');player.destroy();
});

test('default sound is ON and native media play starts synchronously even while Web Audio remains suspended',async()=>{
 let plays=0;const states=[];const media={preload:'',load(){},setAttribute(){},play(){plays++;return Promise.resolve();},pause(){},removeAttribute(){}};
 const context={state:'suspended',resume:()=>new Promise(()=>{}),decodeAudioData:async()=>({}),close:()=>Promise.resolve()};
 const player=createPageTurnPlayer(()=> 'page-turn-soft-1',()=>true,{preferMedia:true,makeAudio:()=>media,createContext:()=>context,fetchAudio:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}),onState:s=>states.push(s)});
 assert.equal(media.preload,'auto');assert.equal(plays,0);player.play();assert.equal(plays,1,'play must run before returning from the gesture');await new Promise(resolve=>setImmediate(resolve));assert.equal(states.at(-1),'playing');assert.equal(media.muted,false);player.destroy();
 class MockAudio{load(){}setAttribute(){}pause(){}removeAttribute(){}}const a=createBookAudio(undefined,{AudioClass:MockAudio});assert.equal(a.soundOn,true);assert.equal(a.soundAvailable,true);a.destroy();
});

test('native playback success stays ON when an Android-style secondary Web Audio resume is rejected',async()=>{
 const states=[];const context={state:'suspended',resume:()=>Promise.reject(Object.assign(Error(),{name:'NotAllowedError'})),decodeAudioData:async()=>({}),close:()=>Promise.resolve()};
 const player=createPageTurnPlayer(()=> 'page-turn-soft-1',()=>true,{preferMedia:true,makeAudio:()=>({load(){},play:()=>Promise.resolve(),pause(){}}),createContext:()=>context,fetchAudio:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}),onState:s=>states.push(s)});
 player.play();await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(states,['playing']);player.destroy();
});
test('native media rejection can use an activated Web Audio fallback exactly once',async()=>{
 const states=[];let starts=0;const context={state:'running',destination:{},decodeAudioData:async()=>({}),createBufferSource:()=>({connect(){},start(){starts++;},stop(){}}),createGain:()=>({gain:{},connect(){}}),close:()=>Promise.resolve()};
 const player=createPageTurnPlayer(()=> 'page-turn-soft-1',()=>true,{preferMedia:true,makeAudio:()=>({load(){},play:()=>Promise.reject(Object.assign(Error(),{name:'NotAllowedError'})),pause(){}}),createContext:()=>context,fetchAudio:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}),onState:s=>states.push(s)});
 player.play();await new Promise(resolve=>setImmediate(resolve));assert.equal(starts,1);assert.deepEqual(states,['playing']);player.destroy();
});
