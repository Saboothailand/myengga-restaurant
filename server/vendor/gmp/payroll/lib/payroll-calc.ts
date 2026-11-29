/**
 * M31 Payroll calculation engine — monthly/daily; SSO via sso-thailand.ts
 */
import {
  getSsoLimitsForDate,
  resolveSsoForPayroll,
  type SsoEmployeeProfile,
} from '@/lib/payroll/sso-thailand'
import { DEFAULT_SSO_EMPLOYER_RATE } from '@/lib/payroll/sso-thailand'
import { monthlyBaseEarnedSaboo } from '@/lib/hr/payroll-period-bounds'

export interface CalcInput {
  pay_type: 'monthly' | 'daily'
  base_salary: number
  daily_rate: number
  max_days: number
  days_worked: number
  sick_days: number
  personal_days: number
  absent_days: number
  ot_weekday_hours: number
  ot_offday_hours: number
  holiday_days: number
  advance: number
  uniform_deduct: number
  nopay_deduct: number
  other_deduct: number
  /** SABOO pay period (ISO dates). */
  pay_period_start?: string
  pay_period_end?: string
  hire_date?: string | null
  termination_date?: string | null
  sso_profile?: SsoEmployeeProfile
  sso_employer_rate?: number
  stored_employee_sso?: number | null
}

export interface CalcResult {
  hourly_rate: number
  ot_rate: number
  base_earned: number
  ot_weekday_pay: number
  ot_offday_pay: number
  total_ot: number
  holiday_pay: number
  total_earnings: number
  absent_deduct: number
  sso: number
  sso_contributable_wage: number
  sso_employer_contribution: number
  total_deductions: number
  net_pay: number
}

export function calculatePayroll(input: CalcInput): CalcResult {
  if (input.pay_type === 'monthly') {
    return calculateMonthly(input)
  }
  return calculateDaily(input)
}

function calculateMonthly(i: CalcInput): CalcResult {
  const hourly_rate = i.base_salary / 30 / 8
  const daily_rate_calc = i.base_salary / 30

  const base_earned =
    i.pay_period_start && i.pay_period_end
      ? monthlyBaseEarnedSaboo(
          i.base_salary,
          i.pay_period_start,
          i.pay_period_end,
          i.hire_date,
          i.termination_date,
        )
      : i.base_salary
  const ot_weekday_pay = i.ot_weekday_hours * hourly_rate * 1.5
  const ot_offday_pay = i.ot_offday_hours * hourly_rate * 2.0
  const total_ot = ot_weekday_pay + ot_offday_pay
  const holiday_pay = i.holiday_days * daily_rate_calc
  const total_earnings = base_earned + total_ot + holiday_pay

  const absent_deduct = daily_rate_calc * i.absent_days
  const gross_for_sso = total_earnings - absent_deduct
  const ssoLimits = getSsoLimitsForDate(i.pay_period_end || new Date().toISOString().slice(0, 10))
  const ssoBundle = resolveSsoForPayroll({
    actualWage: gross_for_sso,
    limits: ssoLimits,
    employerRate: i.sso_employer_rate ?? DEFAULT_SSO_EMPLOYER_RATE,
    profile: i.sso_profile ?? {},
    storedEmployeeSso: i.stored_employee_sso,
    payType: 'monthly',
  })
  const sso = ssoBundle.employeeSso
  const total_deductions =
    sso +
    absent_deduct +
    i.uniform_deduct +
    i.advance +
    i.nopay_deduct +
    i.other_deduct

  const net_pay = total_earnings - total_deductions

  return {
    hourly_rate,
    ot_rate: hourly_rate,
    base_earned,
    ot_weekday_pay,
    ot_offday_pay,
    total_ot,
    holiday_pay,
    total_earnings,
    absent_deduct,
    sso,
    sso_contributable_wage: ssoBundle.contributableWage,
    sso_employer_contribution: ssoBundle.employerSso,
    total_deductions,
    net_pay,
  }
}

function calculateDaily(i: CalcInput): CalcResult {
  const ot_rate = i.daily_rate / 8

  const base_earned = i.daily_rate * i.days_worked
  const ot_weekday_pay = i.ot_weekday_hours * ot_rate * 1.5
  const ot_offday_pay = i.ot_offday_hours * ot_rate * 2.0
  const total_ot = ot_weekday_pay + ot_offday_pay

  const total_deductions =
    i.uniform_deduct + i.advance + i.nopay_deduct + i.other_deduct

  const net_pay = base_earned + total_ot - total_deductions

  return {
    hourly_rate: ot_rate,
    ot_rate,
    base_earned,
    ot_weekday_pay,
    ot_offday_pay,
    total_ot,
    holiday_pay: 0,
    total_earnings: base_earned + total_ot,
    absent_deduct: 0,
    sso: 0,
    sso_contributable_wage: 0,
    sso_employer_contribution: 0,
    total_deductions,
    net_pay,
  }
}
