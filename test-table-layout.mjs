import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './test-support/pos-fixture.mjs';
import {posAPI} from './server/pos-api.mjs';
import * as dal from './server/pos-dal.mjs';
import {catalog} from './server/pos-catalog.mjs';
import {layoutText} from './dist/table-layout.mjs';
import {tableLayout} from './server/table-layout.mjs';
test('confirmed layout has unique numeric identities, adjacent pairs, and connecting rooms',async()=>{
 const {tables}=JSON.parse(await readFile('config/table-layout.json','utf8'));
 assert.equal(tables.length,24);assert.equal(new Set(tables.map(t=>t.number)).size,24);
 assert.deepEqual([1,2,3].map(f=>tables.filter(t=>t.floor===f).length),[8,10,6]);
 for(const t of tables){for(const n of t.adjacentNumbers){const other=tables.find(x=>x.floor===t.floor&&x.number===n);assert.ok(other?.adjacentNumbers.includes(t.number))}}
 assert.deepEqual(tables.filter(t=>t.room==='A').map(t=>t.number),['15','16']);
 assert.deepEqual(tables.filter(t=>t.room==='B').map(t=>t.number),['17','18']);
 assert.deepEqual(tables.find(t=>t.number==='21').connectedRooms,[]);
 for(const n of ['22','23','24'])assert.deepEqual(tables.find(t=>t.number===n).connectedRooms,['3/2','3/3','3/4']);
 for(const lang of ['ko','th','my','en'])assert.match(layoutText(tables[14],lang),/A.*16.*A \+ B/);
 for(const invalid of [{room:8},{room:'a'.repeat(41)},{adjacentNumbers:'7'},{connectedRooms:['']},{adjacentNumbers:['x'.repeat(21)]}])assert.throws(()=>tableLayout(invalid),e=>e.status===400);
});
test('table layout edits preserve identity, history and the seating snapshot of existing orders',async()=>{
 const f=await fixture({engine:'web-v1'});try{
  const api=async data=>{const r=await posAPI(new Request('http://127.0.0.1/api/admin/pos/table',{method:'POST',headers:{Origin:'http://127.0.0.1','Content-Type':'application/json'},body:JSON.stringify(data)}),{...f.env,LOCAL_ADMIN:'true'});return r.json()};
  await api({id:f.table.id,revision:1,floor:1,number:'7',room:'A',adjacentNumbers:['8'],connectedRooms:['A','B']});
  let t=await dal.get(f.env,f.table.id,'table');assert.equal(t.revision,2);assert.equal(t.body.number,'7');assert.equal(t.body.room,'A');
  const config=(await f.call('/api/pos/config')).data;assert.deepEqual(config.tables.find(t=>t.id===f.table.id).adjacentNumbers,['8']);
  const c=await catalog(f.env),o=(await f.call('/api/pos/orders',{requestId:crypto.randomUUID(),tableId:t.id,catalogVersion:c.version,items:[{menuId:c.categories[0].items[0].variants[0].id,quantity:1,unit:'portion'}]})).data.order;
  assert.equal(o.table.room,'A');assert.deepEqual(o.table.connectedRooms,['A','B']);
  await api({id:t.id,revision:2,floor:1,number:'7',room:'B'});t=await dal.get(f.env,t.id,'table');assert.deepEqual(t.body.adjacentNumbers,['8']);assert.equal(t.body.room,'B');
  assert.equal((await dal.get(f.env,o.id,'order')).body.table.room,'A');
  await assert.rejects(()=>f.call('/api/admin/pos/table',{id:t.id,revision:3,floor:1,number:'7',room:'X'}),e=>e.status===401);
  await assert.rejects(()=>api({id:t.id,revision:2,floor:1,number:'7'}),e=>e.status===409);
  assert.ok((await dal.history(f.env,'fixture','table',t.id)).revisions.length>=3);
 }finally{f.close()}
});
