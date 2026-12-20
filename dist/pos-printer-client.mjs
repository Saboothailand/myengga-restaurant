const endpoint='http://127.0.0.1:17847',storageKey='myeongga-pos-printer-v1',protocol='myeongga-pos-print-v1';
const t=s=>window.MGAdminLanguage?.t(s)||s;
export function readPosPrinterConnection(storage=globalThis.localStorage){try{const v=JSON.parse(storage.getItem(storageKey)||'null');return v?.protocol===protocol&&/^[a-f0-9]{64}$/.test(v.token||'')&&typeof v.printer==='string'?v:null}catch{return null}}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function request(cfg,path,body){
 const response=await fetch(endpoint+path,{method:body?'POST':'GET',mode:'cors',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+cfg.token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)});
 let value;try{value=await response.json()}catch{throw Error(t('프린터 연결 프로그램의 응답을 확인하지 못했습니다.'))}
 if(!response.ok){const errors={not_paired:'프린터 연결을 다시 해 주세요.',printer_busy:'프린터가 이전 작업을 처리 중입니다. 출력물을 확인한 뒤 다시 시도하세요.',rate_limit:'인쇄 요청이 많습니다. 잠시 후 다시 시도하세요.',invalid_bitmap:'인쇄 문서 크기를 확인해 주세요.'};throw Error(t(errors[value.error]||'프린터 연결 프로그램의 응답을 확인하지 못했습니다.'))}return value;
}
export function packMonochrome(rgba,width,height){
 if(!Number.isInteger(width)||width<1||width>560||!Number.isInteger(height)||height<1||height>512||rgba.length!==width*height*4)throw Error('invalid_bitmap');
 const stride=Math.ceil(width/8),packed=new Uint8Array(stride*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4,alpha=rgba[i+3]/255;const brightness=(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2])*alpha+255*(1-alpha);if(brightness<160)packed[y*stride+(x>>3)]|=128>>(x&7)}return packed;
}
const base64=bytes=>{let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s)};
export function bitmapBands(doc){
 const bands=[];let total=0;
 for(const node of doc.querySelector('.slip-raster').children){
  if(node.tagName==='HR'){const data=new Uint8Array(70*3).fill(255);bands.push({width:560,height:3,data:base64(data)});total+=3;continue}
  if(node.tagName!=='IMG')continue;
  const canvas=doc.createElement('canvas');canvas.width=node.naturalWidth;canvas.height=node.naturalHeight;const ctx=canvas.getContext('2d');if(!ctx)throw Error(t('인쇄 이미지를 만들 수 없습니다.'));ctx.drawImage(node,0,0);
  const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);bands.push({width:canvas.width,height:canvas.height,data:base64(packMonochrome(data,canvas.width,canvas.height))});total+=canvas.height;
 }
 if(!bands.length||total>16384||bands.length>400)throw Error(t('인쇄 문서 크기를 확인해 주세요.'));return bands;
}
let printing=false;
export function openPosPrinterSlip(html,notify,rasterize,cfg=readPosPrinterConnection()){
 if(!cfg)return false;
 if(printing){notify(t('프린터가 이전 작업을 처리 중입니다. 출력물을 확인한 뒤 다시 시도하세요.'),true);return false}
 printing=true;const frame=document.createElement('iframe');frame.title='POS print preparation';frame.style.cssText='position:fixed;left:-10000px;top:0;width:80mm;height:1px;border:0';document.body.append(frame);const doc=frame.contentDocument;
 if(!doc){frame.remove();printing=false;notify(t('인쇄 준비에 실패했습니다. 다시 시도해 주세요.'),true);return false}
 doc.open();doc.write(html);doc.close();
 Promise.resolve().then(()=>rasterize(doc)).then(async()=>{
  // An unknown submission is never automatically resent or sent to browser printing.
  const job={id:crypto.randomUUID(),bands:bitmapBands(doc)};
  let result=await request(cfg,'/print',job);
  for(let i=0;result.status==='submitting'&&i<40;i++){await delay(500);result=await request(cfg,'/jobs/'+job.id)}
  if(result.status==='submitted'){await delay(800);result=await request(cfg,'/jobs/'+job.id)}
  if(result.status==='queue_error')throw Error(t('Windows 대기열 오류')+' ('+Number(result.queueFlags)+')');
  if(result.status==='submitted'){notify(t('Windows 프린터 대기열에 전송했습니다. 실제 출력물을 확인하세요.'));return}
  if(result.status==='failed')throw Error(t('Windows 프린터 연결 오류')+' ('+(Number(result.win32Code)||0)+', '+String(result.stage||'native')+')');
  throw Error(t('인쇄 전송 결과가 미확인입니다. 다시 누르기 전에 프린터와 대기열을 확인하세요.'));
 }).catch(error=>{const network=['TypeError','TimeoutError','AbortError'].includes(error.name);notify(network?t('인쇄 연결 또는 전송 결과를 확인하지 못했습니다. 연결 프로그램과 대기열을 확인하세요.'):error.message,true)}).finally(()=>{frame.remove();printing=false});return true;
}
export async function mountPosPrinterConnection(host,notify){
 const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent=t('프린터 연결');details.append(summary);host.append(details);
 const status=document.createElement('p');details.append(status);const actions=document.createElement('div');actions.className='actions';details.append(actions);
 const setup=document.createElement('a');setup.textContent=t('이 PC의 프린터 연결');setup.href=endpoint+'/setup?lang='+(['ko','en','th'].includes(document.documentElement.lang)?document.documentElement.lang:'ko');setup.target='_blank';setup.rel='noopener noreferrer';setup.className='button';
 const download=document.createElement('a');download.textContent=t('Windows 연결 프로그램 받기');download.href='/downloads/myeongga-pos-printer.zip';download.download='myeongga-pos-printer.zip';download.className='button';
 const remove=document.createElement('button');remove.type='button';remove.textContent=t('프린터 연결 해제');
 const draw=()=>{const cfg=readPosPrinterConnection();status.textContent=cfg?t('Windows 직접 인쇄')+' · '+cfg.printer:t('미연결 · 브라우저 인쇄');remove.hidden=!cfg};
 remove.onclick=()=>{try{localStorage.removeItem(storageKey);draw()}catch{notify(t('프린터 연결을 저장하지 못했습니다.'),true)}};
 actions.append(download,setup,remove);const hint=document.createElement('p');hint.className='muted';hint.textContent=t('매장 PC에서 연결 프로그램을 한 번 실행한 뒤 연결하세요. 기존 드라이버와 포트는 변경하지 않습니다.');details.append(hint);draw();
 const hash=location.hash.match(/^#myeongga-printer=([a-f0-9]{64})$/);
 if(hash){
  // Remove the pairing token from URL history before making any request. It never goes to the site server.
  history.replaceState(null,'',location.pathname+location.search);details.open=true;
  try{const token=hash[1],health=await request({token},'/health');if(health.protocol!==protocol||health.status!=='ready'||typeof health.printer!=='string')throw Error(t('프린터 연결 프로그램의 응답을 확인하지 못했습니다.'));localStorage.setItem(storageKey,JSON.stringify({protocol,token,printer:health.printer}));draw();notify(t('이 PC의 Windows 프린터를 연결했습니다.'))}
  catch{notify(t('프린터 연결에 실패했습니다. 연결 프로그램과 로컬 네트워크 허용을 확인하세요.'),true)}
 }
}
