import {PageFlip} from './vendor/page-flip-2.0.7.mjs';
import {computeBookLayout,visiblePages,pageIndicator,clampZoom,nextZoom,downloadFileName,safeURL,documentAvailable,touchNavigation} from './flipbook-contract.mjs';
import {createBookAudio} from './flipbook-audio.mjs?v=20261205-sound5';
import {renderOverlays,guardOverlays} from './flipbook-overlays.mjs';
const text={
 ko:{loading:'불러오는 중…',failed:'메뉴를 불러오지 못했습니다.',retry:'다시 시도',empty:'표시할 페이지가 없습니다.',prev:'이전 페이지',next:'다음 페이지',category:'분류',options:'확대 · 보기 설정',zoom:'확대',more:'더 확대',out:'축소',original:'원래 크기',fit:'전체 맞춤',width:'너비 맞춤',expand:'꽉차게 보기',restore:'원래 화면',qr:'QR 코드',download:'PDF 다운로드',sound:'넘김 소리 켜짐',muted:'넘김 소리 꺼짐',hints:['핀치로 확대 · 드래그로 이동 · 원래 크기로 복원','좌우로 밀어 페이지 이동 · 두 손가락으로 확대','드래그로 이동 · 원래 크기 또는 Esc로 복원','드래그로 이동 · 더 확대할 수 있습니다','모서리를 드래그하거나 가장자리를 클릭해 넘기세요','좌우로 밀거나 가장자리를 눌러 페이지 이동']},
 en:{loading:'Loading…',failed:'Failed to load the menu.',retry:'Retry',empty:'No pages available',prev:'Previous page',next:'Next page',category:'Category',options:'Zoom · View options',zoom:'Magnify',more:'Magnify More',out:'Zoom out',original:'Original Size',fit:'Fit pages',width:'Fit width',expand:'Full screen',restore:'Exit full screen',qr:'QR code',download:'Download PDF',sound:'Page Sound',muted:'Sound Off',hints:['Pinch to adjust · Drag to move · Original Size to reset','Swipe left/right to turn one page · Pinch to zoom · Tap links to open','Drag to move · Original Size or Esc to return','Drag to move · Magnify More for closer view','Drag page corners or use edges to turn · Prev/Next buttons','Swipe or tap page edges to turn · Pinch to zoom']},
 th:{loading:'กำลังโหลด…',failed:'โหลดเมนูไม่สำเร็จ',retry:'ลองอีกครั้ง',empty:'ไม่มีหน้าเมนู',prev:'หน้าก่อนหน้า',next:'หน้าถัดไป',category:'หมวด',options:'ซูม · ตัวเลือกการแสดงผล',zoom:'ขยาย',more:'ขยายเพิ่มเติม',out:'ย่อ',original:'ขนาดเดิม',fit:'พอดีหน้า',width:'พอดีความกว้าง',expand:'เต็มหน้าจอ',restore:'ออกจากเต็มจอ',qr:'QR',download:'ดาวน์โหลด PDF',sound:'เสียงพลิกหน้า',muted:'ปิดเสียง',hints:['ใช้สองนิ้วเพื่อซูม · ลากเพื่อเลื่อน · คืนขนาดเดิม','ปัดซ้ายหรือขวาเพื่อเปลี่ยนหน้า · ใช้สองนิ้วเพื่อซูม','ลากเพื่อเลื่อน · คืนขนาดเดิมหรือกด Esc','ลากเพื่อเลื่อน · ขยายเพิ่มได้','ลากมุมหน้าหรือคลิกขอบเพื่อพลิกหน้า','ปัดหรือแตะขอบเพื่อเปลี่ยนหน้า']},
};
export async function mountMenuFlipbook({data,language='ko',labels=[]}){
 const t=text[language]||text.en,$=id=>document.getElementById(id),root=$('book-viewer'),stage=$('book-viewport'),surface=$('book'),options=document.querySelector('.zoom-tools');
 const pages=[...(data.pages||[])].sort((a,b)=>a.sort_order-b.sort_order),doc=data.document;
 if(!documentAvailable(doc))throw Error('Document unavailable');
 const state={index:0,scale:1,pan:{x:0,y:0},flipState:'read',orientation:'portrait',swipeUntil:0,suppressLinkUntil:0,activated:false,expanded:false,soundCued:false};
 let book,layout,layoutKey='',removeGuards=()=>{},resizeFrame,destroyed=false,drag,pinch,touchPan,swipe,fullScreenNative=false;
 const audio=createBookAudio(data.audio,{onSoundState:status=>{root.dataset.soundState=status;if(status==='playing')root.dataset.soundPlays=String(Number(root.dataset.soundPlays||0)+1);const button=$('page-sound');if(button){if(status==='blocked')button.textContent=({ko:'▶ 소리 켜기',en:'▶ Enable sound',th:'▶ เปิดเสียง'})[language]||'▶ Enable sound';button.title=status==='blocked'?({ko:'소리 버튼을 눌러 다시 활성화해 주세요.',en:'Tap the sound button to enable audio.',th:'แตะปุ่มเสียงเพื่อเปิดเสียง'})[language]||'Tap to enable audio':'';}}}),select=$('book-category'),hint=$('viewer-hint');options.append(hint);
 hint.classList.add('book-help');$('qr-link').textContent=t.qr;$('options-label').textContent=t.options;$('category-label').textContent=t.category;
 $('previous').setAttribute('aria-label',t.prev);$('next').setAttribute('aria-label',t.next);$('book-footer').setAttribute('aria-label',t.prev+' / '+t.next);
 $('zoom-out').setAttribute('aria-label',t.out);$('fit-width').textContent=t.width;$('expand-view').textContent=t.expand;
 const sound=document.createElement('button');sound.id='page-sound';sound.type='button';sound.hidden=!audio.soundAvailable;options.append(sound);
 const downloadURL=safeURL(data.download_pdf_url,location.origin);$('download').hidden=!downloadURL;
 $('download').onclick=()=>{if(!downloadURL)return;const link=document.createElement('a');link.href=downloadURL;link.download=downloadFileName(doc.title_en);link.target='_blank';link.rel='noopener noreferrer';document.body.append(link);link.click();link.remove();};
 select.replaceChildren();pages.forEach((p,i)=>select.add(new Option(`${i+1}. ${p.label?.[language]||labels[i]||'Page '+(i+1)}`,String(i))));
 const jpgText={ko:{save:n=>`${n}쪽 JPG 저장`,saving:'저장 준비 중…',failed:'JPG를 저장하지 못했습니다. 다시 시도해 주세요.',group:'페이지 JPG 저장'},en:{save:n=>`Save page ${n} JPG`,saving:'Preparing download…',failed:'Could not save the JPG. Please try again.',group:'Save pages as JPG'},th:{save:n=>`บันทึกหน้า ${n} JPG`,saving:'กำลังเตรียมดาวน์โหลด…',failed:'บันทึก JPG ไม่สำเร็จ โปรดลองอีกครั้ง',group:'บันทึกหน้าเป็น JPG'}}[language]||{save:n=>`Save page ${n} JPG`,saving:'Preparing download…',failed:'Could not save the JPG. Please try again.',group:'Save pages as JPG'};
 const jpgActions=$('page-downloads'),jpgStatus=$('page-download-status'),pendingJpg=new Set();
 jpgActions.setAttribute('aria-label',jpgText.group);
 function updateJpg(){
  jpgActions.replaceChildren(...visiblePages(state.index,pages.length,state.orientation==='landscape').map(index=>{
   const button=document.createElement('button');button.type='button';button.textContent=pendingJpg.has(index)?jpgText.saving:jpgText.save(index+1);button.disabled=!book||busy()||pendingJpg.has(index);button.dataset.page=String(index+1);
   button.onclick=async()=>{
    if(pendingJpg.has(index))return;
    pendingJpg.add(index);jpgStatus.textContent='';updateJpg();
    try{
     const url=safeURL(pages[index].image_url,location.origin);if(!url)throw Error('Invalid image URL');
     const response=await fetch(url);if(!response.ok)throw Error('Image unavailable');
     const blob=await response.blob();if(!blob.size||!blob.type.toLowerCase().startsWith('image/jpeg'))throw Error('Invalid JPG');
     if(destroyed)return;
     const objectURL=URL.createObjectURL(blob),link=document.createElement('a');link.href=objectURL;link.download=`Myeongga_Menu_Page_${String(index+1).padStart(2,'0')}.jpg`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectURL),60000);
    }catch{if(!destroyed)jpgStatus.textContent=jpgText.failed;}
    finally{pendingJpg.delete(index);if(!destroyed)updateJpg();}
   };return button;
  }));
 }
 const layer=document.createElement('div');layer.className='book-flip-layer';
 const shield=document.createElement('div');shield.className='book-pan-shield';shield.setAttribute('aria-hidden','true');surface.replaceChildren(layer,shield);root.classList.add('book-engine-active');
 const initial=Number(location.hash.match(/(?:^#|&)page=(\d+)/)?.[1]||1)-1;state.index=Math.max(0,Math.min(pages.length-1,initial));
 function activate(){state.activated=true;audio.activate();}
 function busy(){return state.flipState==='flipping';}
 function transform(){
  layer.style.transform=`translate(${state.pan.x}px,${state.pan.y}px) scale(${state.scale})`;
  root.dataset.zoomed=String(state.scale>1.02);root.dataset.zoom=String(Math.round(state.scale*100));
  if(book)book.getSettings().disableFlipByClick=state.scale>1.02;
 }
 function update(){
  const spread=state.orientation==='landscape',range=visiblePages(state.index,pages.length,spread),zoomed=state.scale>1.02;
  $('page-number').textContent=pages.length?pageIndicator(state.index,pages.length,spread):'0 / 0';
  $('previous').disabled=!book||busy()||state.index<=0;$('next').disabled=!book||busy()||range.at(-1)>=pages.length-1;
  select.disabled=!book||busy();if(pages.length)select.value=String(state.index);
  $('zoom-value').value=$('zoom-value').textContent=Math.round(state.scale*100)+'%';
  $('zoom-in').disabled=!book||state.scale>=1.99;$('zoom-in').style.visibility=state.scale>=1.99?'hidden':'';
  $('zoom-in').setAttribute('aria-label',state.scale<1.45?t.zoom:t.more);
  $('zoom-out').disabled=!book||state.scale<=1.02;$('fit-page').disabled=!book;$('fit-width').disabled=!book;
  $('fit-page').textContent=zoomed?t.original:t.fit;$('fit-page').setAttribute('aria-pressed',String(!zoomed));
  $('fit-width').setAttribute('aria-pressed','false');
  sound.textContent=(audio.soundOn?'♫ ':'♩ ')+(audio.soundOn?t.sound:t.muted);sound.setAttribute('aria-pressed',String(audio.soundOn));
  const mobile=matchMedia('(max-width:639px)').matches;
  hint.textContent=t.hints[mobile?(zoomed?0:1):state.scale>=1.95?2:state.scale>=1.45?3:spread?4:5];
  updateJpg();
  root.dataset.spread=String(spread);root.dataset.flipState=state.flipState;transform();
 }
 function setScale(value){state.scale=clampZoom(value);if(state.scale<=1.02){state.scale=1;state.pan={x:0,y:0};}update();}
 function reset(){setScale(1);}
 function navigate(direction){if(!book||busy())return;const range=visiblePages(state.index,pages.length,state.orientation==='landscape');if(direction<0?state.index<=0:range.at(-1)>=pages.length-1)return;activate();state.soundCued=true;audio.pageTurn();direction>0?book.flipNext('bottom'):book.flipPrev('bottom');}
 function makePage(p,index){
  const node=document.createElement('div');node.className='book-flip-page';node.dataset.density='soft';
  if(p.booking_form===true){
   const frame=document.createElement('iframe');frame.className='book-reservation-frame pb-page-overlay-hit';
   frame.title=({ko:'방문 예약하기',th:'จองโต๊ะ',en:'Reserve a Table'})[language]||'Reserve a Table';
   frame.src='/'+(['ko','th','en'].includes(language)?language:'th')+'?reserve=1&reservation_embed=1';
   frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;background:#080808;pointer-events:auto';
   node.append(frame);return node;
  }
  const img=new Image();img.src=p.image_url;img.alt=`${p.label?.[language]||labels[index]||'Page'} — ${index+1} / ${pages.length}`;img.draggable=false;img.decoding='async';
  img.onerror=()=>{if(node.querySelector('.book-page-error'))return;const error=document.createElement('div');error.className='book-page-error pb-page-overlay-hit';const label=document.createElement('p');label.textContent=t.failed;const retry=document.createElement('button');retry.textContent=t.retry;retry.type='button';retry.onclick=()=>{error.remove();img.src=p.image_url;};error.append(label,retry);node.append(error);};
  node.append(img,renderOverlays(p));return node;
 }
 function build(force=false){
  if(destroyed||!pages.length)return;
  const mobile=matchMedia('(max-width:639px)').matches,padding=mobile?4:document.documentElement.classList.contains('embedded-book')?2:8;
  const next=computeBookLayout(stage.clientWidth,stage.clientHeight,{padding,headerHeight:0});
  const key=`${next.isSpread}-${next.pageWidth.toFixed(2)}-${next.pageHeight.toFixed(2)}`;if(key===layoutKey&&!force)return;
  const index=state.index;layoutKey=key;layout=next;state.scale=1;state.pan={x:0,y:0};removeGuards();book?.destroy();book=null;layer.replaceChildren();
  const host=document.createElement('div');host.className='book-flip-host';host.style.width=next.bookWidth+'px';host.style.height=next.bookHeight+'px';layer.style.width=next.bookWidth+'px';layer.style.height=next.bookHeight+'px';layer.append(host);
  state.flipState='read';state.orientation=next.isSpread?'landscape':'portrait';
  book=new PageFlip(host,{width:next.pageWidth,height:next.pageHeight,size:'fixed',minWidth:next.pageWidth,maxWidth:next.pageWidth,minHeight:next.pageHeight,maxHeight:next.pageHeight,startPage:index,drawShadow:true,flippingTime:780,usePortrait:!next.isSpread,singlePage:!next.isSpread,startZIndex:0,autoSize:false,maxShadowOpacity:.1,showCover:false,mobileScrollSupport:false,clickEventForward:pages.some(p=>p.overlays?.length),useMouseEvents:true,swipeDistance:mobile?36:48,showPageCorners:false,disableFlipByClick:state.scale>1.02});
  const instance=book;let initializing=true;
  book.on('init',()=>{if(book!==instance||destroyed)return;book.turnToPage(index);state.index=book.getCurrentPageIndex();surface.setAttribute('aria-busy','false');$('book-status').textContent='';initializing=false;update();});
  book.on('flip',e=>{if(book!==instance||destroyed)return;if(!initializing&&state.activated&&!state.soundCued&&state.flipState!=='flipping')audio.pageTurn();state.index=e.data;state.swipeUntil=performance.now()+120;update();if(state.activated)history.replaceState(null,'',location.pathname+location.search+'#page='+(state.index+1));});
  book.on('changeState',e=>{if(book!==instance||destroyed)return;if(e.data==='user_fold'){state.folding=true;return;}if(e.data==='fold_corner')return;if(e.data==='flipping'&&state.flipState!=='flipping'){state.swipeUntil=performance.now()+120;if(state.activated&&!state.soundCued)audio.pageTurn();}state.flipState=e.data;if(e.data==='read')state.soundCued=false;update();});
  book.on('changeOrientation',e=>{if(book!==instance||destroyed)return;state.orientation=e.data;update();});
  book.loadFromHTML(pages.map(makePage));removeGuards=guardOverlays(host.querySelector('.stf__block'),state);
  update();
 }
 $('previous').onclick=()=>navigate(-1);$('next').onclick=()=>navigate(1);
 select.onchange=()=>{if(!book||busy())return;activate();book.turnToPage(Number(select.value));};
 $('zoom-in').onclick=()=>{activate();setScale(nextZoom(state.scale));};$('zoom-out').onclick=()=>setScale(state.scale>1.5?1.5:1);
 $('fit-page').onclick=reset;$('fit-width').onclick=()=>{if(layout)setScale(stage.clientWidth/layout.bookWidth);};sound.onclick=()=>{const blocked=root.dataset.soundState==='blocked';activate();if(!blocked)audio.toggleSound();update();if(audio.soundOn){audio.activate();audio.pageTurn();}};
 async function expanded(value){state.expanded=value;root.classList.toggle('is-expanded',value);$('expand-view').textContent=value?t.restore:t.expand;$('expand-view').setAttribute('aria-pressed',String(value));if(!value&&document.fullscreenElement===root)await document.exitFullscreen().catch(()=>{});requestAnimationFrame(()=>build());}
 $('expand-view').onclick=async()=>{if(state.expanded){await expanded(false);return;}await expanded(true);try{await root.requestFullscreen?.();fullScreenNative=document.fullscreenElement===root;}catch{}};
 const fullscreen=()=>{if(document.fullscreenElement===root)fullScreenNative=true;else if(fullScreenNative){fullScreenNative=false;expanded(false);}};
 document.addEventListener('fullscreenchange',fullscreen);
 const keys=e=>{if(e.target.matches('input,select,textarea,[contenteditable=true]'))return;
  if(e.key==='Escape'){if(state.scale>1.02)reset();else if(state.expanded)expanded(false);return;}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();navigate(e.key==='ArrowRight'?1:-1);}
  if(e.key==='+'||e.key==='='){e.preventDefault();activate();setScale(nextZoom(state.scale));}if(e.key==='-'){e.preventDefault();setScale(state.scale>1.5?1.5:1);}if(e.key==='0')reset();
 };document.addEventListener('keydown',keys);
 const foldRelease=()=>{if(state.folding){state.folding=false;activate();state.soundCued=true;audio.pageTurn();}};root.addEventListener('pointerup',foldRelease);
 const firstInteraction=()=>activate();root.addEventListener('pointerdown',firstInteraction);root.addEventListener('touchend',firstInteraction,{passive:true});root.addEventListener('click',firstInteraction);root.addEventListener('keydown',firstInteraction);
 shield.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:{...state.pan}};shield.setPointerCapture(e.pointerId);root.classList.add('book-panning');e.preventDefault();});
 shield.addEventListener('pointermove',e=>{if(!drag)return;state.pan={x:drag.pan.x+e.clientX-drag.x,y:drag.pan.y+e.clientY-drag.y};transform();});
 const endDrag=()=>{drag=null;root.classList.remove('book-panning');};shield.addEventListener('pointerup',endDrag);shield.addEventListener('pointercancel',endDrag);
 const dist=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
 // Handle touch gestures before the engine so a second finger never leaves a delayed flip pending.
 const touchStart=e=>{if(e.target.closest?.('.pb-page-overlay-hit'))return;activate();e.preventDefault();e.stopPropagation();if(e.touches.length>=2){pinch={distance:dist(e.touches),scale:state.scale};touchPan=null;swipe=null;root.classList.add('book-panning');}else if(state.scale>1.02){const p=e.touches[0];touchPan={x:p.clientX,y:p.clientY,pan:{...state.pan}};}else{const p=e.touches[0];swipe={x:p.clientX,y:p.clientY};}};
 const touchMove=e=>{if(!pinch&&!touchPan&&!swipe)return;e.preventDefault();e.stopPropagation();if(pinch&&e.touches.length>=2){setScale(pinch.scale*dist(e.touches)/(pinch.distance||1));}else if(touchPan&&e.touches.length===1){const p=e.touches[0];state.pan={x:touchPan.pan.x+p.clientX-touchPan.x,y:touchPan.pan.y+p.clientY-touchPan.y};transform();}};
 const touchEnd=e=>{if(!pinch&&!touchPan&&!swipe)return;e.preventDefault();e.stopPropagation();if(swipe&&!e.touches.length&&e.type==='touchend'){const p=e.changedTouches[0],dx=p.clientX-swipe.x,dy=p.clientY-swipe.y;const r=layer.getBoundingClientRect(),direction=touchNavigation(dx,dy,p.clientX-r.left,r.width);if(direction)navigate(direction);}swipe=null;if(e.touches.length<2)pinch=null;if(!e.touches.length){touchPan=null;root.classList.remove('book-panning');}};
 for(const [name,fn]of [['touchstart',touchStart],['touchmove',touchMove],['touchend',touchEnd],['touchcancel',touchEnd]])stage.addEventListener(name,fn,{passive:false,capture:true});
 const observer=new ResizeObserver(()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>build());});observer.observe(stage);observer.observe(root);
 const hashChange=()=>{const n=Number(location.hash.match(/page=(\d+)/)?.[1])-1;if(Number.isInteger(n)&&n>=0&&n<pages.length&&!busy())book?.turnToPage(n);};window.addEventListener('hashchange',hashChange);
 function destroy(){if(destroyed)return;destroyed=true;cancelAnimationFrame(resizeFrame);observer.disconnect();removeGuards();book?.destroy();audio.destroy();document.removeEventListener('keydown',keys);document.removeEventListener('fullscreenchange',fullscreen);window.removeEventListener('hashchange',hashChange);window.removeEventListener('pagehide',pageHide);for(const [name,fn]of [['touchstart',touchStart],['touchmove',touchMove],['touchend',touchEnd],['touchcancel',touchEnd]])stage.removeEventListener(name,fn,true);root.removeEventListener('pointerup',foldRelease);root.removeEventListener('pointerdown',firstInteraction);root.removeEventListener('touchend',firstInteraction);root.removeEventListener('click',firstInteraction);root.removeEventListener('keydown',firstInteraction);}
 const pageHide=e=>{if(e.persisted)audio.pause();else destroy();};window.addEventListener('pagehide',pageHide);
 if(!pages.length){surface.replaceChildren();const empty=document.createElement('p');empty.textContent=t.empty;surface.append(empty);surface.setAttribute('aria-busy','false');$('book-status').textContent='';update();return {destroy};}
 // Load all original images once; the engine keeps its own HTML nodes for page curls.
 const preloads=pages.map(p=>new Promise(resolve=>{const image=new Image();image.decoding='async';image.onload=()=>resolve(true);image.onerror=()=>resolve(false);image.src=p.image_url;}));
 $('book-status').textContent=t.loading;$('book-status').classList.add('book-loading');
 await Promise.all(preloads.slice(state.index,state.index+(root.clientWidth>=1024?2:1)));if(destroyed)return {destroy};
 $('book-status').classList.remove('book-loading');build();return {destroy};
}
