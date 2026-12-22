const config=window.__MG_GALLERY,t=config.copy,$=id=>document.getElementById(id);
if(config.id){
 const status=$('gallery-share-status'),caption=$('gallery-caption');let files=null;
 const notice=text=>status.textContent=text;
 async function imageFile(index){const image=config.images[index],response=await fetch(image.url);if(!response.ok)throw Error('Image unavailable');const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error('Invalid image');return new File([blob],`Myeongga_Banner_${config.id}_${String(index+1).padStart(2,'0')}.${image.url.split('.').at(-1)}`,{type:blob.type});}
 async function copy(){try{await navigator.clipboard.writeText(caption.value);notice(t.copied)}catch{caption.focus();caption.select();notice(t.help)}}
 $('gallery-copy').onclick=copy;
 for(const button of document.querySelectorAll('[data-save-image]'))button.onclick=async()=>{button.disabled=true;try{const file=await imageFile(Number(button.dataset.saveImage)),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);notice(t.saved)}catch{notice(t.failed)}finally{button.disabled=false}};
 for(const button of document.querySelectorAll('[data-platform]'))button.onclick=()=>{
  document.querySelectorAll('[data-platform]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));copy();const links=$('gallery-platform-links');links.replaceChildren();const platform=button.dataset.platform,a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';a.textContent=platform+' ↗';
  a.href=platform==='Threads'?'https://www.threads.com/intent/post?'+new URLSearchParams({text:caption.value,url:location.href}):platform==='Facebook'?'https://www.facebook.com/sharer/sharer.php?'+new URLSearchParams({u:location.href}):'https://www.instagram.com/';links.append(a);
 };
 $('gallery-prepare').onclick=async()=>{const button=$('gallery-prepare');button.disabled=true;try{files=await Promise.all(config.images.map((_,i)=>imageFile(i)));if(!navigator.canShare?.({files})){notice(t.unsupported);return}button.hidden=true;$('gallery-share').hidden=false;notice(t.ready)}catch{notice(t.failed)}finally{button.disabled=false}};
 $('gallery-share').onclick=()=>{if(!files)return;try{navigator.share({files,text:caption.value,title:document.querySelector('h1').textContent}).then(()=>notice('')).catch(error=>notice(error.name==='AbortError'?t.cancelled:t.unsupported))}catch{notice(t.unsupported)}};
}
