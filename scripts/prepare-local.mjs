import {readFile,writeFile,chmod} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
process.chdir(root);
if(Number(process.versions.node.split('.')[0])<22||(Number(process.versions.node.split('.')[0])===22&&Number(process.versions.node.split('.')[1])<13))throw Error('Node.js 22 이상을 설치해 주세요.');
const config=JSON.parse(await readFile('wrangler.json','utf8'));
// Isolated local preview. Never run remote provisioning or copy production records.
delete config.account_id;delete config.routes;delete config.triggers;
config.workers_dev=false;config.preview_urls=false;
config.vars={...config.vars,APP_ORIGIN:'http://localhost:8147',PUBLIC_ORIGIN:'http://localhost:8147',COMPANY_ID:'myengga-local',LOCAL_ADMIN:'true',ORDER_DEVICE_REQUIRED:'false',STAFF_USERNAME:'staff'};
try{await readFile('wrangler.local.json')}catch(e){if(e.code!=='ENOENT')throw e;await writeFile('wrangler.local.json',JSON.stringify(config,null,2)+'\n')}
let secrets='';try{secrets=await readFile('.dev.vars','utf8')}catch(e){if(e.code!=='ENOENT')throw e}
if(!/^ACCOUNTS_SESSION_WRAP_KEY=/m.test(secrets))secrets+='\nACCOUNTS_SESSION_WRAP_KEY='+JSON.stringify(randomBytes(32).toString('hex'))+'\n';
await writeFile('.dev.vars',secrets,{mode:0o600});await chmod('.dev.vars',0o600);
console.log('로컬 미리보기 설정 준비 완료. 운영 데이터와 비밀 설정은 변경하지 않았습니다.');
