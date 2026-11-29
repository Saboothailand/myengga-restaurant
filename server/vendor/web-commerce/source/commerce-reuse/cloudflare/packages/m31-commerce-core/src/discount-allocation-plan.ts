import type { CommerceShopQuoteResult } from './shop-quote'

export type CommerceDiscountRuleType = 'QUANTITY' | 'MEMBER' | 'COUPON' | 'POINTS'
export type CommerceDiscountValueType = 'PERCENTAGE' | 'FIXED'

export type CommerceDiscountApplicationDraft = {
  ruleType: CommerceDiscountRuleType
  ruleCode: string | null
  valueType: CommerceDiscountValueType
  ruleValue: number
  applySequence: number
  discountAmount: number
}

export type CommerceDiscountAllocationDraft = {
  applySequence: number
  lineId: string
  amount: number
}

export type CommerceDiscountAllocationPlan = {
  applications: CommerceDiscountApplicationDraft[]
  allocations: CommerceDiscountAllocationDraft[]
}

export type CommerceValidatedCouponMeta = {
  code: string
  discountType: string
  discountValue: number
  discountAmount: number
}

function couponValueType(coupon: CommerceValidatedCouponMeta): CommerceDiscountValueType {
  const dt = coupon.discountType?.toLowerCase() ?? ''
  if (dt === 'percent' || dt === 'percentage') {
    return coupon.discountValue > 0 ? 'PERCENTAGE' : 'FIXED'
  }
  return 'FIXED'
}

function couponRuleValue(
  coupon: CommerceValidatedCouponMeta,
  valueType: CommerceDiscountValueType,
): number {
  if (valueType === 'PERCENTAGE') return coupon.discountValue
  return coupon.discountAmount
}

/** Build W4 discount application + line allocation plan from central shop quote. */
export function buildCommerceDiscountAllocationPlan(input: {
  quote: CommerceShopQuoteResult
  validatedCoupon?: CommerceValidatedCouponMeta | null
}): CommerceDiscountAllocationPlan {
  const { quote, validatedCoupon } = input
  const applications: CommerceDiscountApplicationDraft[] = []
  const allocations: CommerceDiscountAllocationDraft[] = []

  if (quote.qtyDiscount > 0) {
    applications.push({
      ruleType: 'QUANTITY',
      ruleCode: null,
      valueType: 'PERCENTAGE',
      ruleValue: quote.qtyDiscountPct,
      applySequence: 1,
      discountAmount: quote.qtyDiscount,
    })
    for (const line of quote.lines) {
      if (line.qtyDiscount > 0) {
        allocations.push({
          applySequence: 1,
          lineId: line.lineId,
          amount: line.qtyDiscount,
        })
      }
    }
  }

  if (quote.memberDiscount > 0) {
    applications.push({
      ruleType: 'MEMBER',
      ruleCode: null,
      valueType: 'PERCENTAGE',
      ruleValue: quote.memberDiscountPct,
      applySequence: 2,
      discountAmount: quote.memberDiscount,
    })
    for (const line of quote.lines) {
      if (line.memberDiscount > 0) {
        allocations.push({
          applySequence: 2,
          lineId: line.lineId,
          amount: line.memberDiscount,
        })
      }
    }
  }

  if (quote.couponDiscount > 0) {
    const valueType = validatedCoupon ? couponValueType(validatedCoupon) : 'FIXED'
    const ruleValue = validatedCoupon
      ? couponRuleValue(validatedCoupon, valueType)
      : quote.couponDiscount
    applications.push({
      ruleType: 'COUPON',
      ruleCode: validatedCoupon?.code ?? null,
      valueType,
      ruleValue,
      applySequence: 3,
      discountAmount: quote.couponDiscount,
    })
    for (const line of quote.lines) {
      if (line.couponDiscount > 0) {
        allocations.push({
          applySequence: 3,
          lineId: line.lineId,
          amount: line.couponDiscount,
        })
      }
    }
  }

  if (quote.pointsDiscount > 0) {
    applications.push({
      ruleType: 'POINTS',
      ruleCode: 'commerce_points',
      valueType: 'FIXED',
      ruleValue: quote.pointsRedeem,
      applySequence: 4,
      discountAmount: quote.pointsDiscount,
    })
    for (const line of quote.lines) {
      if (line.pointsDiscount > 0) {
        allocations.push({
          applySequence: 4,
          lineId: line.lineId,
          amount: line.pointsDiscount,
        })
      }
    }
  }

  return { applications, allocations }
}

export function assertCommerceDiscountAllocationIntegrity(
  plan: CommerceDiscountAllocationPlan,
  discountTotal: number,
): void {
  const appSum = plan.applications.reduce((s, a) => s + a.discountAmount, 0)
  const allocSum = plan.allocations.reduce((s, a) => s + a.amount, 0)
  if (Math.abs(appSum - discountTotal) > 1) {
    throw new Error(`Discount application sum ${appSum} != discount_total ${discountTotal}`)
  }
  if (Math.abs(allocSum - discountTotal) > 1) {
    throw new Error(`Discount allocation sum ${allocSum} != discount_total ${discountTotal}`)
  }
}
