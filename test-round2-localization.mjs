import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {localizedPage} from './server/seo.mjs';
import {copyrightCopy} from './dist/public-labels.mjs';
import {translateAdminText} from './dist/admin-translations.mjs';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const env={APP_ORIGIN:'https://myeong-ga.com',DB:{prepare:()=>({bind:()=>({first:async()=>null})})},ASSETS:{fetch:async req=>{let p=new URL(req.url).pathname.slice(1);if(!p.includes('.'))p+='.html';return new Response(await read('./dist/'+p))}}};
const page=async path=>(await localizedPage(new Request(env.APP_ORIGIN+path),env)).text();
const noCode=html=>html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
test('Thai and English home and reservation markup are translated except fixed native language names',async()=>{
 for(const lang of ['th','en']){const html=noCode(await page('/'+lang));const picker=html.match(/<select[^>]*id="language-select"[^>]*>[\s\S]*?<\/select>/)[0];assert.deepEqual([...picker.matchAll(/<option[^>]*>(.*?)<\/option>/g)].map(m=>m[1]),['한국어','ไทย','English']);assert.ok(!/[가-힣]/.test(html.replace(picker,'').replace(/<[^>]+>/g,'')),lang+' text outside native language picker');for(const [,attr,value]of html.matchAll(/\b(alt|aria-label|placeholder|title)="([^"]*)"/g))assert.ok(!/[가-힣]/.test(value),lang+' '+attr+' '+value);const control=html.match(/id="booking-hour"[^>]*>/)[0];assert.ok(control.includes(lang==='en'?'Hour':'ชั่วโมง'));assert.match(html,/id="reserve-dialog"/)}
 const ko=await page('/ko');for(const key of ['3층 다목적 룸','명가 2층 룸 실제 사진','명가 3층 다목적 룸 사진 4'])assert.ok(ko.includes(key));
});
test('client and server share translations for dynamically inserted room controls',async()=>{
 const dict=JSON.parse(await read('./dist/locales.json')),js=await read('./dist/i18n.js');const embedded=JSON.parse(js.match(/const messages=(.*);\nlet language=/)[1]);assert.deepEqual(embedded,dict);
 for(const key of ['3층 다목적 룸','룸 사진 4장 보기','가족 식사부터 회식과 단체 모임까지. 공간을 연결해 다양하게 이용하는 3층 룸.','시','분','명가 · Myeong Ga']){assert.equal(dict[key].ko,key);for(const lang of ['th','en'])assert.ok(dict[key][lang]&&!/[가-힣]/.test(dict[key][lang]),key+' '+lang)}
});
test('footer year is computed per access and branded privacy title is Korean',async()=>{
 assert.equal(copyrightCopy(2031).en,'© 2031 Myeongga. All rights reserved.');
 for(const lang of ['ko','th','en']){const html=await page('/'+lang);assert.ok(html.includes(copyrightCopy()[lang]));assert.ok(!html.includes('copyright@myeongga'));}
 assert.match(await page('/ko/privacy'),/<title>개인정보 및 쿠키 정책 · 명가<\/title>/);
});
test('public black preference and shared admin white preference remain independent',async()=>{
 const script=await read('./dist/theme.js'),storage=new Map([['myengga-color-theme','white']]);
 function run(path,data){const events={};vm.runInNewContext(script,{location:{pathname:path},document:{documentElement:{dataset:data},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener:(name,fn)=>events[name]=fn});return events;}
 const admin={themeKey:'myengga-admin-color-theme',defaultTheme:'white'},publicData={themeKey:'myengga-public-color-theme',defaultTheme:'black'};run('/admin',admin);const pub=run('/th',publicData);assert.equal(admin.theme,'white');assert.equal(publicData.theme,'black');pub.storage({key:'myengga-admin-color-theme',newValue:'white'});assert.equal(publicData.theme,'black');storage.set('myengga-admin-color-theme','black');const recipe={themeKey:'myengga-admin-color-theme',defaultTheme:'white'};run('/admin/recipes',recipe);assert.equal(recipe.theme,'black');assert.equal(publicData.theme,'black');assert.equal(storage.get('myengga-color-theme'),'white');
});
test('both admin sidebar source documents use identical Korean labels with three-language translations',async()=>{
 for(const name of ['admin','recipes-admin']){const html=await read('./dist/'+name+'.html');assert.ok(html.includes('<span>테이블 QR 세션</span>'));assert.ok(html.includes('<span>주방 주문</span>'));assert.ok(!html.includes('<span>Kitchen orders</span>'));assert.match(html,/myengga-admin-color-theme/)}
 assert.equal(translateAdminText('주방 주문','en'),'Kitchen orders');assert.equal(translateAdminText('테이블 QR 세션','th'),'เซสชัน QR โต๊ะ');
});
