/** Detect blob:/data: image URLs in saved HTML (pre-save guard). */
export function bodyHasBlobOrDataImages(body: Record<string, string>, langs: readonly string[]): boolean {
  for (const lang of langs) {
    const html = body[lang] ?? ''
    if (/src\s*=\s*("|')(blob:|data:)/i.test(html)) return true
  }
  return false
}

export function htmlHasBlobOrDataImages(html: string): boolean {
  return /src\s*=\s*("|')(blob:|data:)/i.test(html)
}
