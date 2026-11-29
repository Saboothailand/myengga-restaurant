/** Canonical tenant logo proxy — Logo Management → all print/preview surfaces */
export const DOCUMENT_LOGO_PROXY = '/api/logos/active-document'

const COMPANY_LOGO_DEFAULT_WIDTH = 200
const COMPANY_LOGO_DEFAULT_HEIGHT = 50

export const COMPANY_LOGO_STORAGE_KEY = 'erp_company_logo'
export const COMPANY_LOGO_ASSET_TYPE =
  'document_header' satisfies LogoAssetType

function logoCacheStorageKey(companyId?: string | null): string {
  if (companyId) return `${COMPANY_LOGO_STORAGE_KEY}:${companyId}`
  return COMPANY_LOGO_STORAGE_KEY
}

/** Print / blob popup — only inline image data URLs are reliable (proxy paths break). */
/** Payslip / document preview — any logo img src currently on screen. */
export function readLogoImgSrcFromElement(root?: ParentNode | null): string | null {
  if (!root || typeof root.querySelectorAll !== 'function') return null
  const selectors = 'img.ps-logo, img[alt="Company Logo"], img[alt="Logo"]'
  for (const el of root.querySelectorAll(selectors)) {
    const img = el as HTMLImageElement
    const src = (img.currentSrc || img.src || '').trim()
    if (src) return src
  }
  for (const el of root.querySelectorAll('img')) {
    const src = ((el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src || '').trim()
    if (src && !src.startsWith('data:image/gif')) return src
  }
  return null
}

/** Read data-URL logo already shown in a preview panel (LogoAssetImage). */
export function readEmbeddableLogoFromElement(root?: ParentNode | null): string | null {
  const src = readLogoImgSrcFromElement(root)
  return isEmbeddableLogoSrc(src) ? src : null
}

export async function loadLogoFromStoragePath(
  filePath?: string | null,
): Promise<string | null> {
  if (!filePath?.trim() || filePath.startsWith('http') || filePath.startsWith('data:')) {
    return null
  }
  try {
    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()
    let path = filePath.trim()
    if (path.startsWith('logo-assets/')) path = path.slice('logo-assets/'.length)
    const { data, error } = await supabase.storage.from('logo-assets').download(path)
    if (error || !data) return null
    return await blobToDataUrl(data)
  } catch {
    return null
  }
}

function absoluteLogoFetchUrl(source: string): string {
  if (source.startsWith('http://') || source.startsWith('https://')) return source
  if (typeof window !== 'undefined' && source.startsWith('/')) {
    return `${window.location.origin}${source}`
  }
  return source
}

export async function dataUrlFromLogoImgSrc(src: string | null | undefined): Promise<string | null> {
  if (!src?.trim()) return null
  const raw = src.trim()
  if (isEmbeddableLogoSrc(raw)) return raw
  const fetched = await loadLogoAsDataUrl(absoluteLogoFetchUrl(raw))
  return isEmbeddableLogoSrc(fetched) ? fetched : null
}

export function payslipPrintHtmlHasEmbeddedLogo(html: string): boolean {
  return /class=["'][^"']*\bps-logo\b[^"']*["'][^>]*src=["']data:image\//i.test(html)
    || /src=["']data:image\/[^"']+["'][^>]*class=["'][^"']*\bps-logo\b/i.test(html)
}

/** Inline base64 into payslip print HTML (blob popup cannot load /api/logos). */
export function injectPayslipPrintLogoHtml(html: string, dataUrl: string): string {
  if (!isEmbeddableLogoSrc(dataUrl)) return html
  const safe = escapeHtmlAttr(dataUrl)
  const imgTag = `<img class="ps-logo" alt="Company Logo" src="${safe}" width="248" height="54" />`
  let out = html.replace(
    /<img\b[^>]*\bclass=(["'])[^"']*\bps-logo\b[^"']*["'][^>]*>/i,
    imgTag,
  )
  if (out === html) {
    out = html.replace(
      /(<img\b[^>]*\bclass=(["'])[^"']*\bps-logo\b[^"']*\2[^>]*\bsrc=)(["'])(?!data:)[^"']*\3/gi,
      `$1$3${safe}$3`,
    )
  }
  if (out === html) {
    out = html.replace(
      /(<img class="ps-logo" alt="Company Logo" src=")([^"]*)(")/i,
      `$1${safe}$3`,
    )
  }
  return out
}

/** Same loader chain as payslip preview (DOM → store → API → storage). */
export async function resolvePayslipPrintLogoDataUrl(opts?: {
  previewRoot?: ParentNode | null
  preferred?: string | null
  assetId?: number | string | null
  filePath?: string | null
  remoteUrl?: string | null
  companyId?: string | null
  /** Public payslip share link — only embed logo already on the preview DOM */
  publicOnly?: boolean
}): Promise<string | null> {
  if (isEmbeddableLogoSrc(opts?.preferred)) return opts!.preferred!

  const domSrc = readLogoImgSrcFromElement(opts?.previewRoot)
  const fromDom = await dataUrlFromLogoImgSrc(domSrc)
  if (fromDom) return fromDom
  if (opts?.publicOnly) return null

  const fromApi = await fetchActiveDocumentLogoAsDataUrl(opts?.assetId ?? null)
  if (isEmbeddableLogoSrc(fromApi)) return fromApi

  if (opts?.filePath) {
    const fromStorage = await loadLogoFromStoragePath(opts.filePath)
    if (isEmbeddableLogoSrc(fromStorage)) return fromStorage
  }

  const remote = opts?.remoteUrl ?? null
  if (remote) {
    const fromRemote = await dataUrlFromLogoImgSrc(remote)
    if (fromRemote) return fromRemote
  }

  const retried = await loadDocumentLogoForPrintWithRetry({
    assetId: opts?.assetId,
    companyId: opts?.companyId,
  })
  if (isEmbeddableLogoSrc(retried)) return retried

  return loadDocumentLogoForPrint({
    assetId: opts?.assetId,
    companyId: opts?.companyId,
    remoteUrl: remote,
    bypassCache: true,
  }).then((u) => (isEmbeddableLogoSrc(u) ? u : null))
}

export function isEmbeddableLogoSrc(src?: string | null): boolean {
  if (!src?.startsWith('data:image/') || src.length <= 64) return false
  if (src.startsWith('data:image/svg')) return true

  const match = src.match(/^data:[^;]+;base64,([A-Za-z0-9+/=]+)/)
  if (!match?.[1] || match[1].length < 32) return false

  try {
    const sample = atob(match[1].slice(0, 48))
    const buf = new ArrayBuffer(sample.length)
    const view = new Uint8Array(buf)
    for (let i = 0; i < sample.length; i++) view[i] = sample.charCodeAt(i)
    return detectImageMime(buf) !== null
  } catch {
    return false
  }
}

/** Screen <img> — data URL, public http, or tenant proxy. */
export function getLogoDisplaySrc(
  logoDataUrl?: string | null,
  logoUrl?: string | null,
): string {
  if (isEmbeddableLogoSrc(logoDataUrl)) return logoDataUrl!
  if (isPublicHttpLogoUrl(logoUrl)) return logoUrl!
  if (logoUrl && !logoUrl.startsWith('http')) return logoUrl
  return DOCUMENT_LOGO_PROXY
}

/** Dashboard chrome — never use private storage file_url; proxy by asset id. */
export function logoAssetDisplaySrc(
  logo?: { id?: number | string; file_url?: string | null } | null,
): string | null {
  if (!logo) return null
  if (logo.id != null && String(logo.id).length > 0) {
    return `${DOCUMENT_LOGO_PROXY}?asset_id=${encodeURIComponent(String(logo.id))}`
  }
  if (logo.file_url) return getLogoDisplaySrc(null, logo.file_url)
  return null
}

type LogoAssetHrefInput = {
  id?: number | string
  file_url?: string | null
  updated_at?: string | null
}

function logoAssetCacheBust(logo: LogoAssetHrefInput): string {
  return encodeURIComponent(logo.updated_at || String(logo.id ?? ''))
}

/**
 * Browser tab favicon href — same pattern as Prinkpak (public URL in <head>).
 * Avoids huge data: URLs that Chrome/Safari ignore for favicons.
 */
export function logoAssetFaviconHref(
  logo?: LogoAssetHrefInput | null,
): string | null {
  if (!logo) return null
  const bust = logoAssetCacheBust(logo)
  const url = (logo.file_url || '').trim()
  if (url.startsWith('http')) {
    const sep = url.includes('?') ? '&' : '?'
    return `${url}${sep}v=${bust}`
  }
  const proxy = logoAssetDisplaySrc(logo)
  if (!proxy) return null
  const sep = proxy.includes('?') ? '&' : '?'
  return `${proxy}${sep}v=${bust}`
}

/** Print HTML — data URL only; never returns /api/logos proxy (broken in blob print). */
export function getPrintLogoSrc(logoDataUrl?: string | null): string | null {
  return isEmbeddableLogoSrc(logoDataUrl) ? logoDataUrl! : null
}

type LogoAssetType =
  | 'header_logo'
  | 'footer_logo'
  | 'document_header'
  | 'document_footer'
  | 'favicon'

interface FetchLogoOptions {
  assetType?: LogoAssetType
  signal?: AbortSignal
}

export interface UploadLogoResult {
  fileUrl: string
  filePath: string
  width: number
  height: number
  dataUrl: string
}

interface UploadLogoOptions {
  assetType?: LogoAssetType
  signal?: AbortSignal
}

export async function fetchCompanyLogo(
  options?: FetchLogoOptions
): Promise<string | null> {
  const primaryType = options?.assetType ?? COMPANY_LOGO_ASSET_TYPE

  let response: Response
  try {
    // Fetch all active logos in one request (no type filter) for efficient fallback
    response = await fetch(`/api/logos`, {
      cache: 'no-store',
      credentials: 'include',
      signal: options?.signal,
    })
  } catch (error) {
    if ((error as DOMException)?.name === 'AbortError') return null
    throw error
  }

  if (!response.ok) {
    const errorBody = await safeParseJson(response)
    throw new Error(
      errorBody?.error || `Failed to fetch logos (${response.status})`
    )
  }

  const result = await safeParseJson(response)
  if (!result || !Array.isArray(result.data)) {
    return null
  }

  const active = result.data.filter((item: { is_active?: boolean }) => item?.is_active !== false)
  if (active.length === 0) return null

  // Never return raw Supabase URLs (private bucket breaks img/print).
  // Canonical proxy: same path as Invoice / PV / RV / admin logos preview.
  const FALLBACK_TYPES: LogoAssetType[] = [primaryType, 'document_header', 'header_logo']
  for (const type of FALLBACK_TYPES) {
    const asset = active.find((item: { asset_type?: string }) => item?.asset_type === type)
    if (asset) return DOCUMENT_LOGO_PROXY
  }

  return DOCUMENT_LOGO_PROXY
}

export async function uploadCompanyLogo(
  file: File,
  options?: UploadLogoOptions
): Promise<UploadLogoResult> {
  console.warn(
    '[company-logo] uploadCompanyLogo is deprecated — use /dashboard/admin/logos (Document Header Logo)',
  )
  const assetType = options?.assetType ?? COMPANY_LOGO_ASSET_TYPE
  const { width, height } = await getImageDimensions(file)
  const dataUrl = await blobToDataUrl(file)

  const formData = new FormData()
  formData.append('file', file)
  formData.append('path', `logos/${assetType}`)

  const uploadResponse = await fetch('/api/logos/upload', {
    method: 'POST',
    body: formData,
    signal: options?.signal,
  })

  const uploadJson = await safeParseJson(uploadResponse)
  if (!uploadResponse.ok || !uploadJson?.file_url || !uploadJson?.file_path) {
    throw new Error(
      uploadJson?.error ||
        `Failed to upload logo to storage (${uploadResponse.status})`
    )
  }

  const payload = {
    asset_type: assetType,
    asset_name: file.name,
    file_path: uploadJson.file_path,
    file_url: uploadJson.file_url,
    alt_text: stripExtension(file.name) || 'company-logo',
    width,
    height,
  }

  const registerResponse = await fetch('/api/logos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: options?.signal,
  })

  const registerJson = await safeParseJson(registerResponse)
  if (!registerResponse.ok) {
    throw new Error(
      registerJson?.error ||
        `Failed to register logo asset (${registerResponse.status})`
    )
  }

  return {
    fileUrl: uploadJson.file_url,
    filePath: uploadJson.file_path,
    width,
    height,
    dataUrl,
  }
}

export function getCachedCompanyLogo(companyId?: string | null): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(logoCacheStorageKey(companyId))
}

export function setCachedCompanyLogo(value: string, companyId?: string | null) {
  if (typeof window === 'undefined') return
  // Only persist embeddable data URLs — HTTP URLs go stale and break print.
  if (!value.startsWith('data:')) return
  localStorage.setItem(logoCacheStorageKey(companyId), value)
}

export function invalidateDocumentLogoCache(companyId?: string | null) {
  if (typeof window === 'undefined') return
  if (companyId) {
    localStorage.removeItem(logoCacheStorageKey(companyId))
    return
  }
  localStorage.removeItem(COMPANY_LOGO_STORAGE_KEY)
  const prefix = `${COMPANY_LOGO_STORAGE_KEY}:`
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i)
    if (key?.startsWith(prefix)) localStorage.removeItem(key)
  }
}

export function inferJsPdfImageFormat(source: string): 'PNG' | 'JPEG' | 'WEBP' {
  const normalized = source?.toLowerCase() || ''
  if (normalized.includes('image/jpeg') || normalized.includes('image/jpg')) {
    return 'JPEG'
  }
  if (normalized.includes('image/webp')) {
    return 'WEBP'
  }
  if (normalized.includes('image/png')) {
    return 'PNG'
  }
  if (normalized.includes('.jpg') || normalized.includes('.jpeg')) {
    return 'JPEG'
  }
  if (normalized.includes('.webp')) {
    return 'WEBP'
  }
  return 'PNG'
}

export async function loadLogoAsDataUrl(
  source: string,
  options?: { signal?: AbortSignal }
): Promise<string | null> {
  if (!source) return null
  if (source.startsWith('data:')) return source

  try {
    // Internal API routes (e.g. /api/logos/active-document) require session
    // cookies for auth → use 'include'. External Supabase Storage public URLs
    // respond with Access-Control-Allow-Origin: * which browsers reject with
    // 'include', so use 'omit' for those.
    const isInternalApi =
      source.startsWith('/') ||
      (typeof window !== 'undefined' && source.startsWith(window.location.origin + '/api/'))
    const response = await fetch(source, {
      cache: 'no-store',
      credentials: isInternalApi ? 'include' : 'omit',
      signal: options?.signal,
      // Do not follow off-origin redirects — they break credentialed fetches (CORS).
      redirect: isInternalApi ? 'error' : 'follow',
    })

    if (!response.ok) {
      return null
    }

    const contentType = response.headers.get('content-type') || ''
    // Guard: API must return image bytes, not HTML/JSON error pages
    if (contentType.includes('text/html') || contentType.includes('application/json')) {
      console.warn('[loadLogoAsDataUrl] unexpected content-type', contentType, source)
      return null
    }

    const blob = await response.blob()
    const buffer = await blob.arrayBuffer()
    const inferredType =
      normalizeImageMime(contentType, source) ||
      detectImageMime(buffer) ||
      blob.type ||
      'image/png'
    const typedBlob = new Blob([buffer], { type: inferredType })
    return await blobToDataUrl(typedBlob)
  } catch (error) {
    if ((error as DOMException)?.name === 'AbortError') {
      return null
    }
    // redirect: 'error' throws TypeError on 302 — treat as miss and let caller retry
    console.error('Failed to convert logo to data URL:', error)
    return null
  }
}

/** Supabase storage URLs may be private — always route through authenticated proxy. */
export function isSupabaseStorageUrl(url: string): boolean {
  return (
    /supabase\.co\/storage\/v1\/object\//i.test(url) ||
    url.includes('/storage/v1/object/')
  )
}

/** Public http(s) or public-bucket storage URL — safe to put on <img src>. */
export function isPublicHttpLogoUrl(url?: string | null): boolean {
  if (!url) return false
  if (url.startsWith('/') && !url.startsWith('//') && !url.includes('/api/logos/')) {
    return true
  }
  if (!url.startsWith('http://') && !url.startsWith('https://')) return false
  if (!isSupabaseStorageUrl(url)) return true
  return /\/storage\/v1\/object\/public\//i.test(url)
}

/** Best URL for on-screen <img> — see getLogoDisplaySrc at top of file. */

const LOGO_PROXY_SRC_RE =
  /src=(["'])(?:https?:\/\/[^"']*)?\/api\/logos\/[^"']*\1/gi

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
}

/**
 * Replace /api/logos/* img src in print HTML with tenant logo base64.
 * Blob print popups cannot load relative API paths reliably.
 */
export async function embedLogosInPrintHtml(
  html: string,
  options?: {
    signal?: AbortSignal
    remoteUrl?: string | null
    companyId?: string | null
    bypassCache?: boolean
    /** Pre-resolved base64 (payslip preview DOM / storage). */
    dataUrl?: string | null
    /** Do not call authenticated logo APIs (public share links). */
    skipAuthResolve?: boolean
  },
): Promise<string> {
  const dataUrl = isEmbeddableLogoSrc(options?.dataUrl)
    ? options!.dataUrl!
    : options?.skipAuthResolve
      ? null
      : await resolveDocumentLogoDataUrl({
          signal: options?.signal,
          remoteUrl: options?.remoteUrl,
          companyId: options?.companyId,
          bypassCache: options?.bypassCache,
        })
  if (!isEmbeddableLogoSrc(dataUrl)) return html

  const safe = escapeHtmlAttr(dataUrl!)
  let result = html

  LOGO_PROXY_SRC_RE.lastIndex = 0
  if (LOGO_PROXY_SRC_RE.test(html)) {
    LOGO_PROXY_SRC_RE.lastIndex = 0
    result = result.replace(LOGO_PROXY_SRC_RE, `src="${safe}"`)
  }

  // Blob print popups cannot load tenant logo proxy or remote URLs — force base64 on header logo
  result = result.replace(
    /(<img\b[^>]*\balt=(["'])(?:Company Logo|Logo|logo)\2[^>]*\bsrc=)(["'])(?!data:)[^"']*\3/gi,
    `$1$3${safe}$3`,
  )

  result = result.replace(
    /(<img\b[^>]*\bclass=(["'])[^"']*\bps-logo\b[^"']*\2[^>]*\bsrc=)(["'])(?!data:)[^"']*\3/gi,
    `$1$3${safe}$3`,
  )
  result = result.replace(
    /(<img\b[^>]*\bsrc=)(["'])(?!data:)[^"']*\2([^>]*\bclass=(["'])[^"']*\bps-logo\b)/gi,
    `$1$2${safe}$2$3`,
  )

  return result
}

/**
 * Before window.print() or DOM clone — set embeddable logo on header imgs in the live DOM.
 * Handles DocumentLogoImg still on spinner / proxy src.
 */
export async function prepareDomForPrintLogo(
  root: ParentNode = typeof document !== 'undefined' ? document.body : (null as unknown as ParentNode),
): Promise<string | null> {
  if (!root || typeof document === 'undefined') return null

  const dataUrl = await loadDocumentLogoForPrint()
  if (!isEmbeddableLogoSrc(dataUrl)) return null

  root.querySelectorAll(
    'img.ps-logo, img[alt="Company Logo"], img[alt="Logo"], .dn-doc-logo img, .delivery-note-preview .dn-doc-logo img, .billing-note-preview img[alt="Company Logo"]',
  ).forEach(el => {
    const img = el as HTMLImageElement
    if (!img.src.startsWith('data:')) img.src = dataUrl!
  })

  return dataUrl
}

/**
 * For print HTML — embeddable data URL only (never /api/logos proxy).
 */
export async function loadDocumentLogoForPrint(options?: {
  signal?: AbortSignal
  remoteUrl?: string | null
  companyId?: string | null
  assetId?: number | string | null
  bypassCache?: boolean
}): Promise<string> {
  const dataUrl = await resolveDocumentLogoDataUrl(options)
  return isEmbeddableLogoSrc(dataUrl) ? dataUrl! : ''
}

const LOGO_LOAD_RETRY_MS = [0, 350, 900, 1800]

/** Print preview modals — retry until session + logo list are warm. */
export async function loadDocumentLogoForPrintWithRetry(options?: {
  remoteUrl?: string | null
  companyId?: string | null
  assetId?: number | string | null
  signal?: AbortSignal
}): Promise<string | null> {
  for (let i = 0; i < LOGO_LOAD_RETRY_MS.length; i++) {
    if (options?.signal?.aborted) return null
    if (LOGO_LOAD_RETRY_MS[i] > 0) {
      await new Promise(r => setTimeout(r, LOGO_LOAD_RETRY_MS[i]))
    }
    if (options?.signal?.aborted) return null
    const dataUrl = await resolveDocumentLogoDataUrl({
      remoteUrl: options?.remoteUrl,
      companyId: options?.companyId,
      assetId: options?.assetId,
      bypassCache: i > 0,
      signal: options?.signal,
    })
    if (isEmbeddableLogoSrc(dataUrl)) return dataUrl
  }
  return null
}

/** Admin logos gallery — same proxy as /dashboard/admin/logos preview */
export async function fetchActiveDocumentLogoAsDataUrl(
  assetId?: number | string | null,
  options?: { signal?: AbortSignal },
): Promise<string | null> {
  const base =
    assetId != null && assetId !== ''
      ? `/api/logos/active-document?asset_id=${encodeURIComponent(String(assetId))}`
      : DOCUMENT_LOGO_PROXY

  return loadLogoAsDataUrl(base, options)
}

/** Load document logo for print/preview — /dashboard/admin/logos (document_header). */
export async function resolveDocumentLogoDataUrl(options?: {
  signal?: AbortSignal
  remoteUrl?: string | null
  companyId?: string | null
  assetId?: number | string | null
  /** Skip localStorage — use after logo upload or company switch */
  bypassCache?: boolean
}): Promise<string | null> {
  const signal = options?.signal
  const companyId = options?.companyId ?? null
  const assetId = options?.assetId ?? null

  if (!options?.bypassCache) {
    const cached = getCachedCompanyLogo(companyId)
    if (isEmbeddableLogoSrc(cached)) return cached
    if (cached) invalidateDocumentLogoCache(companyId)
  }

  // ① Admin logos proxy — /dashboard/admin/logos → logo_assets → active-document
  const fromAdminProxy = await fetchActiveDocumentLogoAsDataUrl(assetId, { signal })
  if (isEmbeddableLogoSrc(fromAdminProxy)) {
    setCachedCompanyLogo(fromAdminProxy!, companyId)
    return fromAdminProxy
  }

  // ② Active logo public URL (Logo Management file_url — works for public bucket, no session)
  const remote = options?.remoteUrl ?? null
  if (isPublicHttpLogoUrl(remote)) {
    const directData = await loadLogoAsDataUrl(remote, { signal })
    if (isEmbeddableLogoSrc(directData)) {
      setCachedCompanyLogo(directData!, companyId)
      return directData
    }
  }

  // ② Tenant-scoped proxy (private bucket / auth path, company_id RLS on API)
  const proxied = await loadLogoAsDataUrl(DOCUMENT_LOGO_PROXY, { signal })
  if (isEmbeddableLogoSrc(proxied)) {
    setCachedCompanyLogo(proxied!, companyId)
    return proxied
  }

  // ③ Retry proxy after logo list fetch (session may have been warming up)
  await fetchCompanyLogo({ signal })
  const proxiedRetry = await loadLogoAsDataUrl(DOCUMENT_LOGO_PROXY, { signal })
  if (isEmbeddableLogoSrc(proxiedRetry)) {
    setCachedCompanyLogo(proxiedRetry!, companyId)
    return proxiedRetry
  }

  // ④ Private Supabase URL via proxy only (never embed raw storage URL in print)
  if (remote?.startsWith('http') && isSupabaseStorageUrl(remote)) {
    const viaProxy = await loadLogoAsDataUrl(DOCUMENT_LOGO_PROXY, { signal })
    if (isEmbeddableLogoSrc(viaProxy)) {
      setCachedCompanyLogo(viaProxy!, companyId)
      return viaProxy
    }
  }

  // ⑤ Offline fallback only
  if (!options?.bypassCache) {
    const cached = getCachedCompanyLogo(companyId)
    if (isEmbeddableLogoSrc(cached)) return cached
  }

  return null
}

async function safeParseJson(response: Response) {
  try {
    return await response.clone().json()
  } catch {
    return null
  }
}

async function getImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      resolve({
        width: img.width || COMPANY_LOGO_DEFAULT_WIDTH,
        height: img.height || COMPANY_LOGO_DEFAULT_HEIGHT,
      })
      URL.revokeObjectURL(objectUrl)
    }

    img.onerror = () => {
      resolve({
        width: COMPANY_LOGO_DEFAULT_WIDTH,
        height: COMPANY_LOGO_DEFAULT_HEIGHT,
      })
      URL.revokeObjectURL(objectUrl)
    }

    img.src = objectUrl
  })
}

function stripExtension(filename: string): string {
  const lastDotIndex = filename.lastIndexOf('.')
  if (lastDotIndex === -1) return filename
  return filename.slice(0, lastDotIndex)
}

function normalizeImageMime(contentType: string, source: string): string | null {
  if (contentType && contentType.toLowerCase().startsWith('image/')) {
    return contentType.toLowerCase()
  }

  const extension = extractExtension(source)

  switch (extension) {
    case 'png':
      return 'image/png'
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'webp':
      return 'image/webp'
    case 'svg':
    case 'svgz':
      return 'image/svg+xml'
    case 'gif':
      return 'image/gif'
    case 'bmp':
      return 'image/bmp'
    default:
      return null
  }
}

function extractExtension(source: string): string | null {
  try {
    const url = new URL(source)
    const pathname = url.pathname || ''
    const parts = pathname.split('.')
    if (parts.length < 2) return null
    return parts.pop()?.toLowerCase() || null
  } catch {
    const sanitized = source.split('?')[0]
    const parts = sanitized.split('.')
    if (parts.length < 2) return null
    return parts.pop()?.toLowerCase() || null
  }
}

function detectImageMime(buffer: ArrayBuffer): string | null {
  if (buffer.byteLength < 12) return null
  const view = new Uint8Array(buffer)

  // PNG signature 89 50 4E 47 0D 0A 1A 0A
  if (
    view[0] === 0x89 &&
    view[1] === 0x50 &&
    view[2] === 0x4e &&
    view[3] === 0x47 &&
    view[4] === 0x0d &&
    view[5] === 0x0a &&
    view[6] === 0x1a &&
    view[7] === 0x0a
  ) {
    return 'image/png'
  }

  // JPEG signature FF D8
  if (view[0] === 0xff && view[1] === 0xd8) {
    return 'image/jpeg'
  }

  // GIF signature GIF87a or GIF89a
  if (
    view[0] === 0x47 &&
    view[1] === 0x49 &&
    view[2] === 0x46 &&
    view[3] === 0x38 &&
    (view[4] === 0x37 || view[4] === 0x39) &&
    view[5] === 0x61
  ) {
    return 'image/gif'
  }

  // WEBP signature "RIFF....WEBP"
  if (
    view[0] === 0x52 &&
    view[1] === 0x49 &&
    view[2] === 0x46 &&
    view[3] === 0x46 &&
    view[8] === 0x57 &&
    view[9] === 0x45 &&
    view[10] === 0x42 &&
    view[11] === 0x50
  ) {
    return 'image/webp'
  }

  return null
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve((reader.result as string) ?? '')
    reader.onerror = () => {
      reject(reader.error || new Error('Failed to convert blob to data URL'))
    }
    reader.readAsDataURL(blob)
  })
}
