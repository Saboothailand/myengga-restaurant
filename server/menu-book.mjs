import {audioFromRow,documentAvailable,safeURL} from '../dist/flipbook-contract.mjs';
export async function menuBookView(env,now=Date.now()){
 const r=await env.ASSETS.fetch(new Request('https://assets.local/menu-book-config.json'));if(!r.ok)return null;
 const config=await r.json();
 if((env.COMPANY_ID&&config.company_id!==env.COMPANY_ID)||!documentAvailable(config.document,now))return null;
 const origin=env.PUBLIC_ORIGIN||env.APP_ORIGIN||'https://myengga.m31.app';
 const pages=[...(config.pages||[])].sort((a,b)=>a.sort_order-b.sort_order).map(p=>({...p,image_url:safeURL(p.image_url,origin),overlays:p.overlays||[]}));
 if(pages.some(p=>!p.image_url))return null;
 return {document:{...config.document,page_count:pages.length},audio:audioFromRow(config.audio),pages,download_pdf_url:config.allowPdfDownload===false?null:safeURL(config.download_pdf_url,origin)};
}
