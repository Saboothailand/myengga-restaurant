import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {reservationConfirmation} from '../dist/reservation-confirmation.mjs';

const paper=rgb(.996,.988,.963),green=rgb(.094,.22,.169),gold=rgb(.84,.72,.47),soft=rgb(.949,.942,.908);
const fonts={
 ko:'/fonts/recipe-archive-regular.ttf',
 th:'/fonts/print/noto-sans-thai-regular.ttf',
 my:'/fonts/print/noto-sans-myanmar-regular.ttf',
};
const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'});
const script=value=>/\p{Script=Thai}/u.test(value)?'th':/\p{Script=Myanmar}/u.test(value)?'my':/[^\x20-\x7e\u00a0-\u00ff·–—’]/u.test(value)?'ko':'en';

export async function reservationConfirmationPDF(env,booking,id){
 const confirmation=reservationConfirmation(booking,id);
 const pdf=await PDFDocument.create();
 pdf.registerFontkit(fontkit);
 pdf.setTitle(confirmation.subject);
 pdf.setAuthor(confirmation.restaurantEn);
 const page=pdf.addPage([480,560]),loaded={},supported={};
 const content=[confirmation.title,confirmation.greeting,confirmation.thanks,confirmation.closing,confirmation.location,...confirmation.details.flat()].join(' ');
 const required=new Set(['en',...[...graphemes.segment(content.normalize('NFC'))].map(({segment})=>script(segment))]);
 await Promise.all([...required].map(async lang=>{
  if(lang==='en'){loaded.en=await pdf.embedFont(StandardFonts.Helvetica);return}
  const res=await env.ASSETS.fetch(new Request('https://assets.local'+fonts[lang]));
  if(!res.ok)throw Error('Reservation confirmation font unavailable');
  loaded[lang]=await pdf.embedFont(await res.arrayBuffer(),{subset:false});
  supported[lang]=new Set(loaded[lang].getCharacterSet());
 }));
 function runs(text){
  const result=[];
  for(const {segment} of graphemes.segment(text.normalize('NFC'))){
   const lang=script(segment),usable=lang==='en'||[...segment].every(char=>supported[lang]?.has(char.codePointAt(0)));
   const font=loaded[usable?lang:'en'],token=usable?segment:'?';
   if(result.at(-1)?.font===font)result.at(-1).text+=token;
   else result.push({font,text:token});
  }
  return result;
 }
 const width=(text,size)=>runs(text).reduce((sum,r)=>sum+r.font.widthOfTextAtSize(r.text,size),0);
 function draw(text,x,y,size,color=green){
  for(const {font,text:run} of runs(text)){
   page.drawText(run,{x,y,size,font,color});
   x+=font.widthOfTextAtSize(run,size);
  }
 }
 function paragraph(text,x,y,max,size=12){
  let line='';
  for(const token of text.split(/(\s+)/u)){
   if(width(line+token,size)<=max){line+=token;continue}
   if(line.trim()){draw(line.trim(),x,y,size);y-=size+7;line=''}
   if(width(token.trimStart(),size)<=max){line=token.trimStart();continue}
   for(const {segment} of graphemes.segment(token.trimStart())){
    if(width(line+segment,size)>max){draw(line,x,y,size);y-=size+7;line=''}
    line+=segment;
   }
  }
  if(line.trim()){draw(line.trim(),x,y,size);y-=size+7}
  return y;
 }
 page.drawRectangle({x:0,y:0,width:480,height:560,color:paper});
 page.drawRectangle({x:0,y:445,width:480,height:115,color:green});
 page.drawRectangle({x:32,y:478,width:416,height:1,color:gold});
 draw(confirmation.restaurantEn.toUpperCase(),32,511,16,gold);
 draw(confirmation.title,32,453,22,paper);
 let y=paragraph(confirmation.greeting,32,417,416);
 y=paragraph(confirmation.thanks,32,y-6,416)-9;
 for(const [label,value] of confirmation.details){
  const bottom=paragraph(value,186,y,252,11);
  const lineY=Math.min(y-16,bottom-2);
  draw(label,40,y,10);
  page.drawLine({start:{x:32,y:lineY},end:{x:448,y:lineY},color:soft,thickness:1});
  y=lineY-19;
 }
 paragraph(confirmation.closing,32,y-4,416);
 page.drawRectangle({x:0,y:0,width:480,height:59,color:green});
 if(confirmation.location)draw(confirmation.location,32,34,10,paper);
 draw(confirmation.website,32,15,10,gold);
 return pdf.save();
}
