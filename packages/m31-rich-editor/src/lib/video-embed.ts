/** YouTube / Vimeo embed helpers — aligned with board iframe allowlist. */

export const M31_VIDEO_WRAPPER_CLASS = 'm31-video-responsive'
export const M31_BOARD_IFRAME_SRC_PREFIXES = [
  'https://www.youtube.com/embed/',
  'https://www.youtube-nocookie.com/embed/',
  'https://player.vimeo.com/video/',
] as const

export function isAllowedM31VideoEmbedSrc(src: string): boolean {
  const t = src.trim()
  if (!t) return false
  return M31_BOARD_IFRAME_SRC_PREFIXES.some((p) => t.startsWith(p))
}

export function parseYouTubeVideoId(input: string): string | null {
  const raw = input.trim()
  if (!raw) return null
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw
  try {
    const url = raw.startsWith('http') ? new URL(raw) : new URL(`https://${raw}`)
    const host = url.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0]
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (url.pathname.startsWith('/embed/')) {
        const id = url.pathname.slice('/embed/'.length).split('/')[0]
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
      }
      if (url.pathname.startsWith('/shorts/')) {
        const id = url.pathname.slice('/shorts/'.length).split('/')[0]
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
      }
      const v = url.searchParams.get('v')
      return v && /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null
    }
  } catch {
    return null
  }
  return null
}

export function parseVimeoVideoId(input: string): string | null {
  const raw = input.trim()
  if (!raw) return null
  if (/^\d+$/.test(raw)) return raw
  try {
    const url = raw.startsWith('http') ? new URL(raw) : new URL(`https://${raw}`)
    const host = url.hostname.replace(/^www\./, '')
    if (host === 'vimeo.com') {
      const parts = url.pathname.split('/').filter(Boolean)
      const id = parts[parts.length - 1]
      return id && /^\d+$/.test(id) ? id : null
    }
    if (host === 'player.vimeo.com' && url.pathname.startsWith('/video/')) {
      const id = url.pathname.slice('/video/'.length).split('/')[0]
      return id && /^\d+$/.test(id) ? id : null
    }
  } catch {
    return null
  }
  return null
}

export function buildYouTubeEmbedSrc(videoId: string, nocookie = false): string {
  const base = nocookie ? 'https://www.youtube-nocookie.com/embed/' : 'https://www.youtube.com/embed/'
  return `${base}${encodeURIComponent(videoId)}`
}

export function buildVimeoEmbedSrc(videoId: string): string {
  return `https://player.vimeo.com/video/${encodeURIComponent(videoId)}`
}

export function resolveVideoEmbedSrc(sourceOrUrl: string): string | null {
  const t = sourceOrUrl.trim()
  if (!t) return null
  if (isAllowedM31VideoEmbedSrc(t)) return t
  const yt = parseYouTubeVideoId(t)
  if (yt) return buildYouTubeEmbedSrc(yt)
  const vm = parseVimeoVideoId(t)
  if (vm) return buildVimeoEmbedSrc(vm)
  return null
}

export type M31VideoEmbedAttrs = {
  src: string
  title?: string
  width?: number | null
  height?: number | null
}

function readAttrFromTag(tag: string, name: string): string {
  const re = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
  const m = tag.match(re)
  return (m?.[2] ?? m?.[3] ?? m?.[4] ?? '').trim()
}

/** Parse pasted iframe / embed HTML — YouTube & Vimeo only. */
export function parseVideoEmbedFromHtml(html: string): M31VideoEmbedAttrs | null {
  const iframeMatch = html.match(/<iframe\b[^>]*>/i)
  if (!iframeMatch) return null
  const tag = iframeMatch[0]
  const src = readAttrFromTag(tag, 'src')
  const resolved = resolveVideoEmbedSrc(src)
  if (!resolved) return null
  const title = readAttrFromTag(tag, 'title')
  const w = readAttrFromTag(tag, 'width')
  const h = readAttrFromTag(tag, 'height')
  return {
    src: resolved,
    title: title || undefined,
    width: w ? Number.parseInt(w, 10) : null,
    height: h ? Number.parseInt(h, 10) : null,
  }
}

export function buildM31VideoEmbedHtml(attrs: M31VideoEmbedAttrs): string {
  const src = resolveVideoEmbedSrc(attrs.src)
  if (!src) return ''
  const title = attrs.title?.trim() ? attrs.title.trim() : 'Embedded video'
  const iframeW = attrs.width && attrs.width > 0 ? String(Math.round(attrs.width)) : '560'
  const iframeH = attrs.height && attrs.height > 0 ? String(Math.round(attrs.height)) : '315'
  return (
    `<div class="${M31_VIDEO_WRAPPER_CLASS}" data-m31-video="1">` +
    `<iframe src="${escapeAttr(src)}" title="${escapeAttr(title)}" width="${iframeW}" height="${iframeH}" ` +
    `frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>` +
    `</div>`
  )
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
