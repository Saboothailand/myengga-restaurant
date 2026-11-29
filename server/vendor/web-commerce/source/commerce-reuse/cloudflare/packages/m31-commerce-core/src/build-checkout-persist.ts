import {
  assertCommerceDiscountAllocationIntegrity,
  buildCommerceDiscountAllocationPlan,
  type CommerceValidatedCouponMeta,
} from './discount-allocation-plan'
import { assertCommerceShopQuoteIntegrity } from './quote-integrity'
import type { CommerceShopQuoteResult } from './shop-quote'
import type { CheckoutPaymentMethod, CheckoutSourceContext } from './checkout-contract'

export type CheckoutCatalogProduct = {
  id: string
  slug?: string | null
  name?: Record<string, string> | null
  promo_eligible?: boolean | null
  track_inventory?: boolean | null
}

export type CheckoutCatalogVariant = {
  id: string
  product_id: string
  price: number
  sku?: string | null
  option_label?: Record<string, string> | null
}

export type CheckoutPersistLinePayload = {
  product_id: string
  variant_id: string
  product_slug: string
  product_name: Record<string, string>
  option_label: Record<string, string>
  sku: string | null
  unit_price: number
  quantity: number
  line_total: number
  taxable_amount: number
  tax_amount: number
  net_amount: number
  tax_rate: number
  tax_included: boolean
  sort_order: number
  metadata: Record<string, unknown>
}

export type CheckoutPersistPayload = {
  p_subtotal: number
  p_discount_total: number
  p_shipping_total: number
  p_tax_total: number
  p_grand_total: number
  p_currency: 'THB'
  p_payment_method: CheckoutPaymentMethod
  p_order_metadata: Record<string, unknown>
  p_items: CheckoutPersistLinePayload[]
  p_discount_applications: Array<{
    rule_type: string
    rule_code: string | null
    value_type: string
    rule_value: number
    apply_sequence: number
    discount_amount: number
  }>
  p_discount_allocations: Array<{
    apply_sequence: number
    product_id: string
    variant_id: string
    amount: number
  }>
}

function parseLineId(lineId: string): { productId: string; variantId: string } {
  const idx = lineId.indexOf(':')
  if (idx <= 0) throw new Error(`Invalid line id ${lineId}`)
  return { productId: lineId.slice(0, idx), variantId: lineId.slice(idx + 1) }
}

/** Build RPC persist payload — ERP `createM31ShopCheckoutOrder` field parity. */
export function buildCommerceCheckoutPersistPayload(input: {
  quote: CommerceShopQuoteResult
  products: CheckoutCatalogProduct[]
  variants: CheckoutCatalogVariant[]
  validatedCoupon: CommerceValidatedCouponMeta | null
  paymentMethod: CheckoutPaymentMethod
  source: CheckoutSourceContext
  taxSnapshot: Record<string, unknown>
  couponMetadata?: Record<string, unknown> | null
}): CheckoutPersistPayload {
  assertCommerceShopQuoteIntegrity(input.quote)

  const plan = buildCommerceDiscountAllocationPlan({
    quote: input.quote,
    validatedCoupon: input.validatedCoupon,
  })
  assertCommerceDiscountAllocationIntegrity(plan, input.quote.discountTotal)

  const items: CheckoutPersistLinePayload[] = input.quote.lines.map((quoteLine, idx) => {
    const product = input.products.find((p) => p.id === quoteLine.productId)
    const variant = input.variants.find(
      (v) => v.id === quoteLine.variantId && v.product_id === quoteLine.productId,
    )
    if (!product || !variant) {
      throw new Error(`Catalog miss ${quoteLine.productId}:${quoteLine.variantId}`)
    }

    const unitPrice = variant.price
    return {
      product_id: quoteLine.productId,
      variant_id: quoteLine.variantId,
      product_slug: product.slug ?? product.id,
      product_name: product.name ?? { en: 'Item' },
      option_label: variant.option_label ?? {},
      sku: variant.sku ?? null,
      unit_price: unitPrice,
      quantity: quoteLine.qty,
      line_total: unitPrice * quoteLine.qty,
      taxable_amount: quoteLine.taxableAmount,
      tax_amount: quoteLine.taxAmount,
      net_amount: quoteLine.netAmount,
      tax_rate: quoteLine.taxRate,
      tax_included: quoteLine.taxIncluded,
      sort_order: idx,
      metadata: { promo_eligible: product.promo_eligible !== false },
    }
  })

  const lineCatalogSum = items.reduce((s, row) => s + row.line_total, 0)
  if (lineCatalogSum !== input.quote.subtotal) {
    throw new Error(`Persist line catalog sum (${lineCatalogSum}) ≠ subtotal (${input.quote.subtotal})`)
  }

  const orderMetadata: Record<string, unknown> = {
    checkout_source: input.source.checkoutSource,
    site_code: input.source.siteCode,
    payment_method: input.paymentMethod,
    tax: input.taxSnapshot,
  }
  if (input.quote.packing) orderMetadata.packing = input.quote.packing
  if (input.quote.carrierTariff) orderMetadata.carrierTariff = input.quote.carrierTariff
  if (input.couponMetadata) {
    orderMetadata.coupon = input.couponMetadata
  }
  if (input.quote.pointsRedeem > 0) {
    orderMetadata.points_redeemed = input.quote.pointsRedeem
    orderMetadata.points_discount = input.quote.pointsDiscount
  }

  return {
    p_subtotal: input.quote.subtotal,
    p_discount_total: input.quote.discountTotal,
    p_shipping_total: input.quote.shippingTotal,
    p_tax_total: input.quote.taxTotal,
    p_grand_total: input.quote.grandTotal,
    p_currency: 'THB',
    p_payment_method: input.paymentMethod,
    p_order_metadata: orderMetadata,
    p_items: items,
    p_discount_applications: plan.applications.map((app) => ({
      rule_type: app.ruleType,
      rule_code: app.ruleCode,
      value_type: app.valueType,
      rule_value: app.ruleValue,
      apply_sequence: app.applySequence,
      discount_amount: app.discountAmount,
    })),
    p_discount_allocations: plan.allocations.map((alloc) => {
      const { productId, variantId } = parseLineId(alloc.lineId)
      return {
        apply_sequence: alloc.applySequence,
        product_id: productId,
        variant_id: variantId,
        amount: alloc.amount,
      }
    }),
  }
}
