// User-authorized 0001–0500 order-only accounts. Produces hashes, never HR staff.
// Review the ignored SQL file, verify no matching records exist, then import once.
import {readFile,mkdir,writeFile,chmod} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {hashPassword} from '../server/pos-auth.mjs';
import {saveLocal} from '../server/pos-dal.mjs';

export function requestedAccounts(){
 return [{code:'staff',password:'S000'},...Array.from({length:500},(_,index)=>{
  const number=index+1,code=String(number).padStart(4,'0');
  return {code,password:String.fromCharCode(65+index%26)+code.slice(-3)};
 })];
}
export async function prepareOrderAccounts(env){
 for(const {code,password} of requestedAccounts()){
  await saveLocal(env,'admin-provision-order-accounts','order_account','order-account-'+code,
   {code,name:code==='staff'?'Staff':'Staff '+code,active:true,role:'staff',pin_hash:await hashPassword(env,password)},
   null,'User-authorized order account provisioning; independent of HR');
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const config=JSON.parse(await readFile('wrangler.json','utf8'));
 const statements=[];
 const quote=value=>value===null?'NULL':typeof value==='number'?String(value):"'"+String(value).replaceAll("'","''")+"'";
 const prepare=(sql,values=[])=>({bind:(...v)=>prepare(sql,v),sql,values});
 const DB={prepare,batch:async batch=>{for(const s of batch){let n=0;statements.push(s.sql.replace(/\?/g,()=>quote(s.values[n++]))+';')}return []}};
 await prepareOrderAccounts({DB,COMPANY_ID:config.vars.COMPANY_ID});
 await mkdir('.local',{recursive:true});
 const file='.local/order-accounts-provision.sql';
 await writeFile(file,statements.join('\n'),{mode:0o600});await chmod(file,0o600);
 console.log('Prepared 501 order-only password hashes and GMP revision/audit records in '+file+'. Existing IDs will fail instead of being overwritten.');
}
