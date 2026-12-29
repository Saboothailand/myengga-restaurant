import {galleryShareURL} from './banner-gallery-share.mjs';
const copy={
 ko:{title:'공유하기',close:'닫기',loading:'공유할 홍보물을 불러오는 중…',caption:'공유 문구',copy:'문구 복사',link:'링크 복사',save:'사진 모두 저장',prepare:'사진 공유 준비',ready:'사진과 문구 공유',copied:'복사했습니다.',saved:'사진을 저장했습니다.',failed:'처리하지 못했습니다. 다시 시도해 주세요.',fallback:'문구를 선택했습니다. 직접 복사해 주세요.',help:'Facebook·Threads·X는 작성 화면이 열립니다. Instagram은 사진을 저장하고 문구를 복사해 앱에서 첨부하세요.',unsupported:'이 브라우저에서는 사진을 저장하고 앱에 첨부해 주세요.',cancelled:'공유를 취소했습니다.',photos:'사진'},
 en:{title:'Share',close:'Close',loading:'Loading promotional post…',caption:'Caption',copy:'Copy caption',link:'Copy link',save:'Save all photos',prepare:'Prepare photo sharing',ready:'Share photos & caption',copied:'Copied.',saved:'Photos saved.',failed:'Could not complete the action. Please try again.',fallback:'Text selected. Please copy it manually.',help:'Facebook, Threads and X open a composer. For Instagram, save the photos and copy the caption, then attach them in the app.',unsupported:'Save the photos and attach them in your app.',cancelled:'Sharing cancelled.',photos:'photos'},
 th:{title:'แชร์',close:'ปิด',loading:'กำลังโหลดโพสต์…',caption:'ข้อความ',copy:'คัดลอกข้อความ',link:'คัดลอกลิงก์',save:'บันทึกรูปทั้งหมด',prepare:'เตรียมแชร์รูป',ready:'แชร์รูปและข้อความ',copied:'คัดลอกแล้ว',saved:'บันทึกรูปแล้ว',failed:'ดำเนินการไม่สำเร็จ โปรดลองอีกครั้ง',fallback:'เลือกข้อความแล้ว โปรดคัดลอกด้วยตนเอง',help:'Facebook, Threads และ X เปิดหน้าสร้างโพสต์ สำหรับ Instagram ให้บันทึกรูปและคัดลอกข้อความ แล้วแนบในแอป',unsupported:'บันทึกรูปแล้วแนบในแอปของคุณ',cancelled:'ยกเลิกการแชร์แล้ว',photos:'รูป'}
};
let activeDialog;
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node};
export function openGalleryShare({id,language='ko',url}){
 if(!/^[a-f0-9-]{36}$/.test(id))return;
 if(activeDialog){const previous=activeDialog;previous.close();previous.remove()}
 if(!document.querySelector('link[href^="/banner-gallery.css"]')){const style=el('link');style.rel='stylesheet';style.href='/banner-gallery.css?v=20261229-sharing';document.head.append(style)}
 const t=copy[language]||copy.en,dialog=el('dialog',undefined,'gallery-share-dialog'),controller=new AbortController(),header=el('header',undefined,'gallery-share-heading'),title=el('h2',t.title),close=el('button',t.close),body=el('div',t.loading,'gallery-share-dialog-body');
 title.id='gallery-share-dialog-title';dialog.setAttribute('aria-labelledby',title.id);close.type='button';close.onclick=()=>dialog.close();header.append(title,close);dialog.append(header,body);document.body.append(dialog);activeDialog=dialog;
 dialog.addEventListener('close',()=>{controller.abort();dialog.remove();if(activeDialog===dialog)activeDialog=null},{once:true});dialog.showModal();
 const target=url||new URL('/'+(copy[language]?language:'en')+'/banner-gallery/'+id,location.origin).href;
 fetch('/api/banner-gallery/'+id,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(post=>{
  if(!dialog.isConnected)return;body.replaceChildren();let files;
  body.append(el('h3',post.body.title));const photos=el('div',undefined,'gallery-share-thumbnails');for(const image of post.body.images){const img=el('img');img.src=image.url;img.alt=image.alt||post.body.title;photos.append(img)}body.append(photos,el('p',post.body.images.length+' '+t.photos,'gallery-share-count'));
  const label=el('label',t.caption),caption=el('textarea');caption.rows=5;caption.value=post.body.title+'\n\n'+post.body.text;label.append(caption);const status=el('p',undefined,'gallery-share-dialog-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const notice=text=>status.textContent=text;
  async function copyText(text){try{await navigator.clipboard.writeText(text);notice(t.copied)}catch{caption.focus();caption.select();notice(t.fallback)}}
  const platforms=el('div',undefined,'gallery-share-platforms');for(const platform of ['Facebook','Threads','X','Instagram']){const link=el('a',platform+' ↗');link.dataset.sharePlatform=platform;link.target='_blank';link.rel='noopener noreferrer';const update=()=>link.href=galleryShareURL(platform,{caption:caption.value,url:target});update();link.addEventListener('click',()=>{update();copyText(caption.value)});caption.addEventListener('input',update);platforms.append(link)}
  const actions=el('div',undefined,'gallery-share-dialog-actions');function action(text,fn){const button=el('button',text);button.type='button';button.onclick=fn;actions.append(button);return button}
  action(t.copy,()=>copyText(caption.value));action(t.link,async()=>{try{await navigator.clipboard.writeText(target);notice(t.copied)}catch{notice(target)}});
  async function getFiles(){return Promise.all(post.body.images.map(async(image,i)=>{const response=await fetch(image.url,{signal:controller.signal});if(!response.ok)throw Error();const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error();const ext=({'image/png':'png','image/webp':'webp'})[blob.type]||'jpg';return new File([blob],'Myeongga_Banner_'+id+'_'+(i+1)+'.'+ext,{type:blob.type})}))}
  const save=action(t.save,async()=>{save.disabled=true;try{for(const file of await getFiles()){const href=URL.createObjectURL(file),a=el('a');a.href=href;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000)}notice(t.saved)}catch(e){if(e.name!=='AbortError')notice(t.failed)}finally{save.disabled=false}});
  const share=action(t.prepare,()=>{if(files){try{navigator.share({files,text:caption.value,title:post.body.title}).catch(e=>notice(e.name==='AbortError'?t.cancelled:t.unsupported))}catch{notice(t.unsupported)}return}share.disabled=true;getFiles().then(list=>{if(!navigator.canShare?.({files:list})){notice(t.unsupported);return}files=list;share.textContent=t.ready;notice(t.ready)}).catch(e=>{if(e.name!=='AbortError')notice(t.failed)}).finally(()=>share.disabled=false)});
  body.append(label,platforms,actions,el('p',t.help,'gallery-share-help'),status);
 }).catch(e=>{if(e.name==='AbortError'||!dialog.isConnected)return;body.replaceChildren(el('p',t.failed));const retry=el('button',t.title);retry.type='button';retry.onclick=()=>{dialog.close();openGalleryShare({id,language,url:target})};body.append(retry)});
 return dialog;
}
