import '../dist/assets/academy-courses.js';
import {validateLanguageStatus} from './content-localization.mjs';
import '../dist/assets/public-site-runtime.js';
import {validateServiceFeatures} from './booking-blueprints.mjs';
import '../dist/assets/contact-contract.js';
import {seo} from './seo.mjs';
import '../dist/assets/site-branding.js';
import '../dist/assets/menu-source.js';
import '../dist/assets/map-editor.js';
import '../dist/assets/carousel-editor.js';
import '../dist/assets/image-slots.js';
import '../dist/assets/section-colors.js';
import '../dist/assets/banner-layout.js';
import '../dist/assets/language-switcher.js';
import '../dist/library/footers/footer-contract.js';
import {validateTextEdits} from './text-settings.mjs';
import {validateDesign} from './design.mjs';
import schema from './schema.mjs';
import { effectIds, menuIds } from './studio-options.mjs';
export class HttpError extends Error {
  constructor(message,status=400){super(message);this.status=status;}
}
export const mediaId=value=>typeof value==='string'&&/^\/api\/media\/([a-f0-9-]{36})$/.test(value)?value.slice(11):null;
const diyVariants = {
  'thailand-diy-information': ['default', 'about', 'contact', 'shipping', 'privacy'],
  'thailand-diy-cart-checkout': ['default', 'cart', 'checkout']
};
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const string=(x,max)=>typeof x==='string'&&x.length<=max;
export function validateProject(value){
  let academyCourses;if(value?.academyCourses!==undefined){try{academyCourses=globalThis.M31_ACADEMY_COURSES.validate(value.academyCourses,value);value=globalThis.M31_ACADEMY_COURSES.normalized(value,academyCourses);}catch(error){throw new HttpError(error.message);}}
  if(!plain(value)||!string(value.id,80)||!/^[-a-zA-Z0-9_]{1,80}$/.test(value.id)||!string(value.name,120)||!value.name.trim())throw new HttpError('A valid website name and ID are required.');
  if(value.names!==undefined&&(!plain(value.names)||Object.keys(value.names).some(k=>!['en','th','ko'].includes(k))||Object.values(value.names).some(v=>typeof v!=='string'||v.length>120||/[\x00-\x1f\x7f]/.test(v))))throw new HttpError('Invalid translated website names.');
  if(value.sitePurpose!==undefined&&!['business','blog_media','portfolio','community','shopping','clinic','booking','restaurant','events'].includes(value.sitePurpose))throw new HttpError('Invalid website purpose.');
  if(value.languageDesign!==undefined&&!globalThis.M31_LANGUAGES.valid(value.languageDesign))throw new HttpError('Invalid language design.');
  if(value.language!==undefined&&!['en','th','ko'].includes(value.language))throw new HttpError('Invalid website language.');
  if(value.languages!==undefined&&(!Array.isArray(value.languages)||!value.languages.length||value.languages.length>3||new Set(value.languages).size!==value.languages.length||value.languages.some(l=>!['en','th','ko'].includes(l))||value.language&&!value.languages.includes(value.language)))throw new HttpError('Choose at least one supported website language including its primary language.');
  if(value.themeId!==null&&!schema.themeIds.includes(value.themeId))throw new HttpError('Unknown template.');
  if(!Array.isArray(value.pages)||!value.pages.length||value.pages.length>30)throw new HttpError('Use between 1 and 30 pages.');
  if(value.contactPageId!==undefined&&(typeof value.contactPageId!=='string'||!value.pages.some(p=>p.id===value.contactPageId)))throw new HttpError('Choose an existing contact page.');const seen=new Set(),references=new Set();let branding;try{branding=globalThis.M31_BRANDING.validate(value.branding);for(const key of ['headerLogo','footerLogo','favicon']){const id=mediaId(branding?.[key]);if(id)references.add(id);}}catch(error){throw new HttpError(error.message);}
 let serviceFeatures;if(value.serviceFeatures!==undefined){try{serviceFeatures=validateServiceFeatures(value.serviceFeatures);}catch(e){throw new HttpError(e.message);}}
 const checkedSeo=v=>{try{const result=seo.validate(v);const id=mediaId(result?.image);if(id)references.add(id);return result;}catch(e){throw new HttpError(e.message);}};const siteSeo=checkedSeo(value.seo);let contact;if(value.contact!==undefined){try{contact=globalThis.M31_CONTACT.validate(value.contact);}catch(e){throw new HttpError(e.message);}}
  const validateFooter=v=>{try{const f=globalThis.M31_FOOTER_CONTRACT.validate(v);const id=mediaId(f.logo);if(id)references.add(id);return f;}catch(error){throw new HttpError(error.message);}};
  const footer=value.footer!==undefined?validateFooter(value.footer):undefined;
  const pages=value.pages.map(page=>{
    if(plain(page)&&page.templateKey!==undefined&&!schema.pageKeys.includes(page.templateKey))throw new HttpError('Unknown existing page template.');
    if(!plain(page)||!string(page.id,80)||!/^[-a-zA-Z0-9_]{1,80}$/.test(page.id)||seen.has(page.id)||!string(page.name,80)||!page.name.trim()||!Array.isArray(page.sections)||page.sections.length>100)throw new HttpError('Invalid page.');
    if(page.names!==undefined&&(!plain(page.names)||Object.keys(page.names).some(k=>!['en','th','ko'].includes(k))||Object.values(page.names).some(v=>typeof v!=='string'||v.length>80)))throw new HttpError('Invalid translated page names.');
    if(page.hiddenFromMenu!==undefined&&typeof page.hiddenFromMenu!=='boolean')throw new HttpError('Invalid menu visibility.');
    seen.add(page.id);
    const sections=page.sections.map(item=>{
      if(!plain(item)||!schema.sectionIds.includes(item.sectionId)||!plain(item.settings))throw new HttpError('Invalid section.');
      const s=item.settings;if(s.diyVariant!==undefined&&(!item.sectionId.startsWith('thailand-diy-')||!(diyVariants[item.sectionId] || ['default']).includes(s.diyVariant)))throw new HttpError('Invalid DIY section variant.');if(!globalThis.M31_BANNERS.valid(s.bannerOptions))throw new HttpError('Invalid banner playback settings.');if(s.boardId!==undefined&&(typeof s.boardId!=='string'||!/^[a-f0-9-]{36}$/.test(s.boardId)))throw new HttpError('Invalid board connection.');try{globalThis.M31_MAP.validate(s.map);}catch(error){throw new HttpError(error.message);}if(!globalThis.M31_MENU_SOURCE.validTree(s.menuTree,value.pages.map(p=>p.id)))throw new HttpError('Invalid menu hierarchy.');if(s.menuColors!==undefined&&!globalThis.M31_SECTION_COLORS.valid({section:s.menuColors}))throw new HttpError('Invalid menu colors.');if(!globalThis.M31_CAROUSEL.valid(s.carouselSlides,url=>{const id=mediaId(url);if(id){references.add(id);return true;}return schema.images.includes(url);},value=>{try{validateTextEdits(value);return true;}catch{return false;}}))throw new HttpError('Invalid carousel slides.');if(!globalThis.M31_IMAGE_SLOTS.valid(s.imageEdits,url=>{const id=mediaId(url);if(id){references.add(id);return true;}return schema.images.includes(url);}))throw new HttpError('Invalid image slot.');if(!globalThis.M31_SECTION_COLORS.valid(s.sectionColors))throw new HttpError('Invalid section colors.');if(s.menuColorPattern!==undefined){try{globalThis.M31_FOOTER_CONTRACT.validate({colorPattern:s.menuColorPattern});}catch{throw new HttpError('Invalid menu color pattern.');}}try{globalThis.M31_BANNER_LAYOUT.validate(s);}catch(error){throw new HttpError(error.message);}if(s.hidden!==undefined&&typeof s.hidden!=='boolean')throw new HttpError('Invalid section visibility.');if(s.footer!==undefined)validateFooter(s.footer);if(s.footerLinked!==undefined&&(typeof s.footerLinked!=='boolean'||s.footerLinked&&!footer))throw new HttpError('Invalid shared footer.');if(s.textEdits!==undefined)validateTextEdits(s.textEdits);if(s.showStats!==undefined&&typeof s.showStats!=='boolean')throw new HttpError('Invalid statistics visibility.');
      if(s.title!==undefined&&!string(s.title,180)||s.text!==undefined&&!string(s.text,1000)||s.accent!==undefined&&!/^#[a-f\d]{6}$/i.test(s.accent)||s.effect!==undefined&&!effectIds.includes(s.effect)||s.menuStyle!==undefined&&!menuIds.includes(s.menuStyle)||s.menuId!==undefined&&!schema.menuIds.includes(s.menuId)||s.duration!==undefined&&(!Number.isInteger(s.duration)||s.duration<150||s.duration>12000))throw new HttpError('Invalid section settings.');
      for(const edit of Object.values(s.textEdits||{}))if(edit.linkPage&&!value.pages.some(p=>p.id===edit.linkPage))throw new HttpError('Link page not found.');
      if(s.image!==undefined){const id=mediaId(s.image);if(id)references.add(id);else if(!schema.images.includes(s.image))throw new HttpError('Choose a library image or an uploaded workspace image.');}
      return {sectionId:item.sectionId,settings:Object.fromEntries(['diyVariant','boardId','map','bannerHeight','bannerMobileHeight','bannerFit','bannerPosition','title','text','image','accent','effect','menuStyle','duration','menuId','menuTree','menuColorPattern','menuColors','sectionColors','imageEdits','carouselSlides','bannerOptions','textEdits','showStats','hidden','footer','footerLinked'].filter(k=>s[k]!==undefined).map(k=>[k,s[k]]))};
    });
    if(sections.filter(s=>s.settings.boardId&&!s.settings.hidden).length>20)throw new HttpError('Use up to 20 board sections per page.');const pageSeo=checkedSeo(page.seo),languageStatus=validateLanguageStatus(page.languageStatus);return {id:page.id,...(languageStatus?{languageStatus}:{}),name:page.name.trim(),...(page.hiddenFromMenu!==undefined?{hiddenFromMenu:page.hiddenFromMenu}:{}),...(page.names?{names:{...page.names}}:{}),sections,...(pageSeo?{seo:pageSeo}:{}),...(page.templateKey?{templateKey:page.templateKey}:{})};
  });
  for(const page of pages)for(const section of page.sections)for(const slide of section.settings.carouselSlides||[])if(slide.buttonPage&&!seen.has(slide.buttonPage))throw new HttpError('Slide button page not found.');
  return {project:{...(academyCourses?{academyCourses}:{}),id:value.id,name:value.name.trim(),...(branding?{branding}:{}),...(value.names?{names:Object.fromEntries(Object.entries(value.names).map(([l,n])=>[l,n.trim()]))}:{}),...(value.sitePurpose?{sitePurpose:value.sitePurpose}:{}),themeId:value.themeId,pages,...(serviceFeatures?{serviceFeatures}:{}),...(contact?{contact}:{}),...(value.contactPageId?{contactPageId:value.contactPageId}:{}),...(siteSeo?{seo:siteSeo}:{}),...(value.languageDesign?{languageDesign:value.languageDesign}:{}),...(footer?{footer}:{}),...(value.language?{language:value.language}:{}),...(value.languages?{languages:value.languages}:{}),...(value.tokens!==undefined?{tokens:validateDesign(value.tokens)}:{})},references:[...references]};
}
export async function readBody(request,limit){
  if(Number(request.headers.get('content-length'))>limit)throw new HttpError('Request too large.',413);
  const reader=request.body?.getReader(),chunks=[];let length=0;
  if(reader){try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>limit){await reader.cancel();throw new HttpError('Request too large.',413);}chunks.push(value);}}finally{reader.releaseLock();}}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
export async function readJson(request,limit=1024*1024){
  if(!request.headers.get('content-type')?.startsWith('application/json'))throw new HttpError('JSON required.',415);
  const raw=await readBody(request,limit);try{return JSON.parse(new TextDecoder().decode(raw));}catch{throw new HttpError('Invalid JSON.');}
}
export function detectMime(b){
  if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png';
  if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
  const text=new TextDecoder('ascii');if(b.length>=12&&text.decode(b.slice(0,4))==='RIFF'&&text.decode(b.slice(8,12))==='WEBP')return 'image/webp';
  if(b.length>=5&&text.decode(b.slice(0,5))==='%PDF-')return 'application/pdf';
  throw new HttpError('Use PNG, JPEG, WebP or PDF. SVG and HTML uploads are not accepted.',415);
}
