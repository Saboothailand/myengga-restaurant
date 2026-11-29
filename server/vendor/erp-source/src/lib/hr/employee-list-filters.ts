/** Legacy auto-generated codes excluded from HR employee list (matches /api/hr/employees). */
export const HR_EMPLOYEE_BAD_CODE = /^EMP-\d{4}-\d{1,4}$/

export type HrEmployeeListRow = {
  employee_code?: string | null
  employee_id?: string | null
  employment_status?: string | null
  termination_date?: string | null
  deleted_at?: string | null
  is_active?: boolean | null
}

export function passesHrEmployeeBadCodeFilter(emp: HrEmployeeListRow): boolean {
  const code = String(emp.employee_code || emp.employee_id || '')
  if (!code) return true
  return !HR_EMPLOYEE_BAD_CODE.test(code)
}

/**
 * Same "Active" row set as /dashboard/hr/employees/list (default status filter).
 * Excludes terminated, soft-deleted, and inactive employees.
 */
export function isHrEmployeeListActive(emp: HrEmployeeListRow): boolean {
  if (emp.deleted_at) return false
  if (emp.is_active === false) return false
  if (emp.employment_status === 'terminated') return false
  if (emp.termination_date) return false
  return true
}

/** Terminated / resigned — inverse of active list row (includes soft-deleted). */
export function isHrEmployeeListTerminated(emp: HrEmployeeListRow): boolean {
  return !isHrEmployeeListActive(emp)
}

/** Terminated Employees page — hide roster-removed (deleted_at) sample rows. */
export function isHrEmployeeTerminatedListVisible(emp: HrEmployeeListRow): boolean {
  if (emp.deleted_at) return false
  return isHrEmployeeListTerminated(emp)
}

export function filterHrEmployeeListActive<T extends HrEmployeeListRow>(rows: T[]): T[] {
  return rows.filter((emp) => passesHrEmployeeBadCodeFilter(emp) && isHrEmployeeListActive(emp))
}

export function filterHrEmployeeListTerminated<T extends HrEmployeeListRow>(rows: T[]): T[] {
  return rows.filter((emp) => passesHrEmployeeBadCodeFilter(emp) && isHrEmployeeListTerminated(emp))
}
