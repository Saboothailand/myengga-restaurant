import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const files=readdirSync(root).filter(name=>/^test-.*\.mjs$/.test(name)).sort();
const result=spawnSync(process.execPath,['--test',...files],{cwd:root,stdio:'inherit',env:{...process.env,MYEONGGA_TEST_ENGINE:'web-v1'}});
if(result.error)throw result.error;
process.exitCode=result.status??1;
