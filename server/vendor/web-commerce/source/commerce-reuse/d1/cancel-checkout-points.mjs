import {insertStatement} from './transactions.mjs';
// Only unpaid, independently created Web trial orders use this release contract.
export async function planCancelledCheckoutPoints(db,current,guards,statements){
 const meta=current.metadata||{};
 if(meta.m31_trial?.run_id!=='web-public-checkout-test'||!meta.web_project_id||!['pending','awaiting_transfer','failed'].includes(current.payment_status)||current.stock_deducted_at)return;
 const expected=Number(meta.points_redeemed||0);if(!Number.isSafeInteger(expected)||expected<0)throw Error('invalid_point_release');if(!expected)return;
 if(!current.member_id)throw Error('point_member_missing');
 const member=await db.prepare('SELECT user_id FROM m31_site_members WHERE id=? AND company_id=?').bind(current.member_id,current.company_id).first();if(!member)throw Error('point_member_missing');
 const key='web_checkout_release:'+current.id,values=[current.company_id,current.id,member.user_id,current.member_id];
 const ledger=await db.prepare("SELECT count(*) AS n,COALESCE(sum(points),0) AS points FROM m31_site_member_points WHERE company_id=? AND order_id=? AND user_id=? AND member_id=? AND type='redeem'").bind(...values).first();
 if(ledger.n!==1||Number(ledger.points)!==-expected)throw Error('point_release_ledger_mismatch');
 const previous=await db.prepare("SELECT points FROM m31_site_member_points WHERE company_id=? AND order_id=? AND type='adjust' AND description=?").bind(current.company_id,current.id,key).first();if(previous){if(Number(previous.points)!==expected)throw Error('point_release_ledger_mismatch');return;}
 guards.push({sql:"(SELECT count(*) FROM m31_site_member_points WHERE company_id=? AND order_id=? AND user_id=? AND member_id=? AND type='redeem')=1 AND (SELECT sum(points) FROM m31_site_member_points WHERE company_id=? AND order_id=? AND user_id=? AND member_id=? AND type='redeem')=?",values:[...values,...values,-expected]},{sql:"NOT EXISTS(SELECT 1 FROM m31_site_member_points WHERE company_id=? AND order_id=? AND type='adjust' AND description=?)",values:[current.company_id,current.id,key]});
 statements.push(insertStatement(db,'m31_site_member_points',{company_id:current.company_id,member_id:current.member_id,user_id:member.user_id,order_id:current.id,order_number:current.order_number,type:'adjust',points:expected,description:key}));
}
