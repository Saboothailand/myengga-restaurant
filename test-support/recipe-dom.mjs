import {ingredientCategories} from '../dist/ingredient-categories.mjs';
// Isolated application DOM for exercising real editor handlers against SQLite.
// This is not a browser layout/native-camera/print-driver test.
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import worker from '../server/worker.mjs';
class Element {
 constructor(tag,owner){this.tagName=tag;this.ownerDocument=owner;this.children=[];this.attrs={};this.dataset={};this.style={};this.className='';this.value='';this._text='';this.listeners={};this.classList={add:(...xs)=>{this.className+=' '+xs.join(' ')}};}
 set textContent(v){this._text=String(v);this.children=[]}get textContent(){return this._text+this.children.map(x=>typeof x==='string'?x:x.textContent).join(' ')}
 append(...nodes){for(const n of nodes){if(typeof n!=='string')n.parentElement=this;this.children.push(n)}}
 replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes)}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 matches(sel){if(sel.startsWith('.')){const [cls,attr]=sel.slice(1).split('[');return this.className.split(' ').includes(cls)&&(!attr||this[attr.slice(0,-1)]||this.attrs[attr.slice(0,-1)]!==undefined)}if(sel.startsWith('#'))return this.id===sel.slice(1);const m=sel.match(/^([\w-]+)?(?:\[([\w-]+)(?:=["']?([^\]"']+)["']?)?\])?$/);return !!m&&(!m[1]||this.tagName===m[1])&&(!m[2]||(m[3]===undefined?this[m[2]]!==undefined||this.attrs[m[2]]!==undefined:String(this[m[2]]??this.attrs[m[2]])===m[3]));}
 querySelectorAll(sel){return this.children.filter(n=>n instanceof Element).flatMap(n=>[...(n.matches(sel)?[n]:[]),...n.querySelectorAll(sel)])}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
 get options(){return this.children}get isConnected(){return !!this.parentElement}
 focus(){this.ownerDocument.activeElement=this}scrollIntoView(){}setSelectionRange(){}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn)}
 dispatchEvent(e){e.target??=this;for(const f of this.listeners[e.type]||[])f(e)}
 remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this)}
 showModal(){this.open=true}close(){this.open=false;this.dispatchEvent({type:'close'})}
}
export async function editorDOM(env,{pathname='/admin/recipes',search='',fetchHook,mode='editor'}={}){
 const document={activeElement:null,createElement(tag){return new Element(tag,this)},fonts:{ready:Promise.resolve()}};
 document.body=new Element('body',document);document.documentElement=new Element('html',document);
 for(const id of ['rc-root','rc-status','rc-logout','root','status','logout','title','langs']){const el=document.createElement(id.includes('logout')?'button':'div');el.id=id;document.body.append(el)}
 document.querySelector=s=>document.body.querySelector(s);document.querySelectorAll=s=>document.body.querySelectorAll(s);
 const listeners={},notices=[],confirms=[],requests=[];let printCount=0,choice=true,gate=null;
 const window={MGAdmin:{notify:(m,error)=>notices.push({message:m,error}),confirm:async(m,o)=>{confirms.push({message:m,options:o});if(gate)await gate;return choice}},addEventListener:(name,fn)=>{(listeners[name]??=[]).push(fn)},print:()=>printCount++};
 const location={pathname,search,hash:'',replace(v){this.replaced=v}};
 const sandbox={ingredientCategories,document,window,location,navigator:{language:'ko'},localStorage:{getItem:()=>null,setItem(){}},URLSearchParams,structuredClone,console,scrollTo(){},confirm:()=>choice,fetch:async(path,options={})=>{
  requests.push({path,options});if(fetchHook){const result=await fetchHook(path,options);if(result)return result}
  return worker.fetch(new Request('http://localhost'+path,{...options,headers:{Origin:'http://localhost',...options.headers}}),{...env,LOCAL_ADMIN:'true'},{waitUntil:p=>p.catch(()=>{})});
 }};
 const context=vm.createContext(sandbox);
 async function module(file,vars){const source=(await readFile('dist/'+file,'utf8')).replace(/^import .*;\n/gm,'').replace(/export /g,'');return vm.runInContext('(()=>{'+source+';return {'+vars.join(',')+'}})()',context)}
 Object.assign(sandbox,await module('recipe-languages.mjs',['missingCounts','translatableFields','translated','recipeLabel']));
 Object.assign(sandbox,await module('operations-i18n.mjs',['ot']));
 Object.assign(sandbox,await module('import-schema.mjs',['importSchemas','parseCSV']));
 Object.assign(sandbox,await module('admin-export.mjs',['downloadCSV']));
 Object.assign(sandbox,await module('csv-import.mjs',['importButton','openImport']));
 Object.assign(sandbox,await module('recipe-costing.mjs',['recipeCostSummary']));
 Object.assign(sandbox,await module('recipe-reading.mjs',['recipeReading','recipeDate','TASTE','recipeText','tastingView','timingText','partLabel']));
 Object.assign(sandbox,await module('recipe-book-layout.mjs',['recipeBook']));
 Object.assign(sandbox,await module('recipe-book-assets.mjs',['loadBookAssets','bookMeasure']));
 Object.assign(sandbox,await module('recipe-print.mjs',['recipePrintButton','renderBookPages']));
 const source=(await readFile(mode==='kitchen'?'dist/recipes.mjs':'dist/recipes-admin.mjs','utf8')).replace(/^import .*;\n/gm,'').replace(/\n(?:render\(\);)?load\(\);\s*$/,'');vm.runInContext(source,context);
 const run=code=>vm.runInContext(code,context);await run('load()');
 return {async waitFor(code){const until=Date.now()+3000;while(!run(code)){if(Date.now()>until)throw new Error('UI condition timed out: '+code);await new Promise(resolve=>setTimeout(resolve,5))}},run,document,window,location,notices,confirms,requests,listeners,get printCount(){return printCount},root:document.querySelector(mode==='kitchen'?'#root':'#rc-root'),setChoice(v){choice=v},setGate(v){gate=v},buttons(text,parent=document.body){return parent.querySelectorAll('button').filter(b=>(b.textContent===text||b.attrs['data-recipe-language']&&b.textContent.startsWith(text+' · ')))},click(text,parent=document.body){const bs=this.buttons(text,parent);if(bs.length!==1)throw new Error(`Expected 1 '${text}', found ${bs.length}`);return bs[0].onclick()},input(el,value){el.value=String(value);return el.oninput?.()},select(el,value){el.value=String(value);return el.onchange?.()},field(label,parent=document.body){const found=parent.querySelectorAll('label').find(l=>l.children[0]===label);if(!found)throw new Error('Missing label '+label);return found.children.find(n=>typeof n!=='string')},async reload(){await run('editing=null;load()')}};
}
