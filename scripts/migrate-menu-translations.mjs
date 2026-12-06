// One-time seed-only conversion. Does not connect to D1 or any API. Idempotent.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {migrateMenuTranslations,priceVariants} from '../dist/menu-i18n.mjs';
import {menuRequestOptions,requestPresets} from '../dist/menu-requests.mjs';
import {myCategories} from '../server/menu-copy.mjs';
const root=new URL('../',import.meta.url);
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const [seed,dictionary,messages]=await Promise.all(['dist/menu.json','dist/menu-my.json','dist/locales.json'].map(read));
const {menu,unmatched,copied}=migrateMenuTranslations(seed,dictionary,messages,myCategories);
const rows=[],add=(type,id,names,filled_by,note='')=>rows.push({type,id,...names,filled_by,note});
for(const [ci,c]of menu.entries()){
 const id=c.slug||'category-'+ci;add('category',id,c.names,'Codex','기존 locales와 분류 사전에서 이관');
 for(const [mi,m]of c.items.entries()){
  const id=m.commerceId||'menu-'+ci+'-'+m.no;add('menu',id,m,'기존',copied.includes(m.no)?'기존 미얀마어 사전에서 inline my로 이관':'기존 표기 유지');
  priceVariants(m).forEach((v,i)=>add('variant',id+'-'+i,v.names,'Codex',v.names.en.startsWith('Option ')?'맥주 종류/용량 확인 필요: 가격만으로 종류를 추측하지 않음':'기본/소/대 옵션 라벨'));
  // Explicit legacy requests also receive the missing preset labels, without deleting custom fields.
  if(m.requestOptions)m.requestOptions=menuRequestOptions(m);
 }
}
for(const r of requestPresets)add('request',r.id,r,'Codex','영어 추가; 기존 한국어·태국어·미얀마어 유지');
const columns=['type','id','ko','th','en','my','filled_by','note'],escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';
await mkdir(new URL('docs/translations/',root),{recursive:true});
await writeFile(new URL('dist/menu.json',root),JSON.stringify(menu,null,2)+'\n');
await writeFile(new URL('dist/menu-translations.json',root),JSON.stringify(menu.map(c=>({...c,items:c.items.map(m=>({...m,requestOptions:menuRequestOptions(m)}))})),null,2)+'\n');
await writeFile(new URL('docs/translations/menu-translations-review.csv',root),'\uFEFF'+[columns,...rows.map(r=>columns.map(k=>r[k]))].map(r=>r.map(escape).join(',')).join('\n')+'\n');
await writeFile(new URL('docs/translations/menu-translations-summary.json',root),JSON.stringify({menuCount:menu.reduce((n,c)=>n+c.items.length,0),copiedMyanmar:copied.length,unmatched,categoryCount:menu.length,variantCount:rows.filter(r=>r.type==='variant').length,requestCount:requestPresets.length,blankCells:Object.fromEntries(['ko','th','en','my'].map(k=>[k,rows.filter(r=>!r[k]).length]))},null,2)+'\n');
console.log('Seed-only conversion:',{copied:copied.length,unmatched,rows:rows.length});
