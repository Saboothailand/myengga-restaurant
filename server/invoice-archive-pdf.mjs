import puppeteer from '@cloudflare/puppeteer';
import {fiscalHTML} from '../dist/fiscal-render.mjs';

const origin='https://invoice-assets.invalid';

async function printAsset(env,path){
 const upload=path.match(/^\/media\/(uploads\/[a-f0-9-]+\.(?:jpg|png|webp))$/);
 if(upload){
  const object=await env.MEDIA.get(upload[1]);
  return object?new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'application/octet-stream'}}):null;
 }
 if(/^\/(?:assets|fonts\/print)\//.test(path))return env.ASSETS.fetch(new Request(origin+path));
 return null;
}

export async function invoiceArchivePDF(env,invoice,{format='a4',edition='both',launch=puppeteer.launch.bind(puppeteer)}={}){
 const html=fiscalHTML(invoice,{format,edition}).replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="script-src \'none\'"><base href="'+origin+'/">');
 const browser=await launch(env.INVOICE_BROWSER);
 try{
  const page=await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request',async request=>{
   try{
    const url=new URL(request.url()),asset=url.origin===origin?await printAsset(env,url.pathname):null;
    if(!asset?.ok){await request.abort();return}
    await request.respond({status:200,contentType:asset.headers.get('Content-Type')||'application/octet-stream',body:new Uint8Array(await asset.arrayBuffer())});
   }catch{
    await request.abort().catch(()=>{});
   }
  });
  await page.setContent(html,{waitUntil:'networkidle0',timeout:20000});
  const logoReady=await page.evaluate(async()=>{
   await document.fonts.ready;
   return [...document.images].every(img=>img.complete&&img.naturalWidth>0);
  });
  if(!logoReady)throw new Error('Invoice logo could not be loaded.');
  if(format==='80'){
   const height=await page.evaluate(()=>{
    const copies=[...document.querySelectorAll('.thermal-invoice-copy')];
    return Math.ceil(Math.max(...copies.map(copy=>copy.getBoundingClientRect().height))/96*25.4)+8;
   });
   await page.addStyleTag({content:'@page{size:80mm '+height+'mm;margin:0}'});
  }
  return await page.pdf({preferCSSPageSize:true,printBackground:true,timeout:20000});
 }finally{await browser.close()}
}
