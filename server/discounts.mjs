import {discountAmounts,repriceDiscounts} from '../dist/operations-math.mjs';
import {need,body,json} from './security.mjs';
import * as dal from './pos-dal.mjs';
import {employeeByCode} from './pos-dal.mjs';
import {employeePassword} from './pos-auth.mjs';
import {passwordSignIn} from './auth.mjs';
import {assertPaymentOpen} from './finance.mjs';
export const discountReasons=['regular','service','staff_meal','complaint','promotion','other'];
export async function applyDiscount(req,env,who,input){
 need(who.admin||['cashier','manager'].includes(who.role),403);const old=await dal.get(env,input.id,'order');need(old&&old.revision===input.revision,409);need(!old.body.fiscalPayments?.length,409,'fiscal_order_locked');need(['pending','confirmed'].includes(old.body.status)&&old.body.paymentStatus!=='confirmed',409,'결제 전 매장 주문만 할인할 수 있습니다.');await assertPaymentOpen(env,old.body);need(discountReasons.includes(input.reason)&&typeof(input.note||'')==='string'&&(input.note||'').length<=300&&(input.reason!=='other'||input.note?.trim()),400,'할인 사유를 입력하세요.');
 let approver;if(who.admin&&!input.approverCode){await passwordSignIn(req,env,{username:'admin',password:input.password});approver=who}else{const employee=await employeeByCode(env,String(input.approverCode||'').trim());need(employee?.body.active&&employee.body.role==='manager',403,'매니저 승인이 필요합니다.');approver=await employeePassword(req,env,employee,input.password||'')}
 const data=structuredClone(old.body);let finance;try{finance=discountAmounts(data,input)}catch(e){need(false,400,e.message)}
 const discount={lineId:input.lineId||'',type:input.type,value:input.value||0,reason:input.reason,note:input.note||'',amountMinor:finance.discountMinor,enteredBy:{id:who.id,code:who.code,name:who.name},approvedBy:{id:approver.id,code:approver.code,name:approver.name},at:new Date().toISOString()};
 data.discount=discount;data.discounts=[...(data.discounts||[]).filter(d=>d.lineId!==discount.lineId),discount];data.finance=repriceDiscounts(data);data.events=[...(data.events||[]),{action:'discount',at:discount.at,requestedBy:{employee:discount.enteredBy},approvedBy:discount.approvedBy,reason:discount.reason,discount}];data.lastAction={action:'discount',at:discount.at};return dal.save(env,who.id,'order',old.id,data,old,'할인·서비스 승인 · '+input.reason);
}
export async function discountAPI(req,env,who){const p=new URL(req.url).pathname.replace('/api/admin/pos/','/api/pos/');if(p!=='/api/pos/discount')return null;need(req.method==='POST',405);return json(await applyDiscount(req,env,who,await body(req,8192)))}
