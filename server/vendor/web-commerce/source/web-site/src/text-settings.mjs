import '../dist/assets/site-effects.js';
import {HttpError} from './validation.mjs';
export function validateTextEdits(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>150)throw new HttpError('Invalid text elements.');
 const out={};
 for(const [key,v] of Object.entries(value)){
  if(!/^t\d{1,3}$/.test(key)||!v||typeof v!=='object'||Array.isArray(v))throw new HttpError('Invalid text element.');
  const allowed=['content','size','mobileSize','color','weight','align','hidden','lineHeight','letterSpacing','linkPage','linkUrl','effect','effectDuration'];
  if(Object.keys(v).some(k=>!allowed.includes(k)))throw new HttpError('Unknown text setting.');
  const copy={};
  if(v.content!==undefined){if(!v.content||typeof v.content!=='object'||Array.isArray(v.content)||Object.keys(v.content).some(k=>!['en','th','ko'].includes(k)))throw new HttpError('Use English, Thai or Korean.');copy.content={};for(const [lang,text] of Object.entries(v.content)){if(typeof text!=='string'||text.length>2000)throw new HttpError('Text must be under 2,000 characters.');copy.content[lang]=text;}}
  for(const k of ['size','mobileSize'])if(v[k]!==undefined){if(!Number.isInteger(v[k])||v[k]<10||v[k]>120)throw new HttpError('Text size must be 10–120 px.');copy[k]=v[k];}
  if(v.color!==undefined){if(!/^#[a-f\d]{6}$/i.test(v.color))throw new HttpError('Invalid text color.');copy.color=v.color;}
  if(v.weight!==undefined){if(![400,500,600,700].includes(v.weight))throw new HttpError('Invalid font weight.');copy.weight=v.weight;}
  if(v.align!==undefined){if(!['left','center','right'].includes(v.align))throw new HttpError('Invalid text alignment.');copy.align=v.align;}
  if(v.hidden!==undefined){if(typeof v.hidden!=='boolean')throw new HttpError('Invalid text visibility.');copy.hidden=v.hidden;}
  if(v.lineHeight!==undefined){if(typeof v.lineHeight!=='number'||v.lineHeight<1||v.lineHeight>2)throw new HttpError('Invalid line height.');copy.lineHeight=v.lineHeight;}
  if(v.letterSpacing!==undefined){if(typeof v.letterSpacing!=='number'||v.letterSpacing< -2||v.letterSpacing>8)throw new HttpError('Invalid letter spacing.');copy.letterSpacing=v.letterSpacing;}
  if(v.linkPage!==undefined){if(typeof v.linkPage!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(v.linkPage))throw new HttpError('Invalid link page.');copy.linkPage=v.linkPage;}
  if(v.linkUrl!==undefined){if(typeof v.linkUrl!=='string'||v.linkUrl.length>2000||/[\\\s<>"']/u.test(v.linkUrl)||!(/^(https:\/\/|mailto:|tel:)/i.test(v.linkUrl)||/^\/(?!\/)/.test(v.linkUrl)||/^#[a-zA-Z0-9_-]+$/.test(v.linkUrl)))throw new HttpError('Use a safe HTTPS, email, phone or internal link.');copy.linkUrl=v.linkUrl;}
  if(v.effect!==undefined){if(!globalThis.M31_SITE_EFFECTS.validElement(v.effect,'text'))throw new HttpError('Invalid element effect.');copy.effect=v.effect;}
  if(v.effectDuration!==undefined){if(!Number.isInteger(v.effectDuration)||v.effectDuration<150||v.effectDuration>12000)throw new HttpError('Invalid element effect duration.');copy.effectDuration=v.effectDuration;}
  if(v.linkPage&&v.linkUrl)throw new HttpError('Choose a page or a URL.');
  out[key]=copy;
 }
 return out;
}
