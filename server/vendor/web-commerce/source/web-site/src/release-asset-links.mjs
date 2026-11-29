import {rewriteProductImages} from '../product-media/image-sizes.mjs';

export const RELEASE_ASSET_PREFIX = '/api/release-assets/';

export function releaseAssetUrl(value){return String(value).replace(/\/assets\/((?:public-product|product-presentation|commerce-admin|cloud|app)\.js|saboo-complete\.(?:js|css)|native-theme-editor\.(?:js|css)|native-page-preview\.css|native-public-effects\.js|original-product-editor\.(?:js|css)|original-rich-editor\.(?:js|css)|template-system\.js|content-editor\.js|catalog-editor\.js|site-branding-editor\.js)(?=[?"'\s<>;)]|$)/g,p=>RELEASE_ASSET_PREFIX+p.slice('/assets/'.length));}
/** HTML/CSP and only the public chrome fragments point at existing Worker-first /api routes. */
export async function withReleaseAssetLinks(response){
 const type=response.headers.get('content-type')||'';if(!response.ok||!/(?:text\/html|application\/json)/i.test(type))return response;
 const headers=new Headers(response.headers);for(const name of ['content-length','content-encoding','etag'])headers.delete(name);const csp=headers.get('content-security-policy');if(csp)headers.set('content-security-policy',releaseAssetUrl(csp));
 if(type.includes('text/html'))return rewriteProductImages(new HTMLRewriter().on('link[href],script[src]',{element(el){const attr=el.tagName==='script'?'src':'href',old=el.getAttribute(attr);if(old){const next=releaseAssetUrl(old);if(next!==old)el.setAttribute(attr,next);}}})).transform(new Response(response.body,{status:response.status,statusText:response.statusText,headers}));
 if(!response.body)return new Response(null,{status:response.status,statusText:response.statusText,headers});
 const data=await response.json();if(data&&typeof data==='object')for(const key of ['header','footer','styles'])if(typeof data[key]==='string')data[key]=releaseAssetUrl(data[key]);return new Response(JSON.stringify(data),{status:response.status,statusText:response.statusText,headers});
}
