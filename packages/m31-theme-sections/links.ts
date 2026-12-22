type ThemeLinkMeta = { openInNewTab?: boolean }

export type ThemeLinkTarget =
  | ({ type: 'page'; handle: string } & ThemeLinkMeta)
  | ({ type: 'system'; id: string } & ThemeLinkMeta)
  | ({ type: 'collection'; slug: string } & ThemeLinkMeta)
  | ({ type: 'product'; slug: string } & ThemeLinkMeta)
  | ({ type: 'board'; slug: string } & ThemeLinkMeta)
  | ({ type: 'url'; href: string } & ThemeLinkMeta)

function openInNewTabFromRaw(o: Record<string, unknown>): boolean | undefined {
  return o.openInNewTab === true ? true : undefined
}

function withLinkMeta<T extends ThemeLinkTarget>(base: T, o: Record<string, unknown>): T {
  const openInNewTab = openInNewTabFromRaw(o)
  return openInNewTab ? { ...base, openInNewTab: true } : base
}

/** Default: same-tab navigation. */
export function themeLinkOpensInNewTab(link: unknown): boolean {
  return Boolean(link && typeof link === 'object' && (link as ThemeLinkMeta).openInNewTab === true)
}

export function themeLinkAnchorAttributes(link: unknown): { target?: '_blank'; rel?: string } {
  if (!themeLinkOpensInNewTab(link)) return {}
  return { target: '_blank', rel: 'noopener noreferrer' }
}

const UNSAFE_HREF_PROTOCOL = /^(javascript:|data:|vbscript:)/i

/** Allowed external schemes for theme `url` links (save + resolve). */
export function isAllowedThemeLinkHref(href: string): boolean {
  const trimmed = href.trim()
  if (!trimmed || UNSAFE_HREF_PROTOCOL.test(trimmed)) return false
  if (trimmed.startsWith('#') && !trimmed.startsWith('//')) return true
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  const lower = trimmed.toLowerCase()
  if (lower.startsWith('mailto:') || lower.startsWith('tel:')) {
    return !UNSAFE_HREF_PROTOCOL.test(trimmed)
  }
  try {
    const u = new URL(trimmed)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

/** @deprecated Use isAllowedThemeLinkHref — kept for existing imports. */
export function isSafeHttpUrl(href: string): boolean {
  return isAllowedThemeLinkHref(href)
}

export type ValidateThemeLinkOptions = {
  /** Incomplete targets (empty handle/slug/href) still save; storefront renders no href. */
  optional?: boolean
}

export function validateThemeLinkTarget(
  value: unknown,
  fieldPath: string,
  options?: ValidateThemeLinkOptions,
): { ok: true; value: ThemeLinkTarget } | { ok: false; path: string; message: string } {
  const optional = options?.optional === true
  if (value == null || typeof value !== 'object') {
    return { ok: false, path: fieldPath, message: 'Link target is required.' }
  }
  const o = value as Record<string, unknown>
  const type = o.type
  if (type === 'page') {
    const handle = String(o.handle ?? '').trim()
    if (!handle) {
      if (optional) return { ok: true, value: withLinkMeta({ type: 'page', handle: '' }, o) }
      return { ok: false, path: `${fieldPath}.handle`, message: 'Page handle is required.' }
    }
    return { ok: true, value: withLinkMeta({ type: 'page', handle }, o) }
  }
  if (type === 'system') {
    const id = String(o.id ?? '').trim()
    if (!id) {
      if (optional) return { ok: true, value: withLinkMeta({ type: 'system', id: '' }, o) }
      return { ok: false, path: `${fieldPath}.id`, message: 'System page id is required.' }
    }
    return { ok: true, value: withLinkMeta({ type: 'system', id }, o) }
  }
  if (type === 'collection') {
    const slug = String(o.slug ?? '').trim()
    if (!slug) {
      if (optional) return { ok: true, value: withLinkMeta({ type: 'collection', slug: '' }, o) }
      return { ok: false, path: `${fieldPath}.slug`, message: 'Collection slug is required.' }
    }
    return { ok: true, value: withLinkMeta({ type: 'collection', slug }, o) }
  }
  if (type === 'product') {
    const slug = String(o.slug ?? '').trim()
    if (!slug) {
      if (optional) return { ok: true, value: withLinkMeta({ type: 'product', slug: '' }, o) }
      return { ok: false, path: `${fieldPath}.slug`, message: 'Product slug is required.' }
    }
    return { ok: true, value: withLinkMeta({ type: 'product', slug }, o) }
  }
  if (type === 'board') {
    const slug = String(o.slug ?? '').trim()
    if (!slug) {
      if (optional) return { ok: true, value: withLinkMeta({ type: 'board', slug: '' }, o) }
      return { ok: false, path: `${fieldPath}.slug`, message: 'Board slug is required.' }
    }
    return { ok: true, value: withLinkMeta({ type: 'board', slug }, o) }
  }
  if (type === 'url') {
    const href = String(o.href ?? '').trim()
    if (!href) {
      if (optional) return { ok: true, value: withLinkMeta({ type: 'url', href: '' }, o) }
      return { ok: false, path: `${fieldPath}.href`, message: 'URL is required.' }
    }
    if (!isAllowedThemeLinkHref(href)) {
      return {
        ok: false,
        path: `${fieldPath}.href`,
        message:
          'URL must use http, https, mailto, tel, or a path starting with /, and must not use javascript:.',
      }
    }
    return { ok: true, value: withLinkMeta({ type: 'url', href }, o) }
  }
  return {
    ok: false,
    path: `${fieldPath}.type`,
    message: 'Link type must be page, system, collection, product, board, or url.',
  }
}
