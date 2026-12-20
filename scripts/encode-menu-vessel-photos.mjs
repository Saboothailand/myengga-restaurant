// Encode reviewed image_gen outputs; keep original/reference photos unchanged.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
const require=createRequire(import.meta.url),{createCanvas,loadImage}=require(process.env.MYEONGGA_CANVAS_MODULE||'@napi-rs/canvas'),sha=b=>createHash('sha256').update(b).digest('hex');
const plan=JSON.parse(await fs.readFile('design/menu-vessels-20261220/photo-edits.json')),images=[],replacements=[];
for(const p of plan.files){
 const image=await loadImage(p.input),old=await loadImage(p.source);assert.ok(Math.abs(image.width/image.height-old.width/old.height)<.005,'Preserve source aspect: '+p.id);
 const canvas=createCanvas(image.width,image.height);canvas.getContext('2d').drawImage(image,0,0);const bytes=canvas.toBuffer('image/jpeg',92);await fs.mkdir(path.dirname(p.output),{recursive:true});await fs.writeFile(p.output,bytes);
 const entry={id:p.id,source:p.source,output:p.output,width:image.width,height:image.height,sourceSha256:sha(await fs.readFile(p.source)),sha256:sha(bytes),bytes:bytes.length,inputPngSha256:sha(await fs.readFile(p.input))};images.push(entry);replacements.push({id:p.id,source:p.source,output:p.output,width:image.width,height:image.height,oldSha256:entry.sourceSha256,newSha256:entry.sha256});
}
for(const [id,file]of [['ganjang','mb-add-thumb-09-reused.jpg'],['yangnyeom','mb-add-thumb-10-reused.jpg']]){
 const photo=images.find(p=>p.id===id),image=await loadImage(photo.output),canvas=createCanvas(320,320),context=canvas.getContext('2d'),scale=Math.max(320/image.width,320/image.height),w=image.width*scale,h=image.height*scale;
 context.drawImage(image,(320-w)/2,(320-h)/2,w,h);const bytes=canvas.toBuffer('image/jpeg',92),source='dist/assets/menu-book-additions/'+file,output='dist/assets/menu-book-20261220-vessels/photos/mb-vessel-thumb-'+id+'-ai.jpg';await fs.writeFile(output,bytes);
 replacements.push({id:id+'-thumbnail',source,output,width:320,height:320,oldSha256:sha(await fs.readFile(source)),newSha256:sha(bytes)});
}
await fs.writeFile('design/menu-vessels-20261220/images.json',JSON.stringify({tool:plan.tool,images,replacements},null,2)+'\n');console.log(JSON.stringify({editedPhotos:images.length,replacementStreams:replacements.length,originalsPreserved:true},null,2));
