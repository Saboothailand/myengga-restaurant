import {build} from 'esbuild';
await build({entryPoints:['client/recipe-pdf-export.mjs'],outfile:'dist/recipe-pdf-export.mjs',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'eof'});
console.log('Built standalone recipe PDF engine.');
