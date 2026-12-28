import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {fiscalFixture} from './test-support/fiscal-hotfix-fixture.mjs';
import {invoiceDriveArchive,invoiceDriveSettings} from './server/invoice-drive.mjs';
import {invoiceDriveScript} from './server/invoice-drive-script.mjs';
import worker from './server/worker.mjs';

test('only issued tax invoices enqueue once and the scoped Drive client can acknowledge them',async t=>{
 const f=await fiscalFixture();
 t.after(()=>f.close());
 Object.assign(f.env,{INVOICE_DRIVE_FOLDER_ID:'fixture_drive_folder',INVOICE_BROWSER:{},PUBLIC_ORIGIN:f.base});
 const settings='http://localhost/api/admin/invoice-drive',archive=f.base+'/api/integrations/invoice-drive';
 const viewSettings=()=>invoiceDriveSettings(new Request(settings),f.env,f.who).then(r=>r.json());
 const payload={terminalId:f.config.terminals[0].id,requestId:crypto.randomUUID(),buyer:{name:'LOCAL archive',address:'LOCAL',taxId:'0000000000000',branch:'00000'},
  policy:{vatMode:'included',vatRate:7},lines:[{name:'Food charge',quantity:1,unitPriceMinor:10700}]};
 assert.equal((await worker.fetch(new Request(settings),f.env)).status,401);
 assert.equal((await viewSettings()).pending,0);
 await f.invoke({...payload,action:'manual-invoice-preview'});
 assert.equal((await viewSettings()).pending,0);
 const input={...payload,action:'manual-invoice'};
 const issued=await f.invoke(input);
 assert.equal((await f.invoke(input)).document.id,issued.document.id);
 assert.equal((await viewSettings()).pending,1);
 await assert.rejects(()=>invoiceDriveArchive(new Request(archive),f.env),e=>e.status===401);
 const {script}=await (await invoiceDriveSettings(new Request(settings,{method:'POST',body:'{}'}),f.env,{user_id:f.who.id})).json();
 const key=script.match(/INVOICE_ARCHIVE_KEY = "([a-f0-9]{64})"/)[1];
 const call=(data,suffix='')=>invoiceDriveArchive(new Request(archive+suffix,{
  headers:{Authorization:'Bearer '+key},method:data?'POST':'GET',body:data?JSON.stringify(data):undefined
 }),f.env).then(r=>r.json());
 const {items}=await call();
 assert.deepEqual(items,[{id:issued.document.id,day:issued.document.day,filename:issued.document.number+'-original-copy.pdf'}]);
 await call({id:issued.document.id,error:'drive'});
 assert.equal((await viewSettings()).pending,1);
 await call({id:issued.document.id,fileId:'fixture_saved_pdf'});
 await call({id:issued.document.id,fileId:'fixture_saved_pdf'});
 await call({state:'ok'});
 assert.deepEqual((await call()).items,[]);
 assert.equal((await viewSettings()).state,'ok');
 assert.ok((await viewSettings()).lastSaved);
 assert.equal((await viewSettings()).pending,0);
 await assert.rejects(()=>call(null,'?id='+issued.document.id),e=>e.status===404);
});

test('Apps Script creates one original-and-copy PDF per Bangkok issue month and retries without duplication',()=>{
 const items=[{id:'a',day:'2027-01-01',filename:'TI-27-01-0001-original-copy.pdf'}];
 function folder(){
  const files=new Map(),folders=new Map(),iterator=value=>({hasNext:()=>!!value,next:()=>value});
  return {folders,files,getName:()=> 'VAT',getFoldersByName:name=>iterator(folders.get(name)),
   createFolder:name=>{const result=folder();folders.set(name,result);return result},
   getFilesByName:name=>iterator(files.get(name)),createFile:blob=>{const file={getId:()=> 'saved-pdf'};files.set(blob.name,file);return file}};
 }
 const root=folder(),triggers=[],acknowledged=[];
 let fetchPDFs=0,failAck=true;
 const context=vm.createContext({
  DriveApp:{getFolderById:()=>root},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
  ScriptApp:{getProjectTriggers:()=>triggers,newTrigger:name=>({timeBased:()=>({everyMinutes:minutes=>({create:()=>{
   assert.equal(minutes,5);triggers.push({getHandlerFunction:()=>name});
  }})})})},
  UrlFetchApp:{fetch:(url,options)=>{
   assert.equal(options.headers.Authorization,'Bearer private-fixture');
   if(url.includes('?id=')){fetchPDFs++;return {getResponseCode:()=>200,getBlob:()=>({getContentType:()=> 'application/pdf',setName:name=>({name})})}}
   if(options.payload){
    const data=JSON.parse(options.payload);
    if(data.fileId&&failAck){failAck=false;return {getResponseCode:()=>503}}
    if(data.fileId)acknowledged.push(data.id);
    return {getResponseCode:()=>200};
   }
   return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({items:items.filter(item=>!acknowledged.includes(item.id))})};
  }},
 });
 vm.runInContext(invoiceDriveScript({origin:'https://fixture.example',folder:'fixture_drive_folder',key:'private-fixture'}),context);
 vm.runInContext('setupInvoiceArchive(); setupInvoiceArchive(); syncInvoiceArchive();',context);
 assert.equal(fetchPDFs,1);
 assert.equal(triggers.length,1);
 assert.deepEqual([...root.folders.get('2027').folders.get('01').files.keys()],[items[0].filename]);
 assert.deepEqual(acknowledged,['a']);
});
