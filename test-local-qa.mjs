import test from 'node:test';
import assert from 'node:assert/strict';
import {translateAdminText as t} from './dist/admin-translations.mjs';
import {ft} from './dist/fiscal-i18n.mjs';
import {readFileSync} from 'node:fs';
test('Korean admin and cashier labels remove duplicate English while retaining EN/TH',()=>{
 for(const [source,ko]of [['층 관리 · Floors','층 관리'],['층수 / Floor number','층수'],['테이블관리 · Tables','테이블관리'],['주문 · Orders','주문'],['정산 · Sales','정산'],['출퇴근 · Attendance','출퇴근'],['급여 목록 · Payroll','급여 목록'],['주문 계정 / Order account','주문 계정'],['Course & Set · 관리자 검토','코스·세트 · 관리자 검토'],['주방 인쇄 설정 · Kitchen printing','주방 인쇄 설정'],['Kitchen: Waiting for kitchen (1)','주방: 주방 대기 (1)']]){
  assert.equal(t(source,'ko'),ko,source);for(const lang of ['en','th'])assert.ok(!/[가-힣]/.test(t(source,lang)),source+' '+lang);
 }
 assert.equal(t('Waiting for kitchen (3)','ko'),'주방 대기 (3)');
 assert.equal(t('Kitchen: —','ko'),'주방: —');
});
test('checkout failure guidance is available in all four UI languages',()=>{for(const lang of ['ko','en','th','my'])for(const key of ['loadFailed','promptpay_setup','qr_confirm'])assert.notEqual(ft(key,lang),key)});
test('local browser regression covers fail-safe actions, top dialog errors, cart retention and responsive categories',()=>{
 const r=JSON.parse(readFileSync('docs/previews/local-qa/ui-check.json'));assert.equal(r.origin,'http://127.0.0.1:8147');assert.equal(r.errors.length,0);assert.ok(r.results.length>70);assert.ok(r.results.every(x=>x.passed));for(const name of ['fiscal failure retains correction and cancel','fiscal failure does not expose legacy settle fallback','server qr_confirm visible in top modal','409 keeps basket and opens cart','refresh shows retained cart without doubling','cash checkout writes a receipt only to fixture','equal split preserves total and separate receipts'])assert.ok(r.results.some(r=>r.name===name&&r.passed),name);
});
