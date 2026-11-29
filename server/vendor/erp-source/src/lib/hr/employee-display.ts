import {
  buildEmployeeCodeCandidates,
  employeeCodesMatch,
  normalizeEmployeeCodeInput,
} from '@/lib/hr/attendance-utils'

export type EmployeeNameFields = {
  employee_code?: string | null
  first_name?: string | null
  last_name?: string | null
  first_name_th?: string | null
  last_name_th?: string | null
  nickname?: string | null
}

export function employeeDisplayName(row: EmployeeNameFields): string {
  const en = `${row.first_name || ''} ${row.last_name || ''}`.trim()
  if (en) return en
  const th = `${row.first_name_th || ''} ${row.last_name_th || ''}`.trim()
  if (th) return th
  return String(row.employee_code || '').trim()
}

export function employeeNicknameTrim(nickname?: string | null): string {
  return String(nickname || '').trim()
}

/** Legal/display name with nickname suffix — e.g. "Jane Doe · Bee" */
export function employeeNameWithNickname(
  row: EmployeeNameFields,
  nameOverride?: string,
): string {
  const base = (nameOverride || employeeDisplayName(row)).trim()
  const nick = employeeNicknameTrim(row.nickname)
  if (!base) return nick || String(row.employee_code || '').trim()
  if (!nick) return base
  return `${base} · ${nick}`
}

export function buildEmployeeLookupMap<T extends EmployeeNameFields>(
  employees: T[],
): Map<string, T> {
  const map = new Map<string, T>()
  for (const emp of employees) {
    const code = String(emp.employee_code || '').trim()
    if (!code) continue
    for (const cand of buildEmployeeCodeCandidates(code)) {
      const key = normalizeEmployeeCodeInput(cand)
      if (key) map.set(key, emp)
    }
  }
  return map
}

export function lookupEmployeeByCode<T extends EmployeeNameFields>(
  map: Map<string, T>,
  rawCode: string,
): T | undefined {
  for (const cand of buildEmployeeCodeCandidates(rawCode)) {
    const hit = map.get(normalizeEmployeeCodeInput(cand))
    if (hit) return hit
  }
  return undefined
}

export function findEmployeeByCodeInList<T extends EmployeeNameFields>(
  employees: T[],
  rawCode: string,
): T | undefined {
  return employees.find((e) => employeeCodesMatch(e.employee_code || '', rawCode))
}
