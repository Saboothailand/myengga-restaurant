/**
 * sanitize.ts — HTML escape utility for XSS defense.
 *
 * DB-origin strings (product names, notes, lot numbers, customer names…)
 * MUST pass through `esc()` before being embedded in any raw HTML template
 * that is later printed via `window.open()` + Blob URL or any DOM-write path.
 *
 * Even values that look "safe" (LOT numbers regex-validated, dates in ISO
 * format) should still go through `esc()` as a defense-in-depth measure —
 * the cost is O(1) per call and the protection is absolute.
 *
 * Output rules (escaped characters):
 *   &  →  &amp;
 *   <  →  &lt;
 *   >  →  &gt;
 *   "  →  &quot;
 *   '  →  &#39;
 *
 * Do NOT write a second copy of this function elsewhere — import from here.
 */

const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/**
 * XSS 방어용 HTML 이스케이프 함수.
 * DB-origin 문자열은 출력 전 반드시 이 함수를 통과해야 함.
 * null/undefined → 빈 문자열로 안전하게 처리.
 */
export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ESC_MAP[c]!)
}
