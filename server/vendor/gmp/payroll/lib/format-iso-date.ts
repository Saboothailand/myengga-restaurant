/**
 * Canonical m31 calendar display — Gregorian only, never Buddhist Era.
 * Example: 2026-09-18
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/
const DMY = /^(\d{1,2})[/.\\-](\d{1,2})[/.\\-](\d{2,4})$/

function toCeYear(year: number): number {
  if (year >= 2400) return year - 543
  if (year > 0 && year < 100) {
    return year >= 50 ? 1900 + year : 2000 + year
  }
  return year
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function toIsoDateParts(value: unknown): { y: number; m: number; d: number } | null {
  if (value == null || value === '') return null
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null
    return {
      y: value.getFullYear(),
      m: value.getMonth() + 1,
      d: value.getDate(),
    }
  }
  const raw = String(value).trim()
  const iso = raw.match(ISO_DATE)
  if (iso) {
    const y = toCeYear(Number(iso[1]))
    const m = Number(iso[2])
    const d = Number(iso[3])
    if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return null
    return { y, m, d }
  }
  const dmy = raw.match(DMY)
  if (dmy) {
    const d = Number(dmy[1])
    const m = Number(dmy[2])
    const y = toCeYear(Number(dmy[3]))
    if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return null
    return { y, m, d }
  }
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return null
  return {
    y: parsed.getFullYear(),
    m: parsed.getMonth() + 1,
    d: parsed.getDate(),
  }
}

/** Gregorian calendar date: 2026-09-18 */
export function formatIsoDate(value: unknown, empty = ''): string {
  const parts = toIsoDateParts(value)
  if (!parts) return empty
  return `${parts.y}-${pad2(parts.m)}-${pad2(parts.d)}`
}

export function formatIsoDateOrDash(value: unknown): string {
  return formatIsoDate(value, '—')
}

/**
 * Report display date: 18/09/2026.
 * Reads yyyy-MM-dd components directly so a date-only value never shifts
 * a day in browsers west of UTC (new Date('2026-10-07') is UTC midnight).
 */
export function formatDmyDate(value: unknown, empty = ''): string {
  const parts = toIsoDateParts(value)
  if (!parts) return empty
  const check = new Date(Date.UTC(parts.y, parts.m - 1, parts.d))
  if (check.getUTCMonth() !== parts.m - 1 || check.getUTCDate() !== parts.d) return empty
  return `${pad2(parts.d)}/${pad2(parts.m)}/${parts.y}`
}

/** Gregorian date + time in Asia/Bangkok: 2026-09-18 14:29 */
export function formatIsoDateTime(value: unknown, empty = ''): string {
  if (value == null || value === '') return empty
  const d = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(d.getTime())) return empty
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d)
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || ''
  const y = pick('year')
  const m = pick('month')
  const day = pick('day')
  const h = pick('hour')
  const min = pick('minute')
  if (!y || !m || !day) return formatIsoDate(d, empty)
  return `${y}-${m}-${day} ${h}:${min}`
}
