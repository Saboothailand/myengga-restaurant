import library from './generated/responsive-library.mjs';
const esc=v=>String(v).replace(/[&"<>]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));
function asset(value){try{const u=new URL(value,'https://web.m31.app');if(u.origin!=='https://web.m31.app'||u.search||u.hash)return null;return library[u.pathname]||null;}catch{return null;}}
/** Only known public, generated library assets. Never derive a URL from arbitrary input. */
export function responsiveLibraryHtml(html){const keep=[];html=html.replace(/<(script|textarea|pre|code)\b[^>]*>[\s\S]*?<\/\1>/gi,s=>'\u0001RESP_KEEP_'+(keep.push(s)-1)+'\u0002');
 html=html.replace(/<img\b[^>]*>/gi,tag=>{if(/\bsrcset\s*=/i.test(tag))return tag;const src=/(?<![-\w])src\s*=\s*(["'])(.*?)\1/i.exec(tag),item=src&&asset(src[2]);if(!item?.variants.length)return tag;const variants=item.variants,preferred=variants.find(x=>x.width>=768)||variants.at(-1);let next=tag.replace(src[0],'src="https://web.m31.app'+esc(preferred.url)+'"');next=next.replace(/\s*\/?>$/,'');next+=' srcset="'+variants.map(x=>'https://web.m31.app'+esc(x.url)+' '+x.width+'w').join(', ')+'"';if(!/\bsizes\s*=/i.test(tag))next+=' sizes="(max-width: 650px) 100vw, (max-width: 1100px) 100vw, 1280px"';if(!/\bwidth\s*=/i.test(tag))next+=' width="'+item.width+'"';if(!/\bheight\s*=/i.test(tag))next+=' height="'+item.height+'"';if(!/\bdecoding\s*=/i.test(tag))next+=' decoding="async"';return next+'>';});
 return html.replace(/\u0001RESP_KEEP_(\d+)\u0002/g,(_,i)=>keep[Number(i)]);
}
