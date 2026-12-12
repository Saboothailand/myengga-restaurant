import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {businessHours,bookingSlots,openingHoursSpecification,validBusinessHours,businessHoursText} from './dist/business-hours.mjs';
import {menuPhoto,menuOffers} from './dist/menu-photo.mjs';
import {bangkokTimestamp,reservationYears} from './dist/admin-display.mjs';
import {translateAdminText} from './dist/admin-translations.mjs';
import {localizedPage} from './server/seo.mjs';
import worker from './server/worker.mjs';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const env={APP_ORIGIN:'https://myengga.m31.app',PUBLIC_ORIGIN:'https://myeong-ga.com',DB:{prepare:()=>({bind:()=>({first:async()=>null})})},ASSETS:{fetch:async req=>{let path=new URL(req.url).pathname.slice(1);if(!path.includes('.'))path+='.html';try{return new Response(await readFile(new URL('./dist/'+path,import.meta.url)))}catch{return new Response('Not found',{status:404})}}}};
const page=async p=>(await localizedPage(new Request(env.PUBLIC_ORIGIN+p),env)).text();
test('shared schedule restricts half-hour booking slots, breaks, last order and Bangkok past times',()=>{
 const h=businessHours();h.weekly[1]={open:'11:00',close:'22:00',lastOrder:'20:30',breakStart:'14:00',breakEnd:'17:00'};
 const slots=bookingSlots(h,'2026-12-14',new Date('2026-12-14T05:15:00Z'));
 assert.equal(slots[0],'12:30');assert.equal(slots.at(-1),'20:30');assert.ok(!slots.includes('14:00'));assert.ok(slots.includes('17:00'));assert.ok(slots.every(s=>/:00$|:30$/.test(s)));assert.deepEqual(bookingSlots(h,'2026-12-13',new Date('2026-12-14T05:15:00Z')),[]);
 h.weekly[1].closed=true;assert.deepEqual(bookingSlots(h,'2026-12-14',new Date('2026-12-13T00:00:00Z')),[]);h.weekly[1].closed=false;h.closedDates=['2026-12-14'];assert.deepEqual(bookingSlots(h,'2026-12-14',new Date('2026-12-13T00:00:00Z')),[]);
 assert.ok(openingHoursSpecification(h).some(s=>s.validFrom==='2026-12-14'&&s.opens==='00:00'));assert.equal(validBusinessHours(h),true);h.weekly[1].close='09:00';assert.equal(validBusinessHours(h),false);
});
test('schedule copy and structured data share defaults and weekly intervals',()=>{const h=businessHours();assert.equal(openingHoursSpecification(h).length,7);for(const l of ['ko','en','th'])assert.match(businessHoursText(h,l).hours,/11:00–22:00/);h.closedDates=['2026-02-30'];assert.equal(validBusinessHours(h),false)});
test('missing menu photos and variant prices retain catalogue identity',async()=>{const menu=JSON.parse(await read('./dist/menu.json')).flatMap(c=>c.items);for(const name of ['화요 17도','화요 25도','화요 41도','갈비김밥']){const m=menu.find(m=>m.ko===name);assert.ok(m,name);assert.equal(menuPhoto(m),'');assert.equal(menuPhoto({...m,image:'media/new.jpg'}),'media/new.jpg')}const jjim=menu.find(m=>m.ko==='갈비찜');assert.deepEqual(menuOffers(jjim,'en').map(o=>[o.name,o.price,o.priceCurrency]),[['Small','850','THB'],['Large','1600','THB']]);});
test('public SSR is localized, readable and private provenance is not exposed',async()=>{
 for(const lang of ['ko','en','th']){
  const home=await page('/'+lang);assert.match(home,/11:00–22:00/);const graph=JSON.parse([...home.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)][0][1]);assert.equal(graph['@graph'][0].openingHoursSpecification.length,7);
  const menu=await page('/'+lang+'/menu');const data=[...menu.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m=>JSON.parse(m[1])).find(d=>d['@type']==='Menu');const items=data.hasMenuSection.flatMap(c=>c.hasMenuItem);assert.ok(!items.find(m=>m.name.includes(lang==='ko'?'화요 17':'Hwayo 17'))?.image);assert.ok(items.some(m=>Array.isArray(m.offers)&&m.offers.length===2));
  const privacy=await page('/'+lang+'/privacy');assert.equal((privacy.match(/<article data-language=/g)||[]).length,1);assert.match(privacy,new RegExp('<article data-language="'+lang+'">'));assert.match(privacy,/class="site-header"/);assert.ok(privacy.indexOf('basic-traffic-notice')>privacy.indexOf('<h1>'));
  const book=await page('/'+lang+'/menu-book');if(lang!=='ko')for(const copy of ['보기 설정','한 장 맞춤','너비 맞춤','꽉차게 보기','QR 코드','좌우로 밀어 페이지'])assert.ok(!book.includes('>'+copy+'<'),copy);
  const response=await localizedPage(new Request(env.PUBLIC_ORIGIN+'/'+lang+'/zzz'),env);assert.equal(response.status,404);const html=await response.text();assert.match(html,/class="site-header"/);assert.match(html,/class="site-footer"/);assert.match(html,/noindex,follow/);
 }
 const credits=JSON.parse(await read('./dist/photo-credits.json'));assert.equal(credits.filter(c=>c.license.ko.includes('공공누리')).length,6);assert.ok(credits.every(c=>!JSON.stringify(c).match(/Owner-supplied|Generated image|reference v2|soup-31/)));assert.ok(credits.filter(c=>c.license.ko.includes('공공누리')).every(c=>c.license_url==='https://www.kogl.or.kr/info/licenseType4.do'));
 const privateResponse=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/admin/photo-provenance'),env);assert.equal(privateResponse.status,401);
 const ico=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/favicon.ico'),env);assert.equal(ico.status,200);
});
test('admin display localizes English-only labels, dates and reservation years',()=>{assert.equal(bangkokTimestamp('2026-12-11T20:15:43.733Z'),'2026-12-12 03:15');assert.deepEqual(reservationYears([2019,2035],new Date('2026-12-12T00:00:00Z')),[2019,2024,2025,2026,2027,2028,2035]);assert.equal(translateAdminText('Kitchen orders','ko'),'주방 주문');assert.equal(translateAdminText('Open QR session','th'),'เปิดเซสชัน QR');assert.equal(translateAdminText('자동 백업','en'),'Automatic backup')});

test('all reservation entry pages expose the same hour and minute controls',async()=>{for(const name of ['index','menu','events','privacy']){const html=await read('./dist/'+name+'.html');assert.match(html,/id="booking-hour"/);const minutes=html.match(/id="booking-minute"[^>]*>(.*?)<\/select>/)[1];assert.deepEqual([...minutes.matchAll(/value="([^"]*)"/g)].map(m=>m[1]),['','00','30']);assert.ok(!html.includes('name="time" type="time"'));}});
