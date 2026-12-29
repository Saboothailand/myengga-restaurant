import {openGalleryShare} from './gallery-share-dialog.mjs?v=20261229-sharing';
import {galleryShareURL} from './banner-gallery-share.mjs';
const config=window.__MG_GALLERY,t=config.copy,$=id=>document.getElementById(id);
document.addEventListener('click',e=>{const button=e.target.closest('[data-gallery-share]');if(button)openGalleryShare({id:button.dataset.galleryShare,language:config.language})});
if(config.id){
 const status=$('gallery-share-status'),caption=$('gallery-caption');let files=null;
 const notice=text=>status.textContent=text;
 async function imageFile(index){const image=config.images[index],response=await fetch(image.url);if(!response.ok)throw Error('Image unavailable');const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error('Invalid image');return new File([blob],`Myeongga_Banner_${config.id}_${String(index+1).padStart(2,'0')}.${image.url.split('.').at(-1)}`,{type:blob.type});}
 async function copy(){try{await navigator.clipboard.writeText(caption.value);notice(t.copied)}catch{caption.focus();caption.select();notice(t.help)}}
 $('gallery-copy').onclick=copy;
 for(const button of document.querySelectorAll('[data-save-image]'))button.onclick=async()=>{button.disabled=true;try{const file=await imageFile(Number(button.dataset.saveImage)),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);notice(t.saved)}catch{notice(t.failed)}finally{button.disabled=false}};
 $('gallery-link-copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href.split('#')[0]);notice(t.linkCopied)}catch{notice(t.failed)}};
 for(const link of document.querySelectorAll('[data-platform]'))link.addEventListener('click',()=>{link.href=galleryShareURL(link.dataset.platform,{caption:caption.value,url:location.href.split('#')[0]});copy();});
 $('gallery-save-all').onclick=async()=>{const button=$('gallery-save-all');button.disabled=true;try{for(let i=0;i<config.images.length;i++){const file=await imageFile(i),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}notice(t.saved)}catch{notice(t.failed)}finally{button.disabled=false}};
 $('gallery-prepare').onclick=async()=>{const button=$('gallery-prepare');button.disabled=true;try{files=await Promise.all(config.images.map((_,i)=>imageFile(i)));if(!navigator.canShare?.({files})){notice(t.unsupported);return}button.hidden=true;$('gallery-share').hidden=false;notice(t.ready)}catch{notice(t.failed)}finally{button.disabled=false}};
 $('gallery-share').onclick=()=>{if(!files)return;try{navigator.share({files,text:caption.value,title:document.querySelector('h1').textContent}).then(()=>notice('')).catch(error=>notice(error.name==='AbortError'?t.cancelled:t.unsupported))}catch{notice(t.unsupported)}};
}
