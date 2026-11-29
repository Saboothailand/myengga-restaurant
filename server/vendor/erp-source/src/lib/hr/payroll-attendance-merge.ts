import type { CalcResult } from '@/lib/payroll-calc'
import {
  getSsoLimitsForDate,
  resolveSsoForPayroll,
  type SsoEmployeeProfile,
} from '@/lib/payroll/sso-thailand'
import { DEFAULT_SSO_EMPLOYER_RATE } from '@/lib/payroll/sso-thailand'
import type { AttendancePayrollSource } from '@/lib/hr/attendance-payroll-source'
import { estimateOtPay, DEFAULT_OT_SALARY_CONFIG } from '@/lib/hr/overtime-pay-estimate'
import {
  employmentWindowForAbsent,
  monthlyNetBaseAfterAbsent,
  payrollPeriodBounds,
} from '@/lib/hr/payroll-period-bounds'
import {
  applyWaiversToDeductionLines,
  filterDeductionLinesInWindow,
  sumAttendanceWorkUnitsInWindow,
  sumDeductibleUnits,
} from '@/lib/hr/payroll-attendance-deductions'
import {
  DEFAULT_PAY_PERIOD_CONFIG,
  type PayPeriodConfig,
} from '@/lib/hr/pay-period-types'

const round2 = (n: number) => Math.round(n * 100) / 100

export type PayrollAttendanceEmployee = {
  pay_type?: string
  salary?: number
  base_salary?: number
  basic_salary?: number
  daily_wage?: number
  hire_date?: string | null
  termination_date?: string | null
}

export function resolvedAttendanceUnpaidUnits(
  att: AttendancePayrollSource,
  periodStart: string,
  periodEnd: string,
  hireDate?: string | null,
  terminationDate?: string | null,
  waivedKeys?: ReadonlySet<string>,
): number {
  const win = employmentWindowForAbsent(periodStart, periodEnd, hireDate, terminationDate)
  const lines = filterDeductionLinesInWindow(att.deduction_lines ?? [], win.start, win.end)
  return sumDeductibleUnits(lines, { waivedKeys })
}

export function computeUnpaidLeaveFromAttendance(
  att: AttendancePayrollSource,
  dayRate: number,
  periodStart: string,
  periodEnd: string,
  hireDate?: string | null,
  terminationDate?: string | null,
  waivedKeys?: ReadonlySet<string>,
): { unpaidLeaveDays: number; unpaidLeaveAmount: number } {
  const unpaidLeaveDays = resolvedAttendanceUnpaidUnits(
    att,
    periodStart,
    periodEnd,
    hireDate,
    terminationDate,
    waivedKeys,
  )
  return {
    unpaidLeaveDays,
    unpaidLeaveAmount: round2(Math.max(0, dayRate) * unpaidLeaveDays),
  }
}

export function resolvedAttendanceDeductionLines(
  att: AttendancePayrollSource,
  periodStart: string,
  periodEnd: string,
  hireDate?: string | null,
  terminationDate?: string | null,
  waivedKeys?: ReadonlySet<string>,
) {
  const win = employmentWindowForAbsent(periodStart, periodEnd, hireDate, terminationDate)
  const lines = filterDeductionLinesInWindow(att.deduction_lines ?? [], win.start, win.end)
  return waivedKeys?.size ? applyWaiversToDeductionLines(lines, waivedKeys) : lines
}

/** Base pay + OT preview from live attendance (no salary_records). */
export function previewPayrollFromAttendance(
  emp: PayrollAttendanceEmployee,
  att: AttendancePayrollSource | null | undefined,
  periodYear: number,
  periodMonth: number,
  payPeriodConfig: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): {
  base: number
  ot: number
  daysWorked: number
  absentDays: number
  otHours: number
  hasAttendance: boolean
} {
  const isDaily = String(emp.pay_type || '').toUpperCase() === 'DAILY'
  const baseSalary =
    Number(emp.salary ?? 0) ||
    Number(emp.base_salary ?? 0) ||
    Number(emp.basic_salary ?? 0) ||
    0
  const dailyWage = Number(emp.daily_wage ?? 0) || (isDaily ? 0 : baseSalary / 30)
  const { start, end } = payrollPeriodBounds(periodYear, periodMonth, payPeriodConfig)

  const hasLive =
    !!att &&
    (att.days_worked > 0 ||
      att.absent_days > 0 ||
      att.overtime_hours > 0 ||
      (att.deduction_lines?.length ?? 0) > 0)
  if (!hasLive || !att) {
    if (isDaily) {
      return {
        base: 0,
        ot: 0,
        daysWorked: 0,
        absentDays: 0,
        otHours: 0,
        hasAttendance: false,
      }
    }
    const { baseEarned } = monthlyNetBaseAfterAbsent(
      baseSalary,
      0,
      start,
      end,
      emp.hire_date,
      emp.termination_date,
    )
    return {
      base: baseEarned,
      ot: 0,
      daysWorked: 0,
      absentDays: 0,
      otHours: 0,
      hasAttendance: false,
    }
  }

  const absentDays = resolvedAttendanceUnpaidUnits(
    att,
    start,
    end,
    emp.hire_date,
    emp.termination_date,
  )

  const empWin = employmentWindowForAbsent(start, end, emp.hire_date, emp.termination_date)
  const daysInEmploymentWindow = sumAttendanceWorkUnitsInWindow(
    att.work_day_log,
    empWin.start,
    empWin.end,
    att.days_worked,
  )

  let base = 0
  let daysWorked = 0
  if (isDaily) {
    daysWorked = daysInEmploymentWindow
    base = round2(dailyWage * daysInEmploymentWindow)
  } else {
    const { baseEarned } = monthlyNetBaseAfterAbsent(
      baseSalary,
      absentDays,
      start,
      end,
      emp.hire_date,
      emp.termination_date,
    )
    base = baseEarned
    daysWorked = daysInEmploymentWindow
  }

  const otHours = att.overtime_hours
  const otEst = estimateOtPay(
    emp,
    DEFAULT_OT_SALARY_CONFIG,
    'weekday',
    otHours,
  )

  return {
    base,
    ot: otEst.ot_amount,
    daysWorked,
    absentDays,
    otHours,
    hasAttendance: true,
  }
}

/** Merge calculatePayroll with attendance OT/days; monthly base stays from calc (full − absent). */
export function applyAttendanceToPayrollTotals(
  payType: 'monthly' | 'daily',
  baseSalary: number,
  dailyWage: number,
  att: AttendancePayrollSource,
  calc: CalcResult,
  extras?: {
    bonus?: number
    special?: number
    tax?: number
    unpaidLeave?: number
    absentDays?: number
    /** Payroll period end (ISO) — SSF ceiling by Thai law for that month. */
    payPeriodEnd?: string
    ssoProfile?: SsoEmployeeProfile
    employerRate?: number
    storedEmployeeSso?: number | null
  },
): {
  base_pay: number
  days_worked: number
  absent_days: number
  absence_deduction: number
  total_earnings: number
  sso_deduction: number
  sso_contributable_wage: number
  sso_employer_contribution: number
  total_deductions: number
  net_pay: number
} {
  const standardDays = 30
  const bonus = Number(extras?.bonus ?? 0)
  const special = Number(extras?.special ?? 0)
  const tax = Number(extras?.tax ?? 0)
  const unpaidLeave = Number(extras?.unpaidLeave ?? 0)
  const absentDays = extras?.absentDays ?? att.absent_days

  const dailyRate = payType === 'daily' ? dailyWage : baseSalary / standardDays
  let daysWorked =
    payType === 'daily'
      ? att.days_worked > 0
        ? att.days_worked
        : Number(calc.base_earned) > 0 && dailyWage > 0
          ? Math.round(calc.base_earned / dailyWage)
          : 0
      : att.days_worked > 0
        ? att.days_worked
        : 0

  let basePay = round2(calc.base_earned)
  let absenceDeduction = round2(calc.absent_deduct)

  if (payType === 'daily') {
    // Gross includes each unpaid unit (half day 0.5, full day 1) so the unpaid
    // amount can remove 0.5× or 1× the daily wage without paying the day twice.
    basePay = round2(dailyRate * (daysWorked + Math.max(0, Number(absentDays) || 0)))
  }

  const totalEarnings = round2(basePay + calc.total_ot + calc.holiday_pay + bonus + special)
  const grossForSso = round2(totalEarnings - absenceDeduction - unpaidLeave)
  const limits = getSsoLimitsForDate(
    extras?.payPeriodEnd || new Date().toISOString().slice(0, 10),
  )
  const ssoResolved = resolveSsoForPayroll({
    actualWage: grossForSso,
    limits,
    employerRate: extras?.employerRate ?? DEFAULT_SSO_EMPLOYER_RATE,
    profile: extras?.ssoProfile ?? {},
    storedEmployeeSso: extras?.storedEmployeeSso,
    payType,
  })
  const ssoDeduction = round2(ssoResolved.employeeSso)

  const totalDeductions = round2(
    ssoDeduction +
      absenceDeduction +
      unpaidLeave +
      calc.advance +
      calc.uniform_deduct +
      calc.other_deduct +
      tax,
  )
  const netPay = round2(totalEarnings - totalDeductions)

  return {
    base_pay: basePay,
    days_worked: daysWorked,
    absent_days: absentDays,
    absence_deduction: absenceDeduction,
    total_earnings: totalEarnings,
    sso_deduction: ssoDeduction,
    sso_contributable_wage: round2(ssoResolved.contributableWage),
    sso_employer_contribution: round2(ssoResolved.employerSso),
    total_deductions: totalDeductions,
    net_pay: netPay,
  }
}
