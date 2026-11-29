import {applyReleaseSnapshot,applyRestockSnapshot} from '../cloudflare/packages/m31-order-core/src/inventory-math.ts';
import {insertStatement} from './transactions.mjs';
// Original reconcileCancelledOrderInventory branch and operation keys.
export async function planCancelledInventory(db,current,guards,statements){
 const companyId=current.company_id,orderId=current.id,planned=new Map();
 const items=await db.prepare('SELECT oi.*,p.track_inventory FROM m31_shop_order_items oi JOIN m31_shop_products p ON p.id=oi.product_id AND p.company_id=oi.company_id WHERE oi.order_id=? AND oi.company_id=?').bind(orderId,companyId).all();
 for(const item of items.results||[]){const webUnpaid=current.metadata?.m31_trial?.run_id==='web-public-checkout-test'&&!current.stock_deducted_at;if(!item.track_inventory&&!webUnpaid)continue;const unit=await db.prepare('SELECT id FROM m31_shop_inventory_units WHERE company_id=? AND variant_id=?').bind(companyId,item.variant_id).first();if(!unit){if(webUnpaid&&await db.prepare('SELECT id FROM m31_shop_stock_moves WHERE company_id=? AND operation_key=?').bind(companyId,`order-reserve:${orderId}:${item.variant_id}`).first())throw Error('reserved_inventory_unit_missing');continue;}
  const key=current.stock_deducted_at?`order-restock:${orderId}:${item.id}`:`order-reserve-release:${orderId}:${item.variant_id}`;
  const already=await db.prepare('SELECT id FROM m31_shop_stock_moves WHERE company_id=? AND operation_key=?').bind(companyId,key).first();if(already)continue;
  if(!current.stock_deducted_at){const reserved=await db.prepare('SELECT id FROM m31_shop_stock_moves WHERE company_id=? AND operation_key=?').bind(companyId,`order-reserve:${orderId}:${item.variant_id}`).first();if(!reserved)continue;}
  let before=planned.get(unit.id);if(!before){before=await db.prepare('SELECT qty_on_hand,qty_reserved FROM m31_shop_inventory_balances WHERE company_id=? AND unit_id=?').bind(companyId,unit.id).first();if(!before)throw Error('inventory_not_found');guards.push({sql:'EXISTS(SELECT 1 FROM m31_shop_inventory_balances WHERE company_id=? AND unit_id=? AND qty_on_hand=? AND qty_reserved=?)',values:[companyId,unit.id,before.qty_on_hand,before.qty_reserved]});}
  const restock=!!current.stock_deducted_at,next=restock?applyRestockSnapshot(before,item.quantity):applyReleaseSnapshot(before,item.quantity);planned.set(unit.id,next);
  statements.push(insertStatement(db,'m31_shop_stock_moves',{company_id:companyId,unit_id:unit.id,operation_key:key,delta:restock?item.quantity:-item.quantity,qty_before:restock?before.qty_on_hand:before.qty_reserved,qty_after:restock?next.qty_on_hand:next.qty_reserved,move_type:restock?'order_restock':'order_release',order_id:orderId,note:`Order cancelled — ${restock?'restock':'release reserve'} ${orderId}`}));
  statements.push(db.prepare("UPDATE m31_shop_inventory_balances SET qty_on_hand=?,qty_reserved=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE company_id=? AND unit_id=?").bind(next.qty_on_hand,next.qty_reserved,companyId,unit.id));
 }
}
