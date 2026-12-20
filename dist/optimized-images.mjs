// Web derivatives only; original downloads and owner-uploaded replacements are preserved.
const names=['portfolio-local-kimchi-2025-original.png','portfolio-songpyeon-2026-original.jpg','beef-grill-v2.jpg','portfolio-korean-food-journey-2025-original.jpg','table-v2.jpg'];
export function optimizedPhoto(url){
 if(typeof url!=='string'||!/^\/?assets\//.test(url))return null;
 const name=url.split('/').pop().split('?')[0],original=names.find(n=>n===name||name===n.replace(/\.[^.]+$/,'')+'-1200.webp'||name===n.replace(/\.[^.]+$/,'')+'-640.webp');if(!original)return null;
 const stem=original.replace(/\.[^.]+$/,''),largeWidth=({'portfolio-local-kimchi-2025-original.png':1080,'portfolio-korean-food-journey-2025-original.jpg':1037})[original]||1200;return {src:'/assets/'+stem+'-1200.webp',srcset:'/assets/'+stem+'-640.webp 640w, /assets/'+stem+'-1200.webp '+largeWidth+'w',sizes:'(max-width: 700px) 100vw, 1200px',original:'/assets/'+original};
}
export function optimizeImageMarkup(html){return html.replace(/<img\b[^>]*>/g,tag=>{const src=tag.match(/\bsrc="([^"]*)"/)?.[1],photo=optimizedPhoto(src);if(!photo)return tag;tag=tag.replace(/\bsrc="[^"]*"/,'src="'+photo.src+'"');if(!/\bsrcset=/.test(tag))tag=tag.replace('<img','<img srcset="'+photo.srcset+'" sizes="'+photo.sizes+'"');if(!/loading=|fetchpriority="high"/.test(tag))tag=tag.replace('<img','<img loading="lazy"');return tag})}
