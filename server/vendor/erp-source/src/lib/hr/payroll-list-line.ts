import type { AttendancePayrollSource } from '@/lib/hr/attendance-payroll-source'
import {
  previewPayrollFromAttendance,
  resolvedAttendanceDeductionLines,
  resolvedAttendanceUnpaidUnits,
} from '@/lib/hr/payroll-attendance-merge'
import type { PayrollAttendanceDeductionLine } from '@/lib/hr/payroll-attendance-deductions'
import {
  payrollAdjustmentTotals,
  readCompanyDeductionLinesFromNotes,
  readPayrollPeriodAdjustmentsFromNotes,
  readWaivedAttendanceDeductionKeys,
  resolvedPayrollAdvanceDeduction,
  sumCompanyDeductionLines,
  type SalaryAdvanceLedger,
} from '@/lib/hr/payroll-adjustments'
import { estimateOtPay, DEFAULT_OT_SALARY_CONFIG } from '@/lib/hr/overtime-pay-estimate'
import { resolvePayrollListSso } from '@/lib/payroll/estimate-sso'
import { buildEmployeeCodeCandidates } from '@/lib/hr/attendance-utils'
import {
  defaultPayrollDashboardPeriod,
  employmentWindowForAbsent,
  monthlyNetBaseAfterAbsent,
  payrollPeriodBounds,
} from '@/lib/hr/payroll-period-bounds'
import { sumAttendanceWorkUnitsInWindow } from '@/lib/hr/payroll-attendance-deductions'
import type { PayPeriodConfig } from '@/lib/hr/pay-period-types'

export type PayrollLineOpts = {
  /** All salary_records notes merged — roster Advance column matches adjust panel. */
  mergedAdvanceLedger?: SalaryAdvanceLedger | null
}

export type PayrollListEmployee = {
  id?: string
  employee_code?: string
  first_name?: string
  last_name?: string
  first_name_th?: string
  last_name_th?: string
  nickname?: string
  nationality?: string
  bank_name?: string
  bank_account_number?: string
  bank_account_name?: string
  payment_method?: string
  pay_type?: string
  salary?: number
  base_salary?: number
  basic_salary?: number
  daily_wage?: number
  sso_registered?: boolean | null
  sso_status?: string | null
  sso_calc_mode?: string | null
  hire_date?: string | null
  termination_date?: string | null
  salary_hold_at?: string | null
}

/** Monthly contract base from employees row (daily workers use days × rate on the list). */
function employeeContractBase(emp: PayrollListEmployee): number {
  const isDaily = String(emp.pay_type || '').toUpperCase() === 'DAILY'
  if (isDaily) return 0
  return (
    Number(emp.salary ?? 0) ||
    Number(emp.base_salary ?? 0) ||
    Number(emp.basic_salary ?? 0) ||
    0
  )
}

export function dailyBaseFromDays(dailyRate: number, days: number): number {
  if (dailyRate <= 0 || days <= 0) return 0
  return Math.round(dailyRate * days * 100) / 100
}

/** Daily base for save/list — live attendance wins; stored base only when attendance is empty. */
export function computeDailyPayrollBasePay(input: {
  dailyRate: number
  attendanceDays: number
  attUnpaidDays: number
  recordBase: number
  hasLiveAttendance: boolean
}): number {
  const { dailyRate, attendanceDays, attUnpaidDays, recordBase, hasLiveAttendance } = input
  if (dailyRate <= 0) return recordBase > 0 ? recordBase : 0
  if (hasLiveAttendance && (attendanceDays > 0 || attUnpaidDays > 0)) {
    return dailyBaseFromDays(dailyRate, attendanceDays + attUnpaidDays)
  }
  if (recordBase > 0) return recordBase
  return dailyBaseFromDays(dailyRate, attendanceDays)
}

function isSalaryRecordPaid(rec?: Record<string, unknown> | null): boolean {
  return String(rec?.payment_status || '').toLowerCase() === 'paid'
}

/** Approved OT from attendance wins over stale salary_records OT. */
function mergeLiveOtFromPreview(
  preview: { ot: number; otHours: number },
  currentOt: number,
  currentOtHours: number,
): { ot: number; otHours: number } {
  if (preview.otHours <= 0) return { ot: currentOt, otHours: currentOtHours }
  if (preview.ot > currentOt || preview.otHours > currentOtHours) {
    return { ot: preview.ot, otHours: preview.otHours }
  }
  return { ot: currentOt, otHours: currentOtHours }
}

function mergeLiveOtFromAttendanceHours(
  emp: PayrollListEmployee,
  otHours: number,
  currentOt: number,
  currentOtHours: number,
): { ot: number; otHours: number } {
  if (otHours <= 0) return { ot: currentOt, otHours: currentOtHours }
  const est = estimateOtPay(emp, DEFAULT_OT_SALARY_CONFIG, 'weekday', otHours)
  if (est.ot_amount > currentOt || otHours > currentOtHours) {
    return { ot: est.ot_amount, otHours }
  }
  return { ot: currentOt, otHours: currentOtHours }
}

export function lookupAttendanceByCode(
  code: string | undefined,
  byCode: Record<string, AttendancePayrollSource>,
): AttendancePayrollSource | null {
  if (!code || !Object.keys(byCode).length) return null
  for (const c of buildEmployeeCodeCandidates(code)) {
    if (byCode[c]) return byCode[c]
  }
  const wanted = new Set(buildEmployeeCodeCandidates(code).map((c) => c.toUpperCase()))
  for (const [key, value] of Object.entries(byCode)) {
    if (wanted.has(key.toUpperCase())) return value
  }
  return null
}

export function payrollLine(
  emp: PayrollListEmployee,
  rec?: Record<string, unknown> | null,
  att?: AttendancePayrollSource | null,
  periodYear?: number,
  periodMonth?: number,
  payPeriodConfig?: PayPeriodConfig,
  opts?: PayrollLineOpts,
) {
  const isDaily = String(emp.pay_type || '').toUpperCase() === 'DAILY'
  const calculated = Boolean(rec)
  const contractBase = employeeContractBase(emp)
  const recordBase = calculated ? Number(rec!.base_pay ?? rec!.base_salary ?? 0) : 0
  const recordOt = calculated ? Number(rec!.ot_pay ?? rec!.overtime_pay ?? 0) : 0
  const recordOtHours = calculated
    ? Number(rec!.ot_hours ?? rec!.overtime_hours ?? 0)
    : 0
  let ot = recordOt
  let otHours = recordOtHours
  let fromAttendance = false
  let attendanceDeductionLines: PayrollAttendanceDeductionLine[] = []
  let attendanceDays = calculated ? Number(rec!.days_worked ?? rec!.work_days ?? 0) : 0
  const dailyRate = isDaily ? Number(emp.daily_wage ?? rec?.daily_wage ?? 0) : 0
  let base = isDaily
    ? calculated && recordBase > 0
      ? recordBase
      : dailyBaseFromDays(dailyRate, attendanceDays)
    : calculated && recordBase > 0
      ? recordBase
      : contractBase
  let baseIsEstimate = !calculated && (isDaily ? false : contractBase > 0)
  let netIsEstimate = !calculated
  let net = 0

  const waivedDeductionKeys = calculated
    ? readWaivedAttendanceDeductionKeys(rec?.notes)
    : new Set<string>()

  let attUnpaidDays = 0
  if (att && periodYear && periodMonth) {
    const bounds = payrollPeriodBounds(periodYear, periodMonth, payPeriodConfig)
    attUnpaidDays = resolvedAttendanceUnpaidUnits(
      att,
      bounds.start,
      bounds.end,
      emp.hire_date,
      emp.termination_date,
      waivedDeductionKeys,
    )
    attendanceDeductionLines = resolvedAttendanceDeductionLines(
      att,
      bounds.start,
      bounds.end,
      emp.hire_date,
      emp.termination_date,
      waivedDeductionKeys,
    )
    const preview = previewPayrollFromAttendance(
      emp,
      att,
      periodYear,
      periodMonth,
      payPeriodConfig,
    )
    if (preview.hasAttendance) {
      fromAttendance = true
      if (calculated) {
        attendanceDays = preview.daysWorked > 0 ? preview.daysWorked : attendanceDays
        if (isDaily) {
          base = computeDailyPayrollBasePay({
            dailyRate,
            attendanceDays,
            attUnpaidDays,
            recordBase,
            hasLiveAttendance: true,
          })
        } else if (recordBase <= 0 && preview.base > 0) {
          base = preview.base
        }
        const merged = mergeLiveOtFromPreview(preview, ot, otHours)
        ot = merged.ot
        otHours = merged.otHours
        baseIsEstimate = false
        netIsEstimate = false
      } else {
        attendanceDays = preview.daysWorked
        base = preview.base
        ot = preview.ot
        otHours = preview.otHours
        baseIsEstimate = false
        netIsEstimate = false
      }
    } else if (!isDaily && att) {
      const bounds = payrollPeriodBounds(periodYear, periodMonth, payPeriodConfig)
      const empWin = employmentWindowForAbsent(
        bounds.start,
        bounds.end,
        emp.hire_date,
        emp.termination_date,
      )
      attendanceDays = sumAttendanceWorkUnitsInWindow(
        att.work_day_log,
        empWin.start,
        empWin.end,
        att.days_worked,
      )
      fromAttendance =
        att.days_worked > 0
        || att.overtime_hours > 0
        || (att.deduction_lines?.length ?? 0) > 0
      if (!calculated && contractBase > 0) {
        const { baseEarned } = monthlyNetBaseAfterAbsent(
          contractBase,
          0,
          bounds.start,
          bounds.end,
          emp.hire_date,
          emp.termination_date,
        )
        base = baseEarned
        baseIsEstimate = true
        netIsEstimate = true
      }
      const otMerged = mergeLiveOtFromAttendanceHours(emp, att.overtime_hours, ot, otHours)
      ot = otMerged.ot
      otHours = otMerged.otHours
    }
  }

  if (isDaily && !calculated && attendanceDays <= 0) {
    base = 0
  }

  const notesAdj = calculated ? readPayrollPeriodAdjustmentsFromNotes(rec?.notes) : null
  const bonus = calculated
    ? Number(rec!.bonus || 0) || (notesAdj?.bonus ?? 0)
    : 0
  const special = calculated
    ? Number(rec!.special_allowance || 0) || (notesAdj?.specialAllowance ?? 0)
    : 0
  const periodY = periodYear ?? defaultPayrollDashboardPeriod().year
  const periodM = periodMonth ?? defaultPayrollDashboardPeriod().month
  const mergedAdvanceLedger = opts?.mergedAdvanceLedger ?? null
  const advance =
    calculated || mergedAdvanceLedger
      ? resolvedPayrollAdvanceDeduction(rec, periodY, periodM, mergedAdvanceLedger)
      : 0
  const absentRate = isDaily
    ? dailyRate
    : contractBase > 0
      ? contractBase / 30
      : 0
  let unpaidDays = calculated
    ? Number(rec!.unpaid_leave_days || 0) || (notesAdj?.unpaidLeaveDays ?? 0)
    : 0
  let unpaidAmt = calculated
    ? Number(rec!.unpaid_leave_amount || 0) || (notesAdj?.unpaidLeaveAmount ?? 0)
    : 0
  if (att && periodYear && periodMonth) {
    const bounds = payrollPeriodBounds(periodYear, periodMonth, payPeriodConfig)
    if (!calculated) {
      unpaidDays = attUnpaidDays
      unpaidAmt = Math.round(absentRate * attUnpaidDays * 100) / 100
    } else if (unpaidAmt <= 0 && attUnpaidDays > 0) {
      unpaidDays = attUnpaidDays
      unpaidAmt = Math.round(absentRate * attUnpaidDays * 100) / 100
    }
  }
  if (isDaily) {
    base = computeDailyPayrollBasePay({
      dailyRate,
      attendanceDays,
      attUnpaidDays,
      recordBase,
      hasLiveAttendance: fromAttendance,
    })
  }
  const earnedGross = Math.max(0, base + ot + bonus + special - unpaidAmt)

  const { sso, ssoIsEstimate, ssoPending } = resolvePayrollListSso(emp, {
    calculated,
    isDaily,
    rec,
    contractMonthlyBase: contractBase,
    earnedGross,
    periodYear: periodY,
    periodMonth: periodM,
    payPeriodConfig,
  })

  const taxAmt = calculated ? Number(rec!.tax ?? rec!.tax_deduction ?? 0) : 0
  const otherDedCol = calculated ? Number(rec!.other_deductions || 0) : 0
  const coLines = calculated
    ? readCompanyDeductionLinesFromNotes(rec?.notes, otherDedCol)
    : []
  const otherDed = calculated ? sumCompanyDeductionLines(coLines) : 0
  const recSsoDed = calculated ? Number(rec!.sso ?? rec!.sso_deduction ?? 0) : 0
  const ssoDed = sso

  const componentNet = payrollAdjustmentTotals({
    basePay: base,
    otPay: ot,
    bonus,
    specialAllowance: special,
    sso: ssoDed,
    tax: taxAmt,
    advance,
    unpaidLeaveAmount: unpaidAmt,
    otherDeductions: otherDed,
  }).netPay

  if (calculated && isSalaryRecordPaid(rec)) {
    net = Math.max(0, Number(rec!.net_pay || 0) + recSsoDed - ssoDed)
    netIsEstimate = false
  } else if (calculated || fromAttendance) {
    net = Math.max(0, componentNet)
    netIsEstimate = false
  } else if (netIsEstimate) {
    net = Math.max(0, componentNet)
  } else {
    net = Math.max(0, contractBase - sso)
  }

  return {
    calculated,
    baseIsEstimate,
    fromAttendance,
    attendanceDays,
    attUnpaidDays,
    storedBasePay: recordBase,
    dailyRate,
    isDaily,
    base,
    ot,
    otHours,
    bonus,
    special,
    advance,
    unpaidDays,
    unpaidAmt,
    attendanceDeductionLines,
    waivedAttendanceDeductionKeys: [...waivedDeductionKeys],
    sso,
    ssoIsEstimate,
    ssoPending,
    tax: calculated ? Number(rec!.tax ?? rec!.tax_deduction ?? 0) : 0,
    taxRate: notesAdj?.taxRate ?? 0,
    companyDeduction: otherDed,
    net,
    netIsEstimate,
  }
}
