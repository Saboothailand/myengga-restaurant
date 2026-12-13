import {translated} from './settings-copy.mjs';
import {el,field,value,btn,modal} from './pos-admin.mjs';
import {cw} from './cashier-copy.mjs';
export async function cashierAccountEditor(c,employee,refresh){
 let config=await c.api('/api/admin/pos/cashier-account?employeeId='+encodeURIComponent(employee.id));
 const {h,d}=modal(cw('manage')),form=el('form'),enabled=field(cw('allow'),'','checkbox'),username=field(cw('username'),config.username),password=field(cw('newPassword'),'','password'),message=el('p');
 enabled.input.checked=config.enabled;username.input.autocomplete='off';username.input.name='cashier-provision-badge';username.input.maxLength=40;password.input.autocomplete='new-password';password.input.name='cashier-provision-secret';password.input.minLength=8;password.input.maxLength=100;message.setAttribute('role','status');message.setAttribute('aria-live','polite');form.autocomplete='off';
 translated(h.querySelector('h2'),'manage',cw);for(const [f,key]of [[enabled,'allow'],[username,'username'],[password,'newPassword']]){const label=translated(el('span'),key,cw);f.node.firstChild.replaceWith(label)}
 const submit=translated(el('button',undefined,'primary'),'save',cw);submit.type='submit';form.append(el('p',employee.code+' · '+employee.name),translated(el('p'),'separate',cw),enabled.node,username.node,password.node,message,submit);h.append(form);d.addEventListener('close',()=>password.input.value='',{once:true});
 form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;message.textContent='';try{config=await c.post('/api/admin/pos/cashier-account',{employeeId:employee.id,revision:config.revision,enabled:enabled.input.checked,username:value(username),password:value(password)});username.input.value=config.username;message.setAttribute('role','status');translated(message,'saved',cw)}catch(e){message.setAttribute('role','alert');translated(message,e.code||e.message,cw)}finally{password.input.value='';submit.disabled=false}};
}
