import { esc } from '@/lib/print/printUtils'
import {
  A4_PAGE_WIDTH_MM,
  A4_PRINT_PAGE_MARGIN,
} from '@/lib/print/a4-document-preview'
import type { PayrollBankTransferPrintCompany } from '@/lib/hr/payroll-bank-transfer'
import { payrollPrintFileTitle } from '@/lib/hr/payroll-bank-transfer'
import {
  DEFAULT_PAYROLL_LIST_PRINT_SETTINGS,
  PAYROLL_LIST_PRINT_COLUMN_LABELS,
  PAYROLL_LIST_PRINT_SUMMARY_LABELS,
  type PayrollListPrintColumnKey,
  type PayrollListPrintSettings,
} from '@/lib/hr/payroll-list-print-settings'

export type PayrollListPrintRow = {
  country: string
  employee_code: string
  name: string
  bank_name: string
  bank_account: string
  payment_label: string
  base: number
  is_daily: boolean
  daily_rate: number
  work_days: number
  work_dates_label: string
  rest_days_count: number
  ot_hours: number
  ot_pay: number
  bonus: number
  special: number
  advance_amount: number
  leave_days: number
  unpaid_amount: number
  sso: number
  tax: number
  company_deduction: number
  net_pay: number
  line_live: boolean
  net_is_estimate: boolean
}

function fmtPlain(n: number): string {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    n || 0,
  )
}

function moneyCell(n: number): string {
  return `฿${fmtPlain(n)}`
}

function dedCell(n: number): string {
  if (n <= 0) return moneyCell(0)
  return `-฿${fmtPlain(n)}`
}

function netCell(r: PayrollListPrintRow): string {
  if (r.line_live || (r.net_is_estimate && r.net_pay > 0)) {
    return `<span class="net">${moneyCell(r.net_pay)}</span>`
  }
  return moneyCell(0)
}

function baseCell(r: PayrollListPrintRow): string {
  if (r.is_daily && r.daily_rate > 0) {
    return `${moneyCell(r.daily_rate)}<br/><small>${r.work_days}d</small>`
  }
  if (r.base > 0) {
    const days =
      r.work_days > 0 ? `<br/><small>${r.work_days}d</small>` : ''
    return `${moneyCell(r.base)}${days}`
  }
  return moneyCell(0)
}

function otCell(r: PayrollListPrintRow): string {
  if (r.ot_hours > 0 || r.ot_pay > 0) {
    const hrs = r.ot_hours > 0 ? `${r.ot_hours}h · ` : ''
    return `${hrs}${moneyCell(r.ot_pay)}`
  }
  return moneyCell(0)
}

function unpaidCell(r: PayrollListPrintRow): string {
  if (r.unpaid_amount > 0 || r.leave_days > 0) {
    const days = r.leave_days > 0 ? ` <small>${r.leave_days}d</small>` : ''
    return `${dedCell(r.unpaid_amount)}${days}`
  }
  return moneyCell(0)
}

const PAYROLL_LIST_PRINT_CSS = `
  * { box-sizing: border-box; }
  @page { size: A4 landscape; margin: ${A4_PRINT_PAGE_MARGIN}; }
  html, body {
    margin: 0 auto;
    padding: 0;
    width: ${A4_PAGE_WIDTH_MM};
    max-width: ${A4_PAGE_WIDTH_MM};
    background: #fff;
    color: #111;
  }
  body { font-family: 'Sarabun', system-ui, sans-serif; font-size: 9pt; }
  .print-surface { width: 100%; max-width: 277mm; margin: 0 auto; }
  .print-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 2px solid #111;
    padding-bottom: 8px;
    margin-bottom: 10px;
  }
  .co-name { font-size: 12pt; font-weight: 800; }
  .co-muted { font-size: 8pt; color: #444; line-height: 1.35; }
  .doc-tag { font-size: 14pt; font-weight: 800; letter-spacing: 0.12em; }
  h1 { font-size: 13pt; margin: 0 0 4px; }
  .sub { font-size: 8pt; color: #555; margin-bottom: 10px; }
  .summary { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; padding: 8px 10px; border: 1px solid #ccc; }
  .scard { min-width: 110px; }
  .scard .label { font-size: 7pt; font-weight: 700; text-transform: uppercase; color: #666; }
  .scard .val { font-size: 11pt; font-weight: 800; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; font-size: 7.5pt; }
  th, td { border: 1px solid #333; padding: 4px 5px; vertical-align: top; color: #111; }
  th {
    background: #111;
    color: #fff;
    font-size: 7pt;
    text-align: left;
    vertical-align: top;
    font-weight: 800;
  }
  th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; }
  th .th-en { display: block; font-weight: 900; line-height: 1.15; letter-spacing: 0.02em; }
  th .th-th { display: block; font-weight: 800; font-size: 6.5pt; opacity: 0.95; line-height: 1.2; margin-top: 1px; }
  .scard .label-th { font-size: 6.5pt; font-weight: 600; color: #888; margin-top: 1px; }
  td small { font-size: 6.5pt; color: #555; }
  tfoot td { font-weight: 800; background: #f0f0f0; }
  .net { font-weight: 800; }
  @media print {
    html, body { width: ${A4_PAGE_WIDTH_MM} !important; margin-left: auto !important; margin-right: auto !important; }
    th { font-weight: 800 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    th .th-en { font-weight: 900 !important; }
    th .th-th { font-weight: 800 !important; }
  }
`

function printTh(
  key: PayrollListPrintColumnKey,
  opts: PayrollListPrintSettings,
  num = false,
): string {
  const { en, th } = PAYROLL_LIST_PRINT_COLUMN_LABELS[key]
  const cls = num ? ' class="num"' : ''
  if (!opts.bilingualHeaders) {
    return `<th${cls}><span class="th-en">${esc(en)}</span></th>`
  }
  return `<th${cls}><span class="th-en">${esc(en)}</span><span class="th-th">${esc(th)}</span></th>`
}

function summaryLabel(
  en: string,
  th: string,
  opts: PayrollListPrintSettings,
): string {
  if (!opts.bilingualHeaders) return esc(en)
  return `${esc(en)}<div class="label-th">${esc(th)}</div>`
}

function companyBlock(company: PayrollBankTransferPrintCompany): string {
  return `
    <div class="co">
      <div>
        <div class="co-name">${esc(company.name)}</div>
        ${company.nameTh ? `<div class="co-muted">${esc(company.nameTh)}</div>` : ''}
        ${company.address ? `<div class="co-muted">${esc(company.address)}</div>` : ''}
        ${company.taxId ? `<div class="co-muted">Tax ID ${esc(company.taxId)}</div>` : ''}
      </div>
    </div>`
}

export function buildPayrollListPrintHtml(input: {
  rows: PayrollListPrintRow[]
  year: number
  month: number
  periodEn: string
  periodTh: string
  company: PayrollBankTransferPrintCompany
  printedAt: string
  printSettings?: PayrollListPrintSettings
}): string {
  const { rows, year, month, periodEn, periodTh, company, printedAt } = input
  const printSettings = input.printSettings ?? DEFAULT_PAYROLL_LIST_PRINT_SETTINGS
  const hideBank = printSettings.hideBankColumns
  const sumLabels = PAYROLL_LIST_PRINT_SUMMARY_LABELS
  const sumNet = rows.reduce((s, r) => s + (r.line_live || (r.net_is_estimate && r.net_pay > 0) ? r.net_pay : 0), 0)
  const sumBase = rows.reduce((s, r) => s + r.base, 0)
  const sumOt = rows.reduce((s, r) => s + r.ot_pay, 0)
  const sumBank = rows
    .filter((r) => r.payment_label === 'Bank')
    .reduce((s, r) => s + r.net_pay, 0)
  const sumCash = rows
    .filter((r) => r.payment_label === 'Cash')
    .reduce((s, r) => s + r.net_pay, 0)

  const tbody = rows
    .map(
      (r) => `<tr>
      <td>${esc(r.country)}</td>
      <td class="mono">${esc(r.employee_code)}</td>
      <td>${esc(r.name)}</td>
      <td>${esc(r.payment_label)}</td>
      <td class="num">${baseCell(r)}</td>
      <td class="num">${otCell(r)}</td>
      <td class="num">${moneyCell(r.bonus)}</td>
      <td class="num">${moneyCell(r.special)}</td>
      <td class="num">${dedCell(r.advance_amount)}</td>
      <td class="num">${unpaidCell(r)}</td>
      <td class="num">${dedCell(r.sso)}</td>
      <td class="num">${dedCell(r.tax)}</td>
      <td class="num">${dedCell(r.company_deduction)}</td>
      <td class="num">${netCell(r)}</td>
      ${hideBank ? '' : `<td>${esc(r.bank_name)}</td><td class="mono">${esc(r.bank_account)}</td>`}
    </tr>`,
    )
    .join('')

  const colCount = hideBank ? 14 : 16
  const docTag = printSettings.bilingualHeaders
    ? `PAYROLL<br/><span style="font-size:9pt;letter-spacing:0.06em">เงินเดือน</span>`
    : 'PAYROLL'
  const footNote = printSettings.bilingualHeaders
    ? `Printed ${esc(printedAt)} · ${rows.length} employees · ตรงกับรายการบนหน้าจอ`
    : `Printed ${esc(printedAt)} · ${rows.length} employees · matches dashboard list`

  const title = payrollPrintFileTitle(year, month, 'Payroll')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${esc(title)}</title>
<style>${PAYROLL_LIST_PRINT_CSS}</style></head><body>
<div class="print-surface">
  <div class="print-head">
    ${companyBlock(company)}
    <div class="doc-tag">${docTag}</div>
  </div>
  <h1>Payroll · ${esc(periodEn)} / เงินเดือน ${esc(periodTh)}</h1>
  <p class="sub">${footNote}</p>
  <div class="summary">
    <div class="scard"><div class="label">${summaryLabel(sumLabels.employees.en, sumLabels.employees.th, printSettings)}</div><div class="val">${rows.length}</div></div>
    <div class="scard"><div class="label">${summaryLabel(sumLabels.totalNet.en, sumLabels.totalNet.th, printSettings)}</div><div class="val">${moneyCell(sumNet)}</div></div>
    <div class="scard"><div class="label">${summaryLabel(sumLabels.baseSum.en, sumLabels.baseSum.th, printSettings)}</div><div class="val">${moneyCell(sumBase)}</div></div>
    <div class="scard"><div class="label">${summaryLabel(sumLabels.otSum.en, sumLabels.otSum.th, printSettings)}</div><div class="val">${moneyCell(sumOt)}</div></div>
    <div class="scard"><div class="label">${summaryLabel(sumLabels.bankNet.en, sumLabels.bankNet.th, printSettings)}</div><div class="val">${moneyCell(sumBank)}</div></div>
    <div class="scard"><div class="label">${summaryLabel(sumLabels.cashNet.en, sumLabels.cashNet.th, printSettings)}</div><div class="val">${moneyCell(sumCash)}</div></div>
  </div>
  <table>
    <thead><tr>
      ${printTh('nat', printSettings)}
      ${printTh('code', printSettings)}
      ${printTh('name', printSettings)}
      ${printTh('pay', printSettings)}
      ${printTh('base', printSettings, true)}
      ${printTh('ot', printSettings, true)}
      ${printTh('bonus', printSettings, true)}
      ${printTh('special', printSettings, true)}
      ${printTh('advance', printSettings, true)}
      ${printTh('unpaid', printSettings, true)}
      ${printTh('sso', printSettings, true)}
      ${printTh('tax', printSettings, true)}
      ${printTh('companyDed', printSettings, true)}
      ${printTh('net', printSettings, true)}
      ${hideBank ? '' : `${printTh('bank', printSettings)}${printTh('account', printSettings)}`}
    </tr></thead>
    <tbody>${tbody || `<tr><td colspan="${colCount}">No records</td></tr>`}</tbody>
    <tfoot><tr>
      <td colspan="4">Total (${rows.length})</td>
      <td class="num">${moneyCell(sumBase)}</td>
      <td class="num">${moneyCell(sumOt)}</td>
      <td colspan="7"></td>
      <td class="num">${moneyCell(sumNet)}</td>
      ${hideBank ? '' : '<td colspan="2"></td>'}
    </tr></tfoot>
  </table>
</div>
</body></html>`
}
