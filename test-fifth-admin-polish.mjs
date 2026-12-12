import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {ew} from './dist/eighth-words.mjs';
import {readFile} from 'node:fs/promises';
import {translateAdminText} from './dist/admin-translations.mjs';
class Element {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.attributes={};this.dataset={};this.value='';this.classList={add(){}};this.listeners={};}
 after(...nodes){this.following=nodes}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 setAttribute(k,v){this.attributes[k]=String(v)}
 getAttribute(k){return this.attributes[k]}
 addEventListener(k,f){this.listeners[k]=f}
 showModal(){}
 close(){this.closed=true}
 querySelectorAll(){return []}
}
const tree=n=>[n,...n.children.flatMap(x=>x instanceof Element?tree(x):[])];
test('attendance clears restored credentials on load, pageshow and visible return; preserves API payload',async()=>{
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)};
 get('attendance-badge-id').value='saved-admin';get('attendance-punch-secret').value='saved-secret';
 const events={},docEvents={},requests=[];
 const document={getElementById:get,createElement:t=>new Element(t),documentElement:{},visibilityState:'visible',addEventListener:(k,f)=>docEvents[k]=f};
 await vm.runInNewContext((await readFile('dist/attendance-self.mjs','utf8')).replace(/^import .*;\n/,''),{ew,document,window:{addEventListener:(k,f)=>events[k]=f},localStorage:{getItem:()=>null,setItem(){}},setTimeout(){},fetch:async(path,options)=>{requests.push([path,JSON.parse(options.body)]);return {ok:false,json:async()=>({error:'credentials'})}}});
 const badge=get('attendance-badge-id'),secret=get('attendance-punch-secret');
 assert.equal(badge.value,'');assert.equal(secret.value,'');
 for(const restore of [()=>events.pageshow(),()=>docEvents.visibilitychange()]){badge.value='restored';secret.value='restored';restore();assert.equal(badge.value,'');assert.equal(secret.value,'')}
 badge.value='0007';secret.value='fixture';document.visibilityState='hidden';docEvents.visibilitychange();assert.equal(badge.value,'0007');
 await get('form').onsubmit({preventDefault(){},submitter:{value:'in'}});
 assert.deepEqual(requests,[['/api/attendance/punch',{code:'0007',password:'fixture',action:'in'}]]);assert.equal(secret.value,'');
 const html=await readFile('dist/attendance.html','utf8');assert.match(html,/inputmode="numeric"/);assert.match(html,/autocomplete="new-password"/);assert.doesNotMatch(html,/id="(?:code|username|password)"/);
});
test('delivery filters and bulk toggles preserve prices, sold-out flags, other channels and null VAT',async()=>{
 const previous=globalThis.document;const body=new Element('body');globalThis.document={body,createElement:t=>new Element(t),createTextNode:text=>Object.assign(new Element('text'),{textContent:text})};
 try{
 const {settings}=await import('./dist/delivery-admin.mjs');
 const config={revision:4,channels:[{id:'grab',name:'GrabFood',enabled:false,color:'#009900',gpRate:null,feeVat:null,priceMode:'separate',menu:{a:{enabled:true,soldOut:true,priceMinor:12500},b:{enabled:true,soldOut:false,priceMinor:null}}},{id:'lineman',name:'LINE MAN',enabled:false,color:'#000000',gpRate:null,feeVat:null,priceMode:'store',menu:{}}],catalog:{categories:[{id:'meat',name:{ko:'고기'},items:[{name:{ko:'갈비'},variants:[{id:'a',label:'',priceMinor:10000}]}]},{id:'rice',name:{ko:'밥'},items:[{name:{ko:'김밥'},variants:[{id:'b',label:'',priceMinor:5000}]}]}]}};
 const before=structuredClone(config),writes=[];settings({run:f=>f,post:async(...args)=>writes.push(args)},config,async()=>{});
 let all=()=>tree(body),rows=()=>all().filter(n=>n.attributes['data-delivery-variant']);
 assert.equal(rows().length,2);assert.equal(writes.length,0);
 let a=rows()[0].children[0].children[0];a.checked=true;a.onchange();
 all().find(n=>n.attributes['data-delivery-category']==='rice').onclick();assert.equal(rows().length,1);assert.equal(rows()[0].attributes['data-delivery-variant'],'b');
 all().find(n=>n.textContent==='선택한 메뉴 판매 안 함').onclick();
 const search=all().find(n=>n.tagName==='input'&&n.type==='search');search.value='갈비';search.oninput();assert.equal(rows().length,0);
 all().find(n=>n.attributes['data-delivery-category']==='').onclick();assert.equal(rows().length,1);
 await all().find(n=>n.textContent==='채널 설정 저장').onclick();
 assert.equal(writes.length,1);assert.equal(writes[0][0],'/api/pos/delivery-config');
 const saved=writes[0][1];assert.equal(saved.revision,4);assert.deepEqual(saved.channels[0].menu.a,{enabled:false,soldOut:true,priceMinor:12500});assert.deepEqual(saved.channels[0].menu.b,before.channels[0].menu.b);assert.equal(saved.channels[0].feeVat,null);assert.deepEqual(saved.channels[1],before.channels[1]);assert.deepEqual(config,before);
 }finally{globalThis.document=previous}
});
test('unset and Myanmar employee labels cover administrator languages without changing my code',async()=>{
 for(const [lang,unset,myanmar] of [['ko','미확인','미얀마어'],['en','Not set','Myanmar'],['th','ยังไม่ระบุ','เมียนมา']]){assert.equal(translateAdminText('미확인',lang),unset);assert.equal(translateAdminText('미얀마어',lang),myanmar)}
 assert.match(await readFile('dist/hr-admin.mjs','utf8'),/\['my','미얀마어'\]/);
});
