/**
 * lib/print/printUtils.ts — canonical entry point for print-related security
 *                          utilities in Accounting / HR / CRM / WH / Receiving
 *                          modules.
 *
 * NOTE: This file is a THIN FACADE.  The real implementations live in:
 *   • `@/utils/sanitize`       — `esc()`            (HTML escape)
 *   • `@/utils/print-popup`    — `openPrintPopup()` (Blob-URL popup)
 *
 * Per project policy (M31-CURSOR-XSS-PATCH §7):
 *   "sanitize.ts 외부에 별도 이스케이프 함수 중복 작성 금지."
 * We therefore re-export instead of duplicating logic.  Either import path
 * works, but new code in the print-migration scope is encouraged to use
 * `@/lib/print/printUtils` so a future audit can grep a single namespace.
 */

export { esc } from '@/utils/sanitize'
export { openPrintPopup, openPrintPopupAsync, type PrintPopupOptions } from '@/utils/print-popup'
export {
  buildThermal80mmNkReceiptPrintCss,
  prepareThermalReceiptClone,
  wrapThermalReceiptHtml,
  THERMAL_80MM_RECEIPT_BASE_CSS,
} from '@/lib/print/thermal-80mm-receipt-css'
