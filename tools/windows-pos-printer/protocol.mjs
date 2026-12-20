import {createHash} from 'node:crypto';
export const MAX_HEIGHT=16384,MAX_BYTES=2_000_000;
export function validateBitmapJob(job){
 if(!job||! /^[a-f0-9-]{36}$/i.test(job.id||'')||!Array.isArray(job.bands)||!job.bands.length||job.bands.length>400)throw Error('invalid_bitmap');
 let total=0;const bands=job.bands.map(b=>{
  if(!Number.isInteger(b.width)||b.width<1||b.width>560||!Number.isInteger(b.height)||b.height<1||b.height>512||typeof b.data!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(b.data))throw Error('invalid_bitmap');
  const bytes=Buffer.from(b.data,'base64'),expected=Math.ceil(b.width/8)*b.height;total+=b.height;
  if(total>MAX_HEIGHT||bytes.length!==expected||bytes.toString('base64')!==b.data)throw Error('invalid_bitmap');
  return {width:b.width,height:b.height,bytes};
 });return {id:job.id,bands};
}
export function escposBitmap(job){
 const chunks=[Buffer.from([10])];
 // Raster images only. No drawer pulse, cutter, reset or persistent settings.
 for(const b of job.bands){const w=Math.ceil(b.width/8);chunks.push(Buffer.from([29,118,48,0,w&255,w>>8,b.height&255,b.height>>8]),b.bytes)}
 chunks.push(Buffer.from([10,10,10]));return Buffer.concat(chunks);
}
export const jobDigest=bytes=>createHash('sha256').update(bytes).digest('hex');
