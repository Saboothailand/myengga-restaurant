import { formatPayrollBankName, getBankByCodeOrName } from '@/data/bank-colors'
import { employeeDueOnPayrollMonth } from '@/lib/hr/parse-termination-date'
import { employeeNameWithNickname } from '@/lib/hr/employee-display'
import type { AttendancePayrollSource } from '@/lib/hr/attendance-payroll-source'
import {
  lookupAttendanceByCode,
  payrollLine,
  type PayrollListEmployee,
} from '@/lib/hr/payroll-list-line'
import type { PayPeriodConfig } from '@/lib/hr/pay-period-types'
import {
  buildSalaryPeriodRecordIndex,
  findSalaryPeriodRecord,
  normalizeSalaryPeriodRecordRow,
} from '@/lib/hr/salary-period-record-lookup'
import { isEmployeeSalaryHoldActive } from '@/lib/hr/salary-hold'
import { esc } from '@/lib/print/printUtils'
import {
  A4_PAGE_WIDTH_MM,
  A4_PRINT_PAGE_MARGIN,
} from '@/lib/print/a4-document-preview'
import { formatBankAccountNumber } from '@/lib/hr/format-bank-account-number'

const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const MONTHS_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
]

/** Save-as-PDF name: 2026-09-Payroll */
export function payrollPrintFileTitle(year: number, month: number, name: string): string {
  const mm = String(month).padStart(2, '0')
  return `${year}-${mm}-${name}`
}

function payrollCompanyExportToken(companyName: string): string {
  const token = String(companyName || 'Company')
    .trim()
    .replace(/[^\w\s.-]+/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
  return token || 'Company'
}

/** e.g. Saboo_Payroll_2026_10_October.xlsx */
export function payrollPeriodXlsxFileName(
  companyName: string,
  year: number,
  month: number,
  stem = 'Payroll',
): string {
  const company = payrollCompanyExportToken(companyName)
  const mm = String(month).padStart(2, '0')
  const monthName = MONTHS_EN[Math.max(1, Math.min(12, month)) - 1] ?? 'Month'
  const safeStem = String(stem || 'Payroll')
    .trim()
    .replace(/[^\w-]+/g, '_')
    .replace(/_+/g, '_') || 'Payroll'
  return `${company}_${safeStem}_${year}_${mm}_${monthName}.xlsx`
}

export function isPayrollBankPayment(method?: string | null): boolean {
  const value = String(method || '').toLowerCase()
  return value === 'bank' || value === 'bank_transfer'
}

export type PayrollCashSummaryFigures = {
  base: number
  ot: number
  bonus: number
  special: number
  advance: number
  unpaid: number
  sso: number
  tax: number
  company: number
}

export type PayrollBankTransferRow = {
  employee_code: string
  name: string
  name_th?: string
  nickname?: string
  net_pay: number
  bank_name: string
  bank_account: string
  bank_account_name?: string
  payment_method?: string
  /** Payroll list amounts used by the cash summary slip. */
  summary?: PayrollCashSummaryFigures
}

export type PayrollBankTransferPrintCompany = {
  name: string
  nameTh?: string
  address?: string
  taxId?: string
  phone?: string
  logoSrc?: string | null
}

export function filterPayrollBankTransferRows(
  rows: PayrollBankTransferRow[],
): PayrollBankTransferRow[] {
  return rows.filter((r) => isPayrollBankPayment(r.payment_method))
}

function normalizePayrollPaymentMethod(raw?: string | null): string | null {
  const v = String(raw || '').trim().toLowerCase()
  if (!v) return null
  if (v === 'bank' || v === 'bank_transfer') return 'bank_transfer'
  if (v === 'cash') return 'cash'
  return v
}

/** Employee profile wins for Pay column and bank-transfer roster unless the period is already paid. */
export function resolvePayrollPaymentMethod(
  rec?: { payment_method?: string | null; payment_status?: string | null } | null,
  emp?: { payment_method?: string | null } | null,
): string {
  const empMethod = normalizePayrollPaymentMethod(emp?.payment_method)
  const recMethod = normalizePayrollPaymentMethod(rec?.payment_method)
  const paid = String(rec?.payment_status || '').trim().toLowerCase() === 'paid'
  if (paid && recMethod) return recMethod
  if (empMethod) return empMethod
  return recMethod || 'cash'
}

function mapEmployeeToBankTransferRow(
  emp: PayrollListEmployee,
  rec: ReturnType<typeof normalizeSalaryPeriodRecordRow> | null,
  line: ReturnType<typeof payrollLine>,
): PayrollBankTransferRow {
  const bank = getBankByCodeOrName(emp.bank_name)
  const name = `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || emp.employee_code || '-'
  const nameTh = `${emp.first_name_th || ''} ${emp.last_name_th || ''}`.trim()
  return {
    employee_code: emp.employee_code || '-',
    name,
    name_th: nameTh || undefined,
    nickname: emp.nickname ? String(emp.nickname).trim() : undefined,
    net_pay: line.net,
    bank_name: formatPayrollBankName(bank?.nameEn || emp.bank_name) || '-',
    bank_account: formatBankAccountNumber(emp.bank_account_number) || '-',
    bank_account_name: emp.bank_account_name || '',
    payment_method: resolvePayrollPaymentMethod(rec, emp),
    summary: {
      base: line.base,
      ot: line.ot,
      bonus: line.bonus,
      special: line.special,
      advance: line.advance,
      unpaid: line.unpaidAmt,
      sso: line.sso,
      tax: line.tax,
      company: line.companyDeduction,
    },
  }
}

/** Same roster + net logic as the payroll dashboard. Default is bank transfer only. */
export function buildPayrollBankTransferRowsAlignedWithPayroll(input: {
  employees: PayrollListEmployee[]
  periodRecords: unknown[]
  attendanceByCode: Record<string, AttendancePayrollSource>
  year: number
  month: number
  payPeriodConfig: PayPeriodConfig
  /** `cash` lists cash payroll only. Omitted or `bank` keeps the bank-transfer roster. */
  payment?: 'bank' | 'cash'
}): PayrollBankTransferRow[] {
  const index = buildSalaryPeriodRecordIndex(input.periodRecords as never[])
  const due = input.employees.filter(
    (e) =>
      employeeDueOnPayrollMonth(e, input.year, input.month, input.payPeriodConfig)
      && !isEmployeeSalaryHoldActive(e, input.year, input.month),
  )
  const wantCash = input.payment === 'cash'
  const rows: PayrollBankTransferRow[] = []
  for (const emp of due) {
    const rec = normalizeSalaryPeriodRecordRow(findSalaryPeriodRecord(emp, index))
    const method = resolvePayrollPaymentMethod(rec, emp)
    const isBank = isPayrollBankPayment(method)
    if (wantCash ? isBank || method !== 'cash' : !isBank) continue
    const att = lookupAttendanceByCode(emp.employee_code, input.attendanceByCode)
    const line = payrollLine(emp, rec, att, input.year, input.month, input.payPeriodConfig)
    rows.push(mapEmployeeToBankTransferRow(emp, rec, line))
  }
  return rows.sort((a, b) => (a.employee_code || '').localeCompare(b.employee_code || ''))
}

export function depositNameForRow(r: PayrollBankTransferRow): string {
  const dep = String(r.bank_account_name || '').trim()
  if (dep) return dep
  return r.name || '-'
}

export function bankTransferDisplayName(r: PayrollBankTransferRow): string {
  return employeeNameWithNickname(
    {
      employee_code: r.employee_code,
      first_name: r.name,
      nickname: r.nickname,
    },
    r.name,
  )
}

function fmtMoney(n: number): string {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0)
}

function buildCompanyBlock(company: PayrollBankTransferPrintCompany): string {
  const logo = company.logoSrc
    ? `<img src="${esc(company.logoSrc)}" alt="Company Logo" style="height:42px;max-width:140px;object-fit:contain" />`
    : ''
  return `
    <div class="co">
      ${logo}
      <div>
        <div class="co-name">${esc(company.name || 'Company')}</div>
        ${company.nameTh ? `<div class="muted">${esc(company.nameTh)}</div>` : ''}
        ${company.address ? `<div class="muted">${esc(company.address)}</div>` : ''}
        <div class="muted">
          ${company.taxId ? `Tax ID ${esc(company.taxId)}` : ''}
          ${company.phone ? ` · ${esc(company.phone)}` : ''}
        </div>
      </div>
    </div>`
}

/** Delivery Note hub report styling (Odoo list print). */
const BANK_TRANSFER_PRINT_CSS = `
  * { box-sizing: border-box; }
  @page { size: A4 portrait; margin: ${A4_PRINT_PAGE_MARGIN}; }
  html, body {
    background: #fff;
    color: #111;
    margin: 0 auto;
    padding: 0;
    width: ${A4_PAGE_WIDTH_MM};
    max-width: ${A4_PAGE_WIDTH_MM};
  }
  body { font-family: 'Sarabun', Arial, sans-serif; font-size: 9pt; }
  .print-surface {
    width: 100%;
    max-width: 190mm;
    margin: 0 auto;
    padding: 0;
  }
  img { filter: grayscale(100%); }
  .print-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; border-bottom: 2.5px solid #111; padding-bottom: 8px; margin-bottom: 10px; }
  .co { display: flex; align-items: flex-start; gap: 12px; flex: 1; min-width: 0; }
  .doc-tag { flex-shrink: 0; font-size: 18pt; font-weight: 800; letter-spacing: 0.14em; color: #111; text-align: right; line-height: 1.1; padding-top: 2px; }
  .co-name { font-size: 13pt; font-weight: 700; color: #111; }
  .muted { font-size: 7.5pt; color: #555; line-height: 1.35; }
  h1 { font-size: 13pt; margin: 0 0 2px; color: #111; }
  .sub { font-size: 8pt; color: #555; margin-bottom: 10px; }
  .summary { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; padding: 8px 10px; background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; }
  .scard { min-width: 120px; }
  .scard .label { font-size: 7pt; font-weight: 700; text-transform: uppercase; color: #6c757d; letter-spacing: 0.04em; }
  .scard .val { font-size: 11pt; font-weight: 700; color: #111; font-family: ui-monospace, monospace; }
  table { width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 10px; }
  th { background: #111; color: #fff; padding: 4px 5px; text-align: left; font-size: 7pt; text-transform: uppercase; }
  td { padding: 3px 5px; border: 1px solid #dee2e6; vertical-align: top; color: #111; background: #fff; }
  tbody tr:nth-child(even) { background: #f8f9fa; }
  tfoot td { font-weight: 700; background: #e9ecef; border-top: 2px solid #111; color: #111; }
  .num { text-align: right; font-family: ui-monospace, monospace; }
  .mono { font-family: ui-monospace, monospace; }
  .nick { font-size: 7.5pt; color: #555; }
  .idx { text-align: center; width: 28px; color: #555; }
  @media print {
    html, body {
      background: #fff !important;
      color: #111 !important;
      width: ${A4_PAGE_WIDTH_MM} !important;
      max-width: ${A4_PAGE_WIDTH_MM} !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }
    .print-surface { margin-left: auto !important; margin-right: auto !important; }
    th { background: #111 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    tbody tr:nth-child(even) { background: #f5f5f5 !important; }
  }
`

export function buildBankTransferPrintHtml(
  rows: PayrollBankTransferRow[],
  year: number,
  month: number,
  company: PayrollBankTransferPrintCompany,
  opts?: { autoPrint?: boolean; variant?: 'bank' | 'cash' },
): string {
  const sumNet = rows.reduce((s, r) => s + r.net_pay, 0)
  const periodEn = `${MONTHS_EN[month - 1]} ${year}`
  const periodTh = `${MONTHS_TH[month - 1]} ${year}`
  const printedAt = new Date().toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const cash = opts?.variant === 'cash'

  const tbody = rows
    .map((r, i) => {
      const displayName = bankTransferDisplayName(r)
      const nameCell = r.name_th
        ? `${esc(displayName)}<div class="nick">${esc(r.name_th)}</div>`
        : esc(displayName)
      if (cash) {
        return `<tr>
      <td class="idx num">${i + 1}</td>
      <td class="mono">${esc(r.employee_code)}</td>
      <td>${nameCell}</td>
      <td class="num">฿${fmtMoney(r.net_pay)}</td>
    </tr>`
      }
      return `<tr>
      <td class="idx num">${i + 1}</td>
      <td class="mono">${esc(r.employee_code)}</td>
      <td>${nameCell}</td>
      <td>${esc(r.bank_name || '-')}</td>
      <td>${esc(depositNameForRow(r))}</td>
      <td class="mono">${esc(r.bank_account || '-')}</td>
      <td class="num">฿${fmtMoney(r.net_pay)}</td>
    </tr>`
    })
    .join('')

  const autoPrintScript = opts?.autoPrint
    ? `<script>window.onload=function(){setTimeout(function(){window.print();},400);}<\/script>`
    : ''
  const docTag = cash ? 'CASH' : 'SALARY'
  const docTitle = payrollPrintFileTitle(year, month, cash ? 'Cash-Salary' : 'Bank-Transfer')
  const heading = cash
    ? 'Cash Salary / เงินเดือนเงินสด'
    : 'Payroll Bank Transfer Report / รายงานโอนเงินเดือน'
  const rosterNote = cash ? 'cash' : 'bank transfer'

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${esc(docTitle)} · ${esc(periodEn)}</title>
<style>${BANK_TRANSFER_PRINT_CSS}</style></head><body>
  <div class="print-surface">
  <div class="print-head">
    ${buildCompanyBlock(company)}
    <div class="doc-tag">${docTag}</div>
  </div>
  <h1>${heading}</h1>
  <p class="sub">Pay period / งวด: <strong>${esc(periodEn)}</strong> · ${esc(periodTh)} · Printed ${esc(printedAt)} · ${rows.length} employees (${rosterNote})</p>
  <div class="summary">
    <div class="scard">
      <div class="label">Period / งวด</div>
      <div class="val">${esc(periodEn)}</div>
    </div>
    <div class="scard">
      <div class="label">Employees / จำนวน</div>
      <div class="val">${rows.length}</div>
    </div>
    <div class="scard">
      <div class="label">Total Net Pay / สุทธิรวม</div>
      <div class="val">฿${fmtMoney(sumNet)}</div>
    </div>
  </div>
  <table>
    <thead><tr>
      <th class="idx">#</th>
      <th>Employee Code / รหัสพนักงาน</th>
      <th>Employee Name / ชื่อพนักงาน</th>
      ${cash
        ? '<th>Net Pay / สุทธิ</th>'
        : `<th>Bank Name / ชื่อธนาคาร</th>
      <th>Account Name / ชื่อบัญชี</th>
      <th>Account Number / เลขบัญชี</th>
      <th>Salary Amount / จำนวนเงิน</th>`}
    </tr></thead>
    <tbody>${tbody || `<tr><td colspan="${cash ? 4 : 7}">No records</td></tr>`}</tbody>
    <tfoot><tr>
      <td colspan="${cash ? 3 : 6}">Total Net Pay / สุทธิรวม</td>
      <td class="num">฿${fmtMoney(sumNet)}</td>
    </tr></tfoot>
  </table>
  </div>
  ${autoPrintScript}
</body></html>`
}

export const PAYROLL_CASH_SUMMARY_FIELDS: Array<{ key: keyof PayrollCashSummaryFigures; en: string; th: string }> = [
  { key: 'base', en: 'Base', th: 'ฐาน' },
  { key: 'ot', en: 'OT', th: 'ล่วงเวลา' },
  { key: 'bonus', en: 'Bonus', th: 'โบนัส' },
  { key: 'special', en: 'Special', th: 'พิเศษ' },
  { key: 'advance', en: 'Advance', th: 'เบิกล่วงหน้า' },
  { key: 'unpaid', en: 'Unpaid', th: 'ลาไม่จ่าย' },
  { key: 'sso', en: 'SSO', th: 'ประกัน' },
  { key: 'tax', en: 'Tax', th: 'ภาษี' },
  { key: 'company', en: 'Co.', th: 'หักบริษัท' },
]

function cashSummaryLineRows(summary: PayrollCashSummaryFigures | undefined): string {
  const figures = summary || {
    base: 0, ot: 0, bonus: 0, special: 0, advance: 0, unpaid: 0, sso: 0, tax: 0, company: 0,
  }
  return PAYROLL_CASH_SUMMARY_FIELDS
    .filter((line) => line.key === 'base' || Math.abs(figures[line.key]) > 0.0001)
    .map((line) => `
      <div class="line">
        <span>${esc(line.en)} <span class="th">${esc(line.th)}</span></span>
        <span class="amt">${fmtMoney(figures[line.key])}</span>
      </div>`)
    .join('')
}

function cashSummaryCard(row: PayrollBankTransferRow, periodEn: string): string {
  const displayName = bankTransferDisplayName(row)
  return `<article class="slip">
    <header>
      <div class="code">${esc(row.employee_code)}</div>
      <div class="period">${esc(periodEn)} · Cash</div>
    </header>
    <div class="who">
      <div class="name">${esc(displayName)}</div>
      ${row.name_th ? `<div class="name-th">${esc(row.name_th)}</div>` : ''}
    </div>
    <div class="lines">${cashSummaryLineRows(row.summary)}</div>
    <footer>
      <div class="net-label">Net / สุทธิ</div>
      <div class="net">฿${fmtMoney(row.net_pay)}</div>
    </footer>
  </article>`
}

const CASH_SUMMARY_PRINT_CSS = `
  * { box-sizing: border-box; }
  @page { size: A4 portrait; margin: 8mm; }
  html, body {
    margin: 0 auto;
    padding: 0;
    background: #fff;
    color: #111;
    width: ${A4_PAGE_WIDTH_MM};
    max-width: ${A4_PAGE_WIDTH_MM};
  }
  body {
    font-family: 'Sarabun', Arial, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .sheet {
    width: 194mm;
    height: 281mm;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr 1fr;
    page-break-after: always;
    break-after: page;
  }
  .sheet:last-child { page-break-after: auto; break-after: auto; }
  .slip {
    border: 1px solid #111;
    margin: -0.5px;
    padding: 3.5mm 4mm 3mm;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    background: #fff;
  }
  .slip.empty { border-style: dashed; border-color: #ccc; }
  header { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
  .code { font-family: ui-monospace, monospace; font-size: 11pt; font-weight: 800; letter-spacing: 0.02em; }
  .period { font-size: 8pt; color: #444; }
  .who { margin-top: 1mm; }
  .name { font-size: 12pt; font-weight: 700; line-height: 1.2; }
  .name-th { font-size: 9pt; color: #333; line-height: 1.25; }
  .lines { margin-top: 2mm; }
  .line { display: flex; justify-content: space-between; gap: 8px; font-size: 8pt; line-height: 1.35; border-bottom: 1px dotted #ddd; padding: 0.4mm 0; }
  .th { color: #666; font-size: 7pt; }
  .amt { font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  footer { margin-top: auto; padding-top: 2mm; border-top: 2px solid #111; }
  .net-label { font-size: 8pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #333; }
  .net { font-size: 20pt; font-weight: 800; line-height: 1.05; text-align: right; font-variant-numeric: tabular-nums; }
  @media print {
    html, body {
      background: #fff !important;
      width: ${A4_PAGE_WIDTH_MM} !important;
      max-width: ${A4_PAGE_WIDTH_MM} !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }
    .sheet {
      margin-left: auto !important;
      margin-right: auto !important;
    }
  }
`

/** A4 portrait, 6 equal slips (2 × 3). Each slip ends with a large net amount. */
export function buildCashSalarySummaryPrintHtml(
  rows: PayrollBankTransferRow[],
  year: number,
  month: number,
  opts?: { autoPrint?: boolean },
): string {
  const periodEn = `${MONTHS_EN[month - 1]} ${year}`
  const sheets: string[] = []
  const pageSize = 6
  for (let i = 0; i < rows.length; i += pageSize) {
    const chunk = rows.slice(i, i + pageSize)
    const cards = chunk.map((row) => cashSummaryCard(row, periodEn))
    while (cards.length < pageSize) cards.push('<article class="slip empty"></article>')
    sheets.push(`<section class="sheet">${cards.join('')}</section>`)
  }
  const autoPrintScript = opts?.autoPrint
    ? `<script>window.onload=function(){setTimeout(function(){window.print();},400);}<\/script>`
    : ''
  const body = sheets.length
    ? sheets.join('')
    : '<p style="font-family:Arial,sans-serif">No cash salary records</p>'
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${esc(payrollPrintFileTitle(year, month, 'Cash-Salary-Summary'))}</title>
<style>${CASH_SUMMARY_PRINT_CSS}</style></head><body>
  ${body}
  ${autoPrintScript}
</body></html>`
}
