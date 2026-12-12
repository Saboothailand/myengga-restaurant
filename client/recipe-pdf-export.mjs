import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
const color=hex=>{const s=hex.replace('#','');return rgb(parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255)};
export async function createBookPDF(book,fontBytes,images=new Map(),scriptFonts={}){
 // Keep the complete TrueType font: this fontkit fork can lose CJK glyph outlines when subsetting.
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const font=await pdf.embedFont(fontBytes,{subset:false});
 const fonts={base:font};for(const [lang,bytes]of Object.entries(scriptFonts))fonts[lang]=await pdf.embedFont(bytes,{subset:false});
 const runs=text=>String(text).split(/([\u0E00-\u0E7F]+|[\u1000-\u109F\uAA60-\uAA7F\uA9E0-\uA9FF]+)/).filter(Boolean).map(text=>({text,font:/[\u0E00-\u0E7F]/.test(text)?fonts.th||font:/[\u1000-\u109F\uAA60-\uAA7F\uA9E0-\uA9FF]/.test(text)?fonts.my||font:font}));
 pdf.setTitle(book.title);pdf.setAuthor('명가 · Myeongga');pdf.setSubject([book.code,'V'+book.revision,'Kitchen recipe archive'].filter(Boolean).join(' / '));pdf.setCreator('Myeongga Recipe Book');
 const embedded=new Map();
 for(const [src,asset] of images){if(!asset.bytes)continue;embedded.set(src,asset.type==='image/jpeg'?await pdf.embedJpg(asset.bytes):await pdf.embedPng(asset.bytes))}
 for(const sheet of book.pages){const page=pdf.addPage([book.width,book.height]);for(const item of sheet.items){
  if(item.type==='text'){let x=item.x;for(const run of runs(item.text)){page.drawText(run.text,{x,y:book.height-item.y-item.size,size:item.size,font:run.font,color:color(item.color)});x+=run.font.widthOfTextAtSize(run.text,item.size)}}
  if(item.type==='rect')page.drawRectangle({x:item.x,y:book.height-item.y-item.h,width:item.w,height:item.h,color:color(item.color)});
  if(item.type==='line')page.drawLine({start:{x:item.x,y:book.height-item.y},end:{x:item.x+item.w,y:book.height-item.y},thickness:.6,color:color(item.color)});
  if(item.type==='image'){
   const image=embedded.get(item.src);if(image){const scale=Math.min(item.w/image.width,item.h/image.height),width=image.width*scale,height=image.height*scale;page.drawImage(image,{x:item.x+(item.w-width)/2,y:book.height-item.y-(item.h+height)/2,width,height})}
   else{page.drawRectangle({x:item.x,y:book.height-item.y-item.h,width:item.w,height:item.h,color:color('#f2f5f0')});page.drawText(book.language==='en'?'Photo unavailable':'사진을 불러오지 못했습니다.',{x:item.x+14,y:book.height-item.y-item.h/2,size:10,font,color:color('#69756c')})}
  }
 }}
 return pdf.save();
}
