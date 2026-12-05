import {overlayBox,safeURL,isTap} from './flipbook-contract.mjs';
export function renderOverlays(page,origin=location.origin){
 const wrap=document.createElement('div');wrap.className='book-overlays';
 for(const o of [...(page.overlays||[])].sort((a,b)=>(a.z_index||0)-(b.z_index||0))){
  const box=overlayBox(o);if(!box)continue;let node;
  if(o.type==='youtube'){
   if(!/^[A-Za-z0-9_-]{11}$/.test(o.youtube_video_id||''))continue;
   node=document.createElement('div');const frame=document.createElement('iframe');frame.src=`https://www.youtube-nocookie.com/embed/${o.youtube_video_id}?playsinline=1&rel=0`;frame.title='YouTube video';frame.loading='lazy';frame.allow='autoplay; encrypted-media; picture-in-picture';frame.allowFullscreen=true;node.append(frame);
  }else if(o.type==='link'){
   const url=safeURL(o.link_url,origin);if(!url)continue;
   node=document.createElement('a');node.href=url;node.target='_blank';node.rel='noopener noreferrer';node.setAttribute('aria-label',o.link_label||'Open link');
   const style=['text','icon','hotspot'].includes(o.link_style)?o.link_style:'text';node.className='book-overlay-'+style;
   if(style==='text')node.textContent=o.link_label||'Open link';
   if(style==='icon'){const icon=safeURL(o.icon_url,origin);if(icon){const img=new Image();img.src=icon;img.alt='';img.draggable=false;node.append(img);}else node.textContent=o.link_label||'Open link';}
  }else continue;
  node.classList.add('pb-page-overlay-hit');Object.assign(node.style,box);wrap.append(node);
 }return wrap;
}
// Capture before the engine's bubble handlers; taps retain native anchor defaults.
export function guardOverlays(block,state,{open=(...args)=>window.open(...args),now=()=>performance.now()}={}){
 const touches=new WeakMap();const capture=event=>{
  const node=event.target.closest?.('.pb-page-overlay-hit');if(!node)return;
  if(event.type==='touchstart'){const p=event.touches[0];touches.set(node,{x:p.clientX,y:p.clientY,multi:event.touches.length>1});}
  if(event.type==='touchmove'&&event.touches.length>1){const start=touches.get(node);if(start)start.multi=true;}
  if(event.type==='touchend'&&node.tagName==='A'){
   event.preventDefault();const start=touches.get(node),end=event.changedTouches[0];
   if(start&&!start.multi&&isTap(end.clientX-start.x,end.clientY-start.y)&&now()>=state.swipeUntil)open(node.href,'_blank','noopener,noreferrer');
   state.suppressLinkUntil=now()+120;touches.delete(node);
  }
  if(event.type==='click'){if(now()>=state.swipeUntil&&now()>=(state.suppressLinkUntil||0))return;event.preventDefault();}
  event.stopPropagation();event.stopImmediatePropagation();
 };
 const options={capture:true,passive:false};const types=['pointerdown','mousedown','touchstart','touchmove','touchend','click'];for(const type of types)block.addEventListener(type,capture,options);
 return ()=>{for(const type of types)block.removeEventListener(type,capture,options);};
}
