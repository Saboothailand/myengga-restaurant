import test from 'node:test';import assert from 'node:assert/strict';
import {wrapPrintText,slipPageCss,openRasterSlip} from './dist/slip-print.mjs';
test('slip raster wrapping preserves all scripts, blank lines and grapheme clusters',()=>{
 const text='한글\n\nภาษาไทย မြန်မာစာ';const rows=wrapPrintText(text,s=>[...s].length,6);assert.equal(rows.join(''),text.replaceAll('\n',''));assert.equal(rows[1],'');
 const graphemes=Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment('မြန်မာภาษาไทย'),x=>x.segment);const lines=wrapPrintText(graphemes.join(''),s=>Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)).length,1);assert.deepEqual(lines,graphemes);
});
test('slip printing uses the selected driver paper instead of an invalid custom form',()=>{assert.match(slipPageCss,/size:auto/);assert.doesNotMatch(slipPageCss,/80mm auto/)});
test('unavailable print frame reports preparation failure without a popup',()=>{const previous=globalThis.document;let removed=false;globalThis.document={createElement:()=>({style:{},remove(){removed=true}}),body:{append(){}}};try{let reported;assert.equal(openRasterSlip('',(message,error)=>reported={message,error}),false);assert.equal(reported.error,true);assert.equal(removed,true)}finally{globalThis.document=previous}});
