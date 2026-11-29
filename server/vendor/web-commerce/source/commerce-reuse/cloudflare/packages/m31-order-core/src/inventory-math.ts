export type InventoryBalanceSnapshot = {
  qty_on_hand: number
  qty_reserved: number
}

export function computeAvailableQty(balance: InventoryBalanceSnapshot): number {
  return Math.max(0, balance.qty_on_hand - balance.qty_reserved)
}

export function applyReleaseSnapshot(
  balance: InventoryBalanceSnapshot,
  qty: number,
): InventoryBalanceSnapshot {
  const nextReserved = balance.qty_reserved - qty
  if (nextReserved < 0) throw new Error('release qty exceeds reserved')
  return { qty_on_hand: balance.qty_on_hand, qty_reserved: nextReserved }
}

export function applyRestockSnapshot(
  balance: InventoryBalanceSnapshot,
  qty: number,
): InventoryBalanceSnapshot {
  return { qty_on_hand: balance.qty_on_hand + qty, qty_reserved: balance.qty_reserved }
}

export function applyConsumeSnapshot(
  balance: InventoryBalanceSnapshot,
  qty: number,
): InventoryBalanceSnapshot {
  const nextOnHand = balance.qty_on_hand - qty
  const nextReserved = balance.qty_reserved - qty
  if (nextOnHand < 0 || nextReserved < 0) throw new Error('consume qty exceeds on-hand or reserved')
  return { qty_on_hand: nextOnHand, qty_reserved: nextReserved }
}

export function releaseOperationKey(orderId: string, variantId: string): string {
  return `order-reserve-release:${orderId}:${variantId}`
}

export function reserveOperationKey(orderId: string, variantId: string): string {
  return `order-reserve:${orderId}:${variantId}`
}

export function restockOperationKey(orderId: string, lineId: string): string {
  return `order-restock:${orderId}:${lineId}`
}
