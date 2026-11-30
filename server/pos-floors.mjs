import * as dal from './pos-dal.mjs';
import {need} from './security.mjs';

export const validFloor=number=>Number.isInteger(number)&&number>=1&&number<=999;
export async function floors(env){
 const records=(await env.DB.prepare("SELECT id,body,revision,deleted_at FROM pos_records WHERE company_id=? AND site_id=? AND kind='floor'").bind(dal.company(env),dal.site).all()).results||[];
 const saved=new Map(records.map(r=>[JSON.parse(r.body).number,r]));
 const numbers=new Set([1,2,...(await dal.list(env,'table')).map(t=>t.body.floor),...saved.keys()]);
 return [...numbers].filter(validFloor).sort((a,b)=>a-b).flatMap(number=>{
  const r=saved.get(number);if(r?.deleted_at)return [];
  return [{id:r?.id||'floor-'+number,number,revision:r?.revision||0}];
 });
}
export async function requireFloor(env,number){need(validFloor(number)&&(await floors(env)).some(f=>f.number===number),400,'등록된 층을 선택해 주세요.');}
export async function saveFloor(env,actor,input){
 const number=Number(input.number);need(validFloor(number),400,'층수는 1~999 사이의 정수로 입력해 주세요.');
 const id='floor-'+number,old=await dal.get(env,id,'floor');
 if(input.remove){
  need((await floors(env)).some(f=>f.number===number),404,'층을 찾을 수 없습니다.');
  need((old?.revision||0)===input.revision,409,'층 정보가 변경되었습니다. 다시 확인해 주세요.');
  need(!(await dal.list(env,'table')).some(t=>t.body.floor===number),409,'이 층의 테이블을 먼저 삭제하거나 다른 층으로 옮겨 주세요.');
  await dal.save(env,actor,'floor',id,{number,name:number+'층'},old,'층 삭제 · 보관함 이동',true);
  return;
 }
 need(!(await floors(env)).some(f=>f.number===number),409,'이미 등록된 층입니다.');
 const archived=await env.DB.prepare("SELECT id FROM pos_records WHERE company_id=? AND site_id=? AND id=? AND kind='floor'").bind(dal.company(env),dal.site,id).first();
 need(!archived,409,'삭제된 층은 보관함에서 복원해 주세요.');
 await dal.save(env,actor,'floor',id,{number,name:number+'층'},null,'층 추가');
}
