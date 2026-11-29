import { payrollPeriodBounds } from '@/lib/hr/payroll-period-bounds'
import {
  DEFAULT_PAY_PERIOD_CONFIG,
  type PayPeriodConfig,
} from '@/lib/hr/pay-period-types'
import {
  getSsoLimitsForDate,
  resolveSsoForPayroll,
  type SsoContributionLimits,
  type SsoEmployeeProfile,
} from '@/lib/payroll/sso-thailand'
import { DEFAULT_SSO_EMPLOYER_RATE } from '@/lib/payroll/sso-thailand'

/** SSF limits for Saboo labeled month (uses period end date on the 25th). */
export function getSsoLimitsForPayrollPeriod(
  year: number,
  month: number,
  payPeriodConfig: PayPeriodConfig = DEFAULT_PAY_PERIOD_CONFIG,
): SsoContributionLimits {
  return getSsoLimitsForDate(payrollPeriodBounds(year, month, payPeriodConfig).end)
}

export type SsoEstimateEmployee = SsoEmployeeProfile & {
  pay_type?: string
  salary?: number
  base_salary?: number
  basic_salary?: number
  daily_wage?: number
}

export function estimateSsoFromGross(
  gross: number,
  profile: SsoEmployeeProfile,
  limits?: SsoContributionLimits,
  employerRate: number = DEFAULT_SSO_EMPLOYER_RATE,
  storedEmployeeSso?: number | null,
  payType?: string | null,
): number {
  const L =
    limits ??
    getSsoLimitsForDate(new Date().toISOString().slice(0, 10))
  return resolveSsoForPayroll({
    actualWage: gross,
    limits: L,
    employerRate,
    profile,
    storedEmployeeSso,
    payType,
  }).employeeSso
}

export function resolveSsoPreview(
  actualWage: number,
  profile: SsoEmployeeProfile,
  limits: SsoContributionLimits,
  employerRate: number = DEFAULT_SSO_EMPLOYER_RATE,
  storedEmployeeSso?: number | null,
  payType?: string | null,
) {
  return resolveSsoForPayroll({
    actualWage,
    limits,
    employerRate,
    profile,
    storedEmployeeSso,
    payType,
  })
}

/** Contract SSO preview. Daily: use earned gross when provided; else 0 until calculated. */
export function estimateContractSsoDeduction(
  emp: SsoEstimateEmployee,
  earnedGross?: number,
  limits?: SsoContributionLimits,
  employerRate?: number,
): number {
  const isDaily = String(emp.pay_type || '').toUpperCase() === 'DAILY'
  const baseRate =
    Number(emp.salary ?? 0) ||
    Number(emp.base_salary ?? 0) ||
    Number(emp.basic_salary ?? 0)
  const wage =
    earnedGross != null && earnedGross > 0
      ? earnedGross
      : isDaily
        ? 0
        : baseRate
  return estimateSsoFromGross(
    wage,
    emp,
    limits,
    employerRate,
    undefined,
    emp.pay_type,
  )
}

export function resolvePayrollListSso(
  emp: SsoEstimateEmployee,
  input: {
    calculated: boolean
    isDaily: boolean
    rec?: {
      sso?: number
      sso_deduction?: number | null
      sso_contributable_wage?: number | null
    } | null
    contractMonthlyBase: number
    earnedGross: number
    periodYear: number
    periodMonth: number
    payPeriodConfig?: PayPeriodConfig
    employerRate?: number
  },
): { sso: number; ssoIsEstimate: boolean; ssoPending: boolean } {
  const limits = getSsoLimitsForPayrollPeriod(
    input.periodYear,
    input.periodMonth,
    input.payPeriodConfig,
  )
  const recSso = input.calculated
    ? Number(input.rec?.sso ?? input.rec?.sso_deduction ?? 0)
    : 0
  const employerRate = input.employerRate ?? DEFAULT_SSO_EMPLOYER_RATE

  // Explicit non-contributing status wins over a stale saved record SSO
  // (status changed on the employee profile after payroll was calculated).
  const explicitStatus = String(emp.sso_status ?? '').trim()
  const statusBlocksSso =
    explicitStatus === 'exempt'
    || explicitStatus === 'not_applicable'
    || (explicitStatus === 'pending_registration' && emp.sso_calc_mode !== 'manual')
  if (statusBlocksSso) {
    return {
      sso: 0,
      ssoIsEstimate: false,
      ssoPending: explicitStatus === 'pending_registration',
    }
  }

  const actualWage = input.isDaily
    ? input.earnedGross
    : input.calculated
      ? input.earnedGross
      : input.earnedGross > 0
        ? input.earnedGross
        : input.contractMonthlyBase

  const isLegacyNull = !String(emp.sso_status ?? '').trim()
  const manualMode = String(emp.sso_calc_mode || '').trim() === 'manual'
  const legacyDailyStored =
    isLegacyNull && input.isDaily && recSso > 0 ? recSso : null
  const storedFromRecord =
    manualMode && input.calculated && recSso > 0
      ? recSso
      : legacyDailyStored ?? (input.isDaily && recSso > 0 ? recSso : null)
  const resolved = resolveSsoForPayroll({
    actualWage,
    limits,
    employerRate,
    profile: emp,
    storedEmployeeSso: storedFromRecord,
    payType: input.isDaily ? 'daily' : 'monthly',
  })

  const sso = resolved.employeeSso
  const ssoIsEstimate = sso > 0 && (!input.calculated || recSso <= 0)
  return { sso, ssoIsEstimate, ssoPending: resolved.ssoPending }
}
