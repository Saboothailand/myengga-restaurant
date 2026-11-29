/**
 * Payroll unpaid / absence from attendance_records (read-only).
 * M31: sick leave is not deducted; half-day and absent/unpaid leave are listed per date.
 */

export type PayrollAttendanceDeductionKind =
  | 'absent'
  | 'half_day'
  | 'unpaid_leave'
  | 'paid_leave'

export type PayrollAttendanceDeductionLine = {
  date: string
  kind: PayrollAttendanceDeductionKind
  /** Fraction of a day (0.5 for half day, 1 for full). */
  units: number
  /** When false, line is informational only (sick / paid leave). */
  deductSalary: boolean
  labelEn: string
  labelTh: string
}

export type AttendanceRowForPayrollDeduction = {
  date?: string | null
  status?: string | null
  notes?: string | null
  hr_note?: string | null
  clock_in?: string | null
  clock_out?: string | null
}

import { clockInLocalMinutesBangkok } from '@/lib/hr/attendance-utils'
import { isAttendanceNonWorkingDay } from '@/lib/hr/attendance-holidays'
import {
  attendanceDeductionWaiveKey,
  readWaivedAttendanceDeductionKeys,
} from '@/lib/hr/payroll-adjustments'

const SICK_RE = /sick|ลาป่วย|병가/i
const PERSONAL_RE = /personal|ลากิจ|กิจ/i
const ANNUAL_RE = /annual|vacation|พักร้อน|holiday leave/i

export function isPaidLeaveNotes(notes?: string | null, hrNote?: string | null): boolean {
  const blob = `${notes || ''} ${hrNote || ''}`
  if (SICK_RE.test(blob)) return true
  if (PERSONAL_RE.test(blob)) return true
  if (ANNUAL_RE.test(blob)) return true
  return false
}

/** Half day only when the clock-out scan is at or after 12:00 Bangkok. */
export function clockOutCountsAsHalfDay(clockOut?: string | null): boolean {
  if (!clockOut) return true
  return clockInLocalMinutesBangkok(clockOut) >= 12 * 60
}

/** Work-day units for daily wage (half day = 0.5). */
export function attendanceWorkDayUnits(row: AttendanceRowForPayrollDeduction): number {
  const status = String(row.status || '').toLowerCase()
  if (status === 'absent' || status === 'leave' || status === 'holiday' || status === 'off') {
    if (status === 'leave' && isPaidLeaveNotes(row.notes, row.hr_note)) return 0
    if (status === 'leave') return 0
    return 0
  }
  if (status === 'half_day') {
    if (!clockOutCountsAsHalfDay(row.clock_out)) return row.clock_in ? 1 : 0
    return 0.5
  }
  if (row.clock_in) return 1
  if (
    status === 'present' ||
    status === 'late' ||
    status === 'early_leave' ||
    status === 'work' ||
    status === 'worked' ||
    status === 'on_time'
  ) {
    return 1
  }
  return 0
}

export function attendanceDeductionLineForRow(
  row: AttendanceRowForPayrollDeduction,
  holidayDateKeys?: ReadonlySet<string>,
): PayrollAttendanceDeductionLine | null {
  const status = String(row.status || '').toLowerCase()
  const dateKey = String(row.date || '').slice(0, 10)
  if (!dateKey) return null

  if (status === 'absent') {
    const onNonWorkingDay = isAttendanceNonWorkingDay(dateKey, holidayDateKeys)
    return {
      date: dateKey,
      kind: 'absent',
      units: 1,
      deductSalary: !onNonWorkingDay,
      labelEn: onNonWorkingDay ? 'Absent (public holiday)' : 'Absent',
      labelTh: onNonWorkingDay ? 'ขาดงาน (วันหยุด)' : 'ขาดงาน',
    }
  }

  if (status === 'half_day') {
    if (!clockOutCountsAsHalfDay(row.clock_out)) return null
    return {
      date: dateKey,
      kind: 'half_day',
      units: 0.5,
      deductSalary: true,
      labelEn: 'Half day',
      labelTh: 'ครึ่งวัน',
    }
  }

  if (status === 'leave') {
    const paid = isPaidLeaveNotes(row.notes, row.hr_note)
    return {
      date: dateKey,
      kind: paid ? 'paid_leave' : 'unpaid_leave',
      units: 1,
      deductSalary: !paid,
      labelEn: paid ? 'Leave (paid)' : 'Unpaid leave',
      labelTh: paid ? 'ลา (ไม่หัก)' : 'ลาไม่รับค่าจ้าง',
    }
  }

  return null
}

export function sumDeductibleUnits(
  lines: PayrollAttendanceDeductionLine[],
  opts?: { excludeHalfDay?: boolean; waivedKeys?: ReadonlySet<string> },
): number {
  let sum = 0
  for (const line of lines) {
    if (!line.deductSalary || line.units <= 0) continue
    if (opts?.waivedKeys?.has(attendanceDeductionWaiveKey(line.date, line.kind))) continue
    if (opts?.excludeHalfDay && line.kind === 'half_day') continue
    sum += line.units
  }
  return Math.round(sum * 100) / 100
}

export function applyWaiversToDeductionLines(
  lines: PayrollAttendanceDeductionLine[],
  waivedKeys: ReadonlySet<string>,
): PayrollAttendanceDeductionLine[] {
  if (!waivedKeys.size) return lines
  return lines.map(line => {
    if (!waivedKeys.has(attendanceDeductionWaiveKey(line.date, line.kind))) return line
    return {
      ...line,
      deductSalary: false,
      labelEn: `${line.labelEn} (waived)`,
      labelTh: `${line.labelTh} (ยกเว้น)`,
    }
  })
}

export function waivedKeysFromSalaryNotes(notes: unknown): Set<string> {
  return readWaivedAttendanceDeductionKeys(notes)
}

export function filterDeductionLinesInWindow(
  lines: PayrollAttendanceDeductionLine[],
  windowStart: string,
  windowEnd: string,
): PayrollAttendanceDeductionLine[] {
  return lines
    .filter((l) => l.date >= windowStart && l.date <= windowEnd)
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Work-day units inside hire/term window (payroll list day count for terminated staff). */
export function sumAttendanceWorkUnitsInWindow(
  log: ReadonlyArray<{ date: string; units: number }> | undefined,
  windowStart: string,
  windowEnd: string,
  fallbackTotal = 0,
): number {
  if (!log?.length) return fallbackTotal
  let sum = 0
  for (const entry of log) {
    if (entry.date >= windowStart && entry.date <= windowEnd) sum += entry.units
  }
  return Math.round(sum * 100) / 100
}
