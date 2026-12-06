import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {buildPromotionPreview} from './server/promotions-preview.mjs';
const menu=JSON.parse(fs.readFileSync(new URL('./dist/menu.json',import.meta.url)));
function render(html,lang='ko'){
 const elements=new Map();const element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:''});return elements.get(id)};
 const document={documentElement:{},getElementById:element,querySelectorAll:()=>[]};
 const storage={getItem:()=>lang,setItem:()=>{}};
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 vm.runInNewContext(script,{document,localStorage:storage});
 return {elements,document};
}
test('all 11 supplied sets render in all three languages with exact draft prices',()=>{
 const html=buildPromotionPreview(menu);
 for(const lang of ['ko','en','th','invalid']){
  const result=render(html,lang);const cards=['tiers','g-group','g-light'].map(id=>result.elements.get(id).innerHTML).join('');
  assert.equal((cards.match(/data-set=/g)||[]).length,11);
  for(const price of ['1,090','1,690','2,390','3,190','500','550','450','390','1,190','620'])assert.ok(cards.includes(price),price);
  assert.ok(result.elements.get('choose').innerHTML.includes('<li>'));
  for(const price of ['+80','+130','+270'])assert.ok(result.elements.get('upg').innerHTML.includes(price));
  assert.equal(result.document.documentElement.lang,lang==='invalid'?'ko':lang);
 }
});
test('every course has existing site photos and safe local image paths',()=>{
 const html=buildPromotionPreview(menu);const photos=JSON.parse(html.match(/const PHOTO_DATA=(.*);/)[1]);
 assert.equal(Object.keys(photos).length,11);
 for(const list of Object.values(photos)){assert.ok(list.length);for(const image of list){assert.match(image.src,/^\/assets\//);assert.ok(fs.existsSync(new URL('./dist'+image.src,import.meta.url)));}}
 const malicious=structuredClone(menu);const item=malicious.flatMap(c=>c.items).find(i=>i.ko==='삼겹살');item.image='javascript:alert(1)';item.en='</script><script>alert(1)</script>';
 assert.ok(!buildPromotionPreview(malicious).includes('javascript:alert(1)'));
 item.image='assets/samgyeopsal-v2.jpg';assert.ok(!buildPromotionPreview(malicious).includes('</script><script>alert(1)'));
});

test('public read-only preview omits administrator controls but retains all sets',()=>{
 const html=buildPromotionPreview(menu,{admin:false});
 assert.ok(!html.includes('class="discount-toggle"'));assert.ok(!html.includes('<aside class="review-note wrap">'));
 assert.equal((['tiers','g-group','g-light'].map(id=>render(html).elements.get(id).innerHTML).join('').match(/data-set=/g)||[]).length,11);
 assert.ok(html.includes('@media print{body.show-discount .off{display:none!important}}'));
});
