import assert from 'node:assert/strict';
const root='http://127.0.0.1:8147',headers={Origin:root,'Content-Type':'application/json'};async function call(path,opts={}){const r=await fetch(root+path,{...opts,headers:{...headers,...opts.headers}});return {status:r.status,data:await r.json()}}
const s=await call('/api/admin/state');assert.equal(s.status,200);const original=structuredClone(s.data.documents.menu);const changed=structuredClone(original);changed.body[0].items[0].price='751';
const save=await call('/api/admin/document',{method:'PUT',body:JSON.stringify({key:'menu',...changed})});assert.equal(save.status,200);const publicMenu=await call('/menu.json');assert.equal(publicMenu.data[0].items[0].price,'751');
const conflict=await call('/api/admin/document',{method:'PUT',body:JSON.stringify({key:'menu',...original})});assert.equal(conflict.status,409);
const restore=await call('/api/admin/document',{method:'PUT',body:JSON.stringify({key:'menu',body:original.body,revision:save.data.revision})});assert.equal(restore.status,200);
const noConsent=await call('/api/visit-stats',{method:'POST',body:JSON.stringify({path:'/menu.html'})});assert.equal(noConsent.status,403);
const upload=await call('/api/admin/upload',{method:'POST',body:'<svg><script>alert(1)</script></svg>',headers:{'Content-Type':'image/svg+xml'}});assert.equal(upload.status,415);
const publicSite=await call('/api/public/site');assert.equal(publicSite.data.settings.restaurantEmail,undefined);const cross=await call('/api/admin/document',{method:'PUT',headers:{Origin:'https://evil.example'},body:'{}'});assert.equal(cross.status,403);
const {readFile}=await import('node:fs/promises');const image=await readFile('dist/assets/galbi-plated-v2.jpg');const sent=await fetch(root+'/api/admin/upload',{method:'POST',headers:{Origin:root,'Content-Type':'image/jpeg'},body:image});assert.equal(sent.status,201);const media=await sent.json();const fetched=await fetch(root+media.url);assert.equal(fetched.status,200);assert.equal(fetched.headers.get('Content-Type'),'image/jpeg');
console.log('Local D1 save/public read/stale conflict/restore, consent gate, SVG refusal, private settings and CSRF: PASS');
