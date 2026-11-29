import type { CommerceShopQuoteResult } from './shop-quote'

export class CommerceQuoteIntegrityError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CommerceQuoteIntegrityError'
  }
}

const TAX_EPS = 0.001

/** W3 gate — line sums and header totals must reconcile (ERP parity). */
export function assertCommerceShopQuoteIntegrity(quote: CommerceShopQuoteResult): void {
  const lineSubtotalSum = quote.lines.reduce((s, l) => s + l.lineSubtotal, 0)
  if (lineSubtotalSum !== quote.subtotal) {
    throw new CommerceQuoteIntegrityError(
      `Line subtotals (${lineSubtotalSum}) ≠ order subtotal (${quote.subtotal})`,
    )
  }

  const lineTotalSum = quote.lines.reduce((s, l) => s + l.lineTotal, 0)
  if (lineTotalSum !== quote.itemsTotal) {
    throw new CommerceQuoteIntegrityError(
      `Line totals (${lineTotalSum}) ≠ items total (${quote.itemsTotal})`,
    )
  }

  const discountStack =
    quote.qtyDiscount + quote.memberDiscount + quote.couponDiscount + (quote.pointsDiscount ?? 0)
  if (discountStack !== quote.discountTotal) {
    throw new CommerceQuoteIntegrityError(
      `Discount stack (${discountStack}) ≠ discount_total (${quote.discountTotal})`,
    )
  }

  const expectedItems = Math.max(0, quote.subtotal - quote.discountTotal)
  if (expectedItems !== quote.itemsTotal) {
    throw new CommerceQuoteIntegrityError(
      `Discount stack does not reconcile with items total (${quote.itemsTotal})`,
    )
  }

  const shipping = quote.shippingTotal
  const exclusive = quote.lines.length > 0 && quote.lines.every(line => line.taxIncluded === false)
  if (quote.lines.some(line => line.taxIncluded === false) && !exclusive) throw new CommerceQuoteIntegrityError('Mixed tax modes are not supported')
  const taxAdded = exclusive ? quote.taxTotal : 0
  if (Math.abs((quote.taxAddedTotal ?? 0) - taxAdded) > TAX_EPS) throw new CommerceQuoteIntegrityError('Added tax does not match the quote tax mode')
  const baseGrand = quote.shippingConfigured && quote.shippingTotal != null ? quote.itemsTotal + shipping : quote.itemsTotal
  const expectedGrand = exclusive ? Math.round((baseGrand + taxAdded) * 100) / 100 : baseGrand
  if (expectedGrand !== quote.grandTotal) {
    throw new CommerceQuoteIntegrityError(
      `Grand total (${quote.grandTotal}) ≠ items (${quote.itemsTotal}) + shipping (${shipping})`,
    )
  }

  const lineTaxSum = quote.lines.reduce((s, l) => s + l.taxAmount, 0)
  const taxExpected = Math.round((lineTaxSum + quote.shippingTaxAmount) * 100) / 100
  if (Math.abs(taxExpected - quote.taxTotal) > TAX_EPS) {
    throw new CommerceQuoteIntegrityError(
      `Tax total (${quote.taxTotal}) ≠ line + shipping tax (${taxExpected})`,
    )
  }

  for (const line of quote.lines) {
    const recomposed = Math.round((line.netAmount + line.taxAmount) * 100) / 100
    if (Math.abs((line.taxIncluded === false ? line.netAmount : recomposed) - line.taxableAmount) > TAX_EPS) {
      throw new CommerceQuoteIntegrityError(
        `Line ${line.lineId}: net + tax ≠ taxable (${line.taxableAmount})`,
      )
    }
  }
}
