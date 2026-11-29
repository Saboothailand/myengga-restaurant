import {
  buildEmployeeCodeCandidates,
  employeeCodesMatch,
  normalizeEmployeeCodeInput,
  parseEmEmployeeCodeSuffix,
} from '@/lib/hr/attendance-utils'

export type SalaryPeriodRecordRow = {
  id?: string
  employee_id?: string | null
  employee_code?: string | null
  period_year?: number
  period_month?: number
  updated_at?: string | null
  base_pay?: number
  base_salary?: number
  net_pay?: number
  ot_pay?: number
  overtime_pay?: number
  ot_hours?: number
  overtime_hours?: number
  days_worked?: number
  work_days?: number
  bonus?: number
  special_allowance?: number
  advance_amount?: number
  unpaid_leave_days?: number
  unpaid_leave_amount?: number
  sso?: number
  sso_deduction?: number
  tax?: number
  tax_deduction?: number
  other_deductions?: number
  daily_wage?: number
  [key: string]: unknown
}

/** Stable key — same person even if code is 11 vs EM-0011. */
export function salaryPeriodEmployeeKey(
  employeeId?: string | null,
  employeeCode?: string | null,
): string {
  if (employeeId && String(employeeId).trim()) return `id:${employeeId}`
  const suffix = parseEmEmployeeCodeSuffix(String(employeeCode || ''))
  if (suffix) return `num:${parseInt(suffix, 10)}`
  const norm = normalizeEmployeeCodeInput(String(employeeCode || ''))
  return norm ? `code:${norm}` : 'code:unknown'
}

/** Map print-data / API row → payrollLine `rec` shape. */
export function normalizeSalaryPeriodRecordRow(
  row: SalaryPeriodRecordRow | null | undefined,
): SalaryPeriodRecordRow | undefined {
  if (!row) return undefined
  return {
    ...row,
    base_pay: Number(row.base_pay ?? row.base_salary ?? 0),
    base_salary: Number(row.base_salary ?? row.base_pay ?? 0),
    ot_pay: Number(row.ot_pay ?? row.overtime_pay ?? 0),
    overtime_pay: Number(row.overtime_pay ?? row.ot_pay ?? 0),
    ot_hours: Number(row.ot_hours ?? row.overtime_hours ?? 0),
    overtime_hours: Number(row.overtime_hours ?? row.ot_hours ?? 0),
    days_worked: Number(row.days_worked ?? row.work_days ?? 0),
    work_days: Number(row.work_days ?? row.days_worked ?? 0),
    sso: Number(row.sso ?? row.sso_deduction ?? 0),
    sso_deduction: Number(row.sso_deduction ?? row.sso ?? 0),
    tax: Number(row.tax ?? row.tax_deduction ?? 0),
    tax_deduction: Number(row.tax_deduction ?? row.tax ?? 0),
    net_pay: Number(row.net_pay ?? 0),
  }
}

export type SalaryPeriodRecordIndex = {
  byId: Map<string, SalaryPeriodRecordRow>
  byCode: Map<string, SalaryPeriodRecordRow>
  byKey: Map<string, SalaryPeriodRecordRow>
  rows: SalaryPeriodRecordRow[]
}

function rowIsNewer(a: SalaryPeriodRecordRow, b: SalaryPeriodRecordRow): boolean {
  const ta = Date.parse(String(a.updated_at || '')) || 0
  const tb = Date.parse(String(b.updated_at || '')) || 0
  if (ta !== tb) return ta > tb
  return String(a.id || '') > String(b.id || '')
}

/** Collapse duplicate rows (11 vs EM-0011) — keep latest updated_at. */
export function buildSalaryPeriodRecordIndex(
  rows: SalaryPeriodRecordRow[],
): SalaryPeriodRecordIndex {
  const byKey = new Map<string, SalaryPeriodRecordRow>()
  for (const raw of rows) {
    const row = normalizeSalaryPeriodRecordRow(raw)!
    const key = salaryPeriodEmployeeKey(row.employee_id, row.employee_code)
    const prev = byKey.get(key)
    if (!prev || rowIsNewer(row, prev)) byKey.set(key, row)
  }

  const deduped = [...byKey.values()]
  const byId = new Map<string, SalaryPeriodRecordRow>()
  const byCode = new Map<string, SalaryPeriodRecordRow>()

  for (const row of deduped) {
    if (row.employee_id) byId.set(String(row.employee_id), row)
    for (const c of buildEmployeeCodeCandidates(String(row.employee_code || ''))) {
      byCode.set(c.toUpperCase(), row)
    }
    const suffix = parseEmEmployeeCodeSuffix(String(row.employee_code || ''))
    if (suffix) byCode.set(`NUM:${parseInt(suffix, 10)}`, row)
  }

  return { byId, byCode, byKey, rows: deduped }
}

/** Row must match dashboard year/month — avoids showing another period after index merge. */
export function salaryPeriodRecordMatches(
  row: SalaryPeriodRecordRow | null | undefined,
  periodYear: number,
  periodMonth: number,
): boolean {
  if (!row) return false
  return Number(row.period_year) === periodYear && Number(row.period_month) === periodMonth
}

export function findSalaryPeriodRecord(
  emp: { id?: string; employee_code?: string | null },
  index: SalaryPeriodRecordIndex,
): SalaryPeriodRecordRow | undefined {
  if (emp.id) {
    const byId = index.byId.get(String(emp.id))
    if (byId) return byId
  }

  const key = salaryPeriodEmployeeKey(emp.id, emp.employee_code)
  const byEmpKey = index.byKey.get(key)
  if (byEmpKey) return byEmpKey

  if (emp.employee_code) {
    for (const c of buildEmployeeCodeCandidates(emp.employee_code)) {
      const hit = index.byCode.get(c.toUpperCase())
      if (hit) return hit
    }
    const suffix = parseEmEmployeeCodeSuffix(emp.employee_code)
    if (suffix) {
      const hit = index.byCode.get(`NUM:${parseInt(suffix, 10)}`)
      if (hit) return hit
    }
  }

  return index.rows.find((row) =>
    employeeCodesMatch(String(emp.employee_code || ''), String(row.employee_code || '')),
  )
}

/** Merge POST /api/hr/payroll/print-data row into payroll period index shape. */
export function mergePrintDataIntoSalaryPeriodRecord(
  row: Record<string, unknown>,
  emp: { id?: string; employee_code?: string | null },
): SalaryPeriodRecordRow | undefined {
  if (!row || typeof row !== 'object') return undefined
  const notes = row.notes
  return normalizeSalaryPeriodRecordRow({
    ...row,
    employee_id: row.employee_id ?? emp.id,
    employee_code: row.employee_code ?? emp.employee_code,
    period_year: row.period_year,
    period_month: row.period_month,
    days_worked: row.days_worked ?? row.work_days,
    work_days: row.work_days ?? row.days_worked,
    overtime_hours: row.overtime_hours ?? row.ot_hours,
    ot_hours: row.ot_hours ?? row.overtime_hours,
    overtime_pay: row.overtime_pay ?? row.ot_pay,
    ot_pay: row.ot_pay ?? row.overtime_pay,
    sso_deduction: row.sso_deduction ?? row.sso,
    sso: row.sso ?? row.sso_deduction,
    tax_deduction: row.tax_deduction ?? row.tax,
    tax: row.tax ?? row.tax_deduction,
    unpaid_leave_days: row.unpaid_leave_days ?? row.leave_days,
    unpaid_leave_amount: row.unpaid_leave_amount,
    other_deductions: row.other_deductions,
    payment_method: row.payment_method,
    payment_status: row.payment_status,
    signed_at: row.signed_at,
    updated_at: row.updated_at ?? new Date().toISOString(),
    notes,
  })
}
