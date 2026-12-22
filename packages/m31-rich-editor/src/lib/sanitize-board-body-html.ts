import {
  BOARD_IMAGE_WRAPPER_ATTRS,
  BOARD_IMAGE_WRAPPER_CLASS,
  BOARD_RESIZABLE_IMAGE_CLASS,
  BOARD_VIDEO_WRAPPER_CLASS,
  isBoardImageWrapperClass,
  sanitizeBoardInlineStyle,
} from './board-body-html-allowlist'
import { M31_BOARD_IFRAME_SRC_PREFIXES } from './video-embed'

/** Max inline <img> tags per post body (code constant — promote to column if per-board tuning needed). */
export const M31_BOARD_INLINE_IMAGE_MAX = 20

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'div',
  'span',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'colgroup',
  'col',
  'iframe',
])

const BLOCKED_WITH_CONTENT = [
  'script',
  'style',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'base',
  'link',
  'meta',
  'frame',
  'frameset',
  'applet',
]

const GLOBAL_ATTRS = new Set(['colspan', 'rowspan', 'width', 'height', 'alt', 'style'])

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function readAttr(attrs: string, name: string): string {
  const re = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
  const m = attrs.match(re)
  return (m?.[2] ?? m?.[3] ?? m?.[4] ?? '').trim()
}

function stripBlockedTagsWithContent(html: string): string {
  let out = html
  for (const tag of BLOCKED_WITH_CONTENT) {
    out = out.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), '')
    out = out.replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi'), '')
  }
  return out
}

function stripOnEventHandlers(html: string): string {
  return html.replace(/\s+on[a-z0-9_-]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
}

function isAllowedHref(href: string): boolean {
  const t = href.trim()
  if (!t) return false
  if (/^javascript:/i.test(t)) return false
  if (/^data:/i.test(t)) return false
  if (/^vbscript:/i.test(t)) return false
  return /^https?:\/\//i.test(t) || /^mailto:/i.test(t) || t.startsWith('/')
}

function isAllowedIframeSrc(src: string): boolean {
  const t = src.trim()
  if (!t) return false
  return M31_BOARD_IFRAME_SRC_PREFIXES.some((p) => t.startsWith(p))
}

function buildAttr(name: string, value: string): string {
  if (!value) return ''
  return ` ${name}="${escapeAttr(value)}"`
}

export type SanitizeM31RichEditorBodyOptions = {
  allowImageSrc?: (src: string) => boolean
}

function defaultAllowImageSrc(src: string): boolean {
  const t = src.trim()
  if (!t || /^(javascript:|data:|blob:)/i.test(t)) return false
  return /^https?:\/\//i.test(t) || t.startsWith('/')
}

export function stripBlobAndDataImages(html: string): string {
  if (!html) return ''
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = readAttr(tag, 'src')
    if (/^(blob:|data:)/i.test(src)) return ''
    return tag
  })
}

function sanitizeOpenTag(tag: string, attrs: string, allowImageSrc: (src: string) => boolean): string {
  if (tag === 'br') return '<br>'
  if (tag === 'col') return '<col>'

  if (tag === 'div') {
    const classAttr = readAttr(attrs, 'class')
    const classes = classAttr.split(/\s+/).filter(Boolean)
    if (classes.includes(BOARD_VIDEO_WRAPPER_CLASS)) {
      return `<div class="${BOARD_VIDEO_WRAPPER_CLASS}" data-m31-video="1">`
    }
    if (!isBoardImageWrapperClass(classAttr)) return ''
    let out = `<div class="${BOARD_IMAGE_WRAPPER_CLASS}"`
    for (const n of BOARD_IMAGE_WRAPPER_ATTRS) {
      if (n === 'class') continue
      const v = readAttr(attrs, n)
      if (!v) continue
      if (n === 'style') {
        const style = sanitizeBoardInlineStyle(v)
        if (style) out += buildAttr('style', style)
        continue
      }
      if (n === 'data-align' && /^(left|center|right)$/.test(v)) out += buildAttr(n, v)
      if (n === 'data-layout' && /^(inline|wrap-left|wrap-right|break-text|behind|infront)$/.test(v)) {
        out += buildAttr(n, v)
      }
      if (n === 'data-margin' && /^\d{1,3}$/.test(v)) out += buildAttr(n, v)
      if (n === 'data-width-percent' && /^\d{1,3}$/.test(v)) out += buildAttr(n, v)
    }
    return `${out}>`
  }

  if (tag === 'img') {
    const src = readAttr(attrs, 'src')
    if (!allowImageSrc(src)) return ''
    let out = `<img src="${escapeAttr(src)}"`
    const alt = readAttr(attrs, 'alt')
    if (alt) out += buildAttr('alt', alt)
    const classAttr = readAttr(attrs, 'class')
    if (classAttr.includes(BOARD_RESIZABLE_IMAGE_CLASS)) {
      out += buildAttr('class', BOARD_RESIZABLE_IMAGE_CLASS)
    }
    const widthPct = readAttr(attrs, 'data-width-percent')
    if (widthPct && /^\d{1,3}$/.test(widthPct)) out += buildAttr('data-width-percent', widthPct)
    for (const n of ['width', 'height'] as const) {
      const v = readAttr(attrs, n)
      if (v && /^\d+(px|%)?$/i.test(v)) out += buildAttr(n, v)
    }
    const style = sanitizeBoardInlineStyle(readAttr(attrs, 'style'))
    if (style) out += buildAttr('style', style)
    return `${out}>`
  }

  if (tag === 'a') {
    const href = readAttr(attrs, 'href')
    if (!isAllowedHref(href)) return ''
    return `<a href="${escapeAttr(href)}" rel="noopener noreferrer">`
  }

  if (tag === 'iframe') {
    const src = readAttr(attrs, 'src')
    if (!isAllowedIframeSrc(src)) return ''
    let out = `<iframe src="${escapeAttr(src)}"`
    for (const n of ['width', 'height', 'allow', 'frameborder'] as const) {
      const v = readAttr(attrs, n)
      if (v) out += buildAttr(n, v)
    }
    if (/allowfullscreen/i.test(attrs)) out += ' allowfullscreen'
    return `${out}></iframe>`
  }

  let out = `<${tag}`
  for (const n of GLOBAL_ATTRS) {
    const v = readAttr(attrs, n)
    if (!v) continue
    if (n === 'style') {
      const style = sanitizeBoardInlineStyle(v)
      if (style) out += buildAttr('style', style)
      continue
    }
    if (n === 'colspan' || n === 'rowspan') {
      if (/^\d+$/.test(v)) out += buildAttr(n, v)
      continue
    }
    if (n === 'width' || n === 'height') {
      if (/^\d+(px|%)?$/i.test(v)) out += buildAttr(n, v)
      continue
    }
    if (n === 'alt') out += buildAttr('alt', v)
  }
  return `${out}>`
}

function whitelistTags(html: string, allowImageSrc: (src: string) => boolean): string {
  return html.replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)\/?>/gi, (match, tagName, attrs) => {
    const tag = String(tagName).toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) return ''
    const isClose = match.startsWith('</')
    if (isClose) return tag === 'br' || tag === 'iframe' ? '' : `</${tag}>`
    if (tag === 'div') {
      return sanitizeOpenTag(tag, attrs, allowImageSrc)
    }
    if (tag === 'iframe') {
      return sanitizeOpenTag(tag, attrs, allowImageSrc)
    }
    return sanitizeOpenTag(tag, attrs, allowImageSrc)
  })
}

/** Whitelist sanitizer aligned with M31RichEditor output (server-safe, no DOM). */
export function sanitizeM31RichEditorBodyHtml(
  html: string,
  options?: SanitizeM31RichEditorBodyOptions,
): string {
  if (!html) return ''
  const allowImageSrc = options?.allowImageSrc ?? defaultAllowImageSrc
  let out = stripBlobAndDataImages(html)
  out = stripBlockedTagsWithContent(out)
  out = stripOnEventHandlers(out)
  out = whitelistTags(out, allowImageSrc)
  out = stripOnEventHandlers(out)
  out = out.replace(/\s(href|src|xlink:href)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '')
  out = out.replace(/\s(href|src|xlink:href)\s*=\s*("|')\s*data:[^"']*\2/gi, '')
  out = out.replace(/\s(href|src|xlink:href)\s*=\s*("|')\s*vbscript:[^"']*\2/gi, '')
  return out
}

export function sanitizeM31RichEditorBodyForDisplay(html: string, options?: SanitizeM31RichEditorBodyOptions): string {
  return sanitizeM31RichEditorBodyHtml(html, options)
}

