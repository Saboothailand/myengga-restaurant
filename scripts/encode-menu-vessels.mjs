// Re-encode selected generated PNGs for web delivery; no cropping or color edits.
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {VESSEL_UPDATES,patchMenuVessels} from './menu-vessels-update.mjs';
const require=createRequire(import.meta.url),{loadImage,createCanvas}=require(process.env.MYEONGGA_CANVAS_MODULE||'@napi-rs/canvas');
const dir='dist/assets/menu-vessels-20261211';await mkdir(dir,{recursive:true});const results=[];
for(const entry of VESSEL_UPDATES){
 if(['14','19'].includes(entry.number)){const original=JSON.parse(await readFile('docs/design/'+(entry.number==='14'?'yukhoe':'bossam')+'-original-20261211.json'));if(createHash('sha256').update(await readFile('dist/'+original.image)).digest('hex')!==original.sha256)throw Error('Original photo changed: '+entry.number);results.push({...entry,...original,tool:original.tool||'user original (lossless crop)'});continue}
 const input='output/imagegen/menu-vessels-20261211/menu-'+entry.number+'.png',source=await readFile(input),image=await loadImage(input),canvas=createCanvas(image.width,image.height);canvas.getContext('2d').drawImage(image,0,0);const bytes=canvas.toBuffer('image/jpeg',95);await writeFile('dist/'+entry.image,bytes);
 const scale=Math.min(1,640/image.width),thumb=createCanvas(Math.round(image.width*scale),Math.round(image.height*scale));thumb.getContext('2d').drawImage(image,0,0,thumb.width,thumb.height);await writeFile('dist/'+entry.image.replace(/\.jpg$/,'.thumb.webp'),thumb.toBuffer('image/webp',88));
 results.push({...entry,width:image.width,height:image.height,sha256:createHash('sha256').update(bytes).digest('hex'),generatedPNG:input,sourcePNGsha256:createHash('sha256').update(source).digest('hex')});
}
const menu=JSON.parse(await readFile('dist/menu.json','utf8'));await writeFile('dist/menu.json',JSON.stringify(patchMenuVessels(menu),null,2)+'\n');
await writeFile('docs/design/menu-vessels-20261211.json',JSON.stringify({tool:'built-in image_gen plus user originals',images:results},null,2)+'\n');console.log(JSON.stringify({images:results.length,output:dir}));
