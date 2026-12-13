import {requestGroups,requestText,requestUi,allergens,parseAllergy,encodeAllergy} from './request-buttons.mjs';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
export function requestEditor({options=[],language='ko',initial={},onChange=()=>{},whole=false,guest=false}={}){
 const tr=values=>requestText(values,language),node=el('fieldset');node.className='request-controls';node.append(el('legend',tr(whole?requestUi.whole:requestUi.requests)));
 const selected=new Set(initial.requestOptionIds||[]);let active=!!initial.allergyRequested||!!initial.allergy||selected.has('allergy');
 const allergyChoice=options.find(o=>o.id==='allergy')||requestGroups.allergy;
 const make=(text,checked,fn)=>{const label=el('label'),input=el('input');input.type='checkbox';input.checked=checked;label.className='request-chip';label.append(input,el('span',text));input.onchange=()=>{fn(input.checked);onChange()};return {label,input}};
 if(!whole)for(const group of Object.keys(requestGroups).filter(g=>g!=='allergy')){const entries=options.filter(o=>(o.group||'other')===group&&o.id!=='allergy');if(!entries.length)continue;const section=el('div');section.className='request-group';section.append(el('strong',tr(requestGroups[group])));const choices=el('div');choices.className='request-chip-list';for(const option of entries){const choice=make(tr(option),selected.has(option.id),yes=>yes?selected.add(option.id):selected.delete(option.id));choices.append(choice.label)}section.append(choices);node.append(section)}
 const box=el('section');box.className='request-allergy-input';const label=el('label',tr(requestUi.question)),custom=el('input');custom.type='text';custom.maxLength=100;custom.value=parseAllergy(initial.allergy).text;label.append(custom);const quick=el('div');quick.className='request-chip-list';const quickSelected=new Set(parseAllergy(initial.allergy).codes);
 for(const item of allergens){const text=tr(item),choice=make(text,quickSelected.has(item.id),yes=>{yes?quickSelected.add(item.id):quickSelected.delete(item.id);updateValidity()});quick.append(choice.label)}
 box.append(label,quick);const allergyButton=make(tr(allergyChoice),active,yes=>{active=yes;show();if(yes)custom.focus()});
 allergyButton.label.classList.add('request-allergy-toggle');if(whole||options.some(o=>o.id==='allergy')||active)node.append(allergyButton.label,box);
 const noteLabel=el('label',tr(requestUi.note)),note=el('textarea');note.maxLength=100;note.rows=2;note.value=initial.note||'';noteLabel.append(note);node.append(noteLabel);
 if(guest)node.append(el('p',tr(requestUi.guest)));
 const allergyValue=()=>encodeAllergy([...quickSelected],custom.value);
 function updateValidity(){const text=allergyValue();custom.setCustomValidity(active&&(!text||text.length>100)?tr(requestUi.required):'')}
 function show(){box.hidden=!active;custom.disabled=!active;for(const input of quick.querySelectorAll('input'))input.disabled=!active;updateValidity()}
 custom.oninput=()=>{updateValidity();onChange()};note.oninput=onChange;show();
 return {node,value:()=>({requestOptionIds:[...selected].filter(id=>id!=='allergy'),note:note.value,allergy:active?allergyValue():'',allergyRequested:active}),valid:()=>{updateValidity();return custom.reportValidity()&&note.reportValidity()}};
}
export const wholeRequestValue=editor=>{const v=editor.value();return {orderNote:v.note,orderAllergy:v.allergy,orderAllergyRequested:v.allergyRequested}};
