/**
 * ============================================================================
 * A4 Document Print Utility
 * ============================================================================
 * 
 * Standardized A4 printing for all CRM/Finance documents:
 * - Invoice, Tax Invoice, Delivery Note, Receipt, Quotation, Order List
 * 
 * Rules (shared with lib/print/a4-document-preview.ts + QuotationPreview):
 * - Fixed 20 items per page (16 CN/RTV, 24 tax invoice HTML fill-first)
 * - Footer on every page (payment info, terms, signatures — system footer_settings)
 * - Totals (subtotal, VAT, grand total) only on LAST page
 * - A4 size: 210mm x 297mm — fixed height per page in screen preview
 * - Page number on every page; screen nav via A4DocumentPreviewShell
 * - Bill-to on first page only, "Continued..." on subsequent pages
 * - Company header from useCompanyInfo + logo on every page (QuotationPreview)
 */

import { formatIsoDate, formatIsoDateTime } from '@/lib/format-iso-date'

// ============================================================================
// Types
// ============================================================================

export interface PrintColumn {
  key: string
  label: string
  labelTh?: string
  width: string
  align: 'left' | 'center' | 'right'
  format?: (value: any, row: any, globalIdx: number) => string
  visible?: boolean
}

export interface PrintLineItem {
  [key: string]: any
}

export interface PrintTotalsItem {
  label: string
  labelTh?: string
  value: string
  isBold?: boolean
  isGrandTotal?: boolean
  visible?: boolean
}

export interface PrintCompanyInfo {
  name: string
  nameTh?: string
  address?: string
  addressTh?: string
  phone?: string
  email?: string
  taxId?: string
  website?: string
  logo?: string // base64 or URL
}

export interface PrintDocumentInfo {
  docType: string       // 'INVOICE', 'TAX INVOICE', 'DELIVERY NOTE', 'RECEIPT', 'QUOTATION', 'ORDER'
  docTypeTh?: string    // 'ใบแจ้งหนี้', 'ใบกำกับภาษี', etc.
  docNumber: string     // 'ICIV69010001'
  docDate: string       // '2026-02-16'
  dueDate?: string
  poNumber?: string
  copyType?: 'ORIGINAL' | 'COPY'
  copyTypeTh?: string
  extraFields?: { label: string; value: string }[]
}

export interface PrintCustomerInfo {
  code?: string
  name: string
  nameTh?: string
  address?: string
  addressTh?: string
  phone?: string
  email?: string
  vatNumber?: string
  contactPerson?: string
}

export interface PrintFooterConfig {
  showNotes?: boolean
  notes?: string
  showPaymentInfo?: boolean
  paymentInfo?: {
    bank: string
    accountName: string
    accountNo: string
    branch: string
    swiftCode?: string
  }
  showTerms?: boolean
  termsConditions?: {
    paymentDue: string
    lateInterest: string
    returnPolicy: string
    qualityGuarantee: string
    vatIncluded: string
  }
  showCreatedBy?: boolean
  createdByCode?: string
  createdByName?: string
  showThankYou?: boolean
  thankYouMessage?: string
  showSignatures?: boolean
  signatureLabels?: string[]  // ['Receiver', 'Deliver', 'Approved']
}

export interface PrintConfig {
  company: PrintCompanyInfo
  document: PrintDocumentInfo
  customer: PrintCustomerInfo
  columns: PrintColumn[]
  lines: PrintLineItem[]
  totals: PrintTotalsItem[]
  footer: PrintFooterConfig
  language?: 'en' | 'th'
  itemsPerPage?: number  // default: 20
  showCompanyLogo?: boolean
  showCompanyInfo?: boolean
  addressLanguage?: 'english' | 'thai' | 'both'
  title?: string  // Window title
}

// ============================================================================
// Constants
// ============================================================================

export const ITEMS_PER_PAGE = 20

// ============================================================================
// Page Layout Calculator
// ============================================================================

export interface PageLayout {
  startIdx: number
  endIdx: number
  hasTotals: boolean
  hasFooter: boolean
  hasBillTo: boolean
  maxRows: number
  pageNum: number
  totalPages: number
}

export function calculatePageLayout(totalItems: number, itemsPerPage: number = ITEMS_PER_PAGE): PageLayout[] {
  if (totalItems === 0) {
    return [{
      startIdx: 0,
      endIdx: 0,
      hasTotals: true,
      hasFooter: true,
      hasBillTo: true,
      maxRows: itemsPerPage,
      pageNum: 1,
      totalPages: 1
    }]
  }

  const layout: PageLayout[] = []
  let idx = 0

  if (totalItems <= itemsPerPage) {
    // Single page
    layout.push({
      startIdx: 0,
      endIdx: totalItems,
      hasTotals: true,
      hasFooter: true,
      hasBillTo: true,
      maxRows: itemsPerPage,
      pageNum: 1,
      totalPages: 1
    })
  } else {
    // Multi-page
    // Page 1
    const page1Items = Math.min(itemsPerPage, totalItems)
    layout.push({
      startIdx: 0,
      endIdx: page1Items,
      hasTotals: false,
      hasFooter: true,
      hasBillTo: true,
      maxRows: itemsPerPage,
      pageNum: 1,
      totalPages: 0 // will be set after
    })
    idx = page1Items

    // Middle/Last pages
    while (idx < totalItems) {
      const remaining = totalItems - idx
      if (remaining <= itemsPerPage) {
        // Last page
        layout.push({
          startIdx: idx,
          endIdx: totalItems,
          hasTotals: true,
          hasFooter: true,
          hasBillTo: false,
          maxRows: itemsPerPage,
          pageNum: layout.length + 1,
          totalPages: 0
        })
        idx = totalItems
      } else {
        // Middle page
        layout.push({
          startIdx: idx,
          endIdx: idx + itemsPerPage,
          hasTotals: false,
          hasFooter: true,
          hasBillTo: false,
          maxRows: itemsPerPage,
          pageNum: layout.length + 1,
          totalPages: 0
        })
        idx += itemsPerPage
      }
    }
  }

  // Set totalPages
  const totalPages = layout.length
  layout.forEach(p => { p.totalPages = totalPages })

  return layout
}

// ============================================================================
// HTML Generators
// ============================================================================

function escapeHtml(str: string): string {
  if (!str) return ''
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function formatDate(dateStr: string): string {
  if (!dateStr) return 'N/A'
  return formatIsoDate(dateStr, 'N/A')
}

function generateHeaderHTML(config: PrintConfig, page: PageLayout): string {
  const { company, document: doc } = config
  const lang = config.language || 'en'
  
  let logoHTML = ''
  if (config.showCompanyLogo !== false && company.logo) {
    logoHTML = `<img src="${company.logo}" style="width:176px;height:48px;object-fit:contain;margin-bottom:4px" />`
  }

  let companyInfoHTML = ''
  if (config.showCompanyInfo !== false) {
    const addrLang = config.addressLanguage || 'both'
    companyInfoHTML = `
      <div style="font-size:16px;font-weight:700;letter-spacing:0.025em">${escapeHtml(company.name)}</div>
      ${company.nameTh ? `<div style="font-size:12px">${escapeHtml(company.nameTh)}</div>` : ''}
      <div style="font-size:12px;line-height:1.25;margin-top:2px">
        ${(addrLang === 'english' || addrLang === 'both') && company.address ? escapeHtml(company.address) + '<br/>' : ''}
        ${(addrLang === 'thai' || addrLang === 'both') && company.addressTh ? escapeHtml(company.addressTh) + '<br/>' : ''}
        ${company.email ? 'Email: ' + escapeHtml(company.email) + '<br/>' : ''}
        ${company.taxId ? 'Tax ID: ' + escapeHtml(company.taxId) + '<br/>' : ''}
        ${company.phone ? 'Tel: ' + escapeHtml(company.phone) : ''}
        ${company.website ? ' | Website: ' + escapeHtml(company.website) : ''}
      </div>
    `
  }

  // Document info (right side)
  const copyLabel = doc.copyType || 'ORIGINAL'
  const copyLabelTh = doc.copyTypeTh || (copyLabel === 'ORIGINAL' ? 'ต้นฉบับ' : 'สำเนา')

  let docFieldsHTML = ''
  docFieldsHTML += `<div style="display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px solid #d1d5db"><span style="font-weight:700">${lang === 'th' ? 'เลขที่' : 'No'}:</span><span>${escapeHtml(doc.docNumber)}</span></div>`
  docFieldsHTML += `<div style="display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px solid #d1d5db"><span style="font-weight:700">${lang === 'th' ? 'วันที่' : 'Date'}:</span><span>${formatDate(doc.docDate)}</span></div>`
  if (doc.dueDate) {
    docFieldsHTML += `<div style="display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px solid #d1d5db"><span style="font-weight:700">${lang === 'th' ? 'ครบกำหนด' : 'Due'}:</span><span>${formatDate(doc.dueDate)}</span></div>`
  }
  if (doc.poNumber) {
    docFieldsHTML += `<div style="display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px solid #d1d5db"><span style="font-weight:700">PO:</span><span>${escapeHtml(doc.poNumber)}</span></div>`
  }
  if (doc.extraFields) {
    doc.extraFields.forEach(f => {
      docFieldsHTML += `<div style="display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px solid #d1d5db"><span style="font-weight:700">${escapeHtml(f.label)}:</span><span>${escapeHtml(f.value)}</span></div>`
    })
  }

  return `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;padding:8px 16px;border-bottom:2px solid #000">
      <div style="flex:1;padding-right:16px">
        ${logoHTML}
        ${companyInfoHTML}
      </div>
      <div style="width:192px;border-left:2px solid #000;padding-left:16px">
        <div style="font-size:20px;font-weight:700;letter-spacing:0.05em;border-bottom:2px solid #000;padding-bottom:4px;margin-bottom:2px">
          ${lang === 'th' ? escapeHtml(copyLabelTh) : escapeHtml(copyLabel)} / ${lang === 'th' ? escapeHtml(doc.docTypeTh || doc.docType) : escapeHtml(doc.docType)}
        </div>
        <div style="font-size:10px">${docFieldsHTML}</div>
      </div>
    </div>
  `
}

function generateBillToHTML(config: PrintConfig, page: PageLayout): string {
  const { customer, document: doc } = config
  const lang = config.language || 'en'

  if (page.hasBillTo) {
    let fieldsHTML = ''
    if (customer.code) fieldsHTML += `<div style="display:flex;padding:2px 0;border-bottom:1px solid #e5e7eb;font-size:10px"><span style="font-weight:700;min-width:80px">Code</span><span>${escapeHtml(customer.code)}</span></div>`
    if (customer.vatNumber) fieldsHTML += `<div style="display:flex;padding:2px 0;border-bottom:1px solid #e5e7eb;font-size:10px"><span style="font-weight:700;min-width:80px">Tax ID</span><span>${escapeHtml(customer.vatNumber)}</span></div>`
    fieldsHTML += `<div style="display:flex;padding:2px 0;border-bottom:1px solid #e5e7eb;font-size:10px"><span style="font-weight:700;min-width:80px">${lang === 'th' ? 'ชื่อ' : 'Name'}</span><span>${escapeHtml(customer.nameTh || customer.name)}</span></div>`
    if (customer.address || customer.addressTh) fieldsHTML += `<div style="display:flex;padding:2px 0;border-bottom:1px solid #e5e7eb;font-size:10px"><span style="font-weight:700;min-width:80px">${lang === 'th' ? 'ที่อยู่' : 'Address'}</span><span>${escapeHtml(customer.addressTh || customer.address || '')}</span></div>`
    if (customer.phone) fieldsHTML += `<div style="display:flex;padding:2px 0;border-bottom:1px solid #e5e7eb;font-size:10px"><span style="font-weight:700;min-width:80px">Tel</span><span>${escapeHtml(customer.phone)}</span></div>`
    if (customer.email) fieldsHTML += `<div style="display:flex;padding:2px 0;border-bottom:1px solid #e5e7eb;font-size:10px"><span style="font-weight:700;min-width:80px">Email</span><span>${escapeHtml(customer.email)}</span></div>`

    return `
      <div style="border-bottom:1px solid #000">
        <div style="background:#000;color:#fff;padding:4px 16px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em">${lang === 'th' ? 'ลูกค้า / Bill To' : 'Bill To / ลูกค้า'}</div>
        <div style="padding:6px 16px;background:#fff">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 16px">${fieldsHTML}</div>
        </div>
      </div>
    `
  } else {
    return `<div style="background:#f9fafb;border-bottom:1px solid #000;padding:4px 16px;font-size:10px;color:#4b5563;font-style:italic">Continued... — ${escapeHtml(customer.nameTh || customer.name)} — ${escapeHtml(doc.docType)}: ${escapeHtml(doc.docNumber)}</div>`
  }
}

function generateTableHTML(config: PrintConfig, page: PageLayout): string {
  const { columns, lines } = config
  const visibleCols = columns.filter(c => c.visible !== false)
  const pageLines = lines.slice(page.startIdx, page.endIdx)
  const emptyRowCount = page.maxRows - pageLines.length

  // Table header
  let theadHTML = '<tr>'
  visibleCols.forEach(col => {
    const label = config.language === 'th' && col.labelTh ? col.labelTh : col.label
    theadHTML += `<th style="padding:4px 6px;text-align:${col.align};border-right:1px solid #000;font-weight:700;font-size:10px;text-transform:uppercase;width:${col.width}">${escapeHtml(label)}</th>`
  })
  theadHTML += '</tr>'

  // Table rows
  let tbodyHTML = ''
  pageLines.forEach((line, idx) => {
    const globalIdx = page.startIdx + idx
    const bgColor = globalIdx % 2 === 1 ? '#f9fafb' : '#fff'
    tbodyHTML += `<tr style="border-bottom:1px solid #000;background:${bgColor}">`
    visibleCols.forEach(col => {
      const value = col.format ? col.format(line[col.key], line, globalIdx) : (line[col.key] ?? '')
      tbodyHTML += `<td style="padding:4px 6px;text-align:${col.align};border-right:1px solid #000;font-size:10px">${value}</td>`
    })
    tbodyHTML += '</tr>'
  })

  // Empty rows to fill the page (prevents blank space / extra page)
  for (let i = 0; i < emptyRowCount; i++) {
    tbodyHTML += `<tr style="border-bottom:1px solid #e5e7eb;height:26px">`
    visibleCols.forEach(() => {
      tbodyHTML += `<td style="padding:4px 6px;border-right:1px solid #e5e7eb">&nbsp;</td>`
    })
    tbodyHTML += '</tr>'
  }

  return `
    <div style="border-bottom:1px solid #000">
      <div style="background:#000;color:#fff;padding:4px 16px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em">Items & Description</div>
      <table style="width:100%;border-collapse:collapse">
        <thead style="border-top:2px solid #000;border-bottom:2px solid #000">${theadHTML}</thead>
        <tbody>${tbodyHTML}</tbody>
      </table>
    </div>
  `
}

function generateTotalsHTML(config: PrintConfig, page: PageLayout): string {
  if (!page.hasTotals) return ''
  
  const visibleTotals = config.totals.filter(t => t.visible !== false)
  if (visibleTotals.length === 0) return ''

  let rows = ''
  visibleTotals.forEach(t => {
    if (t.isGrandTotal) {
      rows += `<div style="display:flex;justify-content:space-between;padding:6px 12px;font-size:14px;font-weight:700"><span>${escapeHtml(t.label)}</span><span>${escapeHtml(t.value)}</span></div>`
    } else {
      rows += `<div style="display:flex;justify-content:space-between;padding:4px 12px;border-bottom:1px solid #d1d5db;font-size:10px"><span style="font-weight:700">${escapeHtml(t.label)}</span><span style="font-weight:700">${escapeHtml(t.value)}</span></div>`
    }
  })

  return `
    <div style="padding:8px 16px;display:flex;justify-content:flex-end">
      <div style="width:16rem;border:2px solid #000">${rows}</div>
    </div>
  `
}

function generateFooterHTML(config: PrintConfig, page: PageLayout): string {
  if (!page.hasFooter) return ''
  const { footer } = config

  let html = '<div style="padding:8px 16px;padding-bottom:48px;font-size:10px;border-top:2px solid #000">'

  // Notes
  if (footer.showNotes && footer.notes) {
    html += `<div style="border:1px solid #000;padding:8px;margin-bottom:8px;background:#f9fafb">
      <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px">Notes & Special Instructions</div>
      <div style="line-height:1.25;color:#374151">${escapeHtml(footer.notes)}</div>
    </div>`
  }

  // Payment Info & Terms
  if (footer.showPaymentInfo || footer.showTerms) {
    const cols = footer.showPaymentInfo && footer.showTerms ? '1fr 1fr' : '1fr'
    html += `<div style="display:grid;grid-template-columns:${cols};gap:8px;margin-bottom:8px">`
    
    if (footer.showPaymentInfo && footer.paymentInfo) {
      const pi = footer.paymentInfo
      html += `<div style="border:1px solid #000;padding:8px">
        <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;background:#000;color:#fff;padding:2px 8px;margin:-8px -8px 6px -8px">Payment Information</div>
        <div style="line-height:1.25">
          <strong>Bank:</strong> ${escapeHtml(pi.bank)}<br/>
          <strong>Account Name:</strong> ${escapeHtml(pi.accountName)}<br/>
          <strong>Account No:</strong> ${escapeHtml(pi.accountNo)}<br/>
          <strong>Branch:</strong> ${escapeHtml(pi.branch)}<br/>
          ${pi.swiftCode ? `<strong>Swift Code:</strong> ${escapeHtml(pi.swiftCode)}` : ''}
        </div>
      </div>`
    }

    if (footer.showTerms && footer.termsConditions) {
      const tc = footer.termsConditions
      html += `<div style="border:1px solid #000;padding:8px">
        <div style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;background:#000;color:#fff;padding:2px 8px;margin:-8px -8px 6px -8px">Terms & Conditions</div>
        <div style="line-height:1.25">
          • Payment due within ${escapeHtml(tc.paymentDue)}<br/>
          • Late payments incur ${escapeHtml(tc.lateInterest)}<br/>
          • Returns accepted within ${escapeHtml(tc.returnPolicy)}<br/>
          • ${escapeHtml(tc.qualityGuarantee)}<br/>
          • ${escapeHtml(tc.vatIncluded)}
        </div>
      </div>`
    }

    html += '</div>'
  }

  // Created By
  if (footer.showCreatedBy) {
    const now = formatIsoDateTime(new Date())
    html += `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:6px;border-top:1px solid #d1d5db">
      <div><strong>Created By:</strong> ${escapeHtml(footer.createdByCode || '-')} ${footer.createdByName ? `(${escapeHtml(footer.createdByName)})` : ''}</div>
      <div style="color:#6b7280">${now}</div>
    </div>`
  }

  // Thank You
  if (footer.showThankYou) {
    const msg = footer.thankYouMessage || 'THANK YOU FOR YOUR BUSINESS'
    html += `<div style="text-align:center;font-weight:700;padding:6px;border:1px solid #000;letter-spacing:0.05em;margin-top:8px">${escapeHtml(msg)}</div>`
  }

  // Signatures
  if (footer.showSignatures) {
    const labels = footer.signatureLabels || ['Receiver', 'Deliver', 'Approved']
    html += `<div style="display:grid;grid-template-columns:${labels.map(() => '1fr').join(' ')};gap:6px;margin-top:6px">`
    labels.forEach(label => {
      html += `<div style="border:1px solid #000;padding:6px;text-align:center">
        <div style="height:64px;border-bottom:1px solid #000;margin-bottom:2px"></div>
        <div style="font-size:9px;font-weight:700;font-style:italic">${escapeHtml(label)}</div>
      </div>`
    })
    html += '</div>'
  }

  html += '</div>'
  return html
}

function generatePageHTML(config: PrintConfig, page: PageLayout): string {
  const isLastPage = page.pageNum === page.totalPages
  
  return `
    <div class="invoice-page" style="width:210mm;height:297mm;position:relative;background:#fff;box-sizing:border-box;overflow:hidden;${!isLastPage ? 'page-break-after:always;' : ''}">
      ${generateHeaderHTML(config, page)}
      ${generateBillToHTML(config, page)}
      ${generateTableHTML(config, page)}
      ${generateTotalsHTML(config, page)}
      ${generateFooterHTML(config, page)}
      
      <!-- Page Number - fixed at bottom -->
      <div style="position:absolute;bottom:8px;left:16px;right:16px;text-align:center;font-size:10px;color:#000;font-weight:bold;border-top:2px solid #000;padding-top:8px">
        Page ${page.pageNum} / ${page.totalPages}
      </div>
    </div>
  `
}

// ============================================================================
// Print CSS — M31PrintTheme 에서 중앙 관리
// ⚠️  여기 CSS를 직접 수정하지 마세요.
//     src/lib/print/M31PrintTheme.ts 에서 수정하면 모든 인쇄물에 적용됩니다.
// ============================================================================
import { M31_A4_DOC_CSS, M31_MEDIA_PRINT_CSS } from '@/lib/print/M31PrintTheme'

const PRINT_CSS = M31_A4_DOC_CSS

// ============================================================================
// Main Print Function
// ============================================================================

/**
 * Opens a new window and prints the document with A4 pagination.
 * 
 * @param config - Print configuration containing all document data
 * @returns void
 * 
 * Usage:
 * ```ts
 * printA4Document({
 *   company: { name: 'SABOO', ... },
 *   document: { docType: 'INVOICE', docNumber: 'ICIV69010001', docDate: '2026-02-16' },
 *   customer: { name: 'Big C', code: 'BGC001' },
 *   columns: [
 *     { key: 'lineNo', label: '#', width: '5%', align: 'center', format: (v, r, i) => String(i + 1) },
 *     { key: 'product_name', label: 'Product', width: '40%', align: 'left' },
 *     { key: 'quantity', label: 'Qty', width: '10%', align: 'center' },
 *     { key: 'unit_price', label: 'Price', width: '15%', align: 'right', format: v => `฿${Number(v).toLocaleString()}` },
 *     { key: 'total', label: 'Total', width: '15%', align: 'right', format: v => `฿${Number(v).toLocaleString()}` },
 *   ],
 *   lines: invoiceLines,
 *   totals: [
 *     { label: 'Subtotal (Ex VAT):', value: '฿100,000.00' },
 *     { label: 'VAT (7%):', value: '฿7,000.00' },
 *     { label: 'Grand Total:', value: '฿107,000.00', isGrandTotal: true },
 *   ],
 *   footer: { showSignatures: true, showThankYou: true },
 * })
 * ```
 */
export function printA4Document(config: PrintConfig): boolean {
  const printWindow = window.open('', '_blank', 'width=794,height=1123')
  if (!printWindow) {
    return false // popup blocked
  }

  const itemsPerPage = config.itemsPerPage || ITEMS_PER_PAGE
  const pages = calculatePageLayout(config.lines.length, itemsPerPage)

  let allPagesHTML = ''
  pages.forEach(page => {
    allPagesHTML += generatePageHTML(config, page)
  })

  const title = config.title || `${config.document.docType} - ${config.document.docNumber}`

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${escapeHtml(title)}</title>
      <style>${PRINT_CSS}</style>
    </head>
    <body>
      ${allPagesHTML}
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
            window.onafterprint = function() { window.close(); };
          }, 500);
        };
      <\/script>
    </body>
    </html>
  `)
  printWindow.document.close()
  return true
}

// ============================================================================
// Print CSS for in-page @media print (for pages that use window.print())
// ============================================================================

// A4_PRINT_STYLES — window.print() 방식 페이지에서 사용 (@media print)
// M31PrintTheme.M31_MEDIA_PRINT_CSS 에서 중앙 관리됩니다.
export const A4_PRINT_STYLES = M31_MEDIA_PRINT_CSS

// ============================================================================
// Helper: Format number for display
// ============================================================================

export function formatPrintNumber(num: number, decimals: number = 2): string {
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

export function formatPrintCurrency(num: number, currency: string = '฿'): string {
  return `${currency}${formatPrintNumber(num)}`
}

