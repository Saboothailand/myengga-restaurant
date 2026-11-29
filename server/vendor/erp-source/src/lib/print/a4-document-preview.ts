/**
 * A4 Document Preview — shared rules for Invoice, Quotation, CN/RTV, Billing Note, etc.
 *
 * RULES (all CRM / AR print previews MUST follow):
 * 1. Page size: 210mm × 297mm (A4 portrait), fixed height per page on screen preview
 * 2. Line items: paginate via calculatePageLayout() — default 20 rows/page (16 for CN/RTV)
 * 3. First page: company header (logo + useCompanyInfo) + Bill To
 * 4. Middle pages: "Continued from previous page…" banner (no Bill To repeat)
 * 5. Last page only: subtotal / VAT / grand total
 * 6. Every page: system footer (payment info, terms, signatures from mergeFooterSettings)
 * 7. Every page: "Page N / Total" at bottom
 * 8. Screen: show one page at a time + bottom Previous / Next when totalPages > 1
 * 9. Print / PDF: all pages visible (quotation-preview-screen-hidden → block in @media print)
 * 10. Persisted documents: header, buyer, line, money, and reference values come from
 *     the saved document snapshot. Customer/product/CPO master data is a legacy fallback
 *     only when the saved field does not exist; it must never overwrite a saved value.
 *
 * Canonical React template: QuotationPreview (+ A4DocumentPreviewShell)
 * Header/footer source: useCompanyInfo + quotation-footer + display_settings on document data
 */

import type { DocumentKind } from '@/lib/sc/commercial-document-config'

export {
  calculatePageLayout,
  type PageLayout,
  ITEMS_PER_PAGE as A4_ITEMS_PER_PAGE_DEFAULT,
} from '@/utils/print-a4'

export const A4_PAGE_WIDTH_MM = '210mm'
export const A4_PAGE_HEIGHT_MM = '297mm'

export const COMMERCIAL_DOCUMENT_PRINT_CONTRACT_VERSION = 1 as const

export const COMMERCIAL_DOCUMENT_PRINT_KINDS = [
  'purchase_order',
  'sales_order',
  'order_list',
  'quotation',
  'invoice',
  'tax_invoice',
  'delivery_note',
  'billing_note',
  'packing_list',
] as const

export type CommercialDocumentPrintKind =
  (typeof COMMERCIAL_DOCUMENT_PRINT_KINDS)[number]

export const COMMERCIAL_DOCUMENT_REQUIRED_SECTIONS = [
  'issuer_identity',
  'document_identity',
  'buyer_or_vendor_identity',
  'source_references',
  'saved_line_items',
  'saved_totals',
  'status',
  'signatures',
  'page_number',
] as const

/**
 * Saved value wins even when it is numeric zero or boolean false.
 * A legacy master value is allowed only when the persisted field is absent.
 */
export function resolveSavedPrintField<T>(
  savedValue: T | null | undefined,
  legacyFallback: T,
): T {
  if (savedValue === null || savedValue === undefined) return legacyFallback
  if (typeof savedValue === 'string' && savedValue.trim() === '') return legacyFallback
  return savedValue
}

/** Physical print margins (@page) — top/bottom then left/right */
export const A4_PRINT_PAGE_MARGIN = '12mm 10mm'

/** Inner content inset inside the bordered A4 sheet (screen + print) — top/bottom then left/right */
export const A4_PREVIEW_CONTENT_PADDING = '12mm 14mm'

/** CN / RTV — heavier footer (signatures) */
export const A4_ITEMS_PER_PAGE_REFUND = 16

/** CRM Tax Invoice fill-first page 1 capacity (leftovers only on page 2+) */
export const A4_ITEMS_PER_PAGE_TAX_INVOICE = 24

export function getA4ItemsPerPage(documentKind?: DocumentKind | string): number {
  if (documentKind === 'credit_note' || documentKind === 'rtv') return A4_ITEMS_PER_PAGE_REFUND
  if (documentKind === 'tax_invoice') return A4_ITEMS_PER_PAGE_TAX_INVOICE
  return 20
}

/** Screen preview — hide non-active pages; print shows all */
export const A4_PREVIEW_SCREEN_STYLES = `
  @media print {
    .quotation-preview-page,
    .a4-document-preview-page {
      page-break-after: always;
      break-after: page;
      height: ${A4_PAGE_HEIGHT_MM} !important;
      min-height: ${A4_PAGE_HEIGHT_MM} !important;
      max-height: ${A4_PAGE_HEIGHT_MM} !important;
      overflow: hidden !important;
    }
    .quotation-preview-page:last-child,
    .a4-document-preview-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .a4-preview-screen-hidden,
    .quotation-preview-screen-hidden {
      display: block !important;
    }
  }
`

export const A4_PREVIEW_PAGE_CLASS =
  'quotation-preview-page a4-document-preview-page bg-white text-black mx-auto flex flex-col border border-black shadow-lg print:shadow-none'

export const A4_PREVIEW_PAGE_STYLE: Record<string, string | number> = {
  width: A4_PAGE_WIDTH_MM,
  minHeight: A4_PAGE_HEIGHT_MM,
  boxSizing: 'border-box',
  position: 'relative',
  padding: A4_PREVIEW_CONTENT_PADDING,
  // overflow visible — content is pre-paginated via calculatePageLayout so it
  // should never actually overflow, but clipping caused broken screen previews
  // when page-count estimates were slightly off.
}
