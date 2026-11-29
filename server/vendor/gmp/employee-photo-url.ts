/** Legacy employees.photo_path was VARCHAR(500) — truncated data URLs break <img>. */
export const EMPLOYEE_PHOTO_VARCHAR_LIMIT = 500

/** Inline images (job application sync) — must not append cache-buster query params. */
export function isInlineEmployeePhotoUrl(src: string): boolean {
  const trimmed = src.trim().toLowerCase()
  return trimmed.startsWith('data:') || trimmed.startsWith('blob:')
}

/** True when photo_path can be rendered in <img src>. */
export function isUsableEmployeePhotoPath(value: unknown): boolean {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return false

  if (raw.startsWith('http://') || raw.startsWith('https://')) return true
  if (raw.startsWith('blob:')) return true

  if (raw.startsWith('data:')) {
    if (raw.length >= EMPLOYEE_PHOTO_VARCHAR_LIMIT) return false
    const comma = raw.indexOf(',')
    if (comma <= 0) return false
    const payload = raw.slice(comma + 1)
    return payload.length > 16
  }

  if (raw.startsWith('hr/employees/')) return true

  return raw.length > 0 && raw.length < EMPLOYEE_PHOTO_VARCHAR_LIMIT
}

/** Turn bare storage object paths into public Supabase URLs. */
export function resolveEmployeePhotoPublicUrl(
  photoPath: string | null | undefined,
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL,
): string | null {
  const raw = typeof photoPath === 'string' ? photoPath.trim() : ''
  if (!raw) return null
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return raw
  }
  if (!supabaseUrl) return raw
  const objectPath = raw.replace(/^\/+/, '')
  return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/public-assets/${objectPath}`
}

/**
 * Employee list thumbnails — always resolve by employee_code on the server
 * (same enrichment path as the detail page / face upload).
 */
export function employeeListPhotoUrl(
  employeeKey: string | null | undefined,
  cacheBuster?: number | string | null,
): string | null {
  const key = typeof employeeKey === 'string' ? employeeKey.trim() : ''
  if (!key) return null
  const suffix = cacheBuster == null || cacheBuster === '' ? '' : `?t=${cacheBuster}`
  return `/api/hr/employees/${encodeURIComponent(key)}/photo${suffix}`
}

/** Display URL for employee list/gallery — cache-bust HTTP URLs only. */
export function employeePhotoDisplayUrl(
  photoPath: string | null | undefined,
  cacheBuster?: number | string | null,
  employeeKey?: string | null,
): string | null {
  const key = typeof employeeKey === 'string' ? employeeKey.trim() : ''
  const resolved = resolveEmployeePhotoPublicUrl(photoPath)

  if (resolved && isUsableEmployeePhotoPath(resolved)) {
    if (isInlineEmployeePhotoUrl(resolved)) return resolved
    if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
      if (cacheBuster == null || cacheBuster === '') return resolved
      const sep = resolved.includes('?') ? '&' : '?'
      return `${resolved}${sep}t=${cacheBuster}`
    }
  }

  if (!key) return null
  const suffix = cacheBuster == null || cacheBuster === '' ? '' : `?t=${cacheBuster}`
  return `/api/hr/employees/${encodeURIComponent(key)}/photo${suffix}`
}

/** Prefer HTTP URLs for DB persist until photo_path column is TEXT everywhere. */
export function shouldPersistEmployeePhotoPath(url: string): boolean {
  const raw = url.trim()
  if (!raw) return false
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw.length <= 2048
  if (raw.startsWith('data:')) return raw.length < EMPLOYEE_PHOTO_VARCHAR_LIMIT - 8
  return raw.length < EMPLOYEE_PHOTO_VARCHAR_LIMIT
}
