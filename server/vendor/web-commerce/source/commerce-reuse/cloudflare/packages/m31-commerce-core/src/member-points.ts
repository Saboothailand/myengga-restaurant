/** Central Commerce loyalty — earn/redeem math shared by all shops. */

export const DEFAULT_COMMERCE_EARN_RATE_PCT = 1
export const DEFAULT_COMMERCE_POINT_VALUE_THB = 1

export type CommerceLoyaltySettings = {
  earnRatePct: number
  pointValueThb: number
}

export function resolveCommerceEarnRatePct(raw?: number | null): number {
  const pct = Number(raw ?? DEFAULT_COMMERCE_EARN_RATE_PCT)
  if (!Number.isFinite(pct) || pct <= 0) return 0
  return Math.min(100, pct)
}

export function resolveCommercePointValueThb(raw?: number | null): number {
  const n = Number(raw ?? DEFAULT_COMMERCE_POINT_VALUE_THB)
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_COMMERCE_POINT_VALUE_THB
}

/** Merchandise base for earn: paid amount minus shipping. */
export function commerceEarnMerchandiseBase(input: {
  grandTotal?: number | null
  shippingTotal?: number | null
}): number {
  const grand = Number(input.grandTotal ?? 0)
  const shipping = Number(input.shippingTotal ?? 0)
  const base = grand - shipping
  return Number.isFinite(base) && base > 0 ? base : 0
}

export function computeCommerceEarnPoints(input: {
  merchandiseBase: number
  earnRatePct?: number | null
}): number {
  const rate = resolveCommerceEarnRatePct(input.earnRatePct)
  const base = Math.max(0, Number(input.merchandiseBase) || 0)
  if (rate <= 0 || base <= 0) return 0
  return Math.floor(base * (rate / 100))
}

export function clampCommercePointsRedeem(input: {
  requested: number
  balance: number
  itemsTotal: number
  memberActive: boolean
  pointValueThb?: number | null
}): number {
  if (!input.memberActive) return 0
  const req = Math.max(0, Math.floor(Number(input.requested) || 0))
  const bal = Math.max(0, Math.floor(Number(input.balance) || 0))
  const value = resolveCommercePointValueThb(input.pointValueThb)
  const capThb = Math.max(0, Math.floor(Number(input.itemsTotal) || 0))
  const maxPoints = value > 0 ? Math.floor(capThb / value) : 0
  return Math.min(req, bal, maxPoints)
}

export function commercePointsToThbDiscount(
  points: number,
  pointValueThb?: number | null,
): number {
  const value = resolveCommercePointValueThb(pointValueThb)
  return Math.floor(Math.max(0, points) * value)
}
