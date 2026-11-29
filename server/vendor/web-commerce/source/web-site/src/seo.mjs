import {authRobotsLines} from '../../commerce-reuse/storefront-runtime/seo-indexing.mjs';
import {localizedPageUrl} from './localized-paths.mjs';
import {localizedPublicationPages} from './publication-content.mjs';
import {RELEASE_ASSET_PREFIX} from './release-asset-links.mjs';
import '../dist/assets/seo.js';
export const seo=globalThis.M31_SEO;
export function publicationSeo(doc,page,lang){const localized=value=>lang===(doc.language||'en')?value:value?{...value,title:undefined,description:undefined,keywords:undefined}:value;return seo.resolve(localized(doc.seo),localized(page.seo),lang,doc.names?.[lang]?.trim()||doc.name,localizedPublicationPages([page])[0].names?.[lang]||page.name);}
export function pageUrl(base,id,lang){return localizedPageUrl(base,id,lang);}
export function publicMetadata(html,metadata,{base,pageId,lang,languages}){const meta={...(metadata.seo?.[lang]||{title:metadata.names?.[lang]||metadata.name,index:false})};if(meta.image?.startsWith('/api/media/'))meta.image=base+'/assets/'+meta.image.slice(11);else if(meta.image?.startsWith('/assets/')||meta.image?.startsWith('/library/'))meta.image='https://web.m31.app'+meta.image;const alternates=Object.fromEntries(languages.map(l=>[l,pageUrl(base,pageId,l)]));alternates['x-default']=pageUrl(base,pageId,languages[0]||'en');return {html:seo.inject(html,meta,{url:pageUrl(base,pageId,lang),siteName:metadata.siteName||'M31',lang,alternates}),index:meta.index===true};}
export function sitemap(pages,base,lastModified){const stamp=lastModified&&!Number.isNaN(Date.parse(lastModified))?'<lastmod>'+new Date(lastModified).toISOString()+'</lastmod>':'';const urls=pages.flatMap(p=>{const languages=(p.languages||['en']).filter(l=>p.seo?.[l]?.index===true);return languages.map(l=>'<url><loc>'+seo.esc(pageUrl(base,p.id,l))+'</loc>'+stamp+languages.map(a=>'<xhtml:link rel="alternate" hreflang="'+seo.esc(a)+'" href="'+seo.esc(pageUrl(base,p.id,a))+'"/>').join('')+'</url>');});return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+urls.join('')+'</urlset>';}
const publicImageRobotsRules = [
  'Allow: /api/commerce-media/',
  'Allow: /api/community-media/',
  'Allow: /api/public-popup-media/',
  'Allow: /api/academy-template-assets/',
  // Public lesson artwork exposed through the mixed-content release asset route.
  ...[
    'academy-beeswax.svg', 'academy-candle-workshop.svg', 'academy-skincare.svg',
    'academy-soap-close.svg', 'academy-teaching.svg', 'academy-tsa-monogram-white.svg',
    'academy-tsa-monogram.svg', 'diy-bottle.svg', 'diy-candle.svg', 'diy-color.svg',
    'diy-mold.svg', 'diy-oil.svg', 'diy-soap.svg', 'diy-tool.svg',
  ].flatMap(name => {
    const rule = 'Allow: ' + RELEASE_ASSET_PREFIX + name;
    return [rule + '$', rule + '?'];
  }),
].join('\n');

export async function platformSitemap(request,env){const url=new URL(request.url);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});const headers={'Content-Type':url.pathname==='/robots.txt'?'text/plain; charset=utf-8':'application/xml; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};if(url.pathname==='/robots.txt')return new Response(request.method==='HEAD'?null:'User-agent: *\nAllow: /\n'+publicImageRobotsRules+'\nDisallow: /api/\nDisallow: /master/\n'+[...authRobotsLines(),...authRobotsLines('/sites/*/*')].join('\n')+'\nSitemap: https://web.m31.app/sitemap.xml\n',{headers});if(url.pathname==='/platform-sitemap.xml'){const urls=['https://web.m31.app/','https://web.m31.app/?lang=en','https://web.m31.app/?lang=ko','https://web.m31.app/?lang=th'];return new Response(request.method==='HEAD'?null:'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(href=>'<url><loc>'+seo.esc(href)+'</loc></url>').join('')+'</urlset>',{headers});}const rows=await env.DB.prepare('SELECT x.company_id,x.sitename,x.pages_json,x.published_at FROM web_publications x JOIN web_projects p ON p.workspace_id=x.workspace_id AND p.id=x.project_id WHERE p.deleted_at IS NULL ORDER BY x.company_id,x.sitename LIMIT 50000').all();const entries=rows.results.filter(row=>{try{return JSON.parse(row.pages_json).some(p=>(p.languages||['en']).some(l=>p.seo?.[l]?.index===true));}catch{return false;}}).map(row=>'<sitemap><loc>'+seo.esc('https://web.m31.app/sites/'+encodeURIComponent(row.company_id)+'/'+encodeURIComponent(row.sitename)+'/sitemap.xml')+'</loc><lastmod>'+seo.esc(row.published_at)+'</lastmod></sitemap>');return new Response(request.method==='HEAD'?null:'<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+'<sitemap><loc>https://web.m31.app/platform-sitemap.xml</loc></sitemap>'+entries.join('')+'</sitemapindex>',{headers});}


export function platformMetadata(html,requested){const lang=['en','th','ko'].includes(requested)?requested:'en';const labels={ko:['M31 Web — 웹사이트 템플릿과 사이트 편집기','완제품 템플릿을 선택하고 페이지, 메뉴, 배너와 디자인을 편집해 나만의 웹사이트를 만드세요.'],en:['M31 Web — Website templates and site editor','Choose a complete template and edit pages, menus, banners and design to create your website.'],th:['M31 Web — เทมเพลตและเครื่องมือสร้างเว็บไซต์','เลือกเทมเพลตสำเร็จรูปและแก้ไขหน้า เมนู แบนเนอร์ และดีไซน์เพื่อสร้างเว็บไซต์ของคุณ']};return seo.inject(html.replace(/<html\b[^>]*>/i,'<html lang="'+lang+'">'),{title:labels[lang][0],description:labels[lang][1],keywords:({ko:'M31 Web, 웹사이트 만들기, 웹사이트 빌더, 웹사이트 템플릿, 홈페이지 제작, 쇼핑몰 제작, 다국어 웹사이트',en:'M31 Web, website builder, website templates, website editor, online store builder, multilingual websites',th:'M31 Web, สร้างเว็บไซต์, เครื่องมือสร้างเว็บไซต์, เทมเพลตเว็บไซต์, สร้างร้านค้าออนไลน์, เว็บไซต์หลายภาษา'})[lang],index:true},{lang,siteName:'M31 Web',url:'https://web.m31.app/?lang='+lang,alternates:{en:'https://web.m31.app/?lang=en',th:'https://web.m31.app/?lang=th',ko:'https://web.m31.app/?lang=ko','x-default':'https://web.m31.app/'}}).replace('</head>','<meta name="google-site-verification" content="23bFu7TWAc5z7XXaBm_s8RoH9puZ96ZZcrEITeCllwo"></head>');}
