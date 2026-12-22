import {build} from 'esbuild';
import path from 'node:path';
const nodePaths=[path.resolve('packages/m31-rich-editor/node_modules')];
await build({entryPoints:['scripts/gallery-editor-entry.tsx'],outfile:'dist/vendor/m31-gallery-editor.mjs',bundle:true,format:'esm',platform:'browser',target:'es2022',jsx:'automatic',alias:{'@m31/theme-sections/storefront-routes':path.resolve('packages/m31-theme-sections/storefront-routes.ts')},minify:true,nodePaths,define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof'});
await build({entryPoints:['scripts/gallery-richtext.ts'],outfile:'server/generated/gallery-richtext.mjs',bundle:true,format:'esm',platform:'node',banner:{js:"import {createRequire} from 'node:module';const require=createRequire('/myeongga/gallery-worker.cjs');"},target:'es2022',minify:true,nodePaths,mainFields:['module','main']});
