import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {localizedPage,sitemap,translateMarkup} from './server/seo.mjs';
import worker from './server/worker.mjs';
const root=new URL('./dist/',import.meta.url);
const env={APP_ORIGIN:'https://myengga.m31.app',DB:{prepare:()=>({bind:()=>({first:async()=>null})})},ASSETS:{fetch:async req=>{
 let path=new URL(req.url).pathname.slice(1);if(!path.includes('.'))path+='.html';
 try{return new Response(await readFile(new URL(path,root)))}catch{return new Response('Not found',{status:404})}
}}};
const page=async path=>(await localizedPage(new Request(env.APP_ORIGIN+path),env)).text();
test('localized menu books keep the independent black viewer default',async()=>{
 for(const lang of ['ko','en','th']){const html=await page('/'+lang+'/menu-book');assert.match(html,new RegExp('<html lang="'+lang+'"[^>]*data-theme="black"'));assert.match(html,/data-theme-key="myengga-menu-book-color-theme"/)}
});
test('Thai is the stable default while explicit language routes remain available',async()=>{
 for(const [from,to] of [['/','/th'],['/menu.html','/th/menu'],['/th/','/th'],['/terms.html','/th/terms']]){
 const r=await worker.fetch(new Request(env.APP_ORIGIN+from),env);assert.equal(r.status,301);assert.equal(r.headers.get('Location'),env.APP_ORIGIN+to)}
});
test('visible Thai text is rendered without modifying scripts, styles or administrator content',()=>{
 const input='<p>홈</p><img alt="홈"><script>const s="홈";</script><style>/* 홈 */</style><p>Custom content</p>';
 assert.equal(translateMarkup(input,'th',{'홈':{th:'หน้าแรก'}}),'<p>หน้าแรก</p><img alt="หน้าแรก"><script>const s="홈";</script><style>/* 홈 */</style><p>Custom content</p>');
});
test('Thai landing pages have one primary heading, canonical and matching locale',async()=>{
 for(const path of ['/th','/th/menu','/th/menu/beef','/th/contact','/th/menu-book','/th/magazine','/th/magazine/songpyeon-2026']){
 const html=await page(path);assert.match(html,/<html lang="th"/);assert.equal((html.match(/<h1\b/g)||[]).length,1,path);
 assert.ok(html.includes('rel="canonical" href="'+env.APP_ORIGIN+path+'"'),path);
 assert.ok(html.includes('hreflang="x-default" href="'+env.APP_ORIGIN+path+'"'));
 assert.match(html,/property="og:locale" content="th_TH"/);
 for(const [,ld]of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))assert.doesNotThrow(()=>JSON.parse(ld));
 }
});
test('Thai home exposes restaurant intent, contact and crawlable menu categories',async()=>{
 const html=await page('/th');assert.match(html,/ร้านอาหารเกาหลี/);assert.match(html,/สุขุมวิท 12/);assert.match(html,/href="\/th\/menu\/beef"/);assert.match(html,/href="\/th\/contact"/);assert.match(html,/"latitude":13.738119382518216/);assert.match(html,/fetchpriority="high"/);
});
test('all category titles and descriptions are distinct and include Thai menu names and prices',async()=>{
 const menu=JSON.parse(await readFile(new URL('menu.json',root)));const titles=new Set(),descriptions=new Set();
 for(const c of menu){const html=await page('/th/menu/'+c.slug);const title=html.match(/<title>(.*?)<\/title>/)[1];titles.add(title);descriptions.add(html.match(/name="description" content="([^"]*)"/)[1]);assert.ok(html.includes(c.items[0].th));assert.match(html,/"@type":"MenuItem"/);assert.match(html,/"priceCurrency":"THB"/)}
 assert.equal(titles.size,menu.length);assert.equal(descriptions.size,menu.length);
});
test('sitemap covers all published pages in every language with Thai x-default',async()=>{
 const xml=await(await sitemap(env)).text();const pages=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);assert.ok(pages.includes(env.APP_ORIGIN+'/th/menu-book'));assert.equal(new Set(pages).size,pages.length);assert.ok(!xml.includes('hreflang="x-default" href="'+env.APP_ORIGIN+'/ko'));
 for(const lang of ['ko','en','th'])assert.ok(pages.includes(env.APP_ORIGIN+'/'+lang+'/contact'));
});
test('unknown categories and unpublished article paths return actual 404',async()=>{
 for(const path of ['/th/menu/not-real','/th/magazine/not-real'])assert.equal((await localizedPage(new Request(env.APP_ORIGIN+path),env)).status,404);
});
test('dish catalogue and menu book remain separate public pages and navigation items',async()=>{
 for(const language of ['ko','en','th']){
  const dishes=await page('/'+language+'/menu');
  assert.match(dishes,/id="menu-photos"/);
  assert.match(dishes,/type="search"/);
  assert.ok(!dishes.includes('menu-catalog-reader.mjs'));
  assert.match(dishes,new RegExp('href="/'+language+'/menu" class="nav-menu-link"'));
  assert.match(dishes,new RegExp('href="/'+language+'/menu-book" class="nav-book-link"'));
  const book=await page('/'+language+'/menu-book');
  assert.match(book,/id="book-viewer"/);
  assert.ok(!book.includes('id="menu-photos"'));
 }
});
