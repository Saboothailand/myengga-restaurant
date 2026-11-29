import { isSundayDateKey, normalizeAttendanceDateKey } from '@/lib/hr/attendance-utils'

export interface AttendanceHolidayRow {
  id: string
  company_id?: string
  holiday_date: string
  name_en: string
  name_th?: string | null
  notes?: string | null
}

export function normalizeHolidayDateKey(date: string): string {
  return normalizeAttendanceDateKey(date)
}

export function buildAttendanceHolidayIndex(holidays: AttendanceHolidayRow[]): {
  dateKeys: Set<string>
  byDate: Map<string, AttendanceHolidayRow>
} {
  const dateKeys = new Set<string>()
  const byDate = new Map<string, AttendanceHolidayRow>()
  for (const row of holidays) {
    const key = normalizeHolidayDateKey(row.holiday_date)
    if (!key) continue
    dateKeys.add(key)
    byDate.set(key, { ...row, holiday_date: key })
  }
  return { dateKeys, byDate }
}

/** Sunday (default weekly off) or a configured company holiday. */
export function isAttendanceNonWorkingDay(
  dateKey: string,
  holidayDateKeys?: ReadonlySet<string>
): boolean {
  if (isSundayDateKey(dateKey)) return true
  return holidayDateKeys?.has(dateKey) ?? false
}

export function holidayLabelForDate(
  dateKey: string,
  byDate: Map<string, AttendanceHolidayRow>,
  lang: 'en' | 'th' = 'en'
): string | undefined {
  const row = byDate.get(dateKey)
  if (!row) return isSundayDateKey(dateKey) ? (lang === 'th' ? 'วันอาทิตย์' : 'Sunday') : undefined
  if (lang === 'th' && row.name_th?.trim()) return row.name_th.trim()
  return row.name_en?.trim() || undefined
}
