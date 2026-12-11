import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './test-support/pos-fixture.mjs';
import {editorDOM} from './test-support/recipe-dom.mjs';
async function setup(options){const f=await fixture();f.sqlite.exec(await readFile('migrations/0006_recipes.sql','utf8'));return {f,ui:await editorDOM(f.env,options)}}
function start(ui){ui.run("editing={kind:'recipe',menuId:items()[0].id,record:null,draft:newRecipe(items()[0])};render()");}
test('editor input handlers save named parts, bilingual steps, quantities, photos and notes, then reload and confirm the same version',async()=>{
 const {f,ui}=await setup();try{
  assert.equal(ui.run('state.ingredients.length'),136);start(ui);await ui.click('+ 파트 추가');
  ui.input(ui.root.querySelector('[aria-label="A파트 이름"]'),'양념 준비');const part=ui.root.querySelector('.rc-part-content');
  await ui.click('+ 재료 불러오기',part);let picker=ui.root.querySelector('.rc-ingredient-picker');picker.open=true;picker.ontoggle();let search=picker.querySelector('input');ui.input(search,'고춧가루');await picker.querySelectorAll('button').find(b=>b.textContent.includes('고춧가루')).onclick();
  ui.input(ui.field('사용량 (g)'),20);await ui.click('+ 단계 추가',ui.root.querySelector('.rc-part-content'));
  ui.input(ui.root.querySelector('.rc-step').querySelector('textarea'),'고르게 섞는다');await ui.click('English',ui.root.querySelector('.rc-part-content'));ui.input(ui.root.querySelector('.rc-step').querySelector('textarea'),'Mix evenly');
  ui.select(ui.field('넣는 시간'),'duration');ui.input(ui.field('대기·숙성 시간'),12);ui.select(ui.field('시간 단위'),'hour');
  await ui.click('+ 주방 메모 추가');ui.input(ui.root.querySelector('.rc-kitchen-note').querySelector('textarea'),'1차 확인 후 사용');ui.select(ui.field('짠맛 (1–10점)'),'4');ui.input(ui.field('평가 메모'),'양념 균일함');
  ui.run("editing.draft.images=['/media/uploads/12345678-1234-1234-1234-123456789abc.jpg'];editing.draft.steps[0].image=editing.draft.images[0]");
  await ui.click('저장');assert.equal(ui.run('state.recipes.length'),1);let record=JSON.parse(ui.run('JSON.stringify(state.recipes[0])'));assert.equal(record.parts[0].name,'양념 준비');assert.equal(record.variants[0].lines[0].quantity,20);assert.equal(record.steps[0].text.en,'Mix evenly');assert.equal(record.steps[0].timing.amount,12);assert.equal(record.kitchenNotes[0],'1차 확인 후 사용');assert.equal(record.tasting.salty,4);
  await ui.reload();ui.run("editing={kind:'recipe',menuId:items()[0].id,record:structuredClone(state.recipes[0]),draft:draftFromRecipe(state.recipes[0],items()[0])};render()");assert.equal(ui.root.querySelector('[aria-label="A파트 이름"]').value,'양념 준비');assert.equal(ui.field('사용량 (g)').value,20);
  await ui.click('버전 관리');await ui.click('이 버전을 확정');assert.equal(ui.run('state.recipes[0].confirmed.version'),1);
  await ui.click('보기');await ui.click('인쇄 언어 선택');const print=ui.document.querySelector('#recipe-print-root');assert.match(print.textContent,/양념 준비/);assert.match(print.textContent,/1차 확인 후 사용/);const snapshot=ui.run('JSON.stringify(state.recipes[0])');ui.select(print.querySelector('select'),'en');assert.match(print.textContent,/Mix evenly/);assert.equal(ui.run('JSON.stringify(state.recipes[0])'),snapshot);await ui.click('인쇄',print);assert.equal(ui.printCount,1);
 }finally{f.close()}
});
test('saving a partially entered ingredient row reports the missing selection and keeps the draft',async()=>{
 const {f,ui}=await setup();try{start(ui);await ui.click('+ 재료 불러오기');ui.input(ui.field('사용량'),20);await ui.click('저장');assert.equal(ui.run('state.recipes.length'),0);assert.equal(ui.run('editing.draft.variants[0].lines.length'),1);assert.match(ui.notices.at(-1).message,/재료.*선택/);}finally{f.close()}
});
test('repeated save clicks while confirming create one record and one confirmation',async()=>{
 const {f,ui}=await setup();try{start(ui);let release;ui.setGate(new Promise(resolve=>{release=resolve}));const first=ui.click('저장'),second=ui.click('저장');release();await Promise.all([first,second]);assert.equal(ui.confirms.length,1);assert.equal(ui.requests.filter(r=>r.path==='/api/admin/recipes/recipe').length,1);}finally{f.close()}
});
test('failed save retains all input and retry can persist the same draft',async()=>{
 let fail=true;const {f,ui}=await setup({fetchHook:async(path)=>path==='/api/admin/recipes/recipe'&&fail?new Response(JSON.stringify({error:'시험 네트워크 오류'}),{status:503}):null});try{start(ui);await ui.click('+ 파트 추가');ui.input(ui.root.querySelector('[aria-label="A파트 이름"]'),'실패해도 유지');await ui.click('저장');assert.equal(ui.run('editing.draft.parts[0].name'),'실패해도 유지');assert.match(ui.notices.at(-1).message,/시험 네트워크 오류/);fail=false;await ui.click('저장');assert.equal(ui.run('state.recipes[0].parts[0].name'),'실패해도 유지');}finally{f.close()}
});
test('switching management tabs or cancelling asks before discarding changes; cost tab preserves the draft',async()=>{
 const {f,ui}=await setup();try{start(ui);await ui.click('+ 파트 추가');ui.input(ui.root.querySelector('[aria-label="A파트 이름"]'),'작업 중');ui.setChoice(false);await ui.click('재료 관리');assert.equal(ui.run('editing.draft.parts[0].name'),'작업 중');assert.equal(ui.run('tab'),'recipes');await ui.click('취소');assert.ok(ui.run('editing'));await ui.click('레시피 집계');assert.equal(ui.run('tab'),'costs');assert.equal(ui.run('editing.draft.parts[0].name'),'작업 중');await ui.click('레시피로 돌아가기');ui.setChoice(true);await ui.click('재료 관리');assert.equal(ui.run('editing'),null);assert.equal(ui.run('tab'),'ingredients');}finally{f.close()}
});
test('leaving the page warns only while there are unsaved changes',async()=>{
 const {f,ui}=await setup();try{start(ui);const handler=ui.listeners.beforeunload?.[0];assert.ok(handler);let prevented=false;const event={preventDefault(){prevented=true}};handler(event);assert.equal(prevented,false);await ui.click('+ 파트 추가');handler(event);assert.equal(prevented,true);await ui.click('저장');prevented=false;handler(event);assert.equal(prevented,false);}finally{f.close()}
});
test('actual camera-input upload API bytes remain attached to the saved step after reload',async()=>{
 const {f,ui}=await setup();try{start(ui);await ui.click('+ 파트 추가');await ui.click('+ 단계 추가',ui.root.querySelector('.rc-part-content'));const files=ui.root.querySelector('.rc-step').querySelectorAll('input').filter(n=>n.type==='file');const camera=files.find(n=>n.getAttribute('capture')==='environment');assert.ok(camera);assert.ok(files.some(n=>!n.getAttribute('capture')));
 const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXe8AAAAASUVORK5CYII=','base64');camera.files=[{size:bytes.length,type:'image/png',arrayBuffer:async()=>Uint8Array.from(bytes).buffer}];await camera.onchange();const url=ui.run('editing.draft.steps[0].image');assert.match(url,/^\/media\/uploads\/.+\.png$/);await ui.click('저장');await ui.reload();assert.equal(ui.run('state.recipes[0].steps[0].image'),url);const response=await ui.run(`api(${JSON.stringify('/api/admin/recipes/history?kind=recipe&id=')}+state.recipes[0].id)`);assert.equal(response.history[0].after.steps[0].image,url);
 assert.ok(ui.requests.some(r=>r.path==='/api/admin/upload'&&r.options.method==='POST'));
 }finally{f.close()}
});
test('ingredient editor saves purchase pricing and menu costs use the reloaded registered unit price',async()=>{
 const {f,ui}=await setup();try{await ui.click('재료 관리');let card=ui.root.querySelectorAll('.rc-recipe-card').find(c=>c.textContent.includes('진간장'));await ui.click('편집',card);ui.input(ui.field('구매 단위 양 (ml)'),1000);ui.input(ui.field('구매 가격 (바트 · 나중에 입력 가능)'),100);await ui.click('저장');await ui.reload();assert.equal(ui.run("ingredient('recipe-ingredient-jin-soy-sauce').unitCostMinor"),10);
 await ui.click('레시피');start(ui);await ui.click('+ 재료 불러오기');let picker=ui.root.querySelector('.rc-ingredient-picker');picker.open=true;picker.ontoggle();ui.input(picker.querySelector('input'),'진간장');await picker.querySelectorAll('button').find(b=>b.textContent.includes('진간장')).onclick();ui.input(ui.field('사용량 (ml)'),20);await ui.click('저장');assert.equal(ui.run('state.recipes[0].cost[0].totalMinor'),200);ui.run("editing={kind:'recipe',menuId:items()[0].id,record:state.recipes[0],draft:draftFromRecipe(state.recipes[0],items()[0])};render()");await ui.click('레시피 집계');assert.match(ui.root.textContent,/฿2\.00/);
 }finally{f.close()}
});
test('menu delete and restore controls preserve recipe contents and the automatic M code',async()=>{
 const {f,ui}=await setup();try{start(ui);await ui.click('저장');const menuId=ui.run('state.recipes[0].menuId'),code=ui.run('state.recipes[0].code'),id=ui.run('state.recipes[0].id');const card=ui.root.querySelectorAll('.rc-recipe-card').find(c=>c.textContent.includes(code));await ui.click('메뉴 삭제',card);await ui.waitFor(`!items().some(i=>i.id===${JSON.stringify(menuId)})`);assert.equal(ui.run(`items().some(i=>i.id===${JSON.stringify(menuId)})`),false);await ui.click('보관함');await ui.click('메뉴 복원');assert.equal(ui.run(`items().find(i=>i.id===${JSON.stringify(menuId)}).code`),code);assert.equal(ui.run('state.recipes[0].id'),id);
 }finally{f.close()}
});
test('cancelled confirmation releases the save lock and does not write a revision',async()=>{
 const {f,ui}=await setup();try{start(ui);ui.setChoice(false);await ui.click('저장');assert.equal(ui.requests.filter(r=>r.path==='/api/admin/recipes/recipe').length,0);assert.ok(!ui.buttons('저장')[0].disabled);ui.setChoice(true);await ui.click('저장');assert.equal(ui.run('state.recipes[0].revision'),1);}finally{f.close()}
});
test('failed reload exposes retry and restores the still-unsaved editor after connectivity returns',async()=>{
 let fail=false;const {f,ui}=await setup({fetchHook:async(path)=>path==='/api/admin/recipes'&&fail?new Response(JSON.stringify({error:'일시 연결 실패'}),{status:503}):null});try{start(ui);await ui.click('+ 파트 추가');ui.input(ui.root.querySelector('[aria-label="A파트 이름"]'),'유지할 내용');fail=true;await ui.run('load()');assert.equal(ui.run('editing.draft.parts[0].name'),'유지할 내용');fail=false;await ui.click('다시 시도');assert.equal(ui.root.querySelector('[aria-label="A파트 이름"]').value,'유지할 내용');await ui.click('저장');assert.equal(ui.run('state.recipes[0].parts[0].name'),'유지할 내용');}finally{f.close()}
});
test('zero usage is rejected by the server without clearing editor inputs or persisting a broken recipe',async()=>{
 const {f,ui}=await setup();try{start(ui);await ui.click('+ 재료 불러오기');ui.run("editing.draft.variants[0].lines[0].refId='recipe-ingredient-garlic';render()");await ui.click('저장');assert.match(ui.notices.at(-1).message,/0보다/);assert.equal(ui.run('editing.draft.variants[0].lines[0].refId'),'recipe-ingredient-garlic');assert.equal(ui.run('state.recipes.length'),0);ui.input(ui.field('사용량 (g)'),15);await ui.click('저장');assert.equal(ui.run('state.recipes[0].variants[0].lines[0].quantity'),15);}finally{f.close()}
});
test('saving or leaving during a pending photo upload is blocked, and upload completion permits save',async()=>{
 let release;const gate=new Promise(resolve=>{release=resolve});const {f,ui}=await setup({fetchHook:async path=>{if(path==='/api/admin/upload')await gate;return null}});try{start(ui);await ui.click('+ 단계 추가');const file=ui.root.querySelector('.rc-step').querySelectorAll('input').find(i=>i.type==='file');const bytes=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXe8AAAAASUVORK5CYII=','base64'));file.files=[{size:bytes.length,type:'image/png',arrayBuffer:async()=>bytes.buffer}];const upload=file.onchange();await ui.click('저장');assert.equal(ui.run('state.recipes.length'),0);assert.match(ui.notices.at(-1).message,/업로드/);await ui.click('재료 관리');assert.equal(ui.run('tab'),'recipes');release();await upload;await ui.click('저장');assert.match(ui.run('state.recipes[0].steps[0].image'),/\.png$/);}finally{release();f.close()}
});
test('kitchen reader shows the confirmed version and failed logout does not pretend the server session ended',async()=>{
 const {f,ui}=await setup();try{start(ui);await ui.click('+ 파트 추가');ui.input(ui.root.querySelector('[aria-label="A파트 이름"]'),'주방 확정본');await ui.click('+ 단계 추가',ui.root.querySelector('.rc-part-content'));ui.input(ui.root.querySelector('.rc-step').querySelector('textarea'),'확정된 조리 순서');await ui.click('저장');const recipe=ui.run('state.recipes[0]');await ui.run("api('/api/admin/recipes/confirm',{id:state.recipes[0].id,revision:1,version:1,releaseRevision:0})");let fail=true;const viewer=await editorDOM(f.env,{mode:'kitchen',pathname:'/recipes',fetchHook:async path=>path==='/api/auth/logout'&&fail?new Response(JSON.stringify({error:'로그아웃 연결 실패'}),{status:503}):null});assert.match(viewer.root.textContent,new RegExp(recipe.code));viewer.run('view.open={kind:"menu",id:data.categories[0].items[0].id};render()');assert.match(viewer.root.textContent,/주방 확정본/);const before=viewer.root.textContent;await viewer.click('로그아웃');assert.equal(viewer.root.textContent,before);assert.match(viewer.document.querySelector('#status').textContent,/로그아웃 연결 실패/);fail=false;await viewer.click('로그아웃');assert.match(viewer.root.textContent,/관리자 계정으로 로그인/);
 }finally{f.close()}
});
