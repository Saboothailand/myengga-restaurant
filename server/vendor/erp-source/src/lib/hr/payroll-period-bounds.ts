import { formatIsoDateOrDash } from '@/lib/format-iso-date'
import {
  DEFAULT_PAY_PERIOD_CONFIG,
  type PayPeriodConfig,
} from '@/lib/hr/pay-period-types'

function lastDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

/** Labeled month pay window (configurable: 26→25 or full calendar month). */
export function payrollPeriodBounds(
  year: number,
  month: number,
  config: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): { start: string; end: string; year: number; month: number } {
  if (config.mode === 'calendar_month') {
    const pad = (n: number) => String(n).padStart(2, '0')
    const last = lastDayOfMonth(year, month)
    return {
      start: `${year}-${pad(month)}-01`,
      end: `${year}-${pad(month)}-${pad(last)}`,
      year,
      month,
    }
  }
  let startYear = year
  let startMonth = month - 1
  if (startMonth < 1) {
    startMonth = 12
    startYear = year - 1
  }
  const start = `${startYear}-${String(startMonth).padStart(2, '0')}-26`
  const end = `${year}-${String(month).padStart(2, '0')}-25`
  return { start, end, year, month }
}

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/**
 * Saboo labeled month whose pay window (26th → 25th) contains `today`.
 * e.g. 29 Sep 2026 → October label (26 Sep – 25 Oct).
 */
export function payrollLabeledMonthContainingDate(today = new Date()): { year: number; month: number } {
  const year = today.getFullYear()
  const month = today.getMonth() + 1
  const day = today.getDate()
  if (day < 26) return { year, month }
  if (month === 12) return { year: year + 1, month: 1 }
  return { year, month: month + 1 }
}

/** @deprecated Use `defaultPayrollDashboardPeriod` for UI default or `payrollLabeledMonthContainingDate` for accrual window. */
export function activePayrollPeriod(today = new Date()): { year: number; month: number } {
  return payrollLabeledMonthContainingDate(today)
}

/** Payroll list month picker default = calendar month (matches “current month” on site). */
export function defaultPayrollDashboardPeriod(today = new Date()): { year: number; month: number } {
  return { year: today.getFullYear(), month: today.getMonth() + 1 }
}

/** e.g. "26 Jan – 25 Feb 2026" or "1 Sep – 30 Sep 2026" */
export function formatPayrollPeriodLabel(
  year: number,
  month: number,
  config: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): string {
  const { start, end } = payrollPeriodBounds(year, month, config)
  const startD = new Date(`${start}T12:00:00`)
  const endD = new Date(`${end}T12:00:00`)
  const sDay = startD.getDate()
  const eDay = endD.getDate()
  const sMon = MONTHS_SHORT[startD.getMonth()]
  const eMon = MONTHS_SHORT[endD.getMonth()]
  const eYear = endD.getFullYear()
  if (startD.getFullYear() === eYear) {
    return `${sDay} ${sMon} – ${eDay} ${eMon} ${eYear}`
  }
  return `${formatIsoDateOrDash(start)} – ${formatIsoDateOrDash(end)}`
}

export function parseIsoDateOnly(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const v = raw.trim().slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
}

/** Inclusive calendar days between two ISO dates (YYYY-MM-DD). */
export function inclusiveCalendarDays(startIso: string, endIso: string): number {
  if (!startIso || !endIso || startIso > endIso) return 0
  const start = new Date(`${startIso}T12:00:00`)
  const end = new Date(`${endIso}T12:00:00`)
  const diff = end.getTime() - start.getTime()
  return Math.floor(diff / 86400000) + 1
}

/** Employment window clipped to pay period (hire / termination). */
export function payrollEmploymentWindow(
  periodStart: string,
  periodEnd: string,
  hireDate?: string | null,
  terminationDate?: string | null,
): { start: string; end: string } {
  let start = periodStart
  let end = periodEnd
  const hire = parseIsoDateOnly(hireDate)
  const term = parseIsoDateOnly(terminationDate)
  if (hire && hire > start) start = hire
  if (term && term < end) end = term
  if (start > end) return { start: periodEnd, end: periodStart }
  return { start, end }
}

export function countAbsentDaysInWindow(absentDates: string[], windowStart: string, windowEnd: string): number {
  return absentDates.filter((d) => d >= windowStart && d <= windowEnd).length
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** SABOO monthly base before absent deduction (hire/term proration; no hire & no term → full). */
export function monthlyBaseEarnedSaboo(
  baseSalary: number,
  periodStart: string,
  periodEnd: string,
  hireDate?: string | null,
  terminationDate?: string | null,
): number {
  if (baseSalary <= 0) return 0
  const hire = parseIsoDateOnly(hireDate)
  const term = parseIsoDateOnly(terminationDate)
  if (!hire && !term) return baseSalary
  const daily = baseSalary / 30
  let start = periodStart
  let end = periodEnd
  if (hire) {
    const win = payrollEmploymentWindow(periodStart, periodEnd, hireDate, terminationDate)
    start = win.start
    end = win.end
  } else if (term && term < end) {
    end = term
  }
  const days = inclusiveCalendarDays(start, end)
  if (days <= 0) return 0
  return Math.min(baseSalary, round2(daily * days))
}

/** Absent rows counted only inside employment (hire/term clipped to pay period). */
export function employmentWindowForAbsent(
  periodStart: string,
  periodEnd: string,
  hireDate?: string | null,
  terminationDate?: string | null,
): { start: string; end: string } {
  const hire = parseIsoDateOnly(hireDate)
  const term = parseIsoDateOnly(terminationDate)
  if (!hire) {
    if (term && term < periodEnd) return { start: periodStart, end: term }
    return { start: periodStart, end: periodEnd }
  }
  return payrollEmploymentWindow(periodStart, periodEnd, hireDate, terminationDate)
}

export function monthlyNetBaseAfterAbsent(
  baseSalary: number,
  absentDays: number,
  periodStart: string,
  periodEnd: string,
  hireDate?: string | null,
  terminationDate?: string | null,
): { baseEarned: number; absenceDeduction: number; netBase: number } {
  const baseEarned = monthlyBaseEarnedSaboo(
    baseSalary,
    periodStart,
    periodEnd,
    hireDate,
    terminationDate,
  )
  const absenceDeduction = round2((baseSalary / 30) * Math.max(0, absentDays))
  return {
    baseEarned,
    absenceDeduction,
    netBase: round2(baseEarned - absenceDeduction),
  }
}
