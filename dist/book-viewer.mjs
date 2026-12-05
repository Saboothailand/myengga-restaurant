import {catalogPageSize,CATALOG_SWIPE_PX} from './catalog-viewport.mjs';
const words={
 ko:{previous:'이전 페이지',next:'다음 페이지',category:'분류',out:'축소',in:'확대',page:'전체 맞춤',width:'너비 맞춤',expand:'꽉차게 보기',restore:'원래 화면',hint:'좌우로 밀어 페이지를 넘기세요. 확대 후에는 화면을 밀어 이동할 수 있습니다. 두 손가락으로 확대·축소할 수 있습니다.'},
 en:{previous:'Previous page',next:'Next page',category:'Category',out:'Zoom out',in:'Zoom in',page:'Fit page',width:'Fit width',expand:'Full screen',restore:'Exit full screen',hint:'Swipe to turn pages. Pan while zoomed in. Pinch with two fingers to zoom.'},
 th:{previous:'หน้าก่อนหน้า',next:'หน้าถัดไป',category:'หมวด',out:'ย่อ',in:'ขยาย',page:'พอดีหน้า',width:'พอดีความกว้าง',expand:'เต็มหน้าจอ',restore:'ออกจากเต็มจอ',hint:'ปัดซ้ายหรือขวาเพื่อเปลี่ยนหน้า ลากเพื่อเลื่อนเมื่อขยาย ใช้สองนิ้วเพื่อย่อหรือขยาย'},
};

export function createBookViewer({root,viewport,surface,language,onNavigate}){
 const t=words[language]||words.ko,$=id=>document.getElementById(id);
 let mode=matchMedia('(min-width:1024px)').matches?'page':'width',factor=1,pageWidth=0,expanded=false,nativeExpanded=false,resizeFrame;
 const canvas=()=>surface.querySelector('.book-spread, canvas, img');
 const fitWidth=()=>Math.max(1,viewport.clientWidth);
 const isZoomed=()=>pageWidth>fitWidth()+2;
 const controls=[$('zoom-out'),$('zoom-in'),$('fit-page'),$('fit-width')];
 $('previous').setAttribute('aria-label',t.previous);$('next').setAttribute('aria-label',t.next);
 $('category-label').textContent=t.category;$('book-category').setAttribute('aria-label',t.category);
 $('zoom-out').setAttribute('aria-label',t.out);$('zoom-in').setAttribute('aria-label',t.in);
 $('fit-page').textContent=t.page;$('fit-width').textContent=t.width;$('expand-view').textContent=t.expand;
 $('viewer-hint').textContent=t.hint;

 function layout(reset=false){
  const sheet=canvas();if(!sheet)return;
  const ratio=Number(sheet.dataset.aspect)||sheet.height/sheet.width,available=fitWidth();
  pageWidth=catalogPageSize(available,viewport.clientHeight,ratio,mode,factor).width;
  const height=pageWidth*ratio;
  sheet.style.width=pageWidth+'px';sheet.style.height=height+'px';
  surface.style.width=Math.max(viewport.clientWidth,pageWidth)+'px';
  surface.style.height=Math.max(viewport.clientHeight,height)+'px';
  const percent=Math.round(pageWidth/available*100);
  $('zoom-value').value=percent+'%';$('zoom-value').textContent=percent+'%';
  root.dataset.fit=mode;root.dataset.zoom=String(percent);root.dataset.zoomed=String(isZoomed());
  $('fit-page').setAttribute('aria-pressed',String(mode==='page'));
  $('fit-width').setAttribute('aria-pressed',String(mode==='width'));
  controls.forEach(button=>button.disabled=false);
  $('zoom-out').disabled=percent<=25;$('zoom-in').disabled=percent>=400;
  if(reset){viewport.scrollLeft=0;viewport.scrollTop=0}
 }
 function zoom(value,anchor){
  const sheet=canvas();if(!sheet)return;
  const box=viewport.getBoundingClientRect(),point=anchor||{x:box.left+viewport.clientWidth/2,y:box.top+viewport.clientHeight/2};
  const before=sheet.getBoundingClientRect(),u=(point.x-before.left)/before.width,v=(point.y-before.top)/before.height;
  mode='manual';factor=Math.max(.25,Math.min(4,value));layout();
  const after=sheet.getBoundingClientRect();
  viewport.scrollLeft+=after.left+u*after.width-point.x;
  viewport.scrollTop+=after.top+v*after.height-point.y;
 }
 function fit(value){mode=value;layout(true)}
 $('zoom-in').onclick=()=>zoom(pageWidth/fitWidth()*1.25);
 $('zoom-out').onclick=()=>zoom(pageWidth/fitWidth()/1.25);
 $('fit-page').onclick=()=>fit('page');$('fit-width').onclick=()=>fit('width');
 viewport.addEventListener('dblclick',event=>{
  if(!canvas())return;
  if(isZoomed())fit('width');else zoom(2,{x:event.clientX,y:event.clientY});
 });

 function setExpanded(value){
  expanded=value;root.classList.toggle('is-expanded',value);
  $('expand-view').textContent=value?t.restore:t.expand;
  $('expand-view').setAttribute('aria-pressed',String(value));
  requestAnimationFrame(()=>layout());
 }
 async function leaveExpanded(){
  if(document.fullscreenElement===root){try{await document.exitFullscreen()}catch{}}
  nativeExpanded=false;setExpanded(false);$('expand-view').focus();
 }
 $('expand-view').onclick=async()=>{
  if(expanded){await leaveExpanded();return}
  setExpanded(true);
  if(root.requestFullscreen){try{await root.requestFullscreen();nativeExpanded=document.fullscreenElement===root}catch{/* iOS uses the fixed viewport view. */}}
  layout();
 };
 document.addEventListener('fullscreenchange',()=>{
  if(document.fullscreenElement===root){nativeExpanded=true;setExpanded(true)}
  else if(nativeExpanded){nativeExpanded=false;setExpanded(false)}
 });
 document.addEventListener('keydown',event=>{
  if(event.target.matches('input,select,textarea,[contenteditable=true]'))return;
  if(event.key==='Escape'&&expanded){leaveExpanded();return}
  if(event.key==='+'||event.key==='='){event.preventDefault();zoom(pageWidth/fitWidth()*1.25)}
  if(event.key==='-'){event.preventDefault();zoom(pageWidth/fitWidth()/1.25)}
  if(event.key==='0'){event.preventDefault();fit('page')}
 });

 let mouse;
 viewport.addEventListener('pointerdown',event=>{
  if(event.pointerType!=='mouse'||event.button!==0||!isZoomed())return;
  mouse={id:event.pointerId,x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
  viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-dragging');event.preventDefault();
 });
 viewport.addEventListener('pointermove',event=>{
  if(!mouse||mouse.id!==event.pointerId)return;
  viewport.scrollLeft=mouse.left+mouse.x-event.clientX;viewport.scrollTop=mouse.top+mouse.y-event.clientY;
 });
 function stopMouse(){mouse=null;viewport.classList.remove('is-dragging')}
 viewport.addEventListener('pointerup',stopMouse);viewport.addEventListener('pointercancel',stopMouse);

 let touch,pinch,multiTouch=false,lastTap=0;
 const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
 viewport.addEventListener('touchstart',event=>{
  if(event.touches.length===2){
   multiTouch=true;touch=null;pinch={distance:distance(event.touches),factor:pageWidth/fitWidth()};event.preventDefault();
  }else if(event.touches.length===1){
   multiTouch=false;touch={x:event.touches[0].clientX,y:event.touches[0].clientY,time:Date.now(),zoomed:isZoomed()};
  }
 },{passive:false});
 viewport.addEventListener('touchmove',event=>{
  if(!pinch||event.touches.length!==2)return;event.preventDefault();
  zoom(pinch.factor*distance(event.touches)/pinch.distance,{x:(event.touches[0].clientX+event.touches[1].clientX)/2,y:(event.touches[0].clientY+event.touches[1].clientY)/2});
 },{passive:false});
 viewport.addEventListener('touchend',event=>{
  if(event.touches.length<2)pinch=null;
  if(event.touches.length||multiTouch||!touch)return;
  const end=event.changedTouches[0],dx=end.clientX-touch.x,dy=end.clientY-touch.y,elapsed=Date.now()-touch.time;
  if(!touch.zoomed&&Math.abs(dx)>CATALOG_SWIPE_PX&&Math.abs(dx)>Math.abs(dy)*1.5&&elapsed<700)onNavigate(dx<0?1:-1);
  else if(Math.abs(dx)<10&&Math.abs(dy)<10&&elapsed<300){
   if(Date.now()-lastTap<300){event.preventDefault();if(isZoomed())fit('width');else zoom(2,{x:end.clientX,y:end.clientY});lastTap=0}else lastTap=Date.now();
  }
  touch=null;
 },{passive:false});
 viewport.addEventListener('touchcancel',()=>{touch=pinch=null;multiTouch=false});
 const observer=new ResizeObserver(()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>layout())});observer.observe(viewport);
 return {layout,fit};
}
