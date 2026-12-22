import { categoryPath, productPath } from '@m31/theme-sections/storefront-routes'

export type M31EditorLinkKind = 'page' | 'product' | 'category' | 'board'

/** Storefront-short paths for rich-text internal links (/products/slug, not legacy /product/). */
export function m31EditorLinkHref(kind: M31EditorLinkKind, value: string): string {
  const slug = value.trim().replace(/^\/+/, '')
  if (!slug) return '/'
  if (kind === 'product') return productPath(slug)
  if (kind === 'category') return categoryPath(slug)
  return `/${slug}`
}

export function isMailtoOrTel(href: string): boolean {
  return /^(mailto:|tel:)/i.test(href.trim())
}

/** Strip /en, /th, /ko prefix from storefront internal paths for storage. */
export function stripEditorInternalLocalePrefix(href: string): string {
  const t = href.trim()
  if (!t.startsWith('/')) return t
  const m = t.match(/^\/(en|th|ko)(\/.*|$)/i)
  if (!m) return t
  const rest = m[2] ?? ''
  return rest.startsWith('/') ? rest : rest ? `/${rest}` : '/'
}

export function normalizeEditorLinkHref(raw: string): string {
  let href = raw.trim()
  if (!href) return ''
  if (/^(mailto:|tel:)/i.test(href)) return href
  if (href.startsWith('/')) {
    href = stripEditorInternalLocalePrefix(href)
    return href
  }
  if (/^(https?:\/\/|#)/i.test(href)) return href
  return `https://${href}`
}
