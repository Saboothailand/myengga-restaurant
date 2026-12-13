import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {kitchenLanguages,kitchenMessages,kitchenText,kitchenError,isKitchenSessionLoss} from './dist/kitchen-ui.mjs';
import {translateAdminText} from './dist/admin-translations.mjs';
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.hidden=false;this.checked=false;this.attributes={};this.textContent='';this.className='';this.isConnected=true;}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 setAttribute(k,v){this.attributes[k]=v}
 querySelector(){return new Element('button')}
}
async function runKitchen({remembered=false,language='ko',loseAfterSession=false}={}){
 const elements=new Map();const $=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)};$('alert').hidden=true;$('workspace').hidden=true;
 const storage=new Map([['mg-recipe-lang',language],...(remembered?[['myengga-kitchen-session-seen','true']]:[])]),requests=[];
 const source=(await readFile('dist/kitchen.mjs','utf8')).replace(/^import .*?;\n/gm,'');
 const context={kitchenLanguages,kitchenMessages,kitchenText,kitchenError,isKitchenSessionLoss,document:{getElementById:$,createElement:tag=>new Element(tag),querySelectorAll:()=>[],documentElement:{},title:''},navigator:{language:'ko'},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},crypto:{randomUUID:()=> 'eab130fb-095b-4bfe-b31f-00cd1905ea22'},AbortController,setTimeout:()=>1,clearTimeout(){},setInterval(){},console,fetch:async(path,options)=>{requests.push([path,options.method]);if(loseAfterSession&&path.endsWith('/session'))return {ok:true,status:200,json:async()=>({employee:{name:'Fixture cook'}})};return {ok:false,status:401,json:async()=>({error:'주방 로그인이 만료되었습니다. 자동 인쇄를 멈춥니다.'})}}};
 await vm.runInNewContext('(async()=>{'+source+'})()',context);return {elements,storage,requests};
}
test('first unauthenticated kitchen visit shows login without a session-expired alert',async()=>{const result=await runKitchen();assert.equal(result.elements.get('login').hidden,false);assert.equal(result.elements.get('workspace').hidden,true);assert.equal(result.elements.get('alert').hidden,true);assert.deepEqual(result.requests,[['/api/kitchen/session','GET']])});
test('actual remembered or active kitchen session loss stops workspace and shows translated expiry',async()=>{for(const language of ['ko','th','en','my'])for(const mode of ['remembered','active']){const r=await runKitchen({language,remembered:mode==='remembered',loseAfterSession:mode==='active'});assert.equal(r.elements.get('workspace').hidden,true);assert.equal(r.elements.get('alert').hidden,false);assert.equal(r.elements.get('alert').textContent,kitchenText('sessionExpired',language));assert.equal(r.storage.has('myengga-kitchen-session-seen'),false);assert.ok(r.requests.every(([,method])=>method==='GET'));}});
test('login failure is not session expiry and kitchen UI/error messages cover four languages',()=>{assert.equal(isKitchenSessionLoss({path:'login',status:401,authenticated:false,remembered:true}),false);for(const entry of Object.values(kitchenMessages))for(const [lang]of kitchenLanguages)assert.ok(entry[lang]?.trim());for(const lang of ['th','en','my'])assert.ok(!/[가-힣]/.test(kitchenError('주방 아이디·비밀번호를 확인하세요.',lang)));assert.equal(kitchenError('unrecognized transport error','en'),kitchenText('requestFailed','en'))});
test('administrator loading, staff guidance and employee photo labels have selected-language copy',()=>{for(const key of ['불러오는 중…','먼저 직원을 등록하세요.','직원 등록 화면으로 이동','Upload photo · JPG, PNG or WebP · 2 MB max'])for(const lang of ['ko','th','en'])assert.ok(translateAdminText(key,lang));assert.equal(translateAdminText('Upload photo · JPG, PNG or WebP · 2 MB max','ko'),'사진 업로드 · JPG, PNG, WebP · 최대 2MB');assert.equal(translateAdminText('직원 등록 화면으로 이동','en'),'Go to employee registration')});
test('administrator loading survives old requests and clears only when the current pane finishes',async()=>{
 const source=await readFile('dist/admin.js','utf8'),start=source.indexOf('let renderGeneration=0;'),end=source.indexOf('async function load()',start),nodes=new Map();
 const $=key=>{if(!nodes.has(key))nodes.set(key,new Element());return nodes.get(key)};
 const gates={},pending=key=>new Promise(resolve=>gates[key]=resolve),tableGate=pending('tables'),bookingGate=pending('bookings');
 const context={tab:'tables',names:{tables:'Tables',bookings:'Bookings'},edit:new Element(),status:new Element(),$,document:{querySelector:()=>new Element(),querySelectorAll:()=>[]}};
 for(const name of ['todayDashboard','promotions','manuals','tableService','pages','hero','menu','magazine','settings','stats','orders','employees','payroll','devices','sales','backups','attendance'])context[name]=()=>{};
 context.tables=()=>tableGate;context.bookings=()=>bookingGate;
 vm.createContext(context);vm.runInContext(source.slice(start,end),context);context.render();assert.equal($('#admin-loading').hidden,false);await new Promise(setImmediate);context.tab='bookings';context.render();await new Promise(setImmediate);gates.tables();await new Promise(setImmediate);assert.equal($('#admin-loading').hidden,false);gates.bookings();await new Promise(setImmediate);assert.equal($('#admin-loading').hidden,true);
});
test('empty QR employee list gives a registration link without changing session actions or writing data',async()=>{
 const {mountGuestTables}=await import('./dist/table-service.mjs');const oldDocument=globalThis.document,oldNode=globalThis.Node;
 globalThis.Node=Element;globalThis.document={querySelectorAll:()=>[],createElement:tag=>new Element(tag),createTextNode:text=>{const n=new Element('text');n.textContent=text;return n}};
 const nodes=root=>[root,...root.children.flatMap(n=>n instanceof Element?nodes(n):[])];
 try{for(const employees of [[],[{code:'0001',name:'Fixture cook'}]]){const host=new Element(),status=new Element(),calls=[];await mountGuestTables({host,status,api:async(path,options)=>{calls.push([path,options]);return {tables:[{id:'fixture',floor:1,number:'1',session:null}],serviceEmployees:employees}}});const tree=nodes(host);assert.equal(tree.some(n=>n.textContent==='먼저 직원을 등록하세요.'),!employees.length);if(!employees.length)assert.ok(tree.some(n=>n.tagName==='a'&&n.href==='/admin?section=employees'));assert.equal(calls.length,1);assert.equal(calls[0][1],undefined);assert.equal(status.textContent,'');assert.ok(tree.some(n=>n.textContent==='Open QR session'&&!n.disabled));}}
 finally{globalThis.document=oldDocument;globalThis.Node=oldNode}
});
