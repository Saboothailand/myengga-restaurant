/**
 * 80mm direct thermal receipt printers (열전사 감열 라벨기).
 * Heat transfer = monochrome only. Grays/colors rasterize as faint halftone dots.
 * Rules: pure #000, bold system fonts, solid rules, zero page margin.
 */

export const THERMAL_80MM_RECEIPT_BASE_CSS = `
  @page { size: 80mm auto; margin: 0; }
  *, *::before, *::after {
    box-sizing: border-box;
    color: #000 !important;
    background: #fff !important;
    border-color: #000 !important;
    opacity: 1 !important;
    filter: none !important;
    text-shadow: none !important;
    box-shadow: none !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 80mm;
    max-width: 80mm;
    background: #fff !important;
    color: #000 !important;
    font-family: Arial, 'Helvetica Neue', 'Courier New', monospace, sans-serif;
    font-weight: 700;
    font-size: 12px;
    line-height: 1.4;
    -webkit-font-smoothing: none;
    font-smoothing: none;
    text-rendering: geometricPrecision;
    font-variant-ligatures: none;
  }
  body {
    padding: 2mm 4mm 3mm;
    width: 72mm;
    max-width: 72mm;
  }
  body, body * {
    font-family: Arial, 'Helvetica Neue', 'Courier New', monospace, sans-serif !important;
    font-weight: 700 !important;
    -webkit-font-smoothing: none !important;
    text-rendering: geometricPrecision !important;
  }
`

/** Nana Kimchi order receipt — thermal-safe layout (no preview grays/red). */
export const THERMAL_80MM_NK_RECEIPT_CSS = `
  .thermal-receipt-80mm,
  .nk-receipt-paper {
    width: 100%;
    max-width: none;
    margin: 0;
    padding: 0;
    border: none !important;
    border-radius: 0 !important;
  }
  .nk-receipt-brand {
    text-align: center;
    border-bottom: 2px solid #000 !important;
    padding-bottom: 6px;
    margin-bottom: 8px;
  }
  .nk-receipt-brand h2 {
    margin: 0;
    font-size: 15px !important;
    letter-spacing: 0.05em;
  }
  .nk-receipt-brand p {
    margin: 3px 0 0;
    font-size: 10px !important;
  }
  .nk-receipt-row {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    padding: 2px 0;
    font-size: 11px !important;
  }
  .nk-receipt-row.muted {
    font-size: 10px !important;
  }
  .nk-receipt-row.total {
    border-top: 2px solid #000 !important;
    margin-top: 6px;
    padding-top: 6px;
    font-size: 13px !important;
  }
  .nk-receipt-section {
    margin: 6px 0;
    font-size: 10px !important;
    line-height: 1.45;
    white-space: pre-wrap;
    border: 1px solid #000 !important;
    padding: 5px 6px;
    border-radius: 0 !important;
  }
  .nk-receipt-divider {
    border-top: 1px solid #000 !important;
    margin: 6px 0;
  }
  .nk-receipt-footer {
    text-align: center;
    margin-top: 10px;
    font-size: 9px !important;
    border-top: 1px solid #000 !important;
    padding-top: 6px;
  }
  @media print {
    html, body {
      width: 80mm !important;
      max-width: 80mm !important;
    }
    body {
      width: 72mm !important;
      max-width: 72mm !important;
      padding: 2mm 4mm !important;
    }
  }
`

export function buildThermal80mmNkReceiptPrintCss(): string {
  return THERMAL_80MM_RECEIPT_BASE_CSS + THERMAL_80MM_NK_RECEIPT_CSS
}

const THERMAL_CLONE_STYLE_ID = 'thermal-receipt-clone-css'

/** Normalize DOM clone for thermal heat print / PDF rasterization. */
export function prepareThermalReceiptClone(root: HTMLElement): void {
  if (!root.querySelector(`#${THERMAL_CLONE_STYLE_ID}`)) {
    const style = document.createElement('style')
    style.id = THERMAL_CLONE_STYLE_ID
    style.textContent = THERMAL_80MM_NK_RECEIPT_CSS
    root.prepend(style)
  }
  root.classList.add('nk-receipt-paper', 'thermal-receipt-80mm')
  root.style.width = '302px'
  root.style.maxWidth = '302px'
  root.style.background = '#fff'
  root.style.color = '#000'
  root.style.fontFamily = "Arial, 'Courier New', monospace, sans-serif"
  root.style.fontWeight = '700'
  root.style.padding = '8px 10px'
  root.style.border = 'none'
  root.style.borderRadius = '0'
  root.style.boxShadow = 'none'
}

/** Wrap receipt HTML with thermal root — keeps class selectors active in print popup. */
export function wrapThermalReceiptHtml(innerHtml: string): string {
  return `<div class="thermal-receipt-80mm nk-receipt-paper">${innerHtml}</div>`
}
