/** Shared HTML allow rules for board post save + display (single source of truth). */

export const BOARD_IMAGE_WRAPPER_CLASS = 'image-wrapper'
export const BOARD_RESIZABLE_IMAGE_CLASS = 'resizable-image'

export const BOARD_STYLE_ALLOWED_PROPS = new Set([
  'color',
  'background-color',
  'font-size',
  'font-family',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-decoration',
  'width',
  'height',
  'max-width',
  'float',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-collapse',
  'vertical-align',
  'display',
  '--img-max',
])

export const BOARD_IMAGE_WRAPPER_ATTRS = new Set([
  'class',
  'data-align',
  'data-layout',
  'data-margin',
  'data-width-percent',
  'style',
])

export const BOARD_IMG_EXTRA_ATTRS = new Set(['class', 'data-width-percent'])

/** Responsive 16:9 video wrapper (YouTube / Vimeo iframe inside). */
export const BOARD_VIDEO_WRAPPER_CLASS = 'm31-video-responsive'
export const BOARD_VIDEO_WRAPPER_ATTRS = new Set(['class', 'data-m31-video', 'style'])
export const BOARD_IFRAME_ATTRS = new Set([
  'src',
  'title',
  'width',
  'height',
  'frameborder',
  'allow',
  'allowfullscreen',
  'loading',
  'referrerpolicy',
])

export function sanitizeBoardInlineStyle(raw: string): string {
  const parts = raw.split(';').map((p) => p.trim()).filter(Boolean)
  const kept: string[] = []
  for (const part of parts) {
    const idx = part.indexOf(':')
    if (idx <= 0) continue
    const prop = part.slice(0, idx).trim().toLowerCase()
    const val = part.slice(idx + 1).trim()
    if (!BOARD_STYLE_ALLOWED_PROPS.has(prop)) continue
    if (/url\s*\(/i.test(val) || /expression\s*\(/i.test(val) || /javascript:/i.test(val)) continue
    kept.push(`${prop}: ${val}`)
  }
  return kept.join('; ')
}

export function isBoardImageWrapperClass(classAttr: string): boolean {
  return classAttr
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(Boolean)
    .includes(BOARD_IMAGE_WRAPPER_CLASS)
}
