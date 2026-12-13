// Approval credentials are single-use. Login forms never call this helper.
export function protectApproval(code,password){
 const fields=[code.input,password.input];
 code.input.name='approval-badge-entry';code.input.id='approval-badge-'+crypto.randomUUID();code.input.autocomplete='off';code.input.inputMode='numeric';code.input.setAttribute?.('inputmode','numeric');
 password.input.name='approval-once-secret';password.input.id='approval-once-'+crypto.randomUUID();password.input.autocomplete='new-password';
 for(const input of fields){input.value='';input.readOnly=true;input.addEventListener('focus',()=>{if(input.readOnly){input.value='';input.readOnly=false}})}
 const clear=()=>{for(const i of fields)i.value=''};
 queueMicrotask(()=>{const dialog=password.input.closest?.('dialog');if(dialog)dialog.addEventListener('close',clear,{once:true})});
 return clear;
}
export function approvalPayload(code,password){const data={approverCode:code.input.value,password:password.input.value};code.input.value='';password.input.value='';return data}
