import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {fixture} from './test-support/pos-fixture.mjs';
import {recipesAPI,costs} from './server/recipes.mjs';
import worker from './server/worker.mjs';
import {passwordSignIn,auth as signOut} from './server/auth.mjs';
import {pbkdf2Sync} from 'node:crypto';
const run=async(req,env)=>{try{return await recipesAPI(req,env)}catch(e){return new Response(JSON.stringify({error:e.message}),{status:e.status||500})}};

async function setup(){
 const f=await fixture();f.sqlite.exec(await readFile('migrations/0006_recipes.sql','utf8'));
 const local={...f.env,LOCAL_ADMIN:'true'};
 const api=async(path,data)=>{const r=await run(new Request('http://localhost'+path,{method:data?'POST':'GET',headers:{Origin:'http://localhost','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined}),local);return {status:r.status,data:await r.json()}};
 const kitchen=async cookie=>{const r=await run(new Request('https://fixture.example/api/recipes',{headers:cookie?{Cookie:cookie}:{}}),f.env);return {status:r.status,data:await r.json()}};
 return {f,api,kitchen};
}
const ok=r=>{assert.equal(r.status,200,JSON.stringify(r.data));return r.data};
const name=ko=>({ko,th:'',en:ko+' en',my:''});

test('recipe admin builds costs through shared preps and per-size variants',async()=>{const {f,api}=await setup();try{
 const state=ok(await api('/api/admin/recipes'));
 const sized=state.menu.flatMap(c=>c.items).find(i=>i.variants.length===2&&i.variants[0].label==='S');assert.ok(sized,'a menu item with S/L sizes');
 const beef=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('소갈비'),unit:'g',packQuantity:1000,packPriceMinor:50000}}));
 const soy=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('간장'),unit:'ml',packQuantity:1000,packPriceMinor:10000}}));
 const sauce=ok(await api('/api/admin/recipes/prep',{data:{name:name('갈비 양념'),yieldQuantity:500,yieldUnit:'ml',lines:[{type:'ingredient',refId:soy.id,quantity:500}],steps:[{text:name('섞는다')}]}}));
 const recipe=ok(await api('/api/admin/recipes/recipe',{data:{menuId:sized.id,status:'selling',variants:[{variantId:sized.variants[0].id,lines:[{type:'ingredient',refId:beef.id,quantity:300},{type:'prep',refId:sauce.id,quantity:100}]},{variantId:sized.variants[1].id,lines:[{type:'ingredient',refId:beef.id,quantity:600},{type:'prep',refId:sauce.id,quantity:200}]}],steps:[{text:name('굽는다')}],prepTimeMinutes:20}}));
 const after=ok(await api('/api/admin/recipes'));const cost=after.recipes.find(r=>r.id===recipe.id).cost;
 // S: 300g x 50 satang + 100ml sauce x 10 satang = 15,000 + 1,000
 assert.equal(cost[0].totalMinor,16000);assert.equal(cost[1].totalMinor,32000);assert.equal(cost[0].priceMinor,sized.variants[0].priceMinor);assert.ok(cost[0].ratio>0);
 assert.equal(after.preps.find(p=>p.id===sauce.id).cost.unitMinor,10);
 // second live recipe for the same menu is refused
 assert.equal((await api('/api/admin/recipes/recipe',{data:{menuId:sized.id,status:'selling',variants:[]}})).status,409);
 // a variant from another menu item is refused
 const other=after.menu.flatMap(c=>c.items).find(i=>i.id!==sized.id);
 assert.equal((await api('/api/admin/recipes/recipe',{data:{menuId:other.id,status:'selling',variants:[{variantId:sized.variants[0].id,lines:[]}]}})).status,400);
}finally{f.close()}});

test('shared preps cannot loop and used ingredients cannot be archived',async()=>{const {f,api}=await setup();try{
 const salt=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('소금'),unit:'g',packQuantity:1000,packPriceMinor:2000}}));
 const a=ok(await api('/api/admin/recipes/prep',{data:{name:name('육수 A'),yieldQuantity:1000,yieldUnit:'ml',lines:[{type:'ingredient',refId:salt.id,quantity:10}]}}));
 const b=ok(await api('/api/admin/recipes/prep',{data:{name:name('육수 B'),yieldQuantity:1000,yieldUnit:'ml',lines:[{type:'prep',refId:a.id,quantity:100}]}}));
 const loop=await api('/api/admin/recipes/prep',{id:a.id,revision:a.revision,data:{name:name('육수 A'),yieldQuantity:1000,yieldUnit:'ml',lines:[{type:'prep',refId:b.id,quantity:100}]}});
 assert.equal(loop.status,400);assert.match(loop.data.error,/서로/);
 const blocked=await api('/api/admin/recipes/archive',{kind:'ingredient',id:salt.id,revision:salt.revision,reason:'테스트'});assert.equal(blocked.status,409);
 // stale revision is refused
 assert.equal((await api('/api/admin/recipes/ingredient',{id:salt.id,revision:salt.revision+5,data:{name:name('소금'),unit:'g',packQuantity:1000,packPriceMinor:2500}})).status,409);
}finally{f.close()}});

test('archive keeps the record and restore brings it back with history',async()=>{const {f,api}=await setup();try{
 const state=ok(await api('/api/admin/recipes'));const item=state.menu[0].items[0];
 const recipe=ok(await api('/api/admin/recipes/recipe',{data:{menuId:item.id,status:'seasonal',variants:[]}}));
 ok(await api('/api/admin/recipes/archive',{kind:'recipe',id:recipe.id,revision:recipe.revision,reason:'메뉴 정리'}));
 const row=f.sqlite.prepare('SELECT * FROM pos_records WHERE id=?').get(recipe.id);assert.ok(row.deleted_at,'soft deleted, not removed');
 const archived=ok(await api('/api/admin/recipes')).archived.recipes;assert.equal(archived[0].id,recipe.id);
 ok(await api('/api/admin/recipes/restore',{kind:'recipe',id:recipe.id,revision:archived[0].revision,reason:'다시 판매'}));
 const back=ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===recipe.id);assert.equal(back.status,'seasonal');assert.equal(back.revision,3);
 const history=ok(await api('/api/admin/recipes/history?kind=recipe&id='+recipe.id)).history;assert.ok(history.length>=3);
}finally{f.close()}});

test('kitchen view requires administrator login, rejects staff and cashier, and keeps a price-free projection',async()=>{const {f,api,kitchen}=await setup();try{
 const state=ok(await api('/api/admin/recipes'));const item=state.menu[0].items[0];
 const pork=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('삼겹살'),unit:'g',packQuantity:1000,packPriceMinor:31700,supplier:'비밀 거래처'}}));
 ok(await api('/api/admin/recipes/recipe',{data:{menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[{type:'ingredient',refId:pork.id,quantity:200}]}],steps:[{text:name('굽기')}]}}));
 const recipe=ok(await api('/api/admin/recipes')).recipes[0];ok(await api('/api/admin/recipes/confirm',{id:recipe.id,revision:recipe.revision,version:recipe.revision,releaseRevision:0}));
 assert.equal((await kitchen()).status,401);
 for(const cookie of [f.dc+'; '+f.sc,f.cc])assert.equal((await kitchen(cookie)).status,401);
 const password='synthetic-recipe-admin',salt=Buffer.alloc(16,3);
 Object.assign(f.env,{APP_ORIGIN:'https://fixture.example',ADMIN_PASSWORD_HASH:'100000:'+salt.toString('hex')+':'+pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex')});
 const req=new Request(f.env.APP_ORIGIN),login=await passwordSignIn(req,f.env,{username:'admin',password});
 const cookie=login.headers.get('Set-Cookie').split(';')[0];
 const view=ok(await kitchen(cookie)),text=JSON.stringify(view);
 assert.equal(view.categories[0].items[0].variants[0].lines[0].quantity,200);
 assert.doesNotMatch(text,/31700|packPrice|priceMinor|Minor|비밀 거래처|supplier|ratio/);
 const logout=await signOut(req,f.env);assert.match(logout.headers.get('Set-Cookie'),/__Host-myengga_session=;.*Max-Age=0/);
 f.env.ADMIN_PASSWORD_HASH+='revoked';assert.equal((await kitchen(cookie)).status,401);

}finally{f.close()}});

test('staff cannot reach recipe admin and pages are not indexed',async()=>{const {f}=await setup();try{
 const r=await run(new Request('https://fixture.example/api/admin/recipes',{headers:{Cookie:f.dc+'; '+f.sc}}),f.env);assert.equal(r.status,401);
 const write=await run(new Request('https://fixture.example/api/admin/recipes/ingredient',{method:'POST',headers:{Origin:'https://fixture.example',Cookie:f.dc+'; '+f.sc,'Content-Type':'application/json'},body:'{}'}),f.env);assert.equal(write.status,401);
 const robots=await (await worker.fetch(new Request('https://myengga.m31.app/robots.txt'),{APP_ORIGIN:'https://myengga.m31.app'})).text();assert.match(robots,/Disallow: \/recipes/);
}finally{f.close()}});

test('cost math leaves totals incomplete when a price is missing',()=>{
 const menu=[{items:[{id:'m',variants:[{id:'m-0',priceMinor:10000}]}]}];
 const c=costs({menu,ingredients:[{id:'i',body:{packQuantity:0,packPriceMinor:0}}],preps:[],recipes:[{id:'r',body:{menuId:'m',variants:[{variantId:'m-0',lines:[{type:'ingredient',refId:'i',quantity:1}]}]}}]});
 assert.equal(c.recipe.r[0].complete,false);assert.equal(c.recipe.r[0].ratio,null);
});

test('recipe writing, tasting and dated immutable versions preserve earlier content',async()=>{
 const {f,api}=await setup();try{
  const state=ok(await api('/api/admin/recipes')),item=state.menu[0].items[0];
  const ing=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('원래 소금'),unit:'g',packQuantity:1000,packPriceMinor:2000}}));
  const data={menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[{type:'ingredient',refId:ing.id,quantity:5}]}],content:{ko:'첫 번째 조리법\n천천히 볶는다'},note:{ko:'첫 메모'},tasting:{overall:8,salty:6,sweet:3,spicy:2,umami:9,bland:1,greasy:4,note:'첫 시식 평가'}};
  const created=ok(await api('/api/admin/recipes/recipe',{data}));
  ok(await api('/api/admin/recipes/ingredient',{id:ing.id,revision:ing.revision,data:{name:name('새 소금 이름'),unit:'g',packQuantity:1000,packPriceMinor:2000}}));
  const edited=ok(await api('/api/admin/recipes/recipe',{id:created.id,revision:created.revision,data:{...data,content:{ko:'두 번째 조리법'},tasting:{...data.tasting,salty:4,note:'짠맛을 줄임'}}}));
  assert.equal(edited.revision,2);
  const history=ok(await api('/api/admin/recipes/history?kind=recipe&id='+created.id)).history;
  assert.equal(history.length,2);assert.ok(history.every(x=>!Number.isNaN(Date.parse(x.recordedAt))));
  assert.equal(history[0].after.content.ko,data.content.ko);assert.equal(history[0].after.note.ko,'첫 메모');assert.equal(history[0].after.tasting.salty,6);assert.equal(history[1].after.tasting.salty,4);
  assert.equal(history[0].after.variants[0].lines[0].name.ko,'원래 소금');assert.equal(history[1].after.variants[0].lines[0].name.ko,'새 소금 이름');
  for(const value of [0,11,1.5,'7'])assert.equal((await api('/api/admin/recipes/recipe',{id:created.id,revision:2,data:{...data,tasting:{salty:value}}})).status,400);
  assert.equal(ok(await api('/api/admin/recipes')).recipes.find(x=>x.id===created.id).revision,2,'reading history and invalid scores do not change current version');
  const denied=await run(new Request('https://fixture.example/api/admin/recipes/history?kind=recipe&id='+created.id,{headers:{Cookie:f.sc}}),f.env);assert.equal(denied.status,401);
 }finally{f.close()}
});

test('confirming a stored version freezes kitchen recipe independently of later drafts',async()=>{
 const {f,api}=await setup();try{
  const item=ok(await api('/api/admin/recipes')).menu[0].items[0];
  const data={menuId:item.id,status:'selling',variants:[],content:{ko:'확정 전 첫 조리법'},tasting:{salty:7}};
  const created=ok(await api('/api/admin/recipes/recipe',{data}));
  assert.deepEqual(ok(await api('/api/recipes')).categories,[],'unconfirmed draft is not used in kitchen');
  const base={id:created.id,revision:1,version:1,releaseRevision:0};
  const confirmed=ok(await api('/api/admin/recipes/confirm',base)).confirmed;assert.equal(confirmed.version,1);assert.ok(Date.parse(confirmed.date));
  const second=ok(await api('/api/admin/recipes/recipe',{id:created.id,revision:1,data:{...data,content:{ko:'수정 초안 둘째 조리법'},tasting:{salty:4}}}));assert.equal(second.revision,2);
  let kitchen=ok(await api('/api/recipes')).categories[0].items[0];assert.equal(kitchen.content.ko,'확정 전 첫 조리법');assert.equal(kitchen.tasting.salty,7);assert.equal(kitchen.revision,1);
  const current=ok(await api('/api/admin/recipes')).recipes[0];assert.equal(current.revision,2);assert.equal(current.confirmed.version,1);
  assert.equal((await api('/api/admin/recipes/confirm',{...base,version:2,releaseRevision:1})).status,409,'stale recipe is rejected');
  assert.equal((await api('/api/admin/recipes/confirm',{...base,revision:2,version:2})).status,409,'stale confirmation is rejected');
  assert.equal((await api('/api/admin/recipes/confirm',{...base,revision:2,version:999,releaseRevision:1})).status,404);
  const next=ok(await api('/api/admin/recipes/confirm',{...base,revision:2,version:2,releaseRevision:1})).confirmed;assert.equal(next.version,2);
  kitchen=ok(await api('/api/recipes')).categories[0].items[0];assert.equal(kitchen.content.ko,'수정 초안 둘째 조리법');assert.equal(kitchen.tasting.salty,4);
  ok(await api('/api/admin/recipes/confirm',{...base,revision:2,version:1,releaseRevision:2,snapshot:{content:{ko:'偽'}}}));
  kitchen=ok(await api('/api/recipes')).categories[0].items[0];assert.equal(kitchen.content.ko,'확정 전 첫 조리법','server reads immutable source, not client snapshot');
  assert.equal(ok(await api('/api/admin/recipes')).recipes[0].content.ko,'수정 초안 둘째 조리법','confirming an old version does not overwrite draft');
  const history=ok(await api('/api/admin/recipes/history?kind=recipe&id='+created.id));assert.equal(history.confirmed.version,1);assert.equal(history.history.length,2,'confirmation does not create fake content version');
  const releaseHistory=f.sqlite.prepare("SELECT count(*) AS n FROM gmp_record_revisions WHERE record_type='recipe_release'").get();assert.equal(releaseHistory.n,3);
  const denied=await run(new Request('https://fixture.example/api/admin/recipes/confirm',{method:'POST',headers:{Origin:'https://fixture.example',Cookie:f.sc,'Content-Type':'application/json'},body:JSON.stringify(base)}),f.env);assert.equal(denied.status,401);
 }finally{f.close()}
});

test('A/B recipe parts and immediate and duration timing survive history and confirmation',async()=>{
 const {f,api}=await setup();try{
  const item=ok(await api('/api/admin/recipes')).menu[0].items[0];
  const ing=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('양념 재료'),unit:'g',packQuantity:1000,packPriceMinor:10000}}));
  const timings=[{mode:'immediate'},{mode:'duration',amount:30,unit:'minute'},{mode:'duration',amount:12,unit:'hour'},{mode:'duration',amount:2,unit:'day'}];
  const data={menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[{type:'ingredient',refId:ing.id,quantity:20,part:'A'}]}],steps:timings.map((timing,i)=>({part:i%2?'B':'A',timing,text:{ko:'검증 단계 '+i}}))};
  const created=ok(await api('/api/admin/recipes/recipe',{data}));
  let saved=ok(await api('/api/admin/recipes')).recipes.find(x=>x.id===created.id);assert.equal(saved.variants[0].lines[0].part,'A');assert.equal(saved.steps[3].part,'B');assert.deepEqual(saved.steps[3].timing,timings[3]);
  ok(await api('/api/admin/recipes/confirm',{id:created.id,revision:1,version:1,releaseRevision:0}));
  ok(await api('/api/admin/recipes/recipe',{id:created.id,revision:1,data:{...data,steps:[{part:'B',timing:{mode:'immediate'},text:{ko:'새 초안'}}]}}));
  const live=ok(await api('/api/recipes')).categories[0].items[0];assert.equal(live.steps.length,4);assert.deepEqual(live.steps[3].timing,timings[3]);assert.equal(live.variants[0].lines[0].part,'A');
  const hist=ok(await api('/api/admin/recipes/history?kind=recipe&id='+created.id));assert.equal(hist.history[0].after.steps[1].timing.amount,30);assert.equal(hist.history[1].after.steps[0].text.ko,'새 초안');
  for(const timing of [{mode:'bogus'},{mode:'duration',amount:0,unit:'day'},{mode:'duration',amount:1.5,unit:'hour'},{mode:'duration',amount:1,unit:'week'},{mode:'date',date:'2026-02-30',time:''},{mode:'date',date:'2026-12-31',time:'24:00'}])assert.equal((await api('/api/admin/recipes/recipe',{id:created.id,revision:2,data:{...data,steps:[{text:{ko:'오류'},timing}]}})).status,400);
  assert.equal((await api('/api/admin/recipes/recipe',{id:created.id,revision:2,data:{...data,steps:[{text:{ko:'오류'},part:'C'}]}})).status,400);
 }finally{f.close()}
});

test('basic banchan category supports recipes and confirmations without creating orderable products',async()=>{
 const {f,api}=await setup();try{
  const {catalog,linesFromCatalog}=await import('./server/pos-catalog.mjs');
  const original=await catalog(f.env,{english:true}),state=ok(await api('/api/admin/recipes'));
  const sides=state.menu.find(c=>c.name.ko==='반찬');assert.ok(sides);assert.equal(sides.items.length,15);assert.equal(state.recipes.length,0,'starter entries do not invent saved recipes');
  assert.equal(state.menu[0].id,'recipe-banchan');assert.deepEqual(sides.items.map(i=>i.name.ko),['김치','백김치','오이김치','무장아찌','메추리알 장조림','오징어젓갈','오뎅볶음','연근땅콩조림','달걀찜','고추지','무말랭이','서리태콩조림','멸치볶음','깻잎무침','마늘쫑 양념무침']);assert.ok(state.menu.at(-1).items.some(i=>i.id==='banchan-kongnamul'));const stews=state.menu.find(c=>c.id==='recipe-weekly-stew');assert.deepEqual(stews.items.map(i=>i.name.ko),['콩비지찌개','우거지탕']);assert.equal(new Set(state.menu.flatMap(c=>c.items.map(i=>i.id))).size,state.menu.flatMap(c=>c.items).length);assert.ok(sides.items.every(i=>i.recipeOnly&&i.variants[0].priceMinor===null));
  const side=sides.items[0];assert.ok(!original.categories.flatMap(c=>c.items).some(i=>i.id===side.id));
  assert.throws(()=>linesFromCatalog(original,[{menuId:side.variants[0].id,quantity:1,unit:'portion'}],{id:'fixture'}),e=>e.status===400,'side recipe entries cannot be ordered');
  const created=ok(await api('/api/admin/recipes/recipe',{data:{menuId:side.id,status:'selling',variants:[{variantId:side.variants[0].id,lines:[]}],steps:[{part:'A',timing:{mode:'duration',amount:2,unit:'day'},text:{ko:'관리자가 작성한 숙성 기준'}}]}}));
  const r=ok(await api('/api/admin/recipes')).recipes[0];assert.equal(r.cost[0].priceMinor,null);assert.equal(r.cost[0].ratio,null);
  ok(await api('/api/admin/recipes/confirm',{id:created.id,revision:1,version:1,releaseRevision:0}));
  const kitchen=ok(await api('/api/recipes')),cat=kitchen.categories.find(c=>c.name.ko==='반찬');assert.equal(cat.items[0].id,side.id);assert.equal(cat.items[0].steps[0].timing.amount,2);
  const after=await catalog(f.env,{english:true});assert.equal(after.version,original.version);assert.deepEqual(after.categories,original.categories,'recipes do not change customer catalog');
 }finally{f.close()}
});

test('numbered kitchen notes preserve order, historical versions, and confirmed snapshot',async()=>{
 const {f,api}=await setup();try{
  const item=ok(await api('/api/admin/recipes')).menu[0].items[0];
  const data={menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[]}],note:{ko:'기존 메모',en:'Previous note'},kitchenNotes:['  소금은 마지막에 넣기  ','숙성 후 확인']};
  const saved=ok(await api('/api/admin/recipes/recipe',{data}));
  const first=ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===saved.id);assert.deepEqual(first.kitchenNotes,['소금은 마지막에 넣기','숙성 후 확인']);assert.equal(first.note.en,'Previous note');
  ok(await api('/api/admin/recipes/confirm',{id:saved.id,revision:1,version:1,releaseRevision:0}));
  ok(await api('/api/admin/recipes/recipe',{id:saved.id,revision:1,data:{...data,kitchenNotes:['숙성 후 확인','새 메모']}}));
  assert.deepEqual(ok(await api('/api/recipes')).categories[0].items[0].kitchenNotes,['소금은 마지막에 넣기','숙성 후 확인']);
  const history=ok(await api('/api/admin/recipes/history?kind=recipe&id='+saved.id)).history;assert.deepEqual(history.find(h=>h.revision===1).after.kitchenNotes,['소금은 마지막에 넣기','숙성 후 확인']);
  const {kitchenNotes,...legacy}=data;ok(await api('/api/admin/recipes/recipe',{id:saved.id,revision:2,data:legacy}));assert.deepEqual(ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===saved.id).kitchenNotes,['숙성 후 확인','새 메모'],'older clients must not erase the list');
  for(const bad of ['bad',null,Array(41).fill('메모'),['x'.repeat(2001)],[{}]])assert.equal((await api('/api/admin/recipes/recipe',{id:saved.id,revision:3,data:{...data,kitchenNotes:bad}})).status,400);
  ok(await api('/api/admin/recipes/recipe',{id:saved.id,revision:3,data:{...data,kitchenNotes:[]}}));assert.deepEqual(ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===saved.id).kitchenNotes,[]);
 }finally{f.close()}
});

test('category menu add, soft delete and restore preserve recipes, releases and customer catalog',async()=>{
 const {f,api}=await setup();try{
  const {catalog}=await import('./server/pos-catalog.mjs'),before=await catalog(f.env,{english:true});
  const category=ok(await api('/api/admin/recipes')).menu[0];
  const added=ok(await api('/api/admin/recipes/menu-item',{categoryId:category.id,name:name('테스트 반찬')}));
  let state=ok(await api('/api/admin/recipes')),item=state.menu[0].items.find(i=>i.id===added.menuId);assert.ok(item.recipeOnly);assert.equal(item.menuRevision,1);assert.equal(item.variants[0].priceMinor,null);
  assert.equal((await api('/api/admin/recipes/menu-item',{categoryId:category.id,name:name('테스트 반찬')})).status,409);
  assert.equal((await api('/api/admin/recipes/menu-item',{categoryId:'missing',name:name('없음')})).status,400);
  const recipe=ok(await api('/api/admin/recipes/recipe',{data:{menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[]}],content:{ko:'보존할 본문'},kitchenNotes:['보존 메모']}}));
  ok(await api('/api/admin/recipes/confirm',{id:recipe.id,revision:1,version:1,releaseRevision:0}));
  assert.ok(ok(await api('/api/recipes')).categories[0].items.some(i=>i.id===item.id));
  assert.equal((await api('/api/admin/recipes/menu-item/archive',{menuId:item.id,revision:0})).status,409);
  ok(await api('/api/admin/recipes/menu-item/archive',{menuId:item.id,revision:1}));
  state=ok(await api('/api/admin/recipes'));assert.ok(!state.menu.flatMap(c=>c.items).some(i=>i.id===item.id));assert.ok(!ok(await api('/api/recipes')).categories.flatMap(c=>c.items).some(i=>i.id===item.id));
  let archived=state.archived.menuItems.find(i=>i.menuId===item.id);assert.ok(archived);assert.ok(f.sqlite.prepare('SELECT deleted_at FROM pos_records WHERE id=?').get(archived.id).deleted_at);assert.equal(state.recipes.find(r=>r.id===recipe.id).revision,1);assert.equal(state.recipes.find(r=>r.id===recipe.id).confirmed.version,1);
  assert.equal((await api('/api/admin/recipes/menu-item/restore',{id:archived.id,revision:1})).status,409);
  const duplicate=ok(await api('/api/admin/recipes/menu-item',{categoryId:category.id,name:name('테스트 반찬')}));
  assert.equal((await api('/api/admin/recipes/menu-item/restore',{id:archived.id,revision:archived.revision})).status,409);
  ok(await api('/api/admin/recipes/menu-item/archive',{menuId:duplicate.menuId,revision:1}));
  ok(await api('/api/admin/recipes/menu-item/restore',{id:archived.id,revision:archived.revision}));
  const restored=ok(await api('/api/recipes')).categories[0].items.find(i=>i.id===item.id);assert.equal(restored.content.ko,'보존할 본문');assert.deepEqual(restored.kitchenNotes,['보존 메모']);assert.equal(restored.revision,1);
  // Built-in starter deletion must persist across repeated catalogue reads and restore in place.
  const starter=category.items[0];ok(await api('/api/admin/recipes/menu-item/archive',{menuId:starter.id,revision:0}));
  for(let n=0;n<2;n++)assert.ok(!ok(await api('/api/admin/recipes')).menu[0].items.some(i=>i.id===starter.id));
  archived=ok(await api('/api/admin/recipes')).archived.menuItems.find(i=>i.menuId===starter.id);ok(await api('/api/admin/recipes/menu-item/restore',{id:archived.id,revision:archived.revision}));assert.equal(ok(await api('/api/admin/recipes')).menu[0].items[0].id,starter.id);
  const after=await catalog(f.env,{english:true});assert.deepEqual(after,before,'recipe menu operations must not change customer sale menus or pricing');
  const {MENU_KIND}=await import('./server/recipe-menu.mjs');const audit=await (await import('./server/pos-dal.mjs')).history(f.env,'fixture',MENU_KIND,'rmenu-'+item.id);assert.equal(audit.revisions.length,3);
  const denied=await run(new Request('https://fixture.example/api/admin/recipes/menu-item',{method:'POST',headers:{Origin:'https://fixture.example','Content-Type':'application/json'},body:JSON.stringify({categoryId:category.id,name:name('권한 없음')})}),f.env);assert.equal(denied.status,401);
 }finally{f.close()}
});

test('named recipe parts are registered before use and retained in saved and confirmed versions',async()=>{
 const {f,api}=await setup();try{
  const item=ok(await api('/api/admin/recipes')).menu[0].items[0];
  const data={menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[]}],parts:[{id:'A',name:'양념 준비'},{id:'B',name:'숙성'},{id:'C',name:'마무리'}],steps:[{part:'B',text:{ko:'숙성한다'}},{part:'C',text:{ko:'완성한다'}}]};
  const created=ok(await api('/api/admin/recipes/recipe',{data}));ok(await api('/api/admin/recipes/confirm',{id:created.id,revision:1,version:1,releaseRevision:0}));
  ok(await api('/api/admin/recipes/recipe',{id:created.id,revision:1,data:{...data,parts:data.parts.map(p=>({...p,name:'수정 '+p.name}))}}));
  assert.deepEqual(ok(await api('/api/recipes')).categories[0].items[0].parts,data.parts);
  const history=ok(await api('/api/admin/recipes/history?kind=recipe&id='+created.id)).history;assert.equal(history.find(h=>h.revision===1).after.parts[1].name,'숙성');
  for(const parts of [[{id:'A',name:'양념'}],[{id:'A',name:'중복'},{id:'A',name:'중복'}],[{id:'AA',name:'오류'}],[{id:'B',name:'x'.repeat(81)}]])assert.equal((await api('/api/admin/recipes/recipe',{id:created.id,revision:2,data:{...data,parts}})).status,400);
  const {parts,...legacy}=data;ok(await api('/api/admin/recipes/recipe',{id:created.id,revision:2,data:legacy}));assert.equal(ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===created.id).parts[1].name,'수정 숙성');
 }finally{f.close()}
});

test('categorized ingredient registry supplies recipe names and costs instead of free typed material data',async()=>{
 const {f,api}=await setup();try{
  const item=ok(await api('/api/admin/recipes')).menu[0].items[0];
  const ing=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('대파'),category:'vegetable',unit:'g',packQuantity:1000,packPriceMinor:8000}}));
  let state=ok(await api('/api/admin/recipes'));const master=state.ingredients.find(i=>i.id===ing.id);assert.equal(master.category,'vegetable');assert.equal(master.unitCostMinor,8);
  assert.equal((await api('/api/admin/recipes/ingredient',{id:ing.id,revision:1,data:{...master,category:'invalid'}})).status,400);
  const {category,...legacy}=master;ok(await api('/api/admin/recipes/ingredient',{id:ing.id,revision:1,data:legacy}));assert.equal(ok(await api('/api/admin/recipes')).ingredients.find(i=>i.id===ing.id).category,'vegetable');
  const data={menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[{type:'ingredient',refId:ing.id,quantity:25,name:{ko:'임의 재료'},unit:'ea',unitCostMinor:1}]}]};
  const recipe=ok(await api('/api/admin/recipes/recipe',{data}));const saved=ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===recipe.id);assert.equal(saved.variants[0].lines[0].name.ko,'대파');assert.equal(saved.variants[0].lines[0].unit,'g');assert.equal(saved.cost[0].totalMinor,200);
  assert.equal((await api('/api/admin/recipes/recipe',{id:recipe.id,revision:1,data:{...data,variants:[{variantId:item.variants[0].id,lines:[{type:'ingredient',refId:'not-registered',quantity:25}]}]}})).status,400);
 }finally{f.close()}
});

test('recipe cost summary combines repeated references without merging distinct ingredients or sizes',async()=>{
 const {recipeCostSummary}=await import('./dist/recipe-costing.mjs');
 const registry={a:{name:{ko:'대파'},unit:'g',unitCostMinor:8},b:{name:{ko:'대파'},unit:'g',unitCostMinor:10},s:{name:{ko:'양념장'},unit:'ml',unitCostMinor:20}};
 const resolve=l=>registry[l.refId];
 const result=recipeCostSummary([{type:'ingredient',refId:'a',quantity:10,part:'A'},{type:'ingredient',refId:'a',quantity:15,part:'B'},{type:'ingredient',refId:'b',quantity:5},{type:'prep',refId:'s',quantity:10}],resolve);
 assert.equal(result.rows.length,3);assert.equal(result.rows[0].quantity,25);assert.deepEqual(result.rows[0].parts,['A','B']);assert.equal(result.totalMinor,450);assert.ok(result.complete);
 for(const lines of [[],[{type:'ingredient',refId:'missing',quantity:10}],[{type:'ingredient',refId:'a',quantity:0}],[{type:'ingredient',refId:'a',quantity:NaN}]]){const incomplete=recipeCostSummary(lines,resolve);assert.equal(incomplete.complete,false);assert.equal(incomplete.totalMinor,null)}
 assert.equal(recipeCostSummary([{type:'ingredient',refId:'a',quantity:50}],resolve).totalMinor,400);
});

test('part ingredients and process photos remain linked through versions and confirmation',async()=>{
 const {f,api}=await setup();try{
  const item=ok(await api('/api/admin/recipes')).menu[0].items[0];
  const ing=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('양파'),category:'vegetable',unit:'g',packQuantity:1000,packPriceMinor:5000}}));
  const photo='/media/uploads/12345678-1234-1234-1234-123456789abc.jpg';
  const data={menuId:item.id,status:'selling',parts:[{id:'A',name:'양념 준비'},{id:'B',name:'조리'}],variants:[{variantId:item.variants[0].id,lines:[{type:'ingredient',refId:ing.id,quantity:50,part:'A'}]}],steps:[{part:'A',text:{ko:'양파를 썬다'},image:photo},{part:'B',text:{ko:'조리한다'},image:photo}]};
  const saved=ok(await api('/api/admin/recipes/recipe',{data}));ok(await api('/api/admin/recipes/confirm',{id:saved.id,revision:1,version:1,releaseRevision:0}));
  ok(await api('/api/admin/recipes/recipe',{id:saved.id,revision:1,data:{...data,steps:[{...data.steps[0],image:''}]}}));
  const kitchen=ok(await api('/api/recipes')).categories[0].items[0];assert.equal(kitchen.variants[0].lines[0].part,'A');assert.equal(kitchen.steps[1].part,'B');assert.equal(kitchen.steps[0].image,photo);assert.equal(kitchen.steps[1].image,photo);
  const history=ok(await api('/api/admin/recipes/history?kind=recipe&id='+saved.id)).history;assert.equal(history.find(r=>r.revision===1).after.steps[0].image,photo);assert.equal(history.find(r=>r.revision===2).after.steps[0].image,'');
  assert.equal((await api('/api/admin/recipes/recipe',{id:saved.id,revision:2,data:{...data,steps:[{part:'A',image:'javascript:alert(1)'}]}})).status,400);
 }finally{f.close()}
});

test('administrator device login lasts 365 days, upgrades legacy cookies once and respects logout/password changes',async t=>{
 const {f}=await setup();try{
  const {admin,ADMIN_SESSION_SECONDS}=await import('./server/auth.mjs');const {hex,digest}=await import('./server/security.mjs');
  f.env.APP_ORIGIN='https://fixture.example';const start=Date.now();let now=start;t.mock.method(Date,'now',()=>now);
  const password='synthetic-persistent-device',salt=crypto.getRandomValues(new Uint8Array(16));f.env.ADMIN_PASSWORD_HASH='100000:'+hex(salt)+':'+pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex');f.env.ACCOUNTS_SESSION_WRAP_KEY=hex(crypto.getRandomValues(new Uint8Array(32)));
  const login=await passwordSignIn(new Request(f.env.APP_ORIGIN+'/api/auth/password'),f.env,{username:'admin',password});const original=login.headers.get('Set-Cookie').split(';')[0];assert.equal(ADMIN_SESSION_SECONDS,365*24*60*60);assert.match(login.headers.get('Set-Cookie'),new RegExp('Max-Age='+ADMIN_SESSION_SECONDS+'; Secure; HttpOnly; SameSite=Lax'));
  const request=c=>new Request(f.env.APP_ORIGIN+'/api/admin/recipes',{headers:{Cookie:c}});
  now=start+3*60*60*1000;assert.equal((await admin(request(original),f.env)).site_id,'myengga');
  const unchanged=await worker.fetch(request(original),f.env);assert.equal(unchanged.status,200);assert.equal(unchanged.headers.get('Set-Cookie'),null);
  now=start+8*24*60*60*1000;const later=await worker.fetch(request(original),f.env);assert.equal(later.status,200);assert.equal(later.headers.get('Set-Cookie'),null);assert.equal(later.headers.get('Cache-Control'),'no-store');
  now=start+ADMIN_SESSION_SECONDS*1000-1;assert.equal((await worker.fetch(request(original),f.env)).status,200);
  now++;assert.equal((await worker.fetch(request(original),f.env)).status,401);
  now=start+8*24*60*60*1000;
  const logout=await worker.fetch(new Request(f.env.APP_ORIGIN+'/api/auth/logout',{method:'POST',headers:{Origin:f.env.APP_ORIGIN,Cookie:original}}),f.env);assert.equal(logout.status,204);assert.match(logout.headers.get('Set-Cookie'),/Max-Age=0/);assert.equal((await worker.fetch(request(''),f.env)).status,401);
  // A still-valid session from the old two-hour deployment is upgraded.
  now=start;const name='__Host-myengga_session',iv=crypto.getRandomValues(new Uint8Array(12)),key=await crypto.subtle.importKey('raw',Buffer.from(f.env.ACCOUNTS_SESSION_WRAP_KEY,'hex'),'AES-GCM',false,['encrypt']);
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(f.env.APP_ORIGIN+'|'+name)},key,new TextEncoder().encode(JSON.stringify({kind:'site-admin',credential:await digest(f.env.ADMIN_PASSWORD_HASH),expires:now+7200000})));
  const legacy=name+'='+hex(iv)+hex(new Uint8Array(encrypted)),upgrade=await worker.fetch(request(legacy),f.env);assert.equal(upgrade.status,200);assert.match(upgrade.headers.get('Set-Cookie'),new RegExp('Max-Age='+ADMIN_SESSION_SECONDS));
  now=start+8*24*60*60*1000;const upgradedCookie=upgrade.headers.get('Set-Cookie').split(';')[0];const upgraded=await worker.fetch(request(upgradedCookie),f.env);assert.equal(upgraded.status,200);assert.equal(upgraded.headers.get('Set-Cookie'),null);
  f.env.ADMIN_PASSWORD_HASH+='revoked';const revoked=await worker.fetch(request(upgradedCookie),f.env);assert.equal(revoked.status,401);assert.equal(revoked.headers.get('Set-Cookie'),null);
 }finally{f.close()}
});

test('recipe login returns to the same local page and preserves menu/category without open redirects',async()=>{
 const {recipeLoginReturn}=await import('./dist/login-return.mjs');const origin='https://myengga.m31.app';
 assert.equal(recipeLoginReturn('/admin/recipes?menu=banchan-baechu-kimchi&category=recipe-banchan#steps',origin),'/admin/recipes?menu=banchan-baechu-kimchi&category=recipe-banchan#steps');
 assert.equal(recipeLoginReturn('/recipes',origin),'/recipes');
 for(const path of [null,'','https://attacker.example','//attacker.example/admin/recipes','/\\attacker.example/admin/recipes','/admin','/api/admin/recipes','/admin/recipes/../../admin',' /admin/recipes','/admin/recipes\n'])assert.equal(recipeLoginReturn(path,origin),null);
});

test('automatic recipe codes are unique and stable after deletion, restoration and repeat reads',async()=>{
 const {f,api}=await setup();try{
  let state=ok(await api('/api/admin/recipes'));const items=state.menu.flatMap(c=>c.items),first=items[0];assert.equal(first.code,'M-0001');assert.equal(new Set(items.map(i=>i.code)).size,items.length);assert.ok(items.every(i=>/^M-\d{4,}$/.test(i.code)));
  const registry=f.sqlite.prepare("SELECT * FROM pos_records WHERE kind='recipe_code_registry'").get();assert.ok(registry);ok(await api('/api/admin/recipes'));assert.equal(f.sqlite.prepare("SELECT revision FROM pos_records WHERE kind='recipe_code_registry'").get().revision,registry.revision,'read-only repeat must not rewrite existing assignments');
  ok(await api('/api/admin/recipes/menu-item/archive',{menuId:first.id,revision:first.menuRevision}));state=ok(await api('/api/admin/recipes'));const archived=state.archived.menuItems.find(i=>i.menuId===first.id);assert.equal(archived.code,first.code);
  const created=ok(await api('/api/admin/recipes/menu-item',{categoryId:state.menu[0].id,name:name('신규 관리 코드')}));assert.ok(created.code);assert.ok(!items.some(i=>i.code===created.code),'deleted code is never reused');
  ok(await api('/api/admin/recipes/menu-item/restore',{id:archived.id,revision:archived.revision}));state=ok(await api('/api/admin/recipes'));assert.equal(state.menu[0].items.find(i=>i.id===first.id).code,first.code);
  const recipe=ok(await api('/api/admin/recipes/recipe',{data:{menuId:first.id,code:'forged',status:'selling',variants:[{variantId:first.variants[0].id,lines:[]}]}}));assert.equal(ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===recipe.id).code,first.code);
  ok(await api('/api/admin/recipes/confirm',{id:recipe.id,revision:1,version:1,releaseRevision:0}));assert.equal(ok(await api('/api/recipes')).categories[0].items[0].code,first.code);
  const history=ok(await api('/api/admin/recipes/history?kind=recipe&id='+recipe.id)).history;assert.equal(history[0].after.code,first.code);
  const {ensureRecipeCodes}=await import('./server/recipe-codes.mjs');const results=await Promise.all([ensureRecipeCodes(f.env,'fixture',['concurrent-a']),ensureRecipeCodes(f.env,'fixture',['concurrent-b'])]);const together=await ensureRecipeCodes(f.env,'fixture',['concurrent-a','concurrent-b']);assert.notEqual(together['concurrent-a'],together['concurrent-b']);assert.equal(results[0]['concurrent-a'],together['concurrent-a']);
  const other=await ensureRecipeCodes({...f.env,COMPANY_ID:'separate-company'},'fixture',['another-menu']);assert.equal(other['another-menu'],'M-0001');
 }finally{f.close()}
});

test('legacy R recipe codes become M codes without renumbering or changing the next reserved number',async()=>{
 const {f,api}=await setup();try{
  const first=ok(await api('/api/admin/recipes')).menu[0].items[0];const dal=await import('./server/pos-dal.mjs');const row=await dal.get(f.env,'recipe-code-registry','recipe_code_registry');
  const legacy={...row.body,codes:{...row.body.codes,[first.id]:'R0001'}};await dal.saveLocal(f.env,'fixture','recipe_code_registry',row.id,legacy,row,'legacy fixture');
  const migrated=ok(await api('/api/admin/recipes')).menu[0].items[0];assert.equal(migrated.id,first.id);assert.equal(migrated.code,'M-0001');const after=await dal.get(f.env,row.id,'recipe_code_registry');assert.equal(after.body.nextNumber,row.body.nextNumber);
  ok(await api('/api/admin/recipes'));assert.equal((await dal.get(f.env,row.id,'recipe_code_registry')).revision,after.revision);
 }finally{f.close()}
});

test('basic ingredient registry is selectable immediately without inventing prices or restoring archived entries',async()=>{
 const {f,api}=await setup();try{
  const state=ok(await api('/api/admin/recipes'));assert.equal(state.ingredients.length,136);assert.ok(state.ingredients.some(i=>i.category==='vegetable'&&i.name.ko==='양파'));assert.ok(state.ingredients.some(i=>i.category==='meat'));assert.ok(state.ingredients.some(i=>i.category==='herb'));assert.ok(state.ingredients.some(i=>i.category==='sauce'));
  for(const ko of ['고추장','된장','진간장','국간장','양조간장','맛소금','소금','굵은소금','꽃소금','미원','후추','소고기다시다','새우젓','연근','마늘쫑','당면','낙지'])assert.ok(state.ingredients.some(i=>i.name.ko===ko),ko);
  assert.ok(state.ingredients.every(i=>i.packPriceMinor===null&&i.unitCostMinor===null));
  const count=f.sqlite.prepare("SELECT COUNT(*) n FROM gmp_record_revisions WHERE record_type='recipe_ingredient'").get().n;ok(await api('/api/admin/recipes'));assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM gmp_record_revisions WHERE record_type='recipe_ingredient'").get().n,count);
  const item=state.menu[0].items[0],garlic=state.ingredients.find(i=>i.name.ko==='마늘');const recipe=ok(await api('/api/admin/recipes/recipe',{data:{menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[{type:'ingredient',refId:garlic.id,quantity:20}]}]}}));
  let saved=ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===recipe.id);assert.equal(saved.cost[0].complete,false);assert.equal(saved.cost[0].ratio,null);
  ok(await api('/api/admin/recipes/ingredient',{id:garlic.id,revision:garlic.revision,data:{...garlic,packQuantity:1000,packPriceMinor:5000}}));saved=ok(await api('/api/admin/recipes')).recipes.find(r=>r.id===recipe.id);assert.equal(saved.cost[0].complete,true);assert.equal(saved.cost[0].totalMinor,100);
  const salt=state.ingredients.find(i=>i.name.ko==='소금');ok(await api('/api/admin/recipes/archive',{kind:'ingredient',id:salt.id,revision:salt.revision}));const after=ok(await api('/api/admin/recipes'));assert.ok(!after.ingredients.some(i=>i.id===salt.id));assert.ok(after.archived.ingredients.some(i=>i.id===salt.id));
 }finally{f.close()}
});

test('basic ingredient initialization preserves matching user ingredients, prices and company scope',async()=>{
 const {f,api}=await setup();try{
  const added=ok(await api('/api/admin/recipes/ingredient',{data:{name:name('배추'),category:'vegetable',unit:'g',packQuantity:1000,packPriceMinor:12300}}));const state=ok(await api('/api/admin/recipes'));const cabbage=state.ingredients.filter(i=>i.name.ko==='배추');assert.equal(cabbage.length,1);assert.equal(cabbage[0].id,added.id);assert.equal(cabbage[0].revision,1);assert.equal(cabbage[0].packPriceMinor,12300);
  const {ensureIngredientStarters}=await import('./server/recipe-ingredients.mjs');await ensureIngredientStarters({...f.env,COMPANY_ID:'another-company'},'fixture');const rows=f.sqlite.prepare("SELECT COUNT(*) n FROM pos_records WHERE company_id='another-company' AND kind='recipe_ingredient'").get();assert.equal(rows.n,136);assert.equal(ok(await api('/api/admin/recipes')).ingredients.length,136);
 }finally{f.close()}
});

test('changing the unit of an ingredient or shared prep in use is rejected without altering stored quantities or prices',async()=>{
 const {f,api}=await setup();try{
  const state=ok(await api('/api/admin/recipes')),item=state.menu[0].items[0],salt=state.ingredients.find(i=>i.name.ko==='소금');
  const prep=ok(await api('/api/admin/recipes/prep',{data:{name:name('단위 보존 양념'),yieldQuantity:1000,yieldUnit:'ml',lines:[{type:'ingredient',refId:salt.id,quantity:10}]}}));
  const changed=await api('/api/admin/recipes/ingredient',{id:salt.id,revision:salt.revision,data:{...salt,unit:'ea'}});assert.equal(changed.status,409);assert.match(changed.data.error,/단위/);
  ok(await api('/api/admin/recipes/recipe',{data:{menuId:item.id,status:'selling',variants:[{variantId:item.variants[0].id,lines:[{type:'prep',refId:prep.id,quantity:20}]}]}}));
  const p=ok(await api('/api/admin/recipes')).preps.find(p=>p.id===prep.id);assert.equal((await api('/api/admin/recipes/prep',{id:p.id,revision:p.revision,data:{...p,yieldUnit:'g'}})).status,409);
  const after=ok(await api('/api/admin/recipes'));assert.equal(after.ingredients.find(i=>i.id===salt.id).unit,'g');assert.equal(after.preps.find(i=>i.id===prep.id).yieldUnit,'ml');assert.equal(after.recipes[0].variants[0].lines[0].quantity,20);
 }finally{f.close()}
});
test('an empty recipe or sauce has an incomplete cost instead of a complete zero total',()=>{
 const c=costs({menu:[],ingredients:[],preps:[{id:'p',body:{lines:[],yieldQuantity:1000}}],recipes:[{id:'r',body:{menuId:'m',variants:[{variantId:'v',lines:[]}]}}]});assert.equal(c.prep.p.complete,false);assert.equal(c.prep.p.unitMinor,null);assert.equal(c.recipe.r[0].complete,false);
});
