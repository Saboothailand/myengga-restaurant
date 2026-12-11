// Render the shared menu layout with approved PDF photo crops, without reframing food.
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {drawMenuBoard} from '../dist/menu-board-renderer.mjs';
import {menuBoardPlans} from '../dist/menu-board-pages.mjs';
import {paintMenuPaper} from './lib/menu-paper-approved.mjs';
import {VESSEL_UPDATES} from './menu-vessels-update.mjs';
const require=createRequire(import.meta.url),{createCanvas,loadImage,GlobalFonts}=require(process.env.MYEONGGA_CANVAS_MODULE||'@napi-rs/canvas');
const [out,fontEnglish,fontThai]=process.argv.slice(2);
if(!out||!fontEnglish||!fontThai)throw Error('Usage: node render-menu-publication.mjs OUTPUT FONT_ENGLISH FONT_THAI');
GlobalFonts.registerFromPath('dist/assets/menu-myeongjo.ttf','MenuMyeongjo');GlobalFonts.registerFromPath(fontEnglish,'Times New Roman');GlobalFonts.registerFromPath(fontThai,'Noto Serif Thai');
globalThis.document={createElement:()=>{const cv=createCanvas(1600,2500);cv.dataset={};cv.setAttribute=()=>{};return cv}};
const menu=JSON.parse(await fs.readFile('dist/menu.json','utf8')),plans=menuBoardPlans(menu),manifest=[];
for(const [index,plan] of plans.entries()){
 const logo=await loadImage(out+'/logo.png'),photoMap=new Map(await Promise.all(plan.photos.map(async(box,i)=>{
  const update=VESSEL_UPDATES.find(u=>u.name===box.name);if(!update&&box.fit!=='contain')return [box.name,await loadImage(out+'/photos/'+plan.key+'-'+i+'.png')];
  const image=await loadImage(update?'dist/'+update.image:out+'/photos/'+plan.key+'-'+i+'.png'),frame=createCanvas(box.w,box.h),ctx=frame.getContext('2d'),scale=Math.min((box.w-4)/image.width,(box.h-4)/image.height),width=image.width*scale,height=image.height*scale;
  ctx.fillStyle='#1f1e1b';ctx.fillRect(0,0,box.w,box.h);ctx.drawImage(image,(box.w-width)/2,(box.h-height)/2,width,height);return [box.name,frame];
 })));
 const cv=await drawMenuBoard(plan,src=>loadImage('dist/'+src),{paper:paintMenuPaper,logoImage:logo,approvedPhoto:box=>photoMap.get(box.name)});
 const file='page-'+String(index+3).padStart(2,'0')+'.jpg';await fs.writeFile(out+'/'+file,cv.toBuffer('image/jpeg',97));
 manifest.push({file,key:plan.key,warnings:JSON.parse(cv.dataset.layoutWarnings),textBounds:JSON.parse(cv.dataset.textBounds)});
}
await fs.writeFile(out+'/render-manifest.json',JSON.stringify(manifest,null,2));console.log(JSON.stringify(manifest.map(({key,warnings})=>({key,warnings}))));
