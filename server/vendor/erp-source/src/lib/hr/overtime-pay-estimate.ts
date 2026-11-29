export type OtSalaryConfig = {
  standard_work_hours_per_day: number
  standard_work_days_per_month: number
  ot_weekday_multiplier: number
  ot_weekend_multiplier: number
  ot_holiday_multiplier: number
}

export const DEFAULT_OT_SALARY_CONFIG: OtSalaryConfig = {
  standard_work_hours_per_day: 8,
  standard_work_days_per_month: 30,
  ot_weekday_multiplier: 1.5,
  ot_weekend_multiplier: 2.0,
  ot_holiday_multiplier: 3.0,
}

export type OtPayEmployee = {
  basic_salary?: number | null
  base_salary?: number | null
  salary?: number | null
  daily_wage?: number | null
}

/** Same formula as POST /api/hr/overtime-entries (preview only). */
export function estimateOtPay(
  employee: OtPayEmployee | undefined,
  config: OtSalaryConfig,
  otType: string,
  otHours: number,
): { ot_rate: number; ot_amount: number } {
  if (!employee || !Number.isFinite(otHours) || otHours <= 0) {
    return { ot_rate: 0, ot_amount: 0 }
  }
  const baseSalary =
    [employee.salary, employee.basic_salary, employee.base_salary]
      .map((value) => Number(value))
      .find((value) => Number.isFinite(value) && value > 0) || 0
  const dailyWage =
    Number(employee.daily_wage ?? 0) ||
    baseSalary / (config.standard_work_days_per_month || 30)
  const hourlyRate = dailyWage / (config.standard_work_hours_per_day || 8)
  let multiplier = config.ot_weekday_multiplier || 1.5
  if (otType === 'weekend') multiplier = config.ot_weekend_multiplier || 2.0
  if (otType === 'holiday') multiplier = config.ot_holiday_multiplier || 3.0
  const otRate = hourlyRate * multiplier
  const otAmount = otRate * otHours
  return {
    ot_rate: Math.round(otRate * 100) / 100,
    ot_amount: Math.round(otAmount * 100) / 100,
  }
}
