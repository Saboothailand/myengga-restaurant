/**
 * Storefront addresses — the one rule shared by the storefront app (apps/storefront) and the commerce admin
 * (menu / link pickers). Routes follow mockups/saboomall/handoff/docs/pages-map.md and manifest.json.
 * Pure: no React, safe to import from server code and tests (`@m31/theme-sections/storefront-routes`).
 */
import { isAllowedThemeLinkHref, type ThemeLinkTarget } from './links'

/** Fixed store screens a menu or button can point at ("Store page" link type, target = id). */
export const STOREFRONT_SYSTEM_PAGES = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'shop', label: 'All products', path: '/shop' },
  { id: 'cart', label: 'Cart', path: '/cart' },
  { id: 'login', label: 'Log in', path: '/account/login' },
  { id: 'register', label: 'Sign up', path: '/account/register' },
  { id: 'account', label: 'My page', path: '/account' },
  { id: 'orders', label: 'My orders', path: '/account/orders' },
  { id: 'order-lookup', label: 'Order lookup', path: '/order-lookup' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'contact', label: 'Contact', path: '/contact' },
] as const

/** Legal pages (UI[lang] pg.<id>.* copy); same paths as the content API's legalPages. */
export const STOREFRONT_LEGAL_PAGES = [
  { id: 'privacy', label: 'Privacy policy', path: '/privacy' },
  { id: 'terms', label: 'Terms & conditions', path: '/terms' },
  { id: 'policies', label: 'Shipping & returns', path: '/policies' },
  { id: 'cookies', label: 'Cookie policy', path: '/cookies' },
] as const

export type StorefrontSystemPageId = (typeof STOREFRONT_SYSTEM_PAGES)[number]['id']
export type StorefrontLegalPageId = (typeof STOREFRONT_LEGAL_PAGES)[number]['id']

/** Menu link types. `category` and `system` are storefront types; the rest are the existing NAV_MENU types. */
export const STOREFRONT_NAV_TARGET_TYPES = ['page', 'product', 'category', 'system', 'collection', 'board', 'anchor', 'url'] as const
export type StorefrontNavTargetType = (typeof STOREFRONT_NAV_TARGET_TYPES)[number]

const enc = (s: string) => encodeURIComponent(s.trim().replace(/^\/+/, ''))

export function systemPagePath(id: string): string | null {
  const row = STOREFRONT_SYSTEM_PAGES.find((p) => p.id === id.trim())
  return row ? row.path : null
}

export function legalPagePath(id: string): string | null {
  const row = STOREFRONT_LEGAL_PAGES.find((p) => p.id === id.trim())
  return row ? row.path : null
}

export function isStorefrontSystemPageId(id: string): boolean {
  return systemPagePath(id) != null
}

export function isStorefrontLegalPageId(id: string): boolean {
  return legalPagePath(id) != null
}

export const shopPath = () => '/shop'
export const categoryPath = (slug: string) => (slug.trim() ? `/collections/${enc(slug)}` : '/shop')
export const productPath = (slug: string) => `/products/${enc(slug)}`
export const cmsPagePath = (slug: string) => `/pages/${enc(slug)}`
/** Published board list at /{board-slug} (no /boards prefix). */
export const boardListPath = (slug: string) => (slug.trim() ? `/${enc(slug)}` : '/')
export const boardPostPath = (boardSlug: string, postSlug: string) =>
  `/${enc(boardSlug)}/${enc(postSlug)}`
export const boardWritePath = (boardSlug: string) => `/${enc(boardSlug)}/write`
/** @deprecated Use boardListPath — kept for older imports. */
export const boardPath = boardListPath

/**
 * A page handle: a store screen id (shop, about …) or legal page id goes to that screen; anything else is a
 * CMS page (/pages/{slug}). Keeps menus and theme links saved as `page` working.
 */
export function pageHandlePath(handle: string): string {
  const h = handle.trim().replace(/^\/+/, '')
  if (!h) return '/'
  return systemPagePath(h) ?? legalPagePath(h) ?? cmsPagePath(h)
}

/**
 * A free address (menu url, footer link, banner href): a full URL on the shop's own host becomes a path, and
 * the older /product/{slug} address becomes /products/{slug}. Other addresses are kept.
 */
export function normalizeStorefrontHref(href: string, storeHost?: string | null): string {
  let h = href.trim()
  if (!h) return h
  if (!isAllowedThemeLinkHref(h)) return ''
  if (storeHost) {
    try {
      const u = new URL(h)
      if (u.hostname.toLowerCase() === storeHost.toLowerCase()) h = `${u.pathname}${u.search}${u.hash}` || '/'
    } catch {
      // not an absolute URL
    }
  }
  const legacyProduct = /^\/product\/([^/?#]+)(.*)$/.exec(h)
  if (legacyProduct) return `/products/${legacyProduct[1]}${legacyProduct[2]}`
  return h
}

/** NAV_MENU item → address (null = nothing to link to). */
export function navTargetPath(targetType: string, target: string, storeHost?: string | null): string | null {
  const t = String(target ?? '').trim()
  switch (targetType) {
    case 'page':
      return pageHandlePath(t)
    case 'system':
      return systemPagePath(t)
    case 'category':
    case 'collection':
      return categoryPath(t)
    case 'product':
      return t ? productPath(t) : null
    case 'board':
      return t ? boardPath(t) : null
    case 'anchor':
      return t ? (t.startsWith('#') || t.startsWith('/') ? t : `#${t}`) : null
    case 'url':
      if (!t || !isAllowedThemeLinkHref(t)) return null
      return normalizeStorefrontHref(t, storeHost)
    default:
      return null
  }
}

/** Theme section link setting → address. */
export function themeLinkPath(link: ThemeLinkTarget, storeHost?: string | null): string | null {
  switch (link.type) {
    case 'page':
      return link.handle.trim() ? pageHandlePath(link.handle) : null
    case 'system':
      return link.id.trim() ? systemPagePath(link.id) : null
    case 'collection':
      return link.slug.trim() ? categoryPath(link.slug) : null
    case 'product':
      return link.slug.trim() ? productPath(link.slug) : null
    case 'board':
      return link.slug.trim() ? boardPath(link.slug) : null
    case 'url': {
      const href = link.href.trim()
      if (!href || !isAllowedThemeLinkHref(href)) return null
      return normalizeStorefrontHref(href, storeHost)
    }
    default:
      return null
  }
}
