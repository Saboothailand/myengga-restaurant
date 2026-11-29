/**
 * Thailand Social Security Fund (SSF) — single source for contributable wage + contributions.
 * Ministerial Regulation B.E. 2568 (2025): phased wage ceiling for contribution base.
 */

export const SSO_EMPLOYEE_RATE = 0.05

export type SsoStatusValue =
  | 'section_33'
  | 'exempt'
  | 'not_applicable'
  | 'pending_registration'

export type SsoCalcModeValue = 'auto' | 'manual'

export type SsoPayTypeHint = 'monthly' | 'daily'

export type SsoContributionLimits = {
  minWageBase: number
  maxWageBase: number
  maxEmployeeContribution: number
  effectiveFrom: string
  effectiveTo: string | null
}

export type SsoEmployeeProfile = {
  sso_status?: string | null
  sso_calc_mode?: string | null
  /** Legacy column — not used when sso_status is NULL. */
  sso_registered?: boolean | null
}

const SSO_PHASES: SsoContributionLimits[] = [
  {
    minWageBase: 1650,
    maxWageBase: 15000,
    maxEmployeeContribution: 750,
    effectiveFrom: '1900-01-01',
    effectiveTo: '2025-12-31',
  },
  {
    minWageBase: 1650,
    maxWageBase: 17500,
    maxEmployeeContribution: 875,
    effectiveFrom: '2026-01-01',
    effectiveTo: '2028-12-31',
  },
  {
    minWageBase: 1650,
    maxWageBase: 20000,
    maxEmployeeContribution: 1000,
    effectiveFrom: '2029-01-01',
    effectiveTo: '2031-12-31',
  },
  {
    minWageBase: 1650,
    maxWageBase: 23000,
    maxEmployeeContribution: 1150,
    effectiveFrom: '2032-01-01',
    effectiveTo: null,
  },
]

function parseIsoDay(iso: string): number {
  const t = Date.parse(`${iso.slice(0, 10)}T12:00:00`)
  return Number.isFinite(t) ? t : 0
}

export function getSsoLimitsForDate(isoDate: string): SsoContributionLimits {
  const day = parseIsoDay(isoDate)
  for (const phase of SSO_PHASES) {
    const from = parseIsoDay(phase.effectiveFrom)
    const to = phase.effectiveTo ? parseIsoDay(phase.effectiveTo) : Number.POSITIVE_INFINITY
    if (day >= from && day <= to) return phase
  }
  return SSO_PHASES[SSO_PHASES.length - 1]
}

/** Whole-baht SSO rounding: fractional part below 0.50 floors; 0.50+ ceils. */
export function roundSsoBaht(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  const frac = amount - Math.floor(amount)
  if (frac >= 0.5) return Math.ceil(amount)
  return Math.floor(amount)
}

/**
 * Contributable wage (Thai SSF base):
 * - wage = 0 → 0
 * - 0 < wage < 1,650 → 1,650
 * - 1,650 … max → actual wage
 * - > max → max
 */
export function computeSsoContributableWage(
  actualWage: number,
  limits: SsoContributionLimits,
): number {
  const wage = Number(actualWage)
  if (!Number.isFinite(wage) || wage <= 0) return 0
  if (wage < limits.minWageBase) return limits.minWageBase
  return Math.min(wage, limits.maxWageBase)
}

/** @deprecated Use computeSsoContributableWage — legacy name. */
export function clampSsoContributableWage(
  gross: number,
  limits: SsoContributionLimits,
): number {
  return computeSsoContributableWage(gross, limits)
}

export function computeSsoEmployeeContributionFromContributableWage(
  contributableWage: number,
  limits: SsoContributionLimits,
): number {
  if (contributableWage <= 0) return 0
  const raw = contributableWage * SSO_EMPLOYEE_RATE
  return roundSsoBaht(Math.min(raw, limits.maxEmployeeContribution))
}

export function computeSsoEmployerContributionFromContributableWage(
  contributableWage: number,
  employerRate: number,
  limits: SsoContributionLimits,
): number {
  if (contributableWage <= 0 || employerRate <= 0) return 0
  const maxEmployer =
    limits.maxEmployeeContribution * (employerRate / SSO_EMPLOYEE_RATE)
  const raw = contributableWage * employerRate
  return roundSsoBaht(Math.min(raw, maxEmployer))
}

/** Explicit sso_status only — NULL means legacy compatibility (ignore sso_registered). */
export function normalizeSsoStatus(
  profile: SsoEmployeeProfile,
): SsoStatusValue | null {
  const raw = String(profile.sso_status ?? '').trim()
  if (
    raw === 'section_33'
    || raw === 'exempt'
    || raw === 'not_applicable'
    || raw === 'pending_registration'
  ) {
    return raw
  }
  return null
}

export function normalizeSsoCalcMode(profile: SsoEmployeeProfile): SsoCalcModeValue {
  return profile.sso_calc_mode === 'manual' ? 'manual' : 'auto'
}

export function normalizeSsoPayType(
  payType?: string | null,
): SsoPayTypeHint {
  return String(payType || '').toUpperCase() === 'DAILY' ? 'daily' : 'monthly'
}

export function isSsoPendingRegistration(profile: SsoEmployeeProfile): boolean {
  return normalizeSsoStatus(profile) === 'pending_registration'
}

export type ResolveSsoPayrollInput = {
  actualWage: number
  limits: SsoContributionLimits
  employerRate: number
  profile: SsoEmployeeProfile
  storedEmployeeSso?: number | null
  /** Required for sso_status NULL legacy rules (monthly auto vs daily zero). */
  payType?: string | null
}

export type ResolveSsoPayrollResult = {
  actualWage: number
  contributableWage: number
  employeeSso: number
  employerSso: number
  ssoPending: boolean
  effectiveStatus: SsoStatusValue | 'legacy_null'
  calcMode: SsoCalcModeValue
}

export function resolveSsoForPayroll(input: ResolveSsoPayrollInput): ResolveSsoPayrollResult {
  const status = normalizeSsoStatus(input.profile)
  const calcMode = normalizeSsoCalcMode(input.profile)
  const payType = normalizeSsoPayType(input.payType)
  const actualWage = Math.max(0, Number(input.actualWage) || 0)
  let contributableWage = computeSsoContributableWage(actualWage, input.limits)
  const stored =
    input.storedEmployeeSso != null && Number.isFinite(Number(input.storedEmployeeSso))
      ? roundSsoBaht(Number(input.storedEmployeeSso))
      : null

  let employeeSso = 0
  let employerSso = 0
  let ssoPending = false
  const effectiveStatus: SsoStatusValue | 'legacy_null' = status ?? 'legacy_null'

  if (status === null) {
    if (payType === 'daily') {
      contributableWage = 0
      if (stored != null && stored > 0) {
        employeeSso = stored
      }
    } else {
      employeeSso = computeSsoEmployeeContributionFromContributableWage(
        contributableWage,
        input.limits,
      )
      employerSso = computeSsoEmployerContributionFromContributableWage(
        contributableWage,
        input.employerRate,
        input.limits,
      )
    }
  } else if (status === 'exempt' || status === 'not_applicable') {
    contributableWage = 0
  } else if (status === 'pending_registration') {
    ssoPending = true
    contributableWage = 0
    if (calcMode === 'manual' && stored != null) {
      employeeSso = stored
    }
  } else if (status === 'section_33') {
    if (calcMode === 'manual') {
      employeeSso = stored ?? 0
      employerSso = computeSsoEmployerContributionFromContributableWage(
        contributableWage,
        input.employerRate,
        input.limits,
      )
    } else {
      employeeSso = computeSsoEmployeeContributionFromContributableWage(
        contributableWage,
        input.limits,
      )
      employerSso = computeSsoEmployerContributionFromContributableWage(
        contributableWage,
        input.employerRate,
        input.limits,
      )
    }
  }

  return {
    actualWage,
    contributableWage,
    employeeSso,
    employerSso,
    ssoPending,
    effectiveStatus,
    calcMode,
  }
}

/** Legacy monthly auto SSO (sso_status NULL); ignores sso_registered. */
export function computeEmployeeSsoContribution(
  contributableGross: number,
  limits: SsoContributionLimits,
  _ssoRegistered?: boolean | null,
): number {
  return resolveSsoForPayroll({
    actualWage: contributableGross,
    limits,
    employerRate: SSO_EMPLOYEE_RATE,
    profile: { sso_status: null, sso_calc_mode: 'auto' },
    payType: 'monthly',
  }).employeeSso
}

export function formatSsoRuleSummaryEn(limits: SsoContributionLimits): string {
  const fmt = (n: number) => n.toLocaleString('en-US')
  return `SSO (Sec. 33): 5% of contributable pay, wage base ฿${fmt(limits.minWageBase)}–฿${fmt(
    limits.maxWageBase,
  )} (max deduction ฿${fmt(limits.maxEmployeeContribution)}/person)`
}

export function formatSsoRuleSummaryTh(limits: SsoContributionLimits): string {
  const fmt = (n: number) => n.toLocaleString('en-US')
  return `ประกันสังคม ม.33: หัก 5% จากค่าจ้างที่ใช้คำนวณ ฿${fmt(limits.minWageBase)}–฿${fmt(
    limits.maxWageBase,
  )} (สูงสุด ฿${fmt(limits.maxEmployeeContribution)}/คน)`
}

export const DEFAULT_SSO_EMPLOYER_RATE = SSO_EMPLOYEE_RATE
