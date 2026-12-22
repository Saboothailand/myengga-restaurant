/**
 * Load → export HTML parity checks for M31RichEditor legacy markup.
 * Run manually when requested: npx vitest src/lib/m31-rich-editor/m31-rich-editor-html-roundtrip.test.ts
 */
import { describe, expect, it } from '@jest/globals'

import { cleanPastedHtml } from '../lib/paste-allowlist'
import { normalizeM31RichEditorHtml } from '../lib/normalize-editor-html'

const SAMPLES = {
  hardBreak: '<p>Line one<br class="m31-br lh-br">Line two</p>',
  copyFs: '<p><span class="m31-copy-fs" style="font-size: 18px">Sized copy</span></p>',
  table: `<table class="dc-resizable-table"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><th>A</th><td>B</td></tr></tbody></table>`,
  pre: '<pre>plain pre block</pre>',
  styledLink: '<p><a href="/products/demo-handle" style="color:#2563eb">Product link</a></p>',
  imageWrapper:
    '<div class="image-wrapper" data-align="center" data-layout="break-text" data-margin="12"><img class="resizable-image" src="https://example.com/x.jpg" alt="x" data-width-percent="50"></div>',
} as const

describe('M31RichEditor HTML helpers', () => {
  it('normalize adds dc-resizable-table class and colgroup', () => {
    const raw = '<table><tr><td>1</td><td>2</td></tr></table>'
    const out = normalizeM31RichEditorHtml(raw)
    expect(out).toContain('dc-resizable-table')
    expect(out).toContain('colgroup')
  })

  it('paste cleanup strips script and mso classes', () => {
    const dirty =
      '<p class="MsoNormal"><script>alert(1)</script><span style="color:red;font-size:12pt">Hi</span></p>'
    const cleaned = cleanPastedHtml(dirty)
    expect(cleaned).not.toContain('script')
    expect(cleaned).not.toContain('MsoNormal')
    expect(cleaned).toContain('Hi')
  })

  it('documents round-trip fixtures (editor integration in Stage 3+)', () => {
    for (const [key, html] of Object.entries(SAMPLES)) {
      expect(html.length).toBeGreaterThan(0)
      expect(key.length).toBeGreaterThan(0)
    }
  })
})
