import test from 'node:test';import assert from 'node:assert/strict';
import {bookPages,turnBook} from './dist/book-pagination.mjs';
test('desktop has one cover, then ordered pairs with no missing or duplicated pages',()=>{
 for(const total of [1,2,14,15]){
  const seen=[];let index=0;
  do{seen.push(...bookPages(index,total,true));index=turnBook(index,total,true,1);}while(index!==null);
  assert.deepEqual(seen,Array.from({length:total},(_,i)=>i));
 }
 assert.deepEqual(bookPages(0,15,true),[0]);assert.deepEqual(bookPages(2,15,true),[1,2]);
 assert.deepEqual(bookPages(14,15,true),[13,14]);assert.equal(turnBook(1,15,true,-1),0);
 assert.equal(turnBook(3,15,true,-1),1);assert.equal(turnBook(14,15,true,1),null);
});
test('phone and resizing retain the selected page without grouping or skipping',()=>{
 for(let index=0;index<15;index++)assert.deepEqual(bookPages(index,15,false),[index]);
 assert.equal(turnBook(2,15,false,1),3);assert.equal(turnBook(2,15,false,-1),1);
 assert.deepEqual(bookPages(-1,15,true),[]);assert.equal(turnBook(0,15,false,-1),null);
});
