import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {PDFDocument,PDFDict,PDFName,decodePDFRawStream} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {recipeBook,bookLines,BOOK_SIZE} from './dist/recipe-book-layout.mjs';
import {createBookPDF} from './client/recipe-pdf-export.mjs';
const words=(ko,en='')=>({ko,en});
const example={code:'M-0007',title:words('갈비 양념 · 인쇄 예시','Galbi marinade · Print example'),revision:3,updatedAt:'2026-12-11T05:00:00Z',prepTimeMinutes:30,content:words('인쇄 형식을 확인하기 위한 예시입니다. 실제 조리용 배합표가 아닙니다.','This sample verifies the print layout; it is not a cooking recipe.'),parts:[{id:'A',name:'양념 준비'},{id:'B',name:'숙성과 마무리'}],variants:[{variantId:'sample-s',label:'S',lines:[{type:'ingredient',refId:'soy',name:words('진간장','Soy sauce'),quantity:20,unit:'ml',part:'A',note:'사용량 예시'},{type:'ingredient',refId:'garlic',name:words('마늘','Garlic'),quantity:10,unit:'g',part:'B'}]}],steps:[{part:'A',text:words('등록된 재료의 사용량을 확인합니다.','Check the registered ingredient amounts.'),timing:{mode:'immediate'}},{part:'B',text:words('공정별 기록과 사진을 확인합니다.','Review the notes and photographs for each process.'),timing:{mode:'duration',amount:12,unit:'hour'}}],images:[],kitchenNotes:['인쇄 버전과 저장 날짜를 확인합니다.','변경된 레시피는 새 버전으로 저장합니다.'],tasting:{overall:8,salty:4,note:'출력 형식 확인용 평가 메모'}};
const allText=book=>book.pages.flatMap(p=>p.items.filter(i=>i.type==='text').map(i=>i.text)).join('\n');
test('recipe book has A4 pages, a cover, ingredient units, named parts, notes, edition and numbered running footers',()=>{
 const book=recipeBook(example,{edition:'confirmed'}),text=allText(book);assert.equal(book.width,BOOK_SIZE.width);assert.equal(book.height,BOOK_SIZE.height);assert.equal(book.pages[0].kind,'cover');for(const value of ['M-0007','V3','확정 레시피','진간장','20 ml','양념 준비','12시간','평가 메모'])assert.ok(text.includes(value),value);for(const [i,p] of book.pages.entries())assert.ok(p.items.some(n=>n.text===(i+1)+' / '+book.pages.length));assert.match(book.filename,/M-0007.*V3_ko\.pdf$/);
});
test('very long multi-part recipes paginate without dropping paragraphs, steps, notes or overflowing the page',()=>{
 const long=structuredClone(example);long.title=words('긴 이름을 가진 레시피 '.repeat(12));long.content=words('아주 긴 설명입니다.\n'.repeat(220));long.steps=Array.from({length:40},(_,i)=>({part:i%2?'B':'A',text:words('단계-'+i+' '+('공정 내용을 자세히 확인합니다. '.repeat(25)))}));long.kitchenNotes=Array.from({length:40},(_,i)=>'메모-'+i+' '+('확인할 내용을 기록합니다. '.repeat(20)));const original=JSON.stringify(long),book=recipeBook(long),text=allText(book);assert.ok(book.pages.length>20);assert.equal(JSON.stringify(long),original);for(let i=0;i<40;i++){assert.ok(text.includes('단계-'+i));assert.ok(text.includes('메모-'+i))}for(const p of book.pages)for(const item of p.items){assert.ok(item.y>=0);assert.ok(item.y+(item.h||item.size||0)<=BOOK_SIZE.height,item.type+' '+item.y);assert.ok(item.x>=0);if(item.w)assert.ok(item.x+item.w<=BOOK_SIZE.width)}
});
test('language selection, optional cover and historical version are independent of the source and current confirmed version',()=>{
 const before=JSON.stringify(example),book=recipeBook(example,{language:'en',cover:false,revision:1,date:'2026-12-01T01:00:00Z'}),text=allText(book);assert.equal(book.pages[0].kind,'body');assert.match(text,/Galbi marinade/);assert.match(text,/Check the registered/);assert.match(text,/V1/);assert.doesNotMatch(text,/V3/);assert.equal(JSON.stringify(example),before);assert.ok(bookLines('x'.repeat(100),50,10).length>1);
});
test('real PDF embeds a Korean font, A4 MediaBoxes and recipe photographs',async()=>{
 const fontBytes=await readFile('dist/fonts/recipe-archive-regular.ttf'),font=fontkit.create(fontBytes),measure=(s,size)=>font.layout(s).positions.reduce((n,p)=>n+p.xAdvance,0)/font.unitsPerEm*size;
 // Literal glyph advances must match browser text measurement and PDF width tables.
 for(const value of ['M-0007 / V3','20 ml','갈비 양념 · 인쇄 예시'])assert.deepEqual(font.layout(value).glyphs.map(g=>g.id),Array.from(value,c=>font.glyphForCodePoint(c.codePointAt(0)).id));
 const menu=JSON.parse(await readFile('dist/menu.json','utf8')),src=menu[0].items[0].image,data=structuredClone(example);data.images=[src];data.steps[0].image=src;data.steps.push(...Array.from({length:6},(_,i)=>({part:'B',text:words('추가 과정 '+(i+1)+'\n'+('조리 기록을 확인합니다. '.repeat(15)))})));
 const images=new Map([[src,{type:'image/jpeg',bytes:await readFile('dist/'+src)}]]),book=recipeBook(data,{measure,edition:'confirmed'}),bytes=await createBookPDF(book,fontBytes,images),pdf=await PDFDocument.load(bytes);assert.equal(pdf.getPageCount(),book.pages.length);for(const page of pdf.getPages()){assert.ok(Math.abs(page.getWidth()-595.276)<.01);assert.ok(Math.abs(page.getHeight()-841.89)<.01)}assert.ok(bytes.length>10000);
 // Text extraction alone misses blank-glyph regressions. Require the original complete
 // TrueType program in the PDF so every Korean outline is preserved byte for byte.
 const streams=pdf.context.enumerateIndirectObjects().filter(([,o])=>o instanceof PDFDict&&o.has(PDFName.of('FontFile2'))).map(([,o])=>decodePDFRawStream(pdf.context.lookup(o.get(PDFName.of('FontFile2')))).decode());assert.ok(streams.some(s=>Buffer.from(s).equals(fontBytes)),'PDF retains the complete Korean glyph outlines');
 await mkdir('output/pdf',{recursive:true});await writeFile('output/pdf/recipe-book-example-ko.pdf',bytes);await writeFile('output/recipe-book-example-layout.json',JSON.stringify(book));
});
test('a long ingredient note continues across pages without leaving the printable area',()=>{
 const data=structuredClone(example);data.variants[0].lines[0].note='재료 확인 문장입니다. '.repeat(900);const book=recipeBook(data,{cover:false});assert.ok(book.pages.length>3);const text=allText(book);assert.equal((text.match(/문장입니다\./g)||[]).length,900);for(const page of book.pages)for(const item of page.items)assert.ok(item.y+(item.size||item.h||0)<BOOK_SIZE.height);
});

test('Thai and Myanmar print exports retain complete original font programs and the selected language',async()=>{
 const base=await readFile('dist/fonts/recipe-archive-regular.ttf'),th=await readFile('dist/fonts/print/noto-sans-thai-regular.ttf'),my=await readFile('dist/fonts/print/noto-sans-myanmar-regular.ttf'),words={ko:'재료를 섞는다',en:'Mix ingredients',th:'ผสมส่วนผสม',my:'ပါဝင်ပစ္စည်းများ ရောမွှေပါ'};
 for(const language of ['th','my']){const font=fontkit.create(language==='th'?th:my);for(const char of words[language])if(char!==' ')assert.ok(font.hasGlyphForCodePoint(char.codePointAt(0)));const book=recipeBook({title:words,steps:[{text:words}],variants:[]},{language,cover:false});assert.equal(book.language,language);assert.ok(allText(book).includes(words[language]));const bytes=await createBookPDF(book,base,new Map(),{th,my}),pdf=await PDFDocument.load(bytes),programs=pdf.context.enumerateIndirectObjects().filter(([,o])=>o instanceof PDFDict&&o.has(PDFName.of('FontFile2'))).map(([,o])=>decodePDFRawStream(pdf.context.lookup(o.get(PDFName.of('FontFile2')))).decode());for(const source of [base,th,my])assert.ok(programs.some(s=>Buffer.from(s).equals(source)),'No subsetting may remove script outlines');}
});
