export type PayPeriodMode = 'saboo_26_25' | 'calendar_month'

export type PayPeriodConfig = { mode: PayPeriodMode }

export const DEFAULT_PAY_PERIOD_CONFIG: PayPeriodConfig = { mode: 'saboo_26_25' }

export function payPeriodConfigFromSettings(
  row?: Record<string, unknown> | null,
): PayPeriodConfig {
  const raw = String(row?.pay_period_mode ?? '').trim()
  if (raw === 'calendar_month') return { mode: 'calendar_month' }
  return DEFAULT_PAY_PERIOD_CONFIG
}
