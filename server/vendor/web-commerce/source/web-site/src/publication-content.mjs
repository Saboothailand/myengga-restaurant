import {responsiveLibraryHtml} from './responsive-library.mjs';
import {templateCopy,templatePageLabels} from './template-copy-data.mjs';
import templateCopyAdditions from './generated/template-copy-additions.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Rewrite text nodes only. URLs, classes, scripts and authored markup are never executed or rewritten.
export function customerBrand(html,brand){
 if(!brand||brand==='M31')return html;let blocked=0;const preserved=[];html=html.replace(/<(section|aside|p|address)\b(?=[^>]*\b(?:data-site-contact|data-company-registration|data-site-footer-contact))[^>]*>[\s\S]*?<\/\1>/gi,whole=>'\u0001M31_KEEP_'+(preserved.push(whole)-1)+'\u0002');
 return html.split(/(<[^>]*>)/g).map(piece=>{if(piece.startsWith('<')){if(/^<(script|style|textarea|pre|code)\b/i.test(piece))blocked++;else if(/^<\/(script|style|textarea|pre|code)\s*>/i.test(piece))blocked=Math.max(0,blocked-1);return piece;}return blocked?piece:piece.split(esc(brand)).map(text=>text.replace(/\bM31\b(?!\s+Web\b)/g,()=>esc(brand))).join(esc(brand));}).join('').replace(/\u0001M31_KEEP_(\d+)\u0002/g,(_,i)=>preserved[Number(i)]);
}
export function publicationHeading(html,title){if(/<h1\b/i.test(html))return html;const heading='<h1 class="m31-page-title" style="max-width:1240px;margin:24px auto;padding:0 20px;font:600 clamp(26px,4vw,44px)/1.2 system-ui">'+esc(title)+'</h1>';return /<main\b[^>]*>/i.test(html)?html.replace(/<main\b[^>]*>/i,m=>m+heading):html.replace(/<body\b[^>]*>/i,m=>m+heading);}
export function automaticSeo(html,metadata,lang){
 const body=html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]||html;
 const prose=body.replace(/<(head|script|style|nav|header|footer|dialog|aside|h[1-6])\b[^>]*>[\s\S]*?<\/\1>/gi,' ');
 const clean=value=>value.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g,' ').replace(/\s+/g,' ').trim();
 const titles=new Set([metadata.name,metadata.siteName,metadata.names?.[lang]].filter(Boolean).map(v=>clean(v).toLowerCase()));
 const paragraphs=[...prose.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)].filter(m=>! /\b(?:kicker|eyebrow|badge|breadcrumb)\b/i.test(m[1])).map(m=>clean(m[2])).filter(v=>v.length>=15&&!titles.has(v.toLowerCase())&&!globalThis.M31_SEO.isPlaceholder(v));
 const text=paragraphs[0]||clean(prose);
 const description=globalThis.M31_SEO.recommend({siteName:metadata.siteName,pageName:metadata.names?.[lang]||metadata.name,text,lang}).description;
 const image=[...html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1]).find(v=>/^https:\/\//.test(v)||v.startsWith('/assets/')||v.startsWith('/library/')||v.startsWith('/api/media/'))||'';
 const previous=metadata.seo?.[lang]||{};
 return {...metadata,seo:{...metadata.seo,[lang]:{...previous,title:previous.title||[metadata.names?.[lang]||metadata.name,metadata.siteName].filter(Boolean).join(' | '),description:previous.description||description,image:previous.image||image}}};
}

export function hideNavigationPages(html,pages,root){const hidden=new Set(pages.filter(p=>p.hiddenFromMenu).map(p=>root+'/'+p.id));if(!hidden.size)return html;return html.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi,nav=>nav.replace(/<a\b([^>]*)>[\s\S]*?<\/a>/gi,(whole,attrs)=>{const href=attrs.match(/\bhref=["']([^"']*)["']/i)?.[1];if(!href)return whole;let path;try{path=new URL(href,'https://web.m31.app').pathname;}catch{return whole;}return hidden.has(path)?'':whole;}));}

export const pageLabels={"홈":{"ko":"홈","en":"Home","th":"หน้าแรก"},"home":{"ko":"홈","en":"Home","th":"หน้าแรก"},"หน้าแรก":{"ko":"홈","en":"Home","th":"หน้าแรก"},"메뉴 보기":{"ko":"메뉴 보기","en":"View menu","th":"ดูเมนู"},"view menu":{"ko":"메뉴 보기","en":"View menu","th":"ดูเมนู"},"ดูเมนู":{"ko":"메뉴 보기","en":"View menu","th":"ดูเมนู"},"한식 한 상":{"ko":"한식 한 상","en":"Korean dining","th":"อาหารเกาหลี"},"korean dining":{"ko":"한식 한 상","en":"Korean dining","th":"อาหารเกาหลี"},"อาหารเกาหลี":{"ko":"한식 한 상","en":"Korean dining","th":"อาหารเกาหลี"},"구이 메뉴":{"ko":"구이 메뉴","en":"Grill menu","th":"เมนูปิ้งย่าง"},"grill menu":{"ko":"구이 메뉴","en":"Grill menu","th":"เมนูปิ้งย่าง"},"เมนูปิ้งย่าง":{"ko":"구이 메뉴","en":"Grill menu","th":"เมนูปิ้งย่าง"},"키친 소개":{"ko":"키친 소개","en":"Our kitchen","th":"ครัวของเรา"},"our kitchen":{"ko":"키친 소개","en":"Our kitchen","th":"ครัวของเรา"},"ครัวของเรา":{"ko":"키친 소개","en":"Our kitchen","th":"ครัวของเรา"},"메뉴":{"ko":"메뉴","en":"Menu","th":"เมนู"},"menu":{"ko":"메뉴","en":"Menu","th":"เมนู"},"เมนู":{"ko":"메뉴","en":"Menu","th":"เมนู"},"메뉴 소개":{"ko":"메뉴 소개","en":"Our menu","th":"เมนูของเรา"},"our menu":{"ko":"메뉴 소개","en":"Our menu","th":"เมนูของเรา"},"เมนูของเรา":{"ko":"메뉴 소개","en":"Our menu","th":"เมนูของเรา"},"방문 안내":{"ko":"방문 안내","en":"Visit the restaurant","th":"ข้อมูลการเดินทาง"},"visit the restaurant":{"ko":"방문 안내","en":"Visit the restaurant","th":"ข้อมูลการเดินทาง"},"ข้อมูลการเดินทาง":{"ko":"방문 안내","en":"Visit the restaurant","th":"ข้อมูลการเดินทาง"},"이용 안내":{"ko":"이용 안내","en":"Useful information","th":"ข้อมูลที่เป็นประโยชน์"},"useful information":{"ko":"이용 안내","en":"Useful information","th":"ข้อมูลที่เป็นประโยชน์"},"ข้อมูลที่เป็นประโยชน์":{"ko":"이용 안내","en":"Useful information","th":"ข้อมูลที่เป็นประโยชน์"},"회사 소개":{"ko":"회사 소개","en":"About us","th":"เกี่ยวกับเรา"},"about us":{"ko":"회사 소개","en":"About us","th":"เกี่ยวกับเรา"},"เกี่ยวกับเรา":{"ko":"회사 소개","en":"About us","th":"เกี่ยวกับเรา"},"소개":{"ko":"소개","en":"About","th":"เกี่ยวกับ"},"about":{"ko":"소개","en":"About","th":"เกี่ยวกับ"},"เกี่ยวกับ":{"ko":"소개","en":"About","th":"เกี่ยวกับ"},"문의":{"ko":"문의","en":"Contact","th":"ติดต่อ"},"contact":{"ko":"문의","en":"Contact","th":"ติดต่อ"},"ติดต่อ":{"ko":"문의","en":"Contact","th":"ติดต่อ"},"문의하기":{"ko":"문의하기","en":"Contact us","th":"ติดต่อเรา"},"contact us":{"ko":"문의하기","en":"Contact us","th":"ติดต่อเรา"},"ติดต่อเรา":{"ko":"문의하기","en":"Contact us","th":"ติดต่อเรา"},"제품 목록":{"ko":"제품 목록","en":"Products","th":"สินค้า"},"products":{"ko":"제품 목록","en":"Products","th":"สินค้า"},"สินค้า":{"ko":"제품 목록","en":"Products","th":"สินค้า"},"제품 상세":{"ko":"제품 상세","en":"Product details","th":"รายละเอียดสินค้า"},"product details":{"ko":"제품 상세","en":"Product details","th":"รายละเอียดสินค้า"},"รายละเอียดสินค้า":{"ko":"제품 상세","en":"Product details","th":"รายละเอียดสินค้า"},"프로젝트 목록":{"ko":"프로젝트 목록","en":"Project list","th":"รายการผลงาน"},"project list":{"ko":"프로젝트 목록","en":"Project list","th":"รายการผลงาน"},"รายการผลงาน":{"ko":"프로젝트 목록","en":"Project list","th":"รายการผลงาน"},"프로젝트 상세":{"ko":"프로젝트 상세","en":"Project detail","th":"รายละเอียดผลงาน"},"project detail":{"ko":"프로젝트 상세","en":"Project detail","th":"รายละเอียดผลงาน"},"รายละเอียดผลงาน":{"ko":"프로젝트 상세","en":"Project detail","th":"รายละเอียดผลงาน"},"갤러리":{"ko":"갤러리","en":"Gallery","th":"แกลเลอรี"},"gallery":{"ko":"갤러리","en":"Gallery","th":"แกลเลอรี"},"แกลเลอรี":{"ko":"갤러리","en":"Gallery","th":"แกลเลอรี"},"공지사항":{"ko":"공지사항","en":"Notices","th":"ประกาศ"},"notices":{"ko":"공지사항","en":"Notices","th":"ประกาศ"},"ประกาศ":{"ko":"공지사항","en":"Notices","th":"ประกาศ"},"게시판":{"ko":"게시판","en":"Board","th":"กระดานสนทนา"},"board":{"ko":"게시판","en":"Board","th":"กระดานสนทนา"},"กระดานสนทนา":{"ko":"게시판","en":"Board","th":"กระดานสนทนา"},"블로그":{"ko":"블로그","en":"Blog","th":"บทความ"},"blog":{"ko":"블로그","en":"Blog","th":"บทความ"},"บทความ":{"ko":"블로그","en":"Blog","th":"บทความ"},"오시는 길":{"ko":"오시는 길","en":"Directions","th":"การเดินทาง"},"directions":{"ko":"오시는 길","en":"Directions","th":"การเดินทาง"},"การเดินทาง":{"ko":"오시는 길","en":"Directions","th":"การเดินทาง"},"예약":{"ko":"예약","en":"Reservations","th":"การจอง"},"reservations":{"ko":"예약","en":"Reservations","th":"การจอง"},"การจอง":{"ko":"예약","en":"Reservations","th":"การจอง"},"예약 안내":{"ko":"예약 안내","en":"Booking information","th":"ข้อมูลการจอง"},"booking information":{"ko":"예약 안내","en":"Booking information","th":"ข้อมูลการจอง"},"ข้อมูลการจอง":{"ko":"예약 안내","en":"Booking information","th":"ข้อมูลการจอง"},"객실":{"ko":"객실","en":"Rooms","th":"ห้องพัก"},"rooms":{"ko":"객실","en":"Rooms","th":"ห้องพัก"},"ห้องพัก":{"ko":"객실","en":"Rooms","th":"ห้องพัก"},"객실 안내":{"ko":"객실 안내","en":"Rooms and suites","th":"ห้องพักและห้องสวีท"},"rooms and suites":{"ko":"객실 안내","en":"Rooms and suites","th":"ห้องพักและห้องสวีท"},"ห้องพักและห้องสวีท":{"ko":"객실 안내","en":"Rooms and suites","th":"ห้องพักและห้องสวีท"}};
Object.assign(pageLabels,templatePageLabels);
const pageLabelKey=v=>String(v||'').replace(/\s+/g,' ').trim().toLowerCase();
export function localizedPublicationPages(pages){return pages.map(p=>{
 const words=pageLabels[pageLabelKey(p.name)],names={...p.names},seo={...p.seo};
 for(const lang of ['ko','en','th']){if(words&&(!names[lang]||pageLabelKey(names[lang])===pageLabelKey(p.name)))names[lang]=words[lang];const current=seo[lang];if(!current)continue;const next={...current};if(words&&current.title===p.name+' | '+p.siteName)next.title=names[lang]+' | '+p.siteName;for(const key of ['title','description'])if(templateCopy[next[key]?.trim()]?.[lang]!==undefined)next[key]=templateCopy[next[key].trim()][lang];seo[lang]=next;}
 return {...p,names,seo};
 });}
// Older saved snapshots already contain menu text; metadata localization alone cannot change it.
export function localizePublicationLabels(html,pages,lang){const labels=new Map();for(const p of pages){const key=pageLabelKey(p.name);if(pageLabels[key])labels.set(key,p.names?.[lang]||pageLabels[key][lang]);}
 html=html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,footer=>footer.split(/(<[^>]*>)/g).map(piece=>piece.startsWith('<')?piece:pageLabels[pageLabelKey(piece)]?piece.replace(piece.trim(),()=>esc(pageLabels[pageLabelKey(piece)][lang])):piece).join(''));
 return html.replace(/<(a|h[1-3])\b([^>]*)>([\s\S]*?)<\/\1>/gi,(whole,tag,attrs,body)=>{const key=pageLabelKey(body.replace(/<[^>]*>/g,''));if(!labels.has(key)||lang==='en'&&key===pageLabelKey(labels.get(key)))return whole;return '<'+tag+attrs+'>'+esc(labels.get(key))+'</'+tag+'>';});}
// Hide only platform-local preview applications/products, never a form wired to a real endpoint.
function hideUnconnectedDemoParts(html,lang){
 const pending=({ko:'상품 정보를 준비 중입니다.',en:'Product information is being prepared.',th:'กำลังเตรียมข้อมูลสินค้า'})[lang]||'Product information is being prepared.';
 const kind=block=>{if(/<form\b[^>]*(?:\baction\s*=|\bmethod\s*=\s*["']?(?:post|get)\b)/i.test(block))return null;
  if(/\bm31f-plan-price\b/.test(block)&&/\bdata-demo-action=["']Plan selection \u2014 no charge["']/.test(block)&&[20,45,80].every(n=>new RegExp('class=["\'][^"\']*m31f-plan-price[^"\']*["\'][^>]*>\\s*'+n+'(?:\\s|<)').test(block)))return 'pricing';
  const metrics=[...block.matchAll(/<div\b(?=[^>]*class=["'][^"']*\bm31f-stat\b)[^>]*>\s*<strong\b[^>]*>([\s\S]*?)<\/strong>\s*<span\b[^>]*>([\s\S]*?)<\/span>\s*<\/div>/gi)];
  if(metrics.length===2&&metrics.every(m=>knownDemoMetrics.has(defaultText(m[1])+'|'+defaultText(m[2]))))return 'metrics';
  if(/\bdata-application-check\b/.test(block)&&/\bname=["']demo-name["']/.test(block)&&/\bname=["']demo-role["']/.test(block))return 'application';
  if((/\bid=["'][^"']*\bsp-product-form["']/.test(block)||/\bclass=["'][^"']*\bsp-form\b/.test(block)&&/Demo (?:unit price|total):/.test(block))&&/\bid=["'][^"']*\bsp-quantity["']/.test(block)&&/\bid=["'][^"']*\bsp-total["']/.test(block))return 'product';if(/data-variable-grid\b/.test(block)&&/(?:Sample price:\s*\d+ units|예시 가격:\s*\d+ 단위|ราคาตัวอย่าง:\s*\d+ หน่วย|M31 가상 컬렉션 · 샘플)/.test(block.replace(/<[^>]*>/g,' ')))return 'product';return null;};
 const replace=preferWrapper=>{const openings=/<(div|section)\b([^>]*)>/gi;let m,out='',cursor=0;
  while((m=openings.exec(html))){const classes=m[2].match(/\bclass=["']([^"']*)["']/i)?.[1]?.split(/\s+/)||[];if(!classes.includes(preferWrapper?'render-section':'m31f-split')&&!( !preferWrapper&&(classes.includes('sp-detail')||classes.includes('m31f-wrap'))))continue;
   const tokens=new RegExp('<\\/?'+m[1]+'\\b[^>]*>','gi');tokens.lastIndex=openings.lastIndex;let depth=1,t,end;while((t=tokens.exec(html))){depth+=/^<\//.test(t[0])?-1:1;if(depth===0){end=tokens.lastIndex;break;}}if(!end)continue;
   const block=html.slice(m.index,end),demo=kind(block);if(!demo)continue;out+=html.slice(cursor,m.index)+(demo==='product'?'<section class="m31-public-placeholder" role="status"><p>'+pending+'</p></section>':'');cursor=end;openings.lastIndex=end;
  }html=out+html.slice(cursor);};
 replace(true);replace(false);return html;
}
const knownDemoMetrics=new Set(["86%|คะแนนสมมติ · ตัวอย่าง","12|아이디어 · 샘플","12|ไอเดีย · ตัวอย่าง","12|Ideas · DEMO","4|แนวทาง · ตัวอย่าง","4|방향 · 샘플","4|Directions · DEMO","86%|กำลังเตรียมข้อมูล","86%|Illustrative score · DEMO","86%|예시 점수 · 샘플","86%|Information coming soon","86%|안내 준비 중","24|운영 시간 · 샘플","24|Sample hours · DEMO","24|เวลาเปิดตัวอย่าง","24|Sample projects · DEMO","24|샘플 프로젝트","24|โครงการตัวอย่าง","92%|만족도 예시","92%|ความพึงพอใจตัวอย่าง","92%|Illustrative satisfaction · DEMO"]);
export function removeEmptySampleLinks(html){return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi,(whole,attrs,body)=>{const href=attrs.match(/\bhref=["']([^"']+)["']/i)?.[1]||'';if(!/#sample-feedback$/.test(href)||/\bdata-(?:page-key|editor-link-page|footer-page)\s*=/i.test(attrs))return whole;const text=body.replace(/<(svg|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,'').trim();if(text)return whole;const safe=attrs.replace(/\s(?:href|target|rel|tabindex|role)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,'');return '<span'+safe+'>'+body+'</span>';});}
export function publicSampleCleanup(html,root,lang){
 html=responsiveLibraryHtml(html);
 const preservedDemo=[];html=html.replace(/<(script|style|textarea|pre|code)\b[^>]*>[\s\S]*?<\/\1>/gi,whole=>'\u0001M31_DEMO_KEEP_'+(preservedDemo.push(whole)-1)+'\u0002');
 html=removeEmptySampleLinks(html);
 html=hideUnconnectedDemoParts(html,lang);
 if(html.includes('Posts and replies are browser-local demo data. They are not published to a server.')){html=html.replace(/<section\b(?=[^>]*class=["'][^"']*\bsp-replies\b)[^>]*>[\s\S]*?<\/section>/gi,block=>/<form\b[^>]*(?:action|method)\s*=/i.test(block)?block:'');html=html.replace(/<p\b[^>]*>\s*Posts and replies are browser-local demo data\. They are not published to a server\.\s*<\/p>/gi,'');}
 html=html.replace(/<label\b(?=[^>]*class=["'][^"']*\bm31f-variant-tools\b)[^>]*>\s*<input\b[^>]*\bdata-photo-toggle[^>]*>\s*Show original abstract photo placeholders\s*<\/label>/gi,"");
 html=html.replace(/<div\b(?=[^>]*class=["'][^"']*\bm31f-stat\b)[^>]*>[\s\S]*?<\/div>/gi,whole=>{const value=whole.match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i)?.[1],label=whole.match(/<span\b[^>]*>([\s\S]*?)<\/span>/i)?.[1];return value&&label&&knownDemoMetrics.has(defaultText(value)+'|'+defaultText(label))?'':whole;});
 html=html.replace(/<(a|span)\b[^>]*>\s*studio@example\.invalid\s*(?:↗)?\s*<\/\1>/gi,()=>'<a href="'+esc(root+'/__inquiries?lang='+lang)+'">'+({ko:'문의하기',en:'Contact us',th:'ติดต่อเรา'})[lang]+'</a>');
 // Remove reserved placeholder CTAs only when no actual in-page destination exists.
 for(const target of ['sample-feedback','demo-feedback'])if(!new RegExp('\\bid=["\']'+target+'["\']','i').test(html))html=html.replace(/<a\b([^>]*)>[\s\S]*?<\/a>/gi,(whole,attrs)=>{const href=attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];if(!href)return whole;try{const u=new URL(href,'https://web.m31.app'+root),base=new URL(root,'https://web.m31.app');return u.origin===base.origin&&(u.pathname===base.pathname||u.pathname===base.pathname+'/home')&&u.hash==='#'+target?'':whole;}catch{return whole;}});
 html=html.replace(/aria-label=(["'])(Studio|Information|스튜디오|안내|สตูดิโอ|ข้อมูล) demo links\1/gi,(_,q,label)=>'aria-label='+q+label+q);
 // Exact fixed preview metadata is not a customer's publication date.
 html=html.replace(/<small\b[^>]*>\s*Sample content\s*\/\s*2026-10-(?:10|09|08|07|06|05)\s*<\/small>/gi,'');
 html=html.replace(/<div\b([^>]*class=["'][^"']*\bsp-result\b[^"']*["'][^>]*)>\s*(\d+) results\s*<\/div>/gi,(_,attrs,n)=>'<div'+attrs+'>'+esc(({ko:n+'개 결과',en:n+' results',th:n+' รายการ'})[lang]||n+' results')+'</div>');
 // Published-only demo controls and the exact built-in author/date badge are not customer content.
 html=html.replace(/<div\b(?=[^>]*class=["'][^"']*\bm31f-variant-tools\b)[^>]*>[\s\S]*?<\/div>/gi,block=>/data-collage-tilt\b/.test(block)&&/data-collage-gap\b/.test(block)?'':block);
 html=html.replace(/<span\b([^>]*class=["'][^"']*\bsp-meta\b[^"']*["'][^>]*)>([^<]*)<\/span>/gi,(whole,attrs,text)=>/^(?:M31\s+)?(?:Studio|스튜디오|สตูดิโอ)\s*·\s*2026-10-10\s*·\s*(?:Sample content|이야기|Stories|เรื่องราว)\s*$/.test(text.trim())?'<span'+attrs+'>'+({ko:'소식',en:'News',th:'ข่าวสาร'})[lang]+'</span>':whole);
 html=html.replace(/\u0001M31_DEMO_KEEP_(\d+)\u0002/g,(_,i)=>preservedDemo[Number(i)]);html=cleanTemplateDefaults(html,lang);html=cleanDefaultFooterLinks(html,root,lang);const words=({ko:['문의하기','문의 내용을 보내 주시면 담당자가 확인합니다.','슬라이드 배너'],en:['Contact us','Send your enquiry to the site team.','Slideshow banner'],th:['ติดต่อเรา','ส่งคำถามถึงทีมงานเว็บไซต์','แบนเนอร์สไลด์']})[lang]||['Contact us','Send your enquiry to the site team.','Slideshow banner'];let removed=false;
 html=html.replace(/<dialog\b(?=[^>]*\bdata-contact-dialog)[^>]*>[\s\S]*?<\/dialog>/gi,dialog=>{if(!/A demo conversation|No information is sent or saved|대화 예시|전송하거나 저장하지|fictional|DEMO/i.test(dialog))return dialog;removed=true;return '';});
 if(removed){html=html.replace(/<button\b(?=[^>]*\bdata-open-contact)([^>]*)>[\s\S]*?<\/button>/gi,(_,attrs)=>'<a'+attrs.replace(/\s(?:data-open-contact|type)(?:=["'][^"']*["'])?/gi,'')+' href="'+esc(root+'/__inquiries?lang='+lang)+'">'+esc(words[0])+'</a>');html=html.replaceAll('This inquiry banner opens a non-sending DEMO form. Use fictional information only.',words[1]);}
 for(const target of ['overview','learn'])if(new RegExp('href=[\"\']#'+target+'[\"\']').test(html)&&!new RegExp('\\bid=[\"\']'+target+'[\"\']').test(html)){const heading=target==='overview'?/<h1\b/i:/<h2\b/i;html=html.replace(heading,m=>'<span id="'+target+'" aria-hidden="true" style="display:block;scroll-margin-top:100px"></span>'+m);}
 return html.replace(/aria-label=(["'])Promo Banner\s+(\d+), manual event slides\1/gi,(_,q,n)=>'aria-label='+q+esc(words[2]+' '+Number(n))+q);
}

export function localizedSitePublication(pub,requested){const pages=JSON.parse(pub.pages_json||'[]'),languages=pages[0]?.languages||['en'],lang=languages.includes(requested)?requested:languages[0]||'en';return {...pub,pages_json:JSON.stringify(pages.map(p=>({...p,siteName:p.siteNames?.[lang]?.trim()||p.siteName})))};}

// Only whole known defaults are rewritten; protected markup and owner prose stay intact.
const defaultText=value=>String(value).replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;|&#x0*a0;/gi,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const normalizedDefaults=new Map(Object.entries({...templateCopy,...templateCopyAdditions}).map(([key,value])=>[defaultText(key),value]));
for(const [key,value] of Object.entries({"Concept programs for workshops and gatherings. 바꿀 내용 actual dates and registration links.":{"ko":"워크숍과 모임의 일정 및 신청 방법을 확인하세요.","en":"Check workshop and gathering schedules and how to register.","th":"ดูตารางเวิร์กช็อป กิจกรรม และวิธีสมัคร"},"Concept programs for workshops and gatherings. Replace with actual dates and registration links.":{"ko":"워크숍과 모임의 일정 및 신청 방법을 확인하세요.","en":"Check workshop and gathering schedules and how to register.","th":"ดูตารางเวิร์กช็อป กิจกรรม และวิธีสมัคร"},"검토된 연결 기능을 사용하세요. 정적 샘플을 실제 서비스로 표시하지 마세요.":{"ko":"필요한 서비스와 이용 방법은 문의를 통해 확인하세요.","en":"Contact us to confirm services and how to use them.","th":"ติดต่อเราเพื่อสอบถามบริการและวิธีใช้งาน"},"Good experiences begin with clear connections.": {"ko": "좋은 경험은 명확한 소통에서 시작됩니다.", "en": "Good experiences begin with clear connections.", "th": "ประสบการณ์ที่ดีเริ่มต้นจากการสื่อสารที่ชัดเจน"}, "An invitation to your next gathering.": {"ko": "다음 모임에 여러분을 초대합니다.", "en": "An invitation to your next gathering.", "th": "ขอเชิญร่วมกิจกรรมครั้งต่อไป"}, "Concept programs for workshops and gatherings.": {"ko": "함께 배우고 나누는 워크숍과 모임을 만나보세요.", "en": "Explore workshops and gatherings to learn and share.", "th": "พบกับเวิร์กช็อปและกิจกรรมเพื่อเรียนรู้และแบ่งปัน"}, "Bring the essentials into one experience.": {"ko": "필요한 정보를 한곳에서 확인하세요.", "en": "Find the essential information in one place.", "th": "ค้นหาข้อมูลสำคัญได้ในที่เดียว"}}))normalizedDefaults.set(key,value);
for(const [key,value] of Object.entries({"행사 예시 · 10월 24일 · 예약 연결 전":{"ko":"","en":"","th":""},"워크숍 예시 · 11월 7일 · 예약 연결 전":{"ko":"","en":"","th":""},"목적을 설명하는 제목과 쉽게 이해할 수 있는 다음 단계를 제시하세요.":{"ko":"","en":"","th":""},"샘플 카테고리 · 실제 목록 연결 전":{"ko":"","en":"","th":""}}))normalizedDefaults.set(key,value);
const savedAuthoringInstructions=[
'브랜드 페이지는 하나의 명확한 메시지로 시작할 수 있습니다. 목적을 설명하는 제목과 쉽게 이해할 수 있는 다음 단계를 제시하세요.',
'A brand page can start with one clear message. Choose a heading that explains your purpose, then offer a next step that is easy to recognize.',
'หน้าแบรนด์เริ่มได้จากข้อความที่ชัดเจนเพียงหนึ่งข้อความ เลือกหัวข้อที่บอกจุดประสงค์ แล้วเสนอขั้นตอนถัดไปที่เข้าใจง่าย',
'관련된 이야기를 묶어 자연스럽게 읽을 수 있게 합니다. 요약은 짧게 하고, 상세 페이지에서 각 생각을 충분히 펼쳐보세요.',
'Group related stories so readers can move through them naturally. Keep summaries short and use detail pages to give each idea the space it needs.',
'จัดกลุ่มเรื่องราวที่เกี่ยวข้องเพื่อให้ผู้อ่านติดตามได้อย่างเป็นธรรมชาติ สรุปให้กระชับและใช้หน้ารายละเอียดเพื่อเล่าแต่ละไอเดียให้เต็มที่'];
for(const text of savedAuthoringInstructions)normalizedDefaults.set(defaultText(text),{ko:'',en:'',th:''});
export function cleanTemplateDefaults(html,lang='en'){
 const language=['ko','en','th'].includes(lang)?lang:'en',protectedBlocks=[];
 const protect=whole=>'\u0001M31_COPY_KEEP_'+(protectedBlocks.push(whole)-1)+'\u0002';
 html=html.replace(/<(script|style|textarea|pre|code)\b[^>]*>[\s\S]*?<\/\1>/gi,protect).replace(/<(section|aside|p|address)\b(?=[^>]*\b(?:data-site-contact|data-company-registration|data-site-footer-contact))[^>]*>[\s\S]*?<\/\1>/gi,protect);
 html=html.replace(/<div\b(?=[^>]*class=["'][^"']*\bm31f-stat\b)[^>]*>[\s\S]*?<\/div>/gi,part=>/Illustrative score|예시 점수|คะแนนตัวอย่าง/.test(part)?part.replace(/>86%<\/strong>/,'>—</strong>'):part);
 html=html.replace(/<(p|h[1-6]|li|dd|dt|span|small)\b([^>]*)>([\s\S]*?)<\/\1>/gi,(whole,tag,attrs,body)=>{
  if(/<(?:script|style|textarea|pre|code|img|input|form|p|div|section|ul|ol)\b/i.test(body))return whole;
  const copy=normalizedDefaults.get(defaultText(body));if(copy?.[language]===undefined)return whole;
  return copy[language]?'<'+tag+attrs+'>'+esc(copy[language])+'</'+tag+'>':'';
 });
 html=html.split(/(<[^>]*>)/g).map(piece=>piece.startsWith('<')?piece:normalizedDefaults.get(defaultText(piece))?.[language]===undefined?piece:piece.replace(piece.trim(),()=>esc(normalizedDefaults.get(defaultText(piece))[language]))).join('');
 return html.replace(/\u0001M31_COPY_KEEP_(\d+)\u0002/g,(_,i)=>protectedBlocks[Number(i)]);
}

export function bindPublishedFooterContact(html,contact,root,lang){
 const c=contact||{},label=({ko:'문의하기',en:'Contact us',th:'ติดต่อเรา'})[lang]||'Contact us';
 const telephone=String(c.phone||'').replace(/[^+0-9]/g,'');
 const parts=[c.name?'<strong>'+esc(c.name)+'</strong>':'',c.address?'<span style="white-space:pre-wrap">'+esc(c.address)+'</span>':'',c.phone?'<a href="tel:'+esc(telephone)+'">'+esc(c.phone)+'</a>':'',c.email?'<a href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a>':'',c.hours?'<span>'+esc(c.hours)+'</span>':'',c.lineUrl&&/^https:\/\/(?:line\.me|www\.line\.me|lin\.ee)\//.test(c.lineUrl)?'<a href="'+esc(c.lineUrl)+'" rel="noopener">LINE</a>':''].filter(Boolean);
 const content=parts.join('<br>')||'<a href="'+esc(root+'/__inquiries?lang='+lang)+'">'+label+'</a>';
 return html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,footer=>{
  let bound=false;
  footer=footer.replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi,(whole,attrs,body)=>{
   const text=defaultText(body);if(!/^(?:hello@example\.com|studio@example\.invalid)(?:[\s·|,]*(?:방콕\s*·\s*서울|Bangkok\s*·\s*Seoul|กรุงเทพฯ\s*·\s*โซล))?$/i.test(text))return whole;
   bound=true;return '<p'+attrs+' data-site-footer-contact>'+content+'</p>';
  });
  if(!bound&&parts.length&&!footer.includes('data-site-footer-contact')&&!parts.some(part=>footer.includes(part)))footer=footer.replace(/<\/footer>/i,'<address data-site-footer-contact style="font:inherit;line-height:1.7;padding:16px 24px">'+content+'</address></footer>');
  return footer;
 });
}
function cleanDefaultFooterLinks(html,root,lang){
 return html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,footer=>footer.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi,(whole,attrs,text)=>{const href=attrs.match(/\bhref=["']([^"']*)["']/i)?.[1]||'';if(['mailto:hello@example.com','mailto:studio@example.invalid'].includes(href))return '<a href="'+esc(root+'/__inquiries?lang='+lang)+'">'+({ko:'문의하기',en:'Contact us',th:'ติดต่อเรา'})[lang]+'</a>';if(href==='#privacy')return '<a href="'+esc(root+'/__privacy?lang='+lang)+'">'+({ko:'문의 개인정보 처리 안내',en:'Inquiry privacy notice',th:'ประกาศความเป็นส่วนตัวสำหรับการสอบถาม'})[lang]+'</a>';if(href==='#terms')return '';if(['#demo-feedback','#sample-feedback'].includes(href))return /문의|contact|ติดต่อ/i.test(text)?'<a href="'+esc(root+'/__inquiries?lang='+lang)+'">'+text+'</a>':'<span>'+text+'</span>';return whole;}));
}
