import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';
import {fixture} from './test-support/pos-fixture.mjs';import worker from './server/worker.mjs';import {galleryPlainText,cleanGalleryHTML} from './server/generated/gallery-richtext.mjs';
import {galleryFixture} from './test-support/banner-gallery-fixture.mjs';
const base='http://127.0.0.1:8148';

const validBody=url=>({title:'배너 · Banner',html:'<p><strong>명가</strong> banner &amp; caption</p><p>두 번째 줄</p>',status:'published',images:[{url,alt:'명가 배너',width:600,height:750}]});
test('gallery requires admin for all writes and supports isolated, versioned, 20-per-page publication',async()=>{const f=await galleryFixture();try{
 const bytes=await fs.readFile('dist/assets/bulgogi-banner-20261221/banner.jpg');
 const upload=await worker.fetch(new Request(base+'/api/admin/upload',{method:'POST',headers:{Origin:base},body:bytes}),f.env);assert.equal(upload.status,201);const image=(await upload.json()).url;
 const body=validBody(image),denied={...f.env,LOCAL_ADMIN:'false'};
 for(const cookie of ['',f.sc,f.cc]){assert.equal((await f.request('/api/admin/banner-gallery','POST',{revision:0,body},denied,{Cookie:cookie})).status,401);assert.equal((await f.request('/api/admin/banner-gallery','GET',undefined,denied,{Cookie:cookie})).status,401)}
 assert.equal((await f.request('/api/banner-gallery','POST',{revision:0,body})).status,405);
 assert.equal((await f.request('/api/admin/banner-gallery','POST',{revision:0,body},f.env,{Origin:'https://other.example'})).status,403);
 let first;for(let i=0;i<23;i++){const r=await f.request('/api/admin/banner-gallery','POST',{revision:0,body:{...body,title:'Banner '+i,status:i===21?'draft':i===22?'archived':'published'}});assert.equal(r.status,201);if(!i)first=await r.json()}
 const list=await(await f.request('/api/banner-gallery')).json();assert.equal(list.total,21);assert.equal(list.items.length,20);assert.equal(list.pageSize,20);const second=await(await f.request('/api/banner-gallery?page=2')).json();assert.equal(second.items.length,1);assert.equal(new Set([...list.items,...second.items].map(p=>p.id)).size,21);
 assert.equal((await f.request('/api/banner-gallery?page=-1')).status,400);assert.equal((await f.request('/api/banner-gallery?page=1.5')).status,400);
 const all=await(await f.request('/api/admin/banner-gallery?page=1')).json();const draft=all.items.find(p=>p.body.status==='draft');assert.equal((await f.request('/api/banner-gallery/'+draft.id)).status,404);
 assert.equal((await f.request('/api/banner-gallery/'+first.id,'GET',undefined,{...f.env,COMPANY_ID:'another-company'})).status,404);
 const changed=await f.request('/api/admin/banner-gallery/'+first.id,'PUT',{revision:1,body:{...body,status:'archived'}});assert.equal(changed.status,200);assert.equal((await f.request('/api/banner-gallery/'+first.id)).status,404);
 assert.equal((await f.request('/api/admin/banner-gallery/'+first.id,'PUT',{revision:1,body})).status,409);assert.equal((await f.request('/api/admin/banner-gallery/'+first.id,'PUT',{revision:2,body})).status,200);
 assert.equal(f.sqlite.prepare("SELECT count(*) AS n FROM gmp_record_revisions WHERE record_type='banner_gallery' AND record_id=?").get(first.id).n,3);
 for(const invalid of [{...body,images:[]},{...body,images:Array(21).fill(body.images[0])},{...body,images:[{...body.images[0],url:'https://other.example/x.jpg'}]},{...body,title:''},{...body,status:'bad'}])assert.equal((await f.request('/api/admin/banner-gallery','POST',{revision:0,body:invalid})).status,400);
 for(const language of ['ko','en','th']){const r=await f.request('/'+language+'/banner-gallery');assert.equal(r.status,200);const html=await r.text();assert.equal((html.match(/class="banner-card"/g)||[]).length,20);assert.ok(html.includes(`/${language}/banner-gallery`));const detail=await(await f.request('/'+language+'/banner-gallery/'+first.id)).text();assert.ok(detail.includes('og:image'));assert.ok(detail.includes('data-save-image="0"'));assert.ok(detail.includes('gallery-caption'))}
 const special=await(await f.request('/api/admin/banner-gallery','POST',{revision:0,body:{...body,title:'Banner $& dollar',html:'<p>Literal $&amp; caption</p>'}})).json();const specialHTML=await(await f.request('/ko/banner-gallery/'+special.id)).text();assert.ok(specialHTML.includes('Banner $&amp; dollar'));assert.ok(specialHTML.includes('Literal $&amp; caption'));assert.equal((specialHTML.match(/<main\b/g)||[]).length,1);
 const home=await(await f.request('/ko')).text();assert.ok(home.includes('data-banner-gallery-link'));
}finally{f.close()}});
test('rich text retains formatting but strips scripts, event handlers, unsafe URLs and CSS',()=>{const unsafe='<p style="text-align:center;color:#ff0000;position:fixed" onclick="alert(1)"><strong>Hello</strong></p><script>alert(1)</script><svg onload="alert(2)"></svg><a href="jav&#x61;script:alert(1)">bad</a><iframe src="https://evil.example"></iframe><img src="//evil.example/x.jpg"><img src="/media/uploads/00000000-0000-0000-0000-000000000000.jpg" onerror="alert(3)">';const clean=cleanGalleryHTML(unsafe);assert.ok(clean.includes('text-align:center'));assert.ok(clean.includes('<strong>Hello</strong>'));assert.ok(!/onclick|onerror|onload|javascript|<script|<iframe|<svg|position:|evil.example/i.test(clean));assert.ok(clean.includes('/media/uploads/'));});

test('social captions preserve decoded characters and paragraph breaks',()=>{assert.equal(galleryPlainText('<p>명가 &amp; Myeongga&nbsp;♥</p><p>둘째<br>셋째</p>'),'명가 & Myeongga ♥\n둘째\n셋째');});
