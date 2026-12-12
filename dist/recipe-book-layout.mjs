import {recipeLabel} from './recipe-languages.mjs';
import {recipeText,recipeDate,timingText,partLabel,TASTE} from './recipe-reading.mjs?v=20261211-m-codes';
export const BOOK_SIZE={width:595.276,height:841.89};
const COLORS={ink:'#242d29',muted:'#69756c',green:'#294f41',gold:'#aa8751',line:'#dce2db',pale:'#f2f5f0',white:'#ffffff'};
const fallbackMeasure=(s,size)=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)>255?1:.55)*size,0);
export function bookLines(value,width,size,measure=fallbackMeasure){
 const result=[];
 for(const paragraph of String(value??'').normalize('NFC').replace(/\r/g,'').split('\n')){
  if(!paragraph){result.push('');continue}let line='';
  const segments=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(paragraph)].map(s=>s.segment):[...paragraph];
  for(const c of segments){if(line&&measure(line+c,size)>width){const space=line.lastIndexOf(' ');if(space>line.length*.45){result.push(line.slice(0,space));line=line.slice(space+1)+c}else{result.push(line);line=c}}else line+=c}
  result.push(line);
 }
 return result;
}
export function recipeBook(data,options={}){
 const language=['ko','th','en','my'].includes(options.language)?options.language:'ko',en=language==='en',t=(ko,english)=>recipeLabel(ko,language,english),measure=options.measure||fallbackMeasure;
 const title=recipeText(options.title||data.title,language)||t('레시피','Recipe'),code=String(options.code||data.code||'').replace(/^R(?=\d+$)/,'M-'),revision=options.revision??data.revision??'',date=recipeDate(options.date||data.updatedAt,language),edition=options.edition==='confirmed'?t('확정 레시피','Approved recipe'):t('저장 레시피','Saved recipe');
 const pages=[],L=59,R=553,W=R-L,BOTTOM=779;let page,y;
 const add=(type,props)=>{const item={type,...props};if(typeof item.text==='string')item.text=item.text.normalize('NFC');page.items.push(item);return item};
 function newPage(kind='body'){
  page={kind,items:[]};pages.push(page);y=82;
  if(kind==='body'){add('text',{x:L,y:32,text:'MYEONGGA / RECIPE ARCHIVE',size:8,color:COLORS.green});add('text',{x:L,y:48,text:bookLines([code,title].filter(Boolean).join(' · '),W,11,measure)[0],size:11,color:COLORS.ink});add('line',{x:L,y:66,w:W,color:COLORS.line})}
 }
 function ensure(height){if(y+height>BOTTOM)newPage()}
 function textLine(text,x,y,size=11,color=COLORS.ink){add('text',{text,x,y,size,color})}
 function paragraph(value,{size=11,color=COLORS.ink,x=L,width=W,gap=12}={}){const ls=bookLines(value,width,size,measure),leading=size*1.65;for(const line of ls){ensure(leading);textLine(line,x,y,size,color);y+=leading}y+=gap}
 function heading(label,small='',emphasize=false){
  const ls=bookLines(label,W-28,15,measure);ensure(ls.length*23+60);
  add('rect',{x:L,y:y+3,w:3,h:ls.length*21,color:COLORS.gold});for(const line of ls){textLine(line,L+13,y,15,COLORS.green);y+=23}
  if(small)paragraph(small,{size:emphasize?11:9,color:emphasize?COLORS.ink:COLORS.muted,gap:5});y+=10;
 }
 function subheading(label){const ls=bookLines(label,W-20,11,measure);ensure(ls.length*18+42);add('rect',{x:L,y:y-3,w:W,h:ls.length*18+10,color:COLORS.pale});for(const line of ls){textLine(line,L+9,y+2,11,COLORS.green);y+=18}y+=15}
 function photo(src,maxHeight=175){if(!src)return;ensure(maxHeight+28);add('image',{src,x:L,y,w:W,h:maxHeight});y+=maxHeight+22}
 function materialHeader(){ensure(35);add('rect',{x:L,y:y-4,w:W,h:25,color:COLORS.pale});textLine(t('재료','Ingredient'),L+9,y+1,9,COLORS.muted);textLine(t('사용량','Amount'),R-102,y+1,9,COLORS.muted);y+=31}
 if(options.cover!==false){
  newPage('cover');add('rect',{x:L,y:54,w:54,h:4,color:COLORS.gold});textLine('MYEONGGA',L,80,15,COLORS.green);textLine('KITCHEN RECIPE COLLECTION',L,108,8,COLORS.muted);
  let titleSize=30;while(titleSize>18&&bookLines(title,W-10,titleSize,measure).length*titleSize*1.65>220)titleSize-=2;
  y=165;paragraph(title,{size:titleSize,width:W-10,gap:12,color:COLORS.green});paragraph(t('주방 레시피 보관본','Kitchen recipe archive'),{size:13,color:COLORS.muted,gap:30});
  const hero=data.images?.[0]||data.image;if(hero&&y<420)photo(hero,Math.min(235,550-y));
  ensure(125);add('line',{x:L,y,w:W,color:COLORS.line});y+=24;
  paragraph([code,revision!==''?'V'+revision:'',edition].filter(Boolean).join('  /  '),{size:14,gap:8});paragraph(t('저장 날짜  ','Saved  ')+date,{size:10,color:COLORS.muted,gap:8});
  if(data.prepTimeMinutes)paragraph(t('조리 시간  ','Preparation  ')+data.prepTimeMinutes+t('분',' min'),{size:10,color:COLORS.muted,gap:12});
  textLine(t('선택한 버전의 내용을 보관합니다.','An archive of the selected saved version.'),L,746,9,COLORS.muted);
 }
 newPage();
 if(options.cover===false){heading(title,[code,revision!==''?'V'+revision:'',edition,date].filter(Boolean).join(' / '),true)}
 if(Object.values(data.content||{}).some(Boolean)){heading(t('레시피 안내','Recipe overview'));paragraph(recipeText(data.content,language))}
 const variants=data.variants||[];
 for(const variant of variants){
  const sizeName=variant.label==='기본'||!variant.label?t('기본','Standard'):variant.label;
  heading(t('사용 재료','Ingredients')+(variants.length>1?' / '+sizeName:''),t('선택한 사이즈의 사용량 기준입니다.','Amounts for the selected recipe size.'));
  if(!variant.lines?.length){paragraph(t('등록된 재료가 없습니다.','No ingredients recorded.'),{color:COLORS.muted});continue}
  let lastPart=null;
  for(const row of variant.lines){
   const part=row.part||'';if(part!==lastPart){subheading(part?partLabel(part,data.parts,language):t('공통 재료','Common ingredients'));materialHeader();lastPart=part}
   const resolved=row.name?row:options.resolve?.(row),name=recipeText(resolved?.name,language)||t('(보관된 재료)','(archived ingredient)'),unit=resolved?.unit||'',amount=row.quantity+' '+(unit==='ea'?t('개','pcs'):unit),notes=row.note?bookLines(row.note,W-135,9,measure):[];
   const names=bookLines(name,W-135,11,measure),amountLines=bookLines(amount,99,10,measure);
   const continueRow=height=>{if(y+height>BOTTOM){newPage();subheading(part?partLabel(part,data.parts,language):t('공통 재료','Common ingredients'));materialHeader()}};
   for(let i=0;i<Math.max(names.length,amountLines.length);i++){continueRow(20);if(names[i])textLine(names[i],L+9,y,11);if(amountLines[i])textLine(amountLines[i],R-102,y,10,COLORS.green);y+=18}
   for(const line of notes){continueRow(17);textLine(line,L+9,y,9,COLORS.muted);y+=15}
   y+=12;add('line',{x:L,y:y-4,w:W,color:COLORS.line});y+=5;
  }y+=17;
 }
 heading(t('조리 과정','Cooking method'));
 if(!data.steps?.length)paragraph(t('등록된 조리 과정이 없습니다.','No cooking steps recorded.'),{color:COLORS.muted});
 for(const [i,step] of (data.steps||[]).entries()){
  const label=String(i+1).padStart(2,'0')+' / '+(step.part?partLabel(step.part,data.parts,language):t('공통 과정','Common step'));subheading(label);
  if(step.timing)paragraph(timingText(step.timing,language),{size:10,color:COLORS.green,gap:7});
  const value=recipeText(step.text,language);if(value)paragraph(value,{gap:10});photo(step.image,160);
 }
 if(options.cover===false&&data.images?.length){heading(t('완성 사진','Finished dish'));for(const src of data.images)photo(src,220)}
 else if((data.images||[]).length>1){heading(t('추가 완성 사진','More finished photos'));for(const src of data.images.slice(1))photo(src,220)}
 const notes=Array.isArray(data.kitchenNotes)?data.kitchenNotes.map((n,i)=>recipeText(data.kitchenNotesI18n?.[i]||{ko:n},language)):(recipeText(data.note,language)?[recipeText(data.note,language)]:[]);
 heading(t('주방 메모','Kitchen notes'));if(notes.length)for(const [i,note] of notes.entries())paragraph((i+1)+'. '+note);else paragraph(t('등록된 메모가 없습니다.','No kitchen notes recorded.'),{color:COLORS.muted});
 heading(t('맛의 평가','Taste evaluation'),t('종합: 높을수록 좋은 평가 / 각 맛: 높을수록 강함','Overall: higher is better / Each taste: higher is stronger'));
 const tasteEnglish=['Overall taste','Saltiness','Sweetness','Spiciness','Umami','Blandness','Greasiness'];
 for(const [i,[key,label]] of TASTE.entries()){ensure(30);textLine(recipeLabel(label,language,tasteEnglish[i]),L+9,y,11);textLine(data.tasting?.[key]==null?t('미평가','Not rated'):data.tasting[key]+' / 10',R-100,y,11,COLORS.green);y+=28;add('line',{x:L,y:y-7,w:W,color:COLORS.line})}
 if(data.tasting?.note){y+=10;paragraph(data.tasting.note,{gap:15})}
 ensure(90);y+=12;textLine(t('인쇄 후 기록','Printed copy notes'),L,y,10,COLORS.muted);y+=29;for(let i=0;i<2;i++){add('line',{x:L,y,w:W,color:COLORS.line});y+=23}
 for(const [i,p] of pages.entries()){
  p.items.push({type:'line',x:L,y:800,w:W,color:COLORS.line},{type:'text',x:L,y:811,text:[code,revision!==''?'V'+revision:'',t('명가 · 주방 보관용','Myeongga · Kitchen archive')].filter(Boolean).join(' / '),size:10,color:COLORS.ink},{type:'text',x:R-50,y:811,text:(i+1)+' / '+pages.length,size:10,color:COLORS.ink});
 }
 return {width:BOOK_SIZE.width,height:BOOK_SIZE.height,pages,title,code,revision,language,filename:[code,title,revision!==''?'V'+revision:'',language].filter(Boolean).join('_').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').slice(0,160)+'.pdf'};
}
