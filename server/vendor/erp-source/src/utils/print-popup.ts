/**
 * print-popup.ts — Blob-URL print pipeline.
 *
 * Replaces the previous `window.open('', ...)` + `document.write()` pattern.
 *
 * WHY BLOB URL (not document.write):
 *   • `document.write()` inherits the parent origin — any unescaped
 *     interpolation becomes full DOM XSS (session theft, CSRF).
 *   • Blob URLs serve the HTML from a `blob:<uuid>` opaque origin that
 *     CANNOT read the parent's cookies, localStorage, or DOM.  Even a
 *     successful HTML injection cannot escalate.
 *   • `esc()` (utils/sanitize) is still applied at the label-builder layer
 *     for defense-in-depth, so we have BOTH barriers.
 *
 * The popup auto-prints once fonts are ready and self-closes after 1 second.
 * The object URL is revoked on load/unload + a 60s safety timeout.
 */

export type PrintPopupOptions = {
  /** Popup viewport width in CSS pixels.  Default: 400. */
  width?:  number
  /** Popup viewport height in CSS pixels.  Default: 600. */
  height?: number
  /** <title> text for the popup.  Caller MUST pre-escape if it contains
   *  dynamic content — `openPrintPopup` does NOT escape it. */
  title?:  string
  /** Window from a synchronous click (`beginCrmPrintPreviewPopup`) so print
   *  still works after await fetch / logo embed. */
  targetWindow?: Window | null
}

/**
 * Open a print popup from an HTML string via Blob URL.
 *
 * @param body  Complete HTML body content.  Caller is responsible for
 *              escaping any DB-origin strings (use `esc()` from
 *              `@/utils/sanitize` in the label-builder).
 * @param css   CSS to inline into <head>.  Developer-controlled.
 * @param opts  width/height/title.
 * @returns     popup Window when opened; null if blocked (caller should alert).
 */
export function openPrintPopup(
  body: string,
  css?:  string,
  opts: PrintPopupOptions = {},
): Window | null {
  const { width = 400, height = 600, title = 'Print', targetWindow } = opts

  // If body is already a complete HTML document (from buildXXXHtml helpers),
  // inject the auto-print script just before </body> and use it directly.
  const isFullHtml = body.trimStart().toLowerCase().startsWith('<!doctype') ||
                     body.trimStart().toLowerCase().startsWith('<html')

  // Convert @import url(...) rules in CSS into <link> tags so the browser
  // treats them as render-blocking and @font-face rules register before fonts.ready.
  const importRe    = /@import\s+url\(\s*['"]?([^'")\s]+)['"]?\s*\)\s*;?\s*/g
  const linkTagsArr : string[] = []
  let   cssNoImport = (css ?? '').replace(
    /@import\s+url\(\s*['"]?([^'")\s]+)['"]?\s*\)\s*;?\s*/g,
    (_m, href) => { linkTagsArr.push(`<link rel="stylesheet" href="${href}">`) ; return '' }
  )
  const linkTags = linkTagsArr.join('\n')

  // Print script:
  // font-display:block (set in collectFontCSS) keeps text invisible until the font
  // loads. document.fonts.load() forces the woff2 download and resolves only when
  // the ACTUAL font is available — not the fallback. This combination prevents the
  // "alien characters" issue where window.print() fires with the fallback font.
  const printScript = `<script>
    window.onload = function () {
      var loadFonts = document.fonts ? Promise.all([
        document.fonts.load('400 1em "Sarabun"').catch(function () {}),
        document.fonts.load('700 1em "Sarabun"').catch(function () {}),
        document.fonts.load('800 1em "Sarabun"').catch(function () {}),
        document.fonts.load('900 1em "Sarabun"').catch(function () {}),
      ]) : Promise.resolve();

      var loadImages = Promise.all(Array.prototype.slice.call(document.images || []).map(function (img) {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise(function (resolve) {
          img.onload = img.onerror = function () { resolve(); };
          setTimeout(resolve, 4000);
        });
      }));

      var printed = false;
      function goPrint() {
        if (printed) return;
        printed = true;
        window.focus();
        window.print();
      }
      Promise.race([
        Promise.all([loadFonts, loadImages]),
        new Promise(function (resolve) { setTimeout(resolve, 4500); }),
      ]).then(function () {
        setTimeout(goPrint, 80);
      });
      window.addEventListener('afterprint', function () {
        setTimeout(function () { try { window.close(); } catch (e) {} }, 400);
      });
    };
  </script>`

  const safeTitle = String(title).replace(/[<>]/g, '')
  const titledBody = isFullHtml
    ? (/<title>[\s\S]*?<\/title>/i.test(body)
        ? body.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
        : body.replace(/<head([^>]*)>/i, `<head$1><title>${safeTitle}</title>`))
    : body
  const titleScript = `<script>try{document.title=${JSON.stringify(safeTitle)}}catch(e){}</script>`

  const html = isFullHtml
    ? titledBody.replace(/<\/body>/i, `${titleScript}${printScript}</body>`)
    : `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8"/>
    <title>${safeTitle}</title>
    ${linkTags}
    <style>${cssNoImport}</style>
  </head>
  <body>${titledBody}
    ${titleScript}
    ${printScript}
  </body>
</html>`

  const blob = new Blob([html], { type: 'text/html' })
  const url  = URL.createObjectURL(blob)
  /* `popup=yes` forces Chrome/Edge to open a real popup window (not a tab).
     Only popup windows can be reliably closed via window.close(). */
  let win: Window | null = null
  if (targetWindow && !targetWindow.closed) {
    try {
      targetWindow.location.replace(url)
      win = targetWindow
    } catch {
      win = null
    }
  }
  if (!win) {
    win = window.open(url, '_blank', `popup=yes,width=${width},height=${height}`)
  }

  if (!win) {
    URL.revokeObjectURL(url)
    return null
  }

  // Do not revoke on `load` — Chrome can navigate the popup back to about:blank
  // if the blob URL is released while the document is still bound to it.
  const revoke = () => { try { URL.revokeObjectURL(url) } catch { /* noop */ } }
  win.addEventListener?.('unload', revoke)
  setTimeout(revoke, 60_000)

  return win
}

/**
 * Embed tenant logo (base64) into print HTML, then open blob popup.
 * Use for any print surface that may still reference /api/logos/active-document.
 */
export async function openPrintPopupAsync(
  body: string,
  css?: string,
  opts: PrintPopupOptions = {},
): Promise<Window | null> {
  const { embedLogosInPrintHtml } = await import('@/lib/company-logo')
  const embedded = await embedLogosInPrintHtml(body)
  return openPrintPopup(embedded, css, opts)
}
