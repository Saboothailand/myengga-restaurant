// Shared by the Worker and the browser.
export const translateLanguages=[
 {code:'ko',name:'Korean',label:'한국어'},{code:'th',name:'Thai',label:'ไทย'},{code:'en',name:'English',label:'English'},{code:'my',name:'Burmese',label:'မြန်မာ'},
 {code:'ja',name:'Japanese',label:'日本語'},{code:'zh',name:'Chinese (Simplified)',label:'中文'},{code:'km',name:'Khmer',label:'ខ្មែរ'},
];
const find=code=>translateLanguages.find(l=>l.code===code);
export const languageName=code=>find(code)?.name||'';
export const languageLabel=code=>find(code)?.label||'Auto';
// A pair works in both directions, so ko-th and th-ko are the same pair.
export const pairCode=(a,b)=>[a,b].sort().join('-');
export const pairLanguages=pair=>{const parts=typeof pair==='string'?pair.split('-'):[];return parts.length===2?parts:['','']};
export const pairLabel=pair=>pairLanguages(pair).map(languageLabel).join(' ↔ ');
// Which way a translation went, read from the scripts used. Only the label and print depend on it.
export function direction(text,output,a,b){
 for(const [from,to] of [[a,b],[b,a]])if(detectLanguage(text)===from||detectLanguage(output)===to)return {source:from,target:to};
 return {source:a,target:b};
}
// Script check only. Text without a known script stays 'auto' instead of being guessed.
export function detectLanguage(text){
 if(/[가-힣]/.test(text))return 'ko';
 if(/[\u0e00-\u0e7f]/.test(text))return 'th';
 if(/[\u1000-\u109f]/.test(text))return 'my';
 if(/[\u1780-\u17ff]/.test(text))return 'km';
 if(/[\u3040-\u30ff]/.test(text))return 'ja';
 if(/[\u4e00-\u9fff]/.test(text))return 'zh';
 return 'auto';
}
