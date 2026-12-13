import {tx} from './tenth-copy.mjs';
const language=()=>document.documentElement.lang||'ko';
export function columnAlignment(header,values=[]){
 if(/관리|상태|승인$|Actions|Status|จัดการ|สถานะ/i.test(header))return 'center';
 if(/금액|공급가액|합계|매출|가격|원가|인건비|수량|재고|수수료|입금|이익|최소|좌석 수|%|THB|Amount|Supply|Total|Price|Cost|Qty|Quantity|Sales|Stock|Profit|Fee|Seats|ต้นทุน|ยอด|จำนวน|รายได้|ราคา|คงเหลือ|กำไร|ค่าแรง|ค่าธรรมเนียม/i.test(header)&&!(/날짜|일자|메모|사유|Name|이름|직원번호|Name/i.test(header)))return 'right';
 return values.length&&values.every(v=>/^[-−+]?\d[\d,.]*(?:\s*(?:g|ml|개|pcs|ชิ้น|กรัม|มล\.|฿|%))?$/.test(v.trim())||v==='—')?'right':'left';
}
export function normalizeAdminLayout(root){
 for(const table of root.querySelectorAll('table')){const rows=[...table.rows];if(!rows.length)continue;const heads=[...rows[0].cells];if(rows.length===1){const row=table.insertRow(),cell=row.insertCell();cell.colSpan=heads.length;cell.className='admin-empty';cell.textContent=tx('empty',language())}
 heads.forEach((head,index)=>{const data=[...table.rows].slice(1).filter(r=>!r.querySelector('.admin-empty')),values=data.map(r=>r.cells[index]?.textContent||''),mode=columnAlignment(head.textContent,values);for(const cell of [head,...data.map(r=>r.cells[index]).filter(Boolean)]){const wanted='admin-align-'+mode;if(!cell.classList.contains(wanted)){cell.classList.remove('admin-align-right','admin-align-left','admin-align-center');cell.classList.add(wanted)}}});
 }
 for(const amount of root.querySelectorAll('.summary .card>strong')){amount.style.fontSize='';let size=parseFloat(getComputedStyle(amount).fontSize);while(amount.scrollWidth>amount.clientWidth&&size>12){size-=1;amount.style.fontSize=size+'px'}}
 for(const e of root.querySelectorAll('.summary .card>span,.summary .card>p,.summary .card>small'))if(e.title!==e.textContent)e.title=e.textContent;
 // Wrap only consecutive direct-child controls; retain nodes, handlers and field values.
 for(const parent of [root,...root.querySelectorAll('.pos-admin,details,.pos-dialog>div')]){
  if(parent.classList.contains('admin-actions')||parent.classList.contains('admin-toolbar'))continue;
  for(const child of [...parent.children]){
   if(child.parentElement!==parent)continue;
   if(child.tagName==='LABEL'&&child.querySelector('input[type=date],input[type=month]')){let bar=child.previousElementSibling;if(!bar?.classList.contains('admin-toolbar')){bar=document.createElement('div');bar.className='admin-toolbar';child.before(bar)}bar.append(child)}
   if(child.tagName!=='BUTTON')continue;
   if(child.textContent.match(/CSV|인쇄|Print|พิมพ์/i)&&child.previousElementSibling?.classList.contains('table-wrap')){const wrap=child.previousElementSibling,bar=document.createElement('div');bar.className='admin-actions admin-export-toolbar';wrap.before(bar);let next=child;while(next?.tagName==='BUTTON'&&/CSV|인쇄|Print|พิมพ์/i.test(next.textContent)){const after=next.nextElementSibling;bar.append(next);next=after}continue}
   const previous=child.previousElementSibling;if(previous?.classList.contains('admin-actions')||previous?.classList.contains('admin-toolbar'))previous.append(child);else {const bar=document.createElement('div');bar.className='admin-actions';child.before(bar);bar.append(child)}
  }
 }
}
let scheduled=false;const run=()=>{scheduled=false;const root=document.querySelector('#editor')||document.querySelector('#desk-board')||document.querySelector('#rc-root');if(root)normalizeAdminLayout(root)};
if(typeof document!=='undefined'){const observer=new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(run)}});observer.observe(document.body,{childList:true,subtree:true});run();}
