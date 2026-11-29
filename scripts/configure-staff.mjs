// Provision only the explicitly requested shared order account; leave admin/session secrets intact.
import {readFile,writeFile,chmod} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {accessHash} from '../server/pos-auth.mjs';
let password='';for await(const chunk of process.stdin)password+=chunk.toString();password=password.trim();
if(password.length<4||password.length>100)throw Error('Provide the requested staff password through stdin.');
const hash=await accessHash(password);
let current='';try{current=await readFile('.dev.vars','utf8')}catch(e){if(e.code!=='ENOENT')throw e}
current=current.replace(/^STAFF_PASSWORD_HASH=.*(?:\n|$)/gm,'');
await writeFile('.dev.vars',current.trimEnd()+'\nSTAFF_PASSWORD_HASH='+JSON.stringify(hash)+'\n',{mode:0o600});await chmod('.dev.vars',0o600);
if(process.argv.includes('--remote')){
 const result=spawnSync(process.execPath,['../../m31-line-bot/node_modules/wrangler/bin/wrangler.js','secret','put','STAFF_PASSWORD_HASH','--config','wrangler.json'],{input:hash,encoding:'utf8',env:{...process.env,WRANGLER_LOG_PATH:'/private/tmp/myengga-staff-secret.log'}});
 if(result.status!==0)throw Error('Staff secret provisioning failed.');
}
console.log('Staff password hash configured; administrator/session secrets unchanged.');
