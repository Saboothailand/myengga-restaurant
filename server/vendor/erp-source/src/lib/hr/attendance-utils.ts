/** Bangkok calendar date (YYYY-MM-DD) for attendance records */
export function getAttendanceDateString(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date())
}

/** Build EM-0001 from numeric suffix (attendance kiosk / hygiene gate pattern). */
export function buildEmEmployeeCodeFromSuffix(suffix: string): string {
  const digits = suffix.replace(/\D/g, '').slice(0, 4)
  if (!digits) return ''
  return `EM-${digits.padStart(4, '0')}`
}

/** Extract 1–4 digit suffix from EM-0001 / 0001 (no left-padding — for live input display). */
export function parseEmEmployeeCodeSuffix(fullCode: string): string {
  const normalized = normalizeEmployeeCodeInput(fullCode)
  if (!normalized) return ''
  const em = normalized.match(/^EM-?(\d{1,4})$/i)
  if (em) return em[1]
  if (/^\d{1,4}$/.test(normalized)) return normalized
  const dashedTail = normalized.match(/-(\d{1,4})$/)
  if (dashedTail) return dashedTail[1]
  return ''
}

/** Trailing roster number (6 from EM-0006, SB-OF-0006, 0006). */
export function extractEmployeeRosterNumber(code: string): number | null {
  const suffix = parseEmEmployeeCodeSuffix(code)
  if (!suffix) return null
  const n = parseInt(suffix, 10)
  return Number.isFinite(n) ? n : null
}

export function employeeRosterNumbersMatch(codeA: string, codeB: string): boolean {
  const a = extractEmployeeRosterNumber(codeA)
  const b = extractEmployeeRosterNumber(codeB)
  if (a == null || b == null) return false
  return a === b
}

/** Pad EM suffix to 4 digits for DB lookup / PIN verify (call on submit, not each keystroke). */
export function resolveEmployeeCodeForPinVerify(raw: string): string {
  const normalized = normalizeEmployeeCodeInput(raw)
  if (!normalized) return ''
  const emSuffix = normalized.match(/^EM-?(\d{1,4})$/i)?.[1]
  if (emSuffix) return `EM-${emSuffix.padStart(4, '0')}`
  if (/^\d{1,4}$/.test(normalized)) return `EM-${normalized.padStart(4, '0')}`
  return normalized
}

/** Strip invisible/control chars pasted from Excel, PDF, or mobile keyboards. */
export function normalizeEmployeeCodeInput(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, '')
    .trim()
    .toUpperCase()
}

const SB_DEPT_PREFIXES = ['OF', 'MF', 'GN'] as const

export { employeeCompanyScopeFilter } from '@/lib/hr/employee-company-scope'

/** Resolve EM-0001, 0001, SB0006, SB-OF-0001, etc. for DB lookup / login */
export function buildEmployeeCodeCandidates(code: string): string[] {
  const normalized = normalizeEmployeeCodeInput(code)
  if (!normalized) return []

  const candidates = new Set<string>([normalized])

  if (/^\d{1,4}$/.test(normalized)) {
    const n4 = normalized.padStart(4, '0')
    const unpadded = String(parseInt(normalized, 10))
    candidates.add(unpadded)
    candidates.add(n4)
    candidates.add(`EM-${n4}`)
    candidates.add(`SB-${n4}`)
    for (const dept of SB_DEPT_PREFIXES) {
      candidates.add(`SB-${dept}-${n4}`)
    }
  }

  const sbCompact = normalized.match(/^SB(\d{3,4})$/)
  if (sbCompact) {
    const n = sbCompact[1].padStart(4, '0')
    candidates.add(`SB-${n}`)
    candidates.add(`EM-${n}`)
    for (const dept of SB_DEPT_PREFIXES) {
      candidates.add(`SB-${dept}-${n}`)
    }
  }

  const emCompact = normalized.match(/^EM(\d{1,4})$/i)
  if (emCompact) {
    const n = emCompact[1].padStart(4, '0')
    candidates.add(`EM-${n}`)
    candidates.add(`SB-${n}`)
    for (const dept of SB_DEPT_PREFIXES) {
      candidates.add(`SB-${dept}-${n}`)
    }
  }

  // EM-0006 → also try SB-OF/MF/GN-0006 (dept-prefixed Saboo codes)
  const emDashed = normalized.match(/^EM-(\d{1,4})$/i)
  if (emDashed) {
    const n = emDashed[1].padStart(4, '0')
    const unpadded = String(parseInt(emDashed[1], 10))
    candidates.add(unpadded)
    candidates.add(emDashed[1])
    candidates.add(`EM-${n}`)
    candidates.add(`SB-${n}`)
    for (const dept of SB_DEPT_PREFIXES) {
      candidates.add(`SB-${dept}-${n}`)
    }
  }

  const sbDeptCompact = normalized.match(/^SB(OF|MF|GN)(\d{1,4})$/i)
  if (sbDeptCompact) {
    const dept = sbDeptCompact[1].toUpperCase()
    const n = sbDeptCompact[2].padStart(4, '0')
    candidates.add(`SB-${dept}-${n}`)
    candidates.add(`EM-${n}`)
  }

  const sbDeptGlued = normalized.match(/^SB-(OF|MF|GN)(\d{1,4})$/i)
  if (sbDeptGlued) {
    const dept = sbDeptGlued[1].toUpperCase()
    const n = sbDeptGlued[2].padStart(4, '0')
    candidates.add(`SB-${dept}-${n}`)
    candidates.add(`EM-${n}`)
  }

  const dashIdx = normalized.lastIndexOf('-')
  if (dashIdx !== -1) {
    const prefix = normalized.slice(0, dashIdx + 1)
    const numPart = normalized.slice(dashIdx + 1)
    const numVal = parseInt(numPart, 10)
    if (!Number.isNaN(numVal)) {
      const n4 = String(numVal).padStart(4, '0')
      candidates.add(prefix + n4)
      candidates.add(prefix + String(numVal).padStart(3, '0'))
      candidates.add(prefix + String(numVal))
      if (prefix === 'EM-' || prefix === 'SB-') {
        candidates.add(`EM-${n4}`)
        candidates.add(`SB-${n4}`)
      }
    }
    const sbDept = normalized.match(/^SB-(OF|MF|GN)-(\d{3,4})$/i)
    if (sbDept) {
      const n = sbDept[2].padStart(4, '0')
      candidates.add(`SB-${sbDept[1].toUpperCase()}-${n}`)
    }
  }

  return [...candidates]
}

/** Calendar date key in Bangkok (YYYY-MM-DD) — matches attendance_records.date */
export function toAttendanceDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(date)
}

export function employeeCodesMatch(codeA: string, codeB: string): boolean {
  if (!codeA || !codeB) return false
  const a = buildEmployeeCodeCandidates(codeA).map((c) => c.toUpperCase())
  const b = new Set(buildEmployeeCodeCandidates(codeB).map((c) => c.toUpperCase()))
  if (a.some((c) => b.has(c))) return true
  const sa = parseEmEmployeeCodeSuffix(codeA)
  const sb = parseEmEmployeeCodeSuffix(codeB)
  if (sa && sb && parseInt(sa, 10) === parseInt(sb, 10)) return true
  return employeeRosterNumbersMatch(codeA, codeB)
}

export type AttendanceLookupEmployee = {
  id: string | number
  employee_code: string
}

/**
 * True when an attendance row belongs to this roster employee.
 * Prevents false "already clocked in" when code aliases collide (e.g. EM-0006 vs SB-OF-0006).
 */
export function attendanceRecordBelongsToEmployee(
  record: AttendanceRecordLike,
  employee: AttendanceLookupEmployee,
): boolean {
  const recordEmpId =
    record.employee_id != null && String(record.employee_id).trim() !== ''
      ? String(record.employee_id)
      : null
  const targetId = String(employee.id)
  if (recordEmpId) return recordEmpId === targetId

  const recordCode = normalizeEmployeeCodeInput(record.employee_code || '')
  const targetCode = normalizeEmployeeCodeInput(employee.employee_code)
  return recordCode === targetCode
}

export function pickAttendanceRecordForEmployee<T extends AttendanceRecordLike>(
  records: T[],
  employee: AttendanceLookupEmployee,
): T | undefined {
  const owned = records.filter(r => attendanceRecordBelongsToEmployee(r, employee))
  return pickBestAttendanceRecord(owned)
}

export type AttendanceStatusValue =
  | 'present'
  | 'late'
  | 'absent'
  | 'half_day'
  | 'leave'
  | 'holiday'
  | 'early_leave'

export interface AttendanceRecordLike {
  id?: string | number | null
  employee_id?: string | null
  employee_code?: string | null
  date?: string | null
  clock_in?: string | null
  clock_out?: string | null
  break_start?: string | null
  break_end?: string | null
  status?: string | null
  work_hours?: number | null
  overtime_hours?: number | null
  late_minutes?: number | null
  early_leave_minutes?: number | null
  clock_in_method?: string | null
  clock_out_method?: string | null
}

const DEFAULT_OFFICE_START = '08:00'
const DEFAULT_LATE_GRACE_MINUTES = 15
/** After this (Bangkok), weekdays with no punch auto-display as Absent (red). */
export const AUTO_ABSENT_CUTOFF_MINUTES = 17 * 60

/** Bilingual warning when clock-out is attempted without clock-in. */
export const CLOCK_IN_REQUIRED_MESSAGE =
  'Please record clock-in first. / กรุณาบันทึกเวลาเข้างานก่อน'

export function bangkokLocalMinutes(now: Date): number {
  const t = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Bangkok',
  })
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** True when Bangkok time on `dateKey` has passed 17:00 (or the day is before today). */
export function isPastAutoAbsentCutoff(dateKey: string, now = new Date()): boolean {
  const todayKey = toAttendanceDateKey(now)
  if (dateKey > todayKey) return false
  if (dateKey < todayKey) return true
  return bangkokLocalMinutes(now) >= AUTO_ABSENT_CUTOFF_MINUTES
}

/** @deprecated Use isPastAutoAbsentCutoff */
export const isPastAutoLeaveCutoff = isPastAutoAbsentCutoff

/** Default weekly off: Sunday only (Saturday is a working day). */
export function isSundayDateKey(dateKey: string): boolean {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return dow === 0
}

/**
 * @deprecated Use isSundayDateKey or isAttendanceNonWorkingDay — factory works Saturdays.
 */
export function isWeekendDateKey(dateKey: string): boolean {
  return isSundayDateKey(dateKey)
}

export function hasNoAttendancePunch(
  record: AttendanceRecordLike | null | undefined,
): boolean {
  if (!record) return true
  return !record.clock_in && !record.clock_out
}

function timeStringToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

/** Clock-in local time (Bangkok) as minutes from midnight */
export function clockInLocalMinutesBangkok(iso: string): number {
  const t = new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Bangkok',
  })
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** True when clock-in is after office start + grace (default 08:00 + 15 min). */
export function isClockInLate(
  clockIn: string,
  startTime = DEFAULT_OFFICE_START,
  graceMinutes = DEFAULT_LATE_GRACE_MINUTES,
): boolean {
  return clockInLocalMinutesBangkok(clockIn) > timeStringToMinutes(startTime) + graceMinutes
}

/**
 * Resolve display status — clock-in + lateness overrides mis-tagged half_day in DB.
 * HD (half day) only applies when there is no clock-in, or clock-in is on time.
 */
export function deriveAttendanceStatus(record: AttendanceRecordLike): AttendanceStatusValue {
  const explicit = (record.status || '') as AttendanceStatusValue | ''
  const hasClockIn = Boolean(record.clock_in)

  if (!hasClockIn) {
    if (
      explicit === 'leave' ||
      explicit === 'holiday' ||
      explicit === 'half_day' ||
      explicit === 'absent'
    ) {
      return explicit
    }
    return explicit || 'absent'
  }

  if ((record.late_minutes ?? 0) > 0 || isClockInLate(record.clock_in!)) {
    return 'late'
  }

  if (explicit === 'early_leave' || (record.early_leave_minutes ?? 0) > 0) {
    return 'early_leave'
  }

  if (explicit === 'leave' || explicit === 'holiday') {
    return explicit
  }

  if (explicit === 'half_day') {
    return 'half_day'
  }

  if (explicit === 'late') return 'late'
  if (explicit === 'absent') return 'present'

  return 'present'
}

/**
 * Status for a calendar day — weekdays with no punch after 17:00 Bangkok → absent (red).
 * Explicit leave / half_day / holiday in DB are preserved.
 */
export function deriveAttendanceStatusForDate(
  record: AttendanceRecordLike | null | undefined,
  dateKey: string,
  options?: { now?: Date; isNonWorkingDay?: boolean; /** @deprecated */ isWeekend?: boolean },
): AttendanceStatusValue {
  const now = options?.now ?? new Date()
  const nonWorking =
    options?.isNonWorkingDay ?? options?.isWeekend ?? isSundayDateKey(dateKey)

  if (nonWorking && hasNoAttendancePunch(record)) {
    return 'holiday'
  }

  if (!record) {
    return 'absent'
  }

  if (hasNoAttendancePunch(record)) {
    const explicit = (record.status || '') as AttendanceStatusValue | ''
    if (
      explicit === 'leave' ||
      explicit === 'holiday' ||
      explicit === 'half_day'
    ) {
      return explicit
    }
    if (isPastAutoAbsentCutoff(dateKey, now)) return 'absent'
    return explicit || 'absent'
  }

  return deriveAttendanceStatus(record)
}

/** Normalize DB date values (e.g. 2026-06-09T00:00:00 → 2026-06-09). */
export function normalizeAttendanceDateKey(date: string | null | undefined): string {
  if (!date) return ''
  const s = String(date).trim()
  if (s.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  return s
}

function hasAttendancePunch(record: AttendanceRecordLike): boolean {
  return Boolean(record.clock_in || record.clock_out)
}

function pickBestAttendanceRecord<T extends AttendanceRecordLike>(candidates: T[]): T | undefined {
  if (candidates.length === 0) return undefined
  return (
    candidates.find(hasAttendancePunch) ??
    candidates.find(r => r.status && r.status !== 'absent') ??
    candidates[0]
  )
}

/**
 * Match attendance row to roster employee.
 * Employee code is authoritative — a stale/wrong employee_id on the row must not
 * steal another employee's punch or hide punches behind an empty id-matched row.
 */
export function findAttendanceRecordForEmployee<T extends AttendanceRecordLike>(
  records: T[],
  employee: { id: string; employee_code: string },
  dateKey: string
): T | undefined {
  const normalizedDateKey = normalizeAttendanceDateKey(dateKey)
  const dayRecords = records.filter(
    r => normalizeAttendanceDateKey(r.date) === normalizedDateKey
  )

  const byCode = dayRecords.filter(r =>
    employeeCodesMatch(r.employee_code || '', employee.employee_code)
  )
  const codeMatch = pickBestAttendanceRecord(byCode)
  if (codeMatch) return codeMatch

  const employeeId = String(employee.id)
  const byId = dayRecords.filter(
    r => r.employee_id && String(r.employee_id) === employeeId
  )
  return pickBestAttendanceRecord(byId)
}

/** Monday-based week in Bangkok calendar (YYYY-MM-DD). */
export function getBangkokWeekDateKeys(anchor: Date = new Date()): string[] {
  const anchorKey = toAttendanceDateKey(anchor)
  const [y, m, d] = anchorKey.split('-').map(Number)
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  const mondayOffset = dow === 0 ? -6 : 1 - dow
  const keys: string[] = []
  for (let i = 0; i < 7; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + mondayOffset + i))
    const yy = dt.getUTCFullYear()
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0')
    const dd = String(dt.getUTCDate()).padStart(2, '0')
    keys.push(`${yy}-${mm}-${dd}`)
  }
  return keys
}

/** All days in the Bangkok calendar month containing `anchor`. */
export function getBangkokMonthDateKeys(anchor: Date = new Date()): string[] {
  const anchorKey = toAttendanceDateKey(anchor)
  const [y, m] = anchorKey.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const mm = String(m).padStart(2, '0')
  const keys: string[] = []
  for (let d = 1; d <= lastDay; d++) {
    keys.push(`${y}-${mm}-${String(d).padStart(2, '0')}`)
  }
  return keys
}

export function getBangkokDateRangeForView(
  mode: 'today' | 'week' | 'month',
  anchor: Date = new Date()
): { start: string; end: string; dateKeys: string[] } {
  if (mode === 'today') {
    const key = toAttendanceDateKey(anchor)
    return { start: key, end: key, dateKeys: [key] }
  }
  if (mode === 'week') {
    const dateKeys = getBangkokWeekDateKeys(anchor)
    return { start: dateKeys[0], end: dateKeys[6], dateKeys }
  }
  const dateKeys = getBangkokMonthDateKeys(anchor)
  return { start: dateKeys[0], end: dateKeys[dateKeys.length - 1], dateKeys }
}

/** Parse YYYY-MM-DD as noon Bangkok for grid headers (avoids local TZ drift). */
export function bangkokDateKeyToLocalDate(key: string): Date {
  return new Date(`${key}T12:00:00+07:00`)
}

/** Net work hours from timestamps when work_hours column is empty. */
export function calcWorkHoursFromRecord(record: AttendanceRecordLike): number {
  if (record.work_hours != null && record.work_hours > 0) return record.work_hours
  if (!record.clock_in || !record.clock_out) return 0
  const inMs = new Date(record.clock_in).getTime()
  const outMs = new Date(record.clock_out).getTime()
  let workMs = outMs - inMs
  if (record.break_start && record.break_end) {
    workMs -=
      new Date(record.break_end).getTime() - new Date(record.break_start).getTime()
  }
  return Math.max(0, workMs / (1000 * 60 * 60))
}

/** HH:MM for `<input type="time">` from an ISO timestamp (Bangkok). */
export function isoToBangkokTimeInput(iso: string | null | undefined): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Bangkok',
    })
  } catch {
    return ''
  }
}

export function calcWorkHoursFromBangkokTimes(
  dateStr: string,
  clockInHhmm: string,
  clockOutHhmm: string,
  breakStartHhmm?: string,
  breakEndHhmm?: string,
): number {
  const inTime = new Date(`${dateStr}T${clockInHhmm}:00+07:00`)
  const outTime = new Date(`${dateStr}T${clockOutHhmm}:00+07:00`)
  let workMs = outTime.getTime() - inTime.getTime()
  if (breakStartHhmm && breakEndHhmm) {
    workMs -=
      new Date(`${dateStr}T${breakEndHhmm}:00+07:00`).getTime() -
      new Date(`${dateStr}T${breakStartHhmm}:00+07:00`).getTime()
  }
  return Math.max(0, workMs / (1000 * 60 * 60))
}
