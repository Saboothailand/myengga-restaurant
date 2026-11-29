export type PayrollListPrintSettings = {
  hideBankColumns: boolean
  bilingualHeaders: boolean
}

export const DEFAULT_PAYROLL_LIST_PRINT_SETTINGS: PayrollListPrintSettings = {
  hideBankColumns: true,
  bilingualHeaders: true,
}

export function payrollListPrintSettingsFromRow(
  row?: Record<string, unknown> | null,
): PayrollListPrintSettings {
  if (!row) return { ...DEFAULT_PAYROLL_LIST_PRINT_SETTINGS }
  return {
    hideBankColumns: row.payroll_list_print_hide_bank !== false,
    bilingualHeaders: row.payroll_list_print_bilingual !== false,
  }
}

export type PayrollListPrintColumnKey =
  | 'nat'
  | 'code'
  | 'name'
  | 'pay'
  | 'base'
  | 'ot'
  | 'bonus'
  | 'special'
  | 'advance'
  | 'unpaid'
  | 'sso'
  | 'tax'
  | 'companyDed'
  | 'net'
  | 'bank'
  | 'account'

export const PAYROLL_LIST_PRINT_COLUMN_LABELS: Record<
  PayrollListPrintColumnKey,
  { en: string; th: string }
> = {
  nat: { en: 'Nat.', th: 'สัญชาติ' },
  code: { en: 'Code', th: 'รหัส' },
  name: { en: 'Name', th: 'ชื่อ' },
  pay: { en: 'Pay', th: 'ช่องทางจ่าย' },
  base: { en: 'Base', th: 'ฐานเงินเดือน' },
  ot: { en: 'OT', th: 'ล่วงเวลา' },
  bonus: { en: 'Bonus', th: 'โบนัส' },
  special: { en: 'Special', th: 'พิเศษ' },
  advance: { en: 'Advance', th: 'เบิกล่วงหน้า' },
  unpaid: { en: 'Unpaid', th: 'หักขาดงาน' },
  sso: { en: 'SSO', th: 'ประกันสังคม' },
  tax: { en: 'Tax', th: 'ภาษี' },
  companyDed: { en: 'Co.', th: 'หักบริษัท' },
  net: { en: 'Amount Salary', th: 'ยอดเงินเดือน' },
  bank: { en: 'Bank', th: 'ธนาคาร' },
  account: { en: 'Account', th: 'เลขบัญชี' },
}

export const PAYROLL_LIST_PRINT_SUMMARY_LABELS = {
  employees: { en: 'Employees', th: 'พนักงาน' },
  totalNet: { en: 'Total Amount Salary', th: 'ยอดเงินเดือนรวม' },
  baseSum: { en: 'Base sum', th: 'ฐานรวม' },
  otSum: { en: 'OT sum', th: 'OT รวม' },
  bankNet: { en: 'Bank net', th: 'สุทธิโอน' },
  cashNet: { en: 'Cash net', th: 'สุทธิเงินสด' },
} as const
