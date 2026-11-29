import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
process.chdir(root);
for(const base of ['server/vendor/web-commerce','server/vendor/erp-source']){
 const provenance=JSON.parse(await readFile(base+'/PROVENANCE.json','utf8'));
 for(const file of provenance.files){
  const input=base+(base.endsWith('web-commerce')?'/source/':'/')+file.file;
  const hash=createHash('sha256').update(await readFile(input)).digest('hex');
  if(hash!==file.sha256)throw new Error('Original source changed: '+input);
 }
}
const common={bundle:true,format:'esm',target:'es2022',minify:true,legalComments:'eof',logLevel:'warning'};
await build({...common,platform:'node',entryPoints:['server/vendor/web-commerce/entry.mjs'],outfile:'server/vendor/web-commerce/engine.mjs'});
const erp='server/vendor/erp-source';
const erpOptions={...common,platform:'browser',alias:{'@':path.resolve(erp,'src')},external:['@supabase/*']};
await build({...erpOptions,entryPoints:[erp+'/hr-entry.mjs'],outfile:'dist/vendor/erp-hr.mjs'});
await writeFile('server/vendor/gmp/erp-hr.mjs',await readFile('dist/vendor/erp-hr.mjs'));
await build({...erpOptions,entryPoints:[erp+'/print-entry.mjs'],outfile:'dist/vendor/erp-payroll-print.mjs'});
await build({...erpOptions,entryPoints:[erp+'/src/lib/hr/payroll-list-buckets.ts'],outfile:'dist/payroll-list-buckets.mjs'});
await build({...common,platform:'node',alias:{'@':path.resolve('server/vendor/gmp/payroll')},entryPoints:['server/vendor/gmp/payroll/entry.mjs'],outfile:'server/vendor/gmp/payroll/payroll-engine.mjs'});
// Browser outputs must remain standalone: tree-shaken ERP database/UI helpers are not runtime dependencies.
for(const file of ['dist/vendor/erp-hr.mjs','dist/vendor/erp-payroll-print.mjs','dist/payroll-list-buckets.mjs']){
 if(/from\s*["']@supabase\//.test(await readFile(file,'utf8')))throw new Error('Unexpected external runtime import: '+file);
}
console.log('Verified original source hashes and rebuilt Web / ERP engines.');
