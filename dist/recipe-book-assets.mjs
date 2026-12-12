let fontPromise,facePromise,scriptPromise;
const scriptFiles={th:'noto-sans-thai-regular',my:'noto-sans-myanmar-regular'};
export async function loadBookAssets(book){
 fontPromise??=fetch('/fonts/recipe-archive-regular.ttf?v=1').then(r=>{if(!r.ok)throw Error('한글 글꼴을 불러오지 못했습니다. 다시 열어 주세요.');return r.arrayBuffer()}).catch(e=>{fontPromise=null;throw e});
 const fontBytes=await fontPromise;
 if(typeof FontFace!=='undefined'){facePromise??=new FontFace('RecipeArchive',fontBytes).load().then(face=>document.fonts.add(face)).catch(e=>{facePromise=null;throw e});await facePromise}
 scriptPromise??=Promise.all(Object.entries(scriptFiles).map(async([lang,file])=>{const r=await fetch('/fonts/print/'+file+'.ttf');if(!r.ok)throw Error('Print font unavailable: '+lang);const bytes=await r.arrayBuffer();if(typeof FontFace!=='undefined')document.fonts.add(await new FontFace('RecipeArchive-'+lang,bytes).load());return [lang,bytes]})).then(Object.fromEntries).catch(e=>{scriptPromise=null;throw e});const scriptFonts=await scriptPromise;
 const images=new Map(),warnings=[];const sources=[...new Set(book.pages.flatMap(p=>p.items.filter(i=>i.type==='image').map(i=>i.src)))];
 for(const src of sources){try{
  if(typeof Image==='undefined')throw Error('Image decoder unavailable');
  const image=new Image();image.crossOrigin='anonymous';image.src=src.startsWith('assets/')?'/'+src:src;await image.decode();
  const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);const context=canvas.getContext('2d');context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
  const type=/\.png(?:[?#]|$)/i.test(src)?'image/png':'image/jpeg',blob=await new Promise(resolve=>canvas.toBlob(resolve,type,.86));if(!blob)throw Error('Image conversion failed');images.set(src,{bytes:new Uint8Array(await blob.arrayBuffer()),dataURL:canvas.toDataURL(type,.86),type,width:canvas.width,height:canvas.height});
 }catch{warnings.push(src)}}
 return {fontBytes,scriptFonts,images,warnings};
}
export function bookMeasure(){const context=document.createElement('canvas').getContext?.('2d');return context?(text,size)=>{context.font=size+'px RecipeArchive, RecipeArchive-th, RecipeArchive-my';context.fontKerning='none';return context.measureText(text).width}:undefined}
