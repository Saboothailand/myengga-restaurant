// Use original food RGB and original silver-pan photo. Generated masks affect alpha only.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const {createCanvas,loadImage}=createRequire(import.meta.url)(process.env.MYEONGGA_CANVAS_MODULE||'@napi-rs/canvas');
const dir='design/bulgogi-real-composite-20261221',sha=b=>createHash('sha256').update(b).digest('hex');
const pan=await loadImage(dir+'/pan-original.jpg'),records=[];
for(const id of ['bulgogi','vegetable']){
 const sourceBytes=await fs.readFile(dir+'/'+id+'-original.jpg'),im=await loadImage(sourceBytes),mask=await loadImage(dir+'/'+id+'-mask.png'),cut=createCanvas(im.width,im.height),ctx=cut.getContext('2d');
 ctx.drawImage(im,0,0);const original=ctx.getImageData(0,0,im.width,im.height),sourceRgb=original.data.slice();ctx.clearRect(0,0,im.width,im.height);ctx.drawImage(mask,0,0,im.width,im.height);const matte=ctx.getImageData(0,0,im.width,im.height);ctx.clearRect(0,0,im.width,im.height);
 let left=im.width,top=im.height,right=0,bottom=0,opaque=0;
 for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const i=(y*im.width+x)*4;original.data[i+3]=Math.max(0,Math.min(255,(matte.data[i]-50)*255/155));if(original.data[i+3]>10){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}if(original.data[i+3]===255)opaque++;}
 ctx.putImageData(original,0,0);const check=ctx.getImageData(0,0,im.width,im.height);let checked=0;for(let i=0;i<original.data.length;i+=4)if(original.data[i+3]===255){for(let ch=0;ch<3;ch++)assert.equal(check.data[i+ch],sourceRgb[i+ch]);checked++;}assert.equal(checked,opaque);
 await fs.writeFile(dir+'/'+id+'-cutout.png',cut.toBuffer('image/png'));
 const c=createCanvas(1536,2048),d=c.getContext('2d');d.drawImage(pan,0,0,1536,2048);d.save();d.shadowColor='rgba(50,27,8,0.42)';d.shadowBlur=12;d.shadowOffsetY=5;d.drawImage(cut,left,top,right-left+1,bottom-top+1,228,792,1050,590);d.restore();
 await fs.writeFile(dir+'/'+id+'-pan-composite.png',c.toBuffer('image/png'));
 const landscape=createCanvas(1536,1024);landscape.getContext('2d').drawImage(c,0,564,1536,1024,0,0,1536,1024);await fs.writeFile(dir+'/'+id+'-landscape.png',landscape.toBuffer('image/png'));
 if(id==='bulgogi'){const portrait=createCanvas(1024,1536),p=portrait.getContext('2d');p.fillStyle='#252320';p.fillRect(0,0,1024,1536);p.drawImage(c,0,85,1024,1365);await fs.writeFile(dir+'/lunch-portrait.png',portrait.toBuffer('image/png'));}
 records.push({id,sourceSha256:sha(sourceBytes),maskSha256:sha(await fs.readFile(dir+'/'+id+'-mask.png')),foodRgbUnchanged:true,opaqueFoodPixelsChecked:checked,sourceBounds:{left,top,right,bottom},panSha256:sha(await fs.readFile(dir+'/pan-original.jpg')),generativeFoodPixelsUsed:false,maskOnlyGenerated:true});
}
await fs.writeFile(dir+'/composite-proof.json',JSON.stringify(records,null,2)+'\n');console.log(JSON.stringify(records.map(r=>({id:r.id,foodRgbUnchanged:r.foodRgbUnchanged,opaqueFoodPixelsChecked:r.opaqueFoodPixelsChecked}))));
