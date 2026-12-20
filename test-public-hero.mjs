import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {publishedHeroSlides} from './server/public-hero.mjs';
import {localizedPage} from './server/seo.mjs';
import worker from './server/worker.mjs';

test('the stored legacy banner is upgraded without changing saved copy or custom images',()=>{
 const legacy=[{image:'/assets/storefront-original.jpg',layout:'venue',title:{ko:'기존 제목'}},{image:'assets/table-v2.jpg'}];
 const original=JSON.stringify(legacy),slides=publishedHeroSlides(legacy);
 assert.equal(slides[0].image,'assets/hero-charcoal-20261220-ai.webp');
 assert.equal(slides[0].layout,'charcoal');
 assert.deepEqual(slides[0].title,legacy[0].title);
 assert.equal(slides[1],legacy[1]);
 assert.equal(JSON.stringify(legacy),original);
 const custom=[{image:'/media/owner-banner.jpg',layout:'venue'}];
 assert.equal(publishedHeroSlides(custom)[0],custom[0]);
});

test('stored CMS values produce the same charcoal banner in initial HTML and public data',async()=>{
 const stored=JSON.parse(await readFile('dist/site.json','utf8'));
 stored.hero[0].image='assets/storefront-original.jpg';stored.hero[0].layout='venue';
 const env={APP_ORIGIN:'https://fixture.example',DB:{prepare:()=>({bind:(...args)=>({first:async()=>args[1]==='site'?{body:JSON.stringify(stored),revision:12}:null})})},ASSETS:{fetch:async req=>{
  let name=new URL(req.url).pathname.slice(1);if(!name.includes('.'))name+='.html';
  return new Response(await readFile('dist/'+name));
 }}};
 for(const language of ['ko','th','en']){
  const html=await(await localizedPage(new Request(env.APP_ORIGIN+'/'+language),env)).text();
  const banner=html.match(/<article class="hero-slide current[^]*?<\/article>/)?.[0];
  assert.match(banner,/charcoal-slide/);assert.match(banner,/hero-charcoal-20261220-ai.webp/);
  assert.ok(banner.includes(stored.hero[0].title[language]));
 }
 const site=await(await worker.fetch(new Request(env.APP_ORIGIN+'/api/public/site'),env)).json();
 assert.equal(site.hero[0].image,'assets/hero-charcoal-20261220-ai.webp');
 assert.deepEqual(site.hero.slice(1),stored.hero.slice(1));
});
