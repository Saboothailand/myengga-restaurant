import {defaultRequestButtons,requestGroups,validateRequestDetails as validateDetails} from '../dist/request-buttons.mjs';
import * as dal from './pos-dal.mjs';
import {need,HttpError} from './security.mjs';
export async function requestButtonPolicy(env){const record=await dal.get(env,'request-buttons','policy');return {revision:record?.revision||0,buttons:record?.body.buttons||structuredClone(defaultRequestButtons)}}
export function validateRequestButtons(input){
 need(Array.isArray(input?.buttons)&&input.buttons.length>0&&input.buttons.length<=64,400,'요청 버튼 목록을 확인하세요.');const ids=new Set();
 for(const b of input.buttons){need(b&&/^[a-z0-9-]{1,64}$/.test(b.id)&&!ids.has(b.id)&&Object.hasOwn(requestGroups,b.group)&&(b.id==='allergy'?b.group==='allergy':b.group!=='allergy')&&typeof b.hidden==='boolean'&&['ko','th','en','my'].every(l=>typeof b[l]==='string'&&b[l].trim()&&b[l].length<=100&&!/[\u0000-\u001f]/.test(b[l])),400,'요청 버튼의 이름·분류를 확인하세요.');ids.add(b.id)}
 need(input.buttons.filter(b=>b.id==='allergy').length===1,400,'알레르기 버튼을 유지하세요.');return {buttons:input.buttons.map(({id,group,ko,th,en,my,hidden})=>({id,group,ko,th,en,my,hidden}))};
}
export async function saveRequestButtons(env,actor,input){const old=await dal.get(env,'request-buttons','policy');need(input.revision===(old?.revision||0),409,'설정이 변경되었습니다. 다시 열어 주세요.');return dal.save(env,actor,'policy','request-buttons',validateRequestButtons(input),old,'요청 버튼 관리')}
export function mergeOrderRequests(order,input){const clean=validateRequestDetails(input,true);if(clean.orderNote)order.orderNote=[order.orderNote,clean.orderNote].filter(Boolean).join('\n');if(clean.orderAllergy)order.orderAllergy=[...new Set([order.orderAllergy,clean.orderAllergy].filter(Boolean))].join(' / ');}

export function validateRequestDetails(input,whole=false){try{return validateDetails(input,whole)}catch(error){throw new HttpError(error.status||400,error.message)}}
