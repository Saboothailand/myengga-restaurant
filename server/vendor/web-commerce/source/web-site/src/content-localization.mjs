import {HttpError} from './validation.mjs';
import {hasLocalizedCopy} from './localized-paths.mjs';
export const contentLocales=['ko','en','th'];
export function validateLanguageStatus(value){if(value===undefined)return undefined;if(!value||typeof value!=='object'||Array.isArray(value)||Object.entries(value).some(([l,s])=>!contentLocales.includes(l)||!['draft','published'].includes(s)))throw new HttpError('Invalid language publication status.');return {...value};}
export function publishedLanguage(status,lang){return !status||status[lang]==='published';}
export function validatePublishedCopies(status,title,body){if(status)for(const lang of contentLocales)if(status[lang]==='published'&&!hasLocalizedCopy(title,body,lang))throw new HttpError('Enter a title and content before publishing this language.');}
