// Standalone HTML option only. iframe transport removes this entry to avoid two prints.
import {printDocument80mm} from './print-80mm.mjs';
try{
 const result=await printDocument80mm(document,{onWarning:message=>{document.body.dataset.fontWarning=message}});
 window.dispatchEvent(new CustomEvent('kitchen-print-request',{detail:result}));
}catch(error){
 const message=document.createElement('p');message.setAttribute('role','alert');message.textContent='인쇄 실패: '+error.message;document.body.append(message);
 window.dispatchEvent(new CustomEvent('kitchen-print-error',{detail:{message:error.message}}));
}
