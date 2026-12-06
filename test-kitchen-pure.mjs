import {preparePrintFrameHtml} from './dist/print-80mm.mjs';
import {kitchenRouteAllowed} from './server/kitchen-permissions.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {escapeHtml,buildKitchenTicketHtml,printFonts,formatTicketTime} from './dist/kitchen-ticket.mjs';
import {kitchenDelta,applyBrowserPrintAction} from './dist/kitchen-print-state.mjs';
import {labels4,priceVariants,migrateMenuTranslations} from './dist/menu-i18n.mjs';
import {previewTranslationImport} from './dist/menu-translation-import.mjs';
const names={ko:'김치찌개',th:'ต้มกิมจิ',en:'Kimchi Stew',my:'ကင်မ်ချီဟင်းရည်'};
const jobId='11111111-1111-4111-8111-111111111111',clientId='22222222-2222-4222-8222-222222222222';
const at='2026-12-06T12:00:00Z';
const options={jobId,clientId,owner:'kitchen-account',at};
const ticket={id:'ticket',status:'queued',kind:'Order',number:'MG-001',table:{floor:2,number:'A'},lines:[{id:'line',quantity:2,name:names,variantNames:{ko:'소',th:'เล็ก',en:'Small',my:'အသေး'},requestOptions:[{id:'less-spicy',ko:'덜 맵게',th:'เผ็ดน้อย',en:'Less spicy',my:'အစပ်လျှော့ပါ'}],note:' <>&\n메모 그대로 '} ]};
const html=()=>buildKitchenTicketHtml(ticket,{printedAt:at});
test('HTML escapes ampersands and angle brackets before line breaks',()=>assert.equal(escapeHtml('<&>\r\n<script>'), '&lt;&amp;&gt;<br>&lt;script&gt;'));
test('null text produces an empty string',()=>assert.equal(escapeHtml(null),''));
test('renders names, variants and requests in all four languages with fixed font assignments',()=>{
 const h=html();for(const l of Object.keys(names)){assert.ok(h.includes('lang="'+l+'"'));assert.ok(h.includes(names[l]));}
 for(const text of ['Small','Less spicy','အသေး','အစပ်လျှော့ပါ'])assert.ok(h.includes(text));
 assert.ok(h.includes(' &lt;&gt;&amp;<br>메모 그대로 '));
 for(const [,family]of printFonts)assert.ok(h.includes("font-family:'"+family+"'"));
});
test('80mm box, 3mm padding, black text and large quantity are explicit',()=>{
 const h=html();assert.match(h,/@page \{ margin: 0; size: 80mm auto;/);assert.match(h,/padding:3mm 3mm 4mm 3mm/);assert.match(h,/font-size:26pt/);assert.doesNotMatch(h,/#(?:555|999|777|444)|@import/);
});
test('legacy blank language and absent note create no empty language rows',()=>{
 const h=buildKitchenTicketHtml({number:'old',lines:[{quantity:1,name:{ko:'밥',th:'',my:''},variant:''}]});assert.match(h,/lang="ko" class="menu-name"/);assert.doesNotMatch(h,/lang="my" class="menu-name"|class="note"/);
});
test('correction/cancellation and reprints are conspicuous',()=>{
 for(const kind of ['Correction','Cancellation']){const h=buildKitchenTicketHtml({...ticket,kind},{reprintCount:2});assert.match(h,/kind urgent/);assert.match(h,/재인쇄 2회차/);}
});
test('renderer is deterministic, does not mutate input and defaults to no auto print script',()=>{
 const before=structuredClone(ticket);assert.equal(html(),html());assert.deepEqual(ticket,before);assert.doesNotMatch(html(),/<script/);assert.match(buildKitchenTicketHtml(ticket,{autoPrint:true}),/kitchen-autoprint.mjs/);
});
test('Bangkok time is explicit and legacy formatted time is retained',()=>{
 assert.match(formatTicketTime(at),/19:00:00/);assert.equal(formatTicketTime('legacy time'),'legacy time');
});
test('font manifest has exactly eight local normal woff2 files and four OFL copies',()=>{
 const base=new URL('./dist/fonts/print/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('sources.json',base)));assert.equal(manifest.length,8);
 for(const f of manifest)assert.equal(readFileSync(new URL(f.file,base)).subarray(0,4).toString(),'wOF2');
 for(const p of ['noto-sans-kr','noto-sans-thai','noto-sans','noto-sans-myanmar'])assert.match(readFileSync(new URL(p+'-OFL.txt',base),'utf8'),/OPEN FONT LICENSE/i);
});
test('delta produces only additions, changed quantities and cancellation reversals',()=>{
 const sent=[{id:'a',quantity:2,name:names}],next=[{id:'a',quantity:1,name:names},{id:'b',quantity:3,name:names}];assert.deepEqual(kitchenDelta(sent,next).map(x=>x.quantity),[-1,3]);assert.deepEqual(kitchenDelta(sent,[]).map(x=>x.quantity),[-2]);assert.deepEqual(kitchenDelta(sent,sent),[]);
});
test('first browser claim is immutable and another PC cannot claim the same ticket',()=>{
 const c=applyBrowserPrintAction(ticket,{...options,action:'browser-claim'});assert.equal(ticket.status,'queued');assert.equal(c.printState,'printing');assert.throws(()=>applyBrowserPrintAction(c,{...options,jobId:clientId,action:'browser-claim'}));
});
test('result requires matching job, PC and authenticated owner',()=>{
 const c=applyBrowserPrintAction(ticket,{...options,action:'browser-claim'});
 for(const bad of [{jobId:clientId},{clientId:jobId},{owner:'other'}])assert.throws(()=>applyBrowserPrintAction(c,{...options,...bad,action:'browser-result',result:'printed'}));
});
test('ack retry is idempotent and records request success rather than physical paper proof',()=>{
 const c=applyBrowserPrintAction(ticket,{...options,action:'browser-claim'}),r=applyBrowserPrintAction(c,{...options,action:'browser-result',result:'printed',fontVerified:true});
 assert.equal(r.status,'printed');assert.equal(r.printRequestState,'requested');assert.deepEqual(applyBrowserPrintAction(r,{...options,action:'browser-result',result:'printed'}),r);assert.throws(()=>applyBrowserPrintAction(r,{...options,action:'browser-claim'}));
});
test('failed and unknown results require deliberate reprint, never silent automatic retry',()=>{
 for(const result of ['failed','unknown']){const c=applyBrowserPrintAction(ticket,{...options,action:'browser-claim'}),r=applyBrowserPrintAction(c,{...options,action:'browser-result',result});assert.throws(()=>applyBrowserPrintAction(r,{...options,action:'browser-claim'}));const next=applyBrowserPrintAction(r,{...options,jobId:clientId,action:'browser-claim',reprint:true});assert.equal(next.reprintCount,1);}
});
test('unconfirmed jobs stay locked for at least two minutes and existing device queue is respected',()=>{
 const c=applyBrowserPrintAction(ticket,{...options,action:'browser-claim'});assert.throws(()=>applyBrowserPrintAction(c,{...options,action:'browser-release'}));const r=applyBrowserPrintAction(c,{...options,at:'2026-12-06T12:02:00Z',action:'browser-release'});assert.equal(r.printState,'unknown');assert.throws(()=>applyBrowserPrintAction({...ticket,printState:'queued'},{...options,action:'browser-claim'}));
});
test('seed conversion is idempotent and inline Myanmar wins over name dictionary',()=>{
 const seed=[{label:'탕',items:[{ko:'김치찌개',price:'250',my:'직접 입력'}]}],a=migrateMenuTranslations(seed,{'김치찌개':'사전'},{탕:{th:'ซุป',en:'Soup'}},{탕:'ဟင်းရည်'});assert.equal(a.menu[0].items[0].my,'직접 입력');assert.deepEqual(migrateMenuTranslations(a.menu,{}, {},{}).menu,a.menu);assert.equal(seed[0].items[0].variantLabels,undefined);
});
test('unmatched Korean dictionary keys are reported without fabricating a translation',()=>{
 const r=migrateMenuTranslations([{label:'x',items:[{no:'new',ko:'미등록',price:'10'}]}],{}, {},{});assert.deepEqual(r.unmatched,[{no:'new',ko:'미등록'}]);
});
test('variants preserve legacy displayed labels while adding multilingual snapshot labels',()=>{
 const v=priceVariants({price:'S 850 · L 1,600'});assert.deepEqual(v.map(x=>x.label),['S','L']);assert.deepEqual(v.map(x=>x.priceMinor),[85000,160000]);assert.equal(v[1].names.en,'Large');assert.equal(priceVariants({price:'150 / 170'})[0].names.en,'Option 1');assert.deepEqual(labels4({ko:'한글'}),{ko:'한글',th:'',en:'',my:''});
});
test('translation preview preserves operational identifiers, prices and images and rejects unmatched items',()=>{
 const current=[{label:'탕',items:[{no:'1',ko:'국',commerceId:'operational',price:'999',image:'own.jpg',en:'Old'},{no:'2',ko:'extra',price:'1'}]}],seed=[{label:'탕',names:{ko:'탕',th:'ซุป',en:'Soup',my:'ဟင်းရည်'},items:[{no:'1',ko:'국',en:'Soup',th:'ซุป',my:'ဟင်းရည်',price:'250',image:'seed.jpg',variantLabels:[names]}]}];
 const r=previewTranslationImport(current,seed);assert.equal(r.menu[0].items[0].price,'999');assert.equal(r.menu[0].items[0].commerceId,'operational');assert.equal(r.menu[0].items[0].image,'own.jpg');assert.equal(current[0].items[0].en,'Old');assert.equal(r.menu[0].items[0].en,'Soup');assert.equal(r.unmatched.length,1);
});
test('all seed menu/category/variant/request review rows have four nonempty language cells',()=>{
 const seed=JSON.parse(readFileSync(new URL('./dist/menu-translations.json',import.meta.url)));assert.equal(seed.flatMap(c=>c.items).length,111);
 for(const c of seed){for(const l of Object.keys(names))assert.ok(c.names[l]);for(const m of c.items){for(const l of Object.keys(names))assert.ok(m[l]);for(const r of [...m.variantLabels,...m.requestOptions])for(const l of Object.keys(names))assert.ok(r[l]);}}
});

test('kitchen permission admits only read/session and ticket actions, never order/admin/statistics capabilities',()=>{
 for(const [path,method]of [['/api/kitchen/session','GET'],['/api/kitchen/tickets','GET'],['/api/kitchen/action','POST']])assert.ok(kitchenRouteAllowed('kitchen',path,method));
 for(const path of ['/api/pos/orders','/api/pos/order','/api/pos/statistics','/api/admin/state','/api/admin/kitchen/account','/api/kitchen/tickets'])assert.equal(kitchenRouteAllowed('kitchen',path,'POST'),false);
 assert.equal(kitchenRouteAllowed('staff','/api/kitchen/tickets','GET'),false);
});
test('already-formatted Bangkok order time is not reinterpreted in the Worker or PC timezone',()=>assert.equal(formatTicketTime('2026-12-06 19:00:00'),'2026-12-06 19:00:00'));

test('iframe transport adds BOM and removes self-print entry so only the caller prints once',()=>{
 const h=preparePrintFrameHtml(buildKitchenTicketHtml(ticket,{autoPrint:true}));assert.equal(h.charCodeAt(0),0xFEFF);assert.doesNotMatch(h,/kitchen-autoprint.mjs/);assert.match(h,/MG-001/);
});
