import * as dal from './pos-dal.mjs';
import {HttpError} from './security.mjs';
const KIND='recipe_code_registry',ID='recipe-code-registry';
// One scoped, revision-checked registry reserves numbers permanently, including
// archived menu IDs. Retrying a concurrent update cannot reuse another number.
export async function ensureRecipeCodes(env,who,menuIds){
 const ids=[...new Set(menuIds.filter(Boolean))];
 for(let attempt=0;attempt<5;attempt++){
  const previous=await dal.get(env,ID,KIND),codes={...(previous?.body.codes||{})};let next=previous?.body.nextNumber||1,changed=false;
  for(const id of Object.keys(codes))if(/^R\d+$/.test(codes[id])){codes[id]='M-'+codes[id].slice(1);changed=true}
  for(const id of ids)if(!Object.hasOwn(codes,id)){codes[id]='M-'+String(next++).padStart(4,'0');changed=true}
  if(!changed)return codes;
  try{await dal.saveLocal(env,who,KIND,ID,{codes,nextNumber:next},previous,'레시피 관리 코드 자동 생성');return codes}catch(error){if(error.status!==409)throw error}
 }
 throw new HttpError(409,'관리 코드가 다른 화면에서 생성 중입니다. 다시 불러와 주세요.');
}
