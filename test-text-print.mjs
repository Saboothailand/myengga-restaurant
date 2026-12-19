import test from 'node:test';
import assert from 'node:assert/strict';
import {textSlipHtml,readHistory,remember,forget} from './dist/text-print-admin.mjs';
import {slipHtml} from './dist/translate-admin.mjs';
const store=(initial={})=>({data:initial,getItem(k){return this.data[k]??null},setItem(k,v){this.data[k]=v}});
test('text slip escapes input, keeps line breaks and lets the paper follow the text',()=>{
 const html=textSlipHtml('<script>alert(1)</script>\nห้ามเข้า');
 assert.ok(!html.includes('<script>'));assert.match(html,/<br>ห้ามเข้า/);assert.match(html,/size:80mm auto/);assert.doesNotMatch(html,/height:\s*\d+mm/);
 for(const slip of [html,slipHtml({input:'a',output:'b'})])assert.match(slip,/body\{width:72mm;margin:0 auto;/);
});
test('print history keeps the latest 100, moves repeats to the top and survives broken storage',()=>{
 const s=store();for(let i=0;i<105;i++)assert.equal(remember(s,'t'+i),true);
 assert.equal(readHistory(s).length,100);remember(s,'t50');
 assert.deepEqual([readHistory(s)[0].text,readHistory(s).filter(r=>r.text==='t50').length,readHistory(s).length],['t50',1,100]);
 forget(s,'t50');assert.ok(!readHistory(s).some(r=>r.text==='t50'));
 assert.deepEqual(readHistory(store({'myeongga-text-print-history':'{broken'})),[]);
 assert.deepEqual(readHistory(store({'myeongga-text-print-history':'[null,{"text":"a"},{"text":1,"at":"2026-12-19"}]'})),[]);
 assert.equal(remember({getItem:()=>null,setItem(){throw Error('full')}},'a'),false);
});
