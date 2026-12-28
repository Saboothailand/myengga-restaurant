import {translateAdminText} from './admin-translations.mjs?v=20261228-manual-confirmation';

const languages=['ko','th','en'];
const titleSource=document.title;
const storageKey='myengga-admin-language';
const picker=document.querySelector('#admin-language');
const sources=new WeakMap();
const attributes=['aria-label','aria-description','placeholder','title','alt','data-label'];
const fieldSelector=attributes.map(attribute=>'['+attribute+']').join(',');
const excluded='script,style,textarea,.admin-navigation small,[data-admin-data],[data-admin-language-options] option';
let language='ko';
try{
 const saved=localStorage.getItem(storageKey);
 if(languages.includes(saved))language=saved;
}catch{}

const t=source=>translateAdminText(source,language);

function sourceText(node,key='text'){
 if(!node)return null;
 const saved=sources.get(node)?.[key];
 return saved?.source??(key==='text'?node.nodeValue:node.getAttribute(key));
}

function update(node,key,current,set){
 if(current===null)return;
 let bindings=sources.get(node);
 if(!bindings){
  bindings=Object.create(null);
  sources.set(node,bindings);
 }
 const previous=bindings[key];
 const source=previous?.shown===current?previous.source:current;
 const shown=t(source);
 bindings[key]={source,shown};
 if(shown!==current)set(shown);
}

function localizeText(node){
 if(!node.parentElement||node.parentElement.closest(excluded))return;
 update(node,'text',node.nodeValue,copy=>{node.nodeValue=copy});
}

function localizeElement(node){
 if(node.closest(excluded))return;
 for(const attribute of attributes){
  if(node.hasAttribute(attribute))update(node,attribute,node.getAttribute(attribute),copy=>node.setAttribute(attribute,copy));
 }
}

const localizedData='[data-admin-content]';
function localizeContent(node){
 const copy=node.getAttribute('data-admin-'+language)||node.getAttribute('data-admin-ko')||node.getAttribute('data-admin-en')||node.getAttribute('data-admin-th')||'';
 if(node.textContent!==copy)node.textContent=copy;
}

function localizeTree(root){
 if(root.nodeType===Node.TEXT_NODE){
  localizeText(root);
  return;
 }
 if(root.nodeType!==Node.ELEMENT_NODE)return;
 if(root.matches(localizedData))localizeContent(root);
 if(root.closest(excluded))return;
 root.querySelectorAll(localizedData).forEach(localizeContent);
 localizeElement(root);
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let child;
 while((child=walker.nextNode()))localizeText(child);
 root.querySelectorAll(fieldSelector).forEach(localizeElement);
}

function apply(){
 document.documentElement.lang=language;
 document.title=t(titleSource);
 picker.value=language;
 localizeTree(document.body);
}

window.MGAdminLanguage={t,sourceText,get language(){return language}};
picker.addEventListener('change',()=>{
 if(!languages.includes(picker.value))return;
 language=picker.value;
 try{localStorage.setItem(storageKey,language)}catch{}
 apply();
 document.dispatchEvent(new Event('adminlanguagechange'));
});
new MutationObserver(records=>{
 for(const record of records){
  if(record.type==='characterData')localizeText(record.target);
  else if(record.type==='attributes')localizeElement(record.target);
  else record.addedNodes.forEach(localizeTree);
 }
}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
apply();
