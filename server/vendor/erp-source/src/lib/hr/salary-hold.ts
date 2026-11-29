/** Employee is on Salary Hold for this payroll month (excluded from pay / bank transfer). */
export function isEmployeeSalaryHoldActive(
  emp: {
    salary_hold_at?: string | null
    salary_hold_period_year?: number | null
    salary_hold_period_month?: number | null
  },
  year: number,
  month: number,
): boolean {
  if (!emp.salary_hold_at) return false
  const hy = emp.salary_hold_period_year
  const hm = emp.salary_hold_period_month
  if (hy == null || hm == null) return true
  return hy === year && hm === month
}
