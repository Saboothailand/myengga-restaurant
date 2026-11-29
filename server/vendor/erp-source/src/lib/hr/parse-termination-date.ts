import { isHrEmployeeListActive, type HrEmployeeListRow } from '@/lib/hr/employee-list-filters'
import {
  DEFAULT_PAY_PERIOD_CONFIG,
  type PayPeriodConfig,
} from '@/lib/hr/pay-period-types'
import { payrollPeriodBounds } from '@/lib/hr/payroll-period-bounds'

/** Normalize client/API input to ISO date (YYYY-MM-DD) for employees.termination_date */
export function parseHrTerminationDateInput(
  raw: unknown,
  fallbackIsoDate: string,
): string {
  const fallback = String(fallbackIsoDate).slice(0, 10)
  if (typeof raw !== 'string') return fallback
  const value = raw.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback
  const parsed = new Date(`${value}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return fallback
  return value
}

export function todayIsoDateLocal(): string {
  return new Date().toISOString().split('T')[0]
}

export type PayrollRosterEmployee = HrEmployeeListRow

export type PayrollTerminationKind = 'incomplete_exit' | 'normal_exit'

export type PayrollTerminationInfo = {
  kind: PayrollTerminationKind
  terminationDate?: string
  /** English badge (ERP UI) */
  badgeLabel: string
  /** Thai subtitle under badge */
  badgeTh: string
  /** English pay guidance */
  payHint: string
  /** Thai pay guidance */
  payHintTh: string
  tone: 'danger' | 'warning' | 'neutral'
  /** True when termination_date falls in this payroll month */
  isFinalPayPeriod: boolean
}

/** Same terminated shape as Employee List (excludes roster-removed rows). */
export function isPayrollRosterTerminated(emp: PayrollRosterEmployee): boolean {
  if (emp.deleted_at) return false
  return !isHrEmployeeListActive(emp)
}

function validTerminationDateIso(emp: PayrollRosterEmployee): string | null {
  const end = String(emp.termination_date ?? '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : null
}

/**
 * Normal exit = terminated/inactive with a recorded termination_date (HR process).
 * Incomplete exit = inactive/terminated without date (e.g. disappeared — pay needs review).
 */
export function classifyPayrollTermination(
  emp: PayrollRosterEmployee,
  year: number,
  month: number,
  payPeriodConfig: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): PayrollTerminationInfo | null {
  if (!isPayrollRosterTerminated(emp)) return null

  const end = validTerminationDateIso(emp)
  if (!end) {
    return {
      kind: 'incomplete_exit',
      badgeLabel: 'Incomplete exit',
      badgeTh: 'ลาออกไม่ครบรายการ',
      payHint: 'Review pay — no termination date on file',
      payHintTh: 'ตรวจสอบการจ่าย — ไม่มีวันสิ้นสุด',
      tone: 'danger',
      isFinalPayPeriod: false,
    }
  }

  const { start: periodStart, end: periodEnd } = payrollPeriodBounds(
    year,
    month,
    payPeriodConfig,
  )
  const isFinalPayPeriod = end >= periodStart && end <= periodEnd
  /** Last working day is after this labeled pay window (still employed for this period). */
  const isNoticeBeforeLastDay = end > periodEnd

  if (isFinalPayPeriod) {
    return {
      kind: 'normal_exit',
      terminationDate: end,
      badgeLabel: 'Resigned · final period',
      badgeTh: 'ลาออก · งวดสุดท้าย',
      payHint: `Last day ${end} — confirm final pay amount`,
      payHintTh: `วันสิ้นสุด ${end} — ยืนยันยอดงวดสุดท้าย`,
      tone: 'warning',
      isFinalPayPeriod: true,
    }
  }

  if (isNoticeBeforeLastDay) {
    return {
      kind: 'normal_exit',
      terminationDate: end,
      badgeLabel: `Notice given — last day ${end}`,
      badgeTh: 'แจ้งลาออก · วันสุดท้าย',
      payHint: 'Pay normally this month',
      payHintTh: 'จ่ายเงินเดือนเดือนนี้ตามปกติ',
      tone: 'neutral',
      isFinalPayPeriod: false,
    }
  }

  // Should not appear on this month's roster (termination before period start).
  // Kept for safety if roster filters drift.
  return {
    kind: 'normal_exit',
    terminationDate: end,
    badgeLabel: `Resigned · ends ${end}`,
    badgeTh: 'ลาออก · มีวันสิ้นสุด',
    payHint: 'Review roster — termination before this pay period',
    payHintTh: 'ตรวจสอบรายชื่อ — สิ้นสุดก่อนงวดนี้',
    tone: 'warning',
    isFinalPayPeriod: false,
  }
}

/**
 * Payroll roster for a labeled pay month (Saboo 26→25 or calendar — see pay period config).
 * Active employees stay. Resigned rows stay only while still owed pay for this
 * labeled period: last day on/after period start (final month or notice still working).
 * Missing termination_date is excluded here — fix HR on Terminated Employees list.
 */
export function employeeDueOnPayrollMonth(
  emp: PayrollRosterEmployee,
  year: number,
  month: number,
  payPeriodConfig: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): boolean {
  if (emp.deleted_at) return false
  if (isHrEmployeeListActive(emp)) return true

  const end = validTerminationDateIso(emp)
  if (!end) return false

  const { start: periodStart } = payrollPeriodBounds(year, month, payPeriodConfig)
  return end >= periodStart
}

/** Resigned row whose last day falls inside this pay window — final pay only. */
export function isPayrollFinalPayTerminatedRow(
  emp: PayrollRosterEmployee,
  year: number,
  month: number,
  payPeriodConfig: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): boolean {
  if (isHrEmployeeListActive(emp)) return false
  const info = classifyPayrollTermination(emp, year, month, payPeriodConfig)
  return info?.isFinalPayPeriod === true
}

/** Active roster, or resigned but last day is after this period (full month pay here). */
export function isPayrollActiveMonthlyRosterRow(
  emp: PayrollRosterEmployee,
  year: number,
  month: number,
  payPeriodConfig: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): boolean {
  if (isHrEmployeeListActive(emp)) return true
  const info = classifyPayrollTermination(emp, year, month, payPeriodConfig)
  if (!info || info.kind === 'incomplete_exit') return false
  return !info.isFinalPayPeriod
}
