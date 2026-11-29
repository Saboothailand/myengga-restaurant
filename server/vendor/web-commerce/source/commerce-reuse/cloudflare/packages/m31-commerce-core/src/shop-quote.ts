import {quoteCarrierTariff} from './carrier-tariff.mjs'
import {planCartPackages,type PackingPlan} from './packing.mjs'
import {computeShippingFee, parseShippingCountry} from './shipping-config'
import { allocateDiscountToLines, pctDiscountOnBase } from './discount-money'
import {
  clampCommercePointsRedeem,
  commercePointsToThbDiscount,
} from './member-points'
import type { ShopCartLineInput, ShopPromotionTier } from './pricing'

export type CommerceShopQuoteCoupon = {
  discountAmount: number
  discountType?: string
}

export type CommerceShopQuoteInput = {
  companyId: string
  lines: ShopCartLineInput[]
  products: { id: string; promo_eligible: boolean; metadata?: Record<string,unknown> }[]
  variants: { id: string; product_id: string; price: number }[]
  quantityDiscountTiers?: ShopPromotionTier[]
  siteConfig?: Record<string, unknown>
  buyerType?: 'guest' | 'member'
  memberActive?: boolean
  memberDiscountPct?: number
  coupon?: CommerceShopQuoteCoupon | null
  shippingCountryId?: string | null
  shippingRegionId?: string | null
  pointsRedeem?: number
  pointsBalance?: number
  pointValueThb?: number
  /** When both member tier discount and coupon apply, only one may be used. */
  priceDiscountMode?: 'member' | 'coupon'
}

export type CommerceShopQuoteLine = {
  lineId: string
  productId: string
  variantId: string
  qty: number
  unitPrice: number
  lineSubtotal: number
  qtyDiscount: number
  memberDiscount: number
  couponDiscount: number
  pointsDiscount: number
  lineTotal: number
  taxableAmount: number
  taxAmount: number
  netAmount: number
  taxRate: number
  taxIncluded: boolean
  promoEligible: boolean
}

export type CommerceShopQuoteResult = {
  carrierTariff?: ReturnType<typeof quoteCarrierTariff>
  packing?: PackingPlan
  currency: 'THB'
  subtotal: number
  qtyDiscount: number
  qtyDiscountPct: number
  memberDiscount: number
  memberDiscountPct: number
  couponDiscount: number
  pointsRedeem: number
  pointsDiscount: number
  discountTotal: number
  itemsTotal: number
  shippingTotal: number
  shippingConfigured: boolean
  taxTotal: number
  taxAddedTotal?: number
  lineTaxTotal: number
  shippingTaxAmount: number
  grandTotal: number
  lines: CommerceShopQuoteLine[]
}

type ResolvedLine = {
  lineId: string
  productId: string
  variantId: string
  qty: number
  unitPrice: number
  promoEligible: boolean
  pointsEligible: boolean
}

function resolveMemberDiscountPct(input: CommerceShopQuoteInput): number {
  const buyerType = input.buyerType ?? 'guest'
  if (buyerType !== 'member' || input.memberActive !== true) return 0
  if (input.memberDiscountPct != null && Number.isFinite(input.memberDiscountPct)) {
    return Math.min(100, Math.max(0, input.memberDiscountPct))
  }
  const platform = input.siteConfig?.PLATFORM as Record<string, unknown> | undefined
  const program = platform?.memberProgram as Record<string, unknown> | undefined
  if (program?.enabled === false) return 0
  const pct = Number(program?.checkoutDiscountPct ?? 0)
  if (!Number.isFinite(pct) || pct <= 0) return 0
  return Math.min(100, pct)
}

function parseTierRows(config?: Record<string, unknown>): ShopPromotionTier[] {
  const raw = config?.QUANTITY_DISCOUNTS
  if (!Array.isArray(raw)) return []
  return raw
    .map((row) => {
      const o = row as Record<string, unknown>
      return {
        minQty: Math.floor(Number(o.minQty ?? o.min_qty) || 0),
        discountPct: Number(o.discountPct ?? o.discount_pct) || 0,
      }
    })
    .filter((t) => t.minQty >= 2 && t.discountPct > 0)
}

function computeQtyDiscount(
  resolved: ResolvedLine[],
  tiers: ShopPromotionTier[],
): {
  subtotal: number
  discountAmount: number
  discountPct: number
} {
  const subtotal = resolved.reduce((s, l) => s + l.unitPrice * l.qty, 0)
  const eligibleQty = resolved
    .filter((l) => l.promoEligible)
    .reduce((s, l) => s + l.qty, 0)
  if (!tiers.length || eligibleQty < 2) {
    return { subtotal, discountAmount: 0, discountPct: 0 }
  }
  const sorted = [...tiers].sort((a, b) => b.minQty - a.minQty)
  const tier = sorted.find((t) => eligibleQty >= t.minQty)
  if (!tier) return { subtotal, discountAmount: 0, discountPct: 0 }
  const eligibleSubtotal = resolved
    .filter((l) => l.promoEligible)
    .reduce((s, l) => s + l.unitPrice * l.qty, 0)
  const discountRaw = (eligibleSubtotal * tier.discountPct) / 100
  const after = Math.max(0, Math.floor(subtotal - discountRaw))
  return { subtotal, discountAmount: subtotal - after, discountPct: tier.discountPct }
}

function resolveTaxSettings(config?: Record<string, unknown>): {
  vatRatePct: number
  taxIncluded: boolean
  shippingTaxable: boolean | null
} {
  const raw = config?.TAX as Record<string, unknown> | undefined
  const rateRaw = Number(raw?.vatRatePct ?? 7)
  const vatRatePct =
    Number.isFinite(rateRaw) && rateRaw >= 0 ? Math.min(100, rateRaw) : 7
  const taxIncluded = raw?.taxIncluded !== undefined ? raw.taxIncluded === true : true
  let shippingTaxable: boolean | null = null
  if (raw?.shippingTaxable === true) shippingTaxable = true
  else if (raw?.shippingTaxable === false) shippingTaxable = false
  return { vatRatePct, taxIncluded, shippingTaxable }
}

function roundTax(amount: number): number {
  return Math.round(amount * 100) / 100
}

function lineTaxFromInclusive(taxableInclusive: number, vatRatePct: number) {
  const inclusive = roundTax(Math.max(0, taxableInclusive))
  if (inclusive <= 0 || vatRatePct <= 0) return { taxAmount: 0, netAmount: inclusive }
  const taxAmount = roundTax((inclusive * vatRatePct) / (100 + vatRatePct))
  return { taxAmount, netAmount: roundTax(inclusive - taxAmount) }
}

function computeShipping(
  config: Record<string, unknown> | undefined,
  itemsTotal: number,
  cartQty: number,
  countryId?: string | null,
  regionId?: string | null,
): { configured: boolean; amount: number; freePromoApplied?: boolean } {
  const shipping = config?.SHIPPING as Record<string, unknown> | undefined
  const countries = (shipping?.countries as unknown[]) ?? []
  const country = countries.find(
    (c) =>
      c &&
      typeof c === 'object' &&
      (c as Record<string, unknown>).id === countryId &&
      (c as Record<string, unknown>).enabled !== false,
  ) as Record<string, unknown> | undefined
  if (!country) return { configured: false, amount: 0 }

  const result = computeShippingFee(parseShippingCountry(country, String(countryId)), itemsTotal, regionId, cartQty)
  return {configured: result.configured, amount: result.amount ?? 0,freePromoApplied:result.freePromoApplied}
}

function resolveLines(input: CommerceShopQuoteInput): ResolvedLine[] {
  return input.lines
    .filter((l) => l.qty > 0 && l.productId && l.variantId)
    .map((line) => {
      const product = input.products.find((p) => p.id === line.productId)
      const variant = input.variants.find(
        (v) => v.id === line.variantId && v.product_id === line.productId,
      )
      if (!product || !variant) {
        throw new Error(`Catalog miss ${input.companyId}`)
      }
      return {
        lineId: `${line.productId}:${line.variantId}`,
        productId: line.productId,
        variantId: line.variantId,
        qty: line.qty,
        unitPrice: variant.price,
        promoEligible: product.promo_eligible !== false,
        pointsEligible: product.metadata?.webPointsRedeem !== false,
      }
    })
}

/** Full shop quote — parity target for resolvePrinkpakShopCheckoutPricing (Q1–Q6). */
export function computeCommerceShopQuote(input: CommerceShopQuoteInput): CommerceShopQuoteResult {
  const resolved = resolveLines(input)
  if (!resolved.length) {
    return {
      currency: 'THB',
      subtotal: 0,
      qtyDiscount: 0,
      qtyDiscountPct: 0,
      memberDiscount: 0,
      memberDiscountPct: 0,
      couponDiscount: 0,
      pointsRedeem: 0,
      pointsDiscount: 0,
      discountTotal: 0,
      itemsTotal: 0,
      shippingTotal: 0,
      shippingConfigured: false,
      taxTotal: 0,
      taxAddedTotal: 0,
      lineTaxTotal: 0,
      shippingTaxAmount: 0,
      grandTotal: 0,
      lines: [],
    }
  }

  const tiers =
    input.quantityDiscountTiers?.length
      ? input.quantityDiscountTiers
      : parseTierRows(input.siteConfig)

  const qtyBlock = computeQtyDiscount(resolved, tiers)
  const lineSubtotals = resolved.map((l) => l.unitPrice * l.qty)
  const qtyBases = resolved.map((l, i) => (l.promoEligible ? lineSubtotals[i] : 0))
  const qtyByLine = allocateDiscountToLines(qtyBases, qtyBlock.discountAmount)
  const afterQty = lineSubtotals.map((sub, i) => Math.max(0, sub - qtyByLine[i]))
  const afterQtyTotal = afterQty.reduce((s, v) => s + v, 0)

  const memberPct = resolveMemberDiscountPct(input)
  const couponType = (input.coupon?.discountType || '').toLowerCase()
  const freeShipCode = couponType === 'free_shipping' || couponType === 'shipping'
  const rawCoupon = freeShipCode ? 0 : Math.max(0, input.coupon?.discountAmount ?? 0)
  const hasMemberDisc = memberPct > 0
  const hasCouponDisc = rawCoupon > 0 || freeShipCode
  if (hasMemberDisc && hasCouponDisc && !input.priceDiscountMode) {
    throw new Error('price_discount_mode_required')
  }
  const useCoupon = input.priceDiscountMode === 'coupon'
  const effectiveMemberPct = useCoupon ? 0 : memberPct
  const memberTotal = pctDiscountOnBase(afterQtyTotal, effectiveMemberPct)
  const memberByLine = allocateDiscountToLines(afterQty, memberTotal)
  const afterMember = afterQty.map((v, i) => Math.max(0, v - memberByLine[i]))
  const afterMemberTotal = afterMember.reduce((s, v) => s + v, 0)

  const effectiveRawCoupon = useCoupon || !hasMemberDisc ? rawCoupon : 0
  const effectiveFreeShip = useCoupon || !hasMemberDisc ? freeShipCode : false
  const couponTotal = Math.min(effectiveRawCoupon, afterMemberTotal)
  const couponByLine = allocateDiscountToLines(afterMember, couponTotal)
  const afterCoupon = afterMember.map((v, i) => Math.max(0, v - couponByLine[i]))
  const afterCouponTotal = afterCoupon.reduce((s, v) => s + v, 0)

  const memberOk = (input.buyerType ?? 'guest') === 'member' && input.memberActive === true
  const pointsBases = afterCoupon.map((amount, i) => resolved[i].pointsEligible ? amount : 0)
  const pointsRedeem = clampCommercePointsRedeem({
    requested: input.pointsRedeem ?? 0,
    balance: input.pointsBalance ?? 0,
    itemsTotal: pointsBases.reduce((sum, amount) => sum + amount, 0),
    memberActive: memberOk,
    pointValueThb: input.pointValueThb,
  })
  const pointsDiscount = commercePointsToThbDiscount(pointsRedeem, input.pointValueThb)
  const pointsByLine = allocateDiscountToLines(pointsBases, pointsDiscount)
  const lineTotals = afterCoupon.map((v, i) => Math.max(0, v - pointsByLine[i]))
  const itemsTotal = lineTotals.reduce((s, v) => s + v, 0)

  const shipping = computeShipping(
    input.siteConfig,
    afterCouponTotal,
    resolved.reduce((sum, line) => sum + line.qty, 0),
    input.shippingCountryId,
    input.shippingRegionId,
  )
  const shippingConfig=input.siteConfig?.SHIPPING as any
  const packing=Array.isArray(shippingConfig?.packages)&&shippingConfig.packages.length?planCartPackages(resolved,input.products,shippingConfig.packages):undefined
  const carrierTariff=quoteCarrierTariff(shippingConfig,packing,input.shippingCountryId,input.shippingRegionId)
  if(carrierTariff.status!=='disabled'&&carrierTariff.status!=='ready'&&!effectiveFreeShip&&!shipping.freePromoApplied)throw new Error('Shipping tariff cannot be calculated: '+carrierTariff.status)
  let shippingTotal = carrierTariff.status==='ready'&&!shipping.freePromoApplied?carrierTariff.amount!:shipping.configured ? shipping.amount : 0
  if (effectiveFreeShip) shippingTotal = 0

  const taxSettings = resolveTaxSettings(input.siteConfig)
  const quoteLines: CommerceShopQuoteLine[] = resolved.map((line, i) => {
    const taxableAmount = roundTax(Math.max(0, lineTotals[i]))
    let taxAmount = 0
    let netAmount = taxableAmount
    if (!taxSettings.taxIncluded && taxSettings.vatRatePct > 0) {
      taxAmount = roundTax((taxableAmount * taxSettings.vatRatePct) / 100)
      netAmount = taxableAmount
    } else if (taxSettings.taxIncluded) {
      const t = lineTaxFromInclusive(taxableAmount, taxSettings.vatRatePct)
      taxAmount = t.taxAmount
      netAmount = t.netAmount
    }
    return {
      lineId: line.lineId,
      productId: line.productId,
      variantId: line.variantId,
      qty: line.qty,
      unitPrice: line.unitPrice,
      lineSubtotal: lineSubtotals[i],
      qtyDiscount: qtyByLine[i],
      memberDiscount: memberByLine[i],
      couponDiscount: couponByLine[i],
      pointsDiscount: pointsByLine[i],
      lineTotal: lineTotals[i],
      taxableAmount,
      taxAmount,
      netAmount,
      taxRate: taxSettings.vatRatePct,
      taxIncluded: taxSettings.taxIncluded,
      promoEligible: line.promoEligible,
    }
  })

  const lineTaxTotal = roundTax(quoteLines.reduce((s, l) => s + l.taxAmount, 0))
  let shippingTaxAmount = 0
  if (taxSettings.shippingTaxable === true && shippingTotal > 0) {
    if (taxSettings.taxIncluded) {
      shippingTaxAmount = lineTaxFromInclusive(shippingTotal, taxSettings.vatRatePct).taxAmount
    } else {
      shippingTaxAmount = roundTax((shippingTotal * taxSettings.vatRatePct) / 100)
    }
  }
  const taxTotal = roundTax(lineTaxTotal + shippingTaxAmount)
  const discountTotal = qtyBlock.discountAmount + memberTotal + couponTotal + pointsDiscount
  const taxAddedTotal = taxSettings.taxIncluded ? 0 : taxTotal
  const beforeAddedTax = shipping.configured && shippingTotal != null ? itemsTotal + shippingTotal : itemsTotal
  const grandTotal = taxSettings.taxIncluded ? beforeAddedTax : roundTax(beforeAddedTax + taxAddedTotal)

  return {
    currency: 'THB',
    subtotal: qtyBlock.subtotal,
    qtyDiscount: qtyBlock.discountAmount,
    qtyDiscountPct: qtyBlock.discountPct,
    memberDiscount: memberTotal,
    memberDiscountPct: memberPct,
    couponDiscount: couponTotal,
    pointsRedeem,
    pointsDiscount,
    discountTotal,
    itemsTotal,
    shippingTotal,
    shippingConfigured: shipping.configured,
    taxTotal,
    taxAddedTotal,
    lineTaxTotal,
    shippingTaxAmount,
    grandTotal,
    lines: quoteLines,
    ...(packing?{packing}:{}),
    ...(carrierTariff.status!=='disabled'?{carrierTariff}:{}),
  }
}
