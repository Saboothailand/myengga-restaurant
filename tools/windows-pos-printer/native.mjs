import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
export async function nativeRequest(input){
 if(process.platform!=='win32')throw Error('windows_required');
 const code=await readFile(new URL('./native-spool.ps1',import.meta.url),'utf8');
 return new Promise((resolve,reject)=>{
  const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{windowsHide:true,stdio:['pipe','pipe','pipe']});let out='';
  // Do not log stdin, label contents, credentials, or provider stderr.
  child.stdout.on('data',b=>{out+=b;if(out.length>8192)child.kill()});child.stderr.resume();
  child.on('error',()=>reject(Error('native_unavailable')));
  child.on('close',code=>{try{const value=JSON.parse(out.trim().replace(/^\uFEFF/,''));resolve(value)}catch{reject(Error('native_failed'))}});
  child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(input));
 });
}
