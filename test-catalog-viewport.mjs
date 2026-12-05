import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogPageSize,CATALOG_SWIPE_PX} from './dist/catalog-viewport.mjs';
test('catalogue opens edge to edge at phone and desktop widths without cropping A4 artwork',()=>{
 for(const [w,h] of [[390,720],[1440,800]]){
  const size=catalogPageSize(w,h,297/210);assert.equal(size.width,w);assert.ok(Math.abs(size.height-w*297/210)<1e-9);
  const fit=catalogPageSize(w,h,297/210,'page');assert.ok(fit.width<=w);assert.ok(fit.height<=h+.00001);assert.ok(Math.abs(fit.height/fit.width-297/210)<1e-12);
 }
 assert.equal(CATALOG_SWIPE_PX,22);
});
test('catalogue magnification preserves the menu page aspect',()=>{
 const size=catalogPageSize(390,720,297/210,'manual',1.5);assert.equal(size.width,585);assert.ok(Math.abs(size.height/size.width-297/210)<1e-12);
});
