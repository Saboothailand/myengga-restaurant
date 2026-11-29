export type PayrollAdjustmentInput = {
  basePay: number
  otPay: number
  bonus: number
  specialAllowance: number
  sso: number
  tax: number
  advance: number
  unpaidLeaveAmount: number
  otherDeductions: number
}

export function payrollAdjustmentTotals(p: PayrollAdjustmentInput) {
  const totalEarnings = p.basePay + p.otPay + p.bonus + p.specialAllowance
  const totalDeductions =
    p.sso + p.tax + p.advance + p.unpaidLeaveAmount + p.otherDeductions
  return {
    totalEarnings,
    totalDeductions,
    netPay: totalEarnings - totalDeductions,
  }
}

export function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export type SalaryAdvanceLine = {
  id: string
  date: string
  amount: number
  note: string
}

/** Initial cash advance (disbursement) — may be repaid over multiple payroll periods. */
export type SalaryAdvanceLoan = {
  id: string
  disbursedDate: string
  principal: number
  note: string
}

/** Payroll deduction toward advance balance (installment). */
export type SalaryAdvanceRepaymentLine = {
  id: string
  date: string
  amount: number
  note: string
  periodYear?: number
  periodMonth?: number
}

export type SalaryAdvanceLedger = {
  loans: SalaryAdvanceLoan[]
  repayments: SalaryAdvanceRepaymentLine[]
}

export type PayrollAdvanceEditAuditEntry = {
  at: string
  editorCode: string
  editorName: string
  reason: string
  summary: string
}

export function parseAdvanceLines(raw: unknown, fallbackAmount = 0): SalaryAdvanceLine[] {
  const list = Array.isArray(raw) ? raw : []
  const lines = list
    .map((row, index) => {
      const item = row && typeof row === 'object' ? row as Record<string, unknown> : {}
      return {
        id: String(item.id || `adv-${index + 1}`),
        date: String(item.date || '').slice(0, 10),
        amount: num(item.amount),
        note: String(item.note || ''),
      }
    })
    .filter(
      (row) =>
        row.amount > 0 ||
        Boolean(row.date?.trim()) ||
        Boolean(row.note?.trim()) ||
        /^adv-/.test(row.id),
    )
  if (lines.length > 0) return lines
  if (fallbackAmount > 0) {
    return [{ id: 'adv-legacy', date: '', amount: fallbackAmount, note: '' }]
  }
  return []
}

export function sumAdvanceLines(lines: SalaryAdvanceLine[]): number {
  return Math.round(lines.reduce((sum, row) => sum + num(row.amount), 0) * 100) / 100
}

export function readAdvanceLinesFromNotes(notes: unknown, fallbackAmount = 0): SalaryAdvanceLine[] {
  const parsed = parseSalaryNotesJson(notes)
  if (!parsed) return parseAdvanceLines(null, fallbackAmount)
  return parseAdvanceLines(parsed.advanceLines, fallbackAmount)
}

export function parseAdvanceLoans(raw: unknown): SalaryAdvanceLoan[] {
  const list = Array.isArray(raw) ? raw : []
  return list
    .map((row, index) => {
      const item = row && typeof row === 'object' ? (row as Record<string, unknown>) : {}
      return {
        id: String(item.id || `loan-${index + 1}`),
        disbursedDate: String(item.disbursedDate || item.date || '').slice(0, 10),
        principal: num(item.principal ?? item.amount),
        note: String(item.note || ''),
      }
    })
    .filter((row) => row.principal > 0 || Boolean(row.disbursedDate) || Boolean(row.note))
}

export function parseAdvanceRepayments(raw: unknown): SalaryAdvanceRepaymentLine[] {
  const list = Array.isArray(raw) ? raw : []
  return list
    .map((row, index) => {
      const item = row && typeof row === 'object' ? (row as Record<string, unknown>) : {}
      const periodYear = item.periodYear != null ? Number(item.periodYear) : undefined
      const periodMonth = item.periodMonth != null ? Number(item.periodMonth) : undefined
      return {
        id: String(item.id || `rep-${index + 1}`),
        date: String(item.date || '').slice(0, 10),
        amount: num(item.amount),
        note: String(item.note || ''),
        periodYear: Number.isFinite(periodYear) ? periodYear : undefined,
        periodMonth: Number.isFinite(periodMonth) ? periodMonth : undefined,
      }
    })
    .filter(
      (row) =>
        row.amount > 0 ||
        Boolean(row.date) ||
        Boolean(row.note) ||
        /^rep-/.test(row.id),
    )
}

export function readAdvanceLedgerFromNotes(notes: unknown): SalaryAdvanceLedger {
  const parsed = parseSalaryNotesJson(notes)
  if (!parsed) return { loans: [], repayments: [] }
  const ledger = parsed.advanceLedger
  if (ledger && typeof ledger === 'object' && !Array.isArray(ledger)) {
    const bag = ledger as Record<string, unknown>
    return {
      loans: parseAdvanceLoans(bag.loans),
      repayments: parseAdvanceRepayments(bag.repayments),
    }
  }
  return { loans: [], repayments: [] }
}

export function sumAdvanceLoanPrincipal(loans: SalaryAdvanceLoan[]): number {
  return Math.round(loans.reduce((sum, row) => sum + num(row.principal), 0) * 100) / 100
}

export function sumAdvanceRepayments(lines: SalaryAdvanceRepaymentLine[]): number {
  return Math.round(lines.reduce((sum, row) => sum + num(row.amount), 0) * 100) / 100
}

export function advanceLedgerRemaining(ledger: SalaryAdvanceLedger): number {
  const principal = sumAdvanceLoanPrincipal(ledger.loans)
  const repaid = sumAdvanceRepayments(ledger.repayments)
  return Math.max(0, Math.round((principal - repaid) * 100) / 100)
}

/**
 * Payroll roster Advance column — show 0 until this period has an explicit deduction:
 * saved advance_amount, period repayments in notes, or legacy advance lines (not full remaining balance).
 */
export function resolvedPayrollAdvanceDeduction(
  rec: { advance_amount?: unknown; notes?: unknown } | null | undefined,
  periodYear: number,
  periodMonth: number,
  mergedAdvanceLedger?: SalaryAdvanceLedger | null,
): number {
  const stored = num(rec?.advance_amount)
  if (stored > 0) return stored

  const ledgerFromRec = readAdvanceLedgerFromNotes(rec?.notes)
  const ledger = mergedAdvanceLedger
    ? mergeAdvanceLedgers(mergedAdvanceLedger, ledgerFromRec)
    : ledgerFromRec
  const periodSum = sumAdvanceRepayments(
    repaymentsForPayrollPeriod(ledger, periodYear, periodMonth),
  )
  if (periodSum > 0) return periodSum

  const legacy = sumAdvanceLines(readAdvanceLinesFromNotes(rec?.notes, 0))
  if (legacy > 0) return legacy

  return 0
}

/** Merge advance ledger from all salary_records.notes rows per employee (cross-period loans). */
export function buildMergedAdvanceLedgerByEmployeeId(
  rows: { employee_id?: string | null; notes?: unknown }[],
): Map<string, SalaryAdvanceLedger> {
  const notesByEmp = new Map<string, unknown[]>()
  for (const row of rows) {
    const id = String(row.employee_id || '').trim()
    if (!id) continue
    const list = notesByEmp.get(id) || []
    list.push(row.notes)
    notesByEmp.set(id, list)
  }
  const out = new Map<string, SalaryAdvanceLedger>()
  for (const [id, notesList] of notesByEmp) {
    out.set(id, mergeAdvanceLedgerFromNotesList(notesList))
  }
  return out
}

export function repaymentsForPayrollPeriod(
  ledger: SalaryAdvanceLedger,
  year: number,
  month: number,
): SalaryAdvanceRepaymentLine[] {
  return ledger.repayments.filter(
    (row) => row.periodYear === year && row.periodMonth === month,
  )
}

export function mergePeriodRepaymentsIntoLedger(
  ledger: SalaryAdvanceLedger,
  year: number,
  month: number,
  periodLines: SalaryAdvanceRepaymentLine[],
): SalaryAdvanceLedger {
  const rest = ledger.repayments.filter(
    (row) => !(row.periodYear === year && row.periodMonth === month),
  )
  const tagged = periodLines.map((row) => ({
    ...row,
    periodYear: year,
    periodMonth: month,
  }))
  return { ...ledger, repayments: [...rest, ...tagged] }
}

export function repaymentsToAdvanceLines(lines: SalaryAdvanceRepaymentLine[]): SalaryAdvanceLine[] {
  return lines.map((row) => ({
    id: row.id,
    date: row.date,
    amount: row.amount,
    note: row.note,
  }))
}

export function readPayrollAdvanceAuditFromNotes(notes: unknown): PayrollAdvanceEditAuditEntry[] {
  const parsed = parseSalaryNotesJson(notes)
  const raw = parsed?.payrollAdvanceAudit
  if (!Array.isArray(raw)) return []
  return raw
    .map((row) => {
      const item = row && typeof row === 'object' ? (row as Record<string, unknown>) : {}
      return {
        at: String(item.at || ''),
        editorCode: String(item.editorCode || item.editor_code || ''),
        editorName: String(item.editorName || item.editor_name || ''),
        reason: String(item.reason || ''),
        summary: String(item.summary || ''),
      }
    })
    .filter((row) => Boolean(row.at && row.editorCode))
}

export function appendPayrollAdvanceAudit(
  existing: PayrollAdvanceEditAuditEntry[],
  entry: PayrollAdvanceEditAuditEntry,
): PayrollAdvanceEditAuditEntry[] {
  return [...existing, entry].slice(-40)
}

/** Bonus / tax / deductions edits on employee profile or payroll list (same shape as advance audit). */
export type PayrollPeriodAdjustAuditEntry = PayrollAdvanceEditAuditEntry

export function readPayrollPeriodAdjustAuditFromNotes(
  notes: unknown,
): PayrollPeriodAdjustAuditEntry[] {
  const parsed = parseSalaryNotesJson(notes)
  const raw = parsed?.payrollPeriodAdjustAudit
  if (!Array.isArray(raw)) return []
  return raw
    .map((row) => {
      const item = row && typeof row === 'object' ? (row as Record<string, unknown>) : {}
      return {
        at: String(item.at || ''),
        editorCode: String(item.editorCode || item.editor_code || ''),
        editorName: String(item.editorName || item.editor_name || ''),
        reason: String(item.reason || ''),
        summary: String(item.summary || ''),
      }
    })
    .filter((row) => Boolean(row.at && row.editorCode))
}

export function appendPayrollPeriodAdjustAudit(
  existing: PayrollPeriodAdjustAuditEntry[],
  entry: PayrollPeriodAdjustAuditEntry,
): PayrollPeriodAdjustAuditEntry[] {
  return [...existing, entry].slice(-40)
}

export function mergeAdvanceLedgers(...ledgers: SalaryAdvanceLedger[]): SalaryAdvanceLedger {
  const loanMap = new Map<string, SalaryAdvanceLoan>()
  const repMap = new Map<string, SalaryAdvanceRepaymentLine>()
  for (const ledger of ledgers) {
    for (const loan of ledger.loans) loanMap.set(loan.id, loan)
    for (const rep of ledger.repayments) repMap.set(rep.id, rep)
  }
  const loans = [...loanMap.values()].sort((a, b) =>
    String(a.disbursedDate).localeCompare(String(b.disbursedDate)),
  )
  const repayments = [...repMap.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  )
  return { loans, repayments }
}

export function mergeAdvanceLedgerFromNotesList(notesList: unknown[]): SalaryAdvanceLedger {
  return mergeAdvanceLedgers(...notesList.map((notes) => readAdvanceLedgerFromNotes(notes)))
}

export type SalaryCompanyDeductionLine = {
  id: string
  description: string
  amount: number
}

export type PayrollPeriodNotesAdjustments = {
  bonus: number
  specialAllowance: number
  unpaidLeaveDays: number
  unpaidLeaveAmount: number
  taxRate: number
}

/** Bonus / allowance / unpaid — persisted in notes when DB columns are absent. */
export function readPayrollPeriodAdjustmentsFromNotes(
  notes: unknown,
): PayrollPeriodNotesAdjustments {
  const parsed = parseSalaryNotesJson(notes)
  if (!parsed) {
    return { bonus: 0, specialAllowance: 0, unpaidLeaveDays: 0, unpaidLeaveAmount: 0, taxRate: 0 }
  }
  return {
    bonus: num(parsed.bonus),
    specialAllowance: num(parsed.specialAllowance),
    unpaidLeaveDays: num(parsed.unpaidLeaveDays),
    unpaidLeaveAmount: num(parsed.unpaidLeaveAmount),
    taxRate: num(parsed.taxRate),
  }
}

function parseSalaryNotesJson(notes: unknown): Record<string, unknown> | null {
  if (typeof notes !== 'string' || !notes.trim().startsWith('{')) return null
  try {
    const parsed = JSON.parse(notes) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  } catch {
    /* ignore */
  }
  return null
}

export function parseCompanyDeductionLines(
  raw: unknown,
  fallbackAmount = 0,
): SalaryCompanyDeductionLine[] {
  const list = Array.isArray(raw) ? raw : []
  const lines = list
    .map((row, index) => {
      const item = row && typeof row === 'object' ? (row as Record<string, unknown>) : {}
      const description = String(item.description ?? item.note ?? item.label ?? '').trim()
      return {
        id: String(item.id || `co-${index + 1}`),
        description,
        amount: num(item.amount),
      }
    })
    .filter(
      (row) =>
        row.amount > 0 ||
        Boolean(row.description) ||
        /^co-/.test(row.id),
    )
  if (lines.length > 0) return lines
  if (fallbackAmount > 0) {
    return [{ id: 'co-legacy', description: '', amount: fallbackAmount }]
  }
  return []
}

export function sumCompanyDeductionLines(lines: SalaryCompanyDeductionLine[]): number {
  return Math.round(lines.reduce((sum, row) => sum + num(row.amount), 0) * 100) / 100
}

export function readCompanyDeductionLinesFromNotes(
  notes: unknown,
  fallbackAmount = 0,
): SalaryCompanyDeductionLine[] {
  const parsed = parseSalaryNotesJson(notes)
  if (!parsed) return parseCompanyDeductionLines(null, fallbackAmount)
  return parseCompanyDeductionLines(parsed.companyDeductionLines, fallbackAmount)
}

const DEDUCTION_SUM_TOLERANCE = 0.005

/**
 * When POST sends otherDeductions without companyDeductionLines, keep multi-line notes
 * unless the new total differs — then replace with a single co-legacy line.
 */
export function resolveCompanyDeductionLinesForSave(
  existingNotes: unknown,
  existingOtherDeductions: number,
  otherDeductionsFromBody: number | null,
): SalaryCompanyDeductionLine[] {
  const existing = readCompanyDeductionLinesFromNotes(
    existingNotes,
    existingOtherDeductions,
  )
  if (otherDeductionsFromBody == null) return existing
  const nextAmount = Math.round(num(otherDeductionsFromBody) * 100) / 100
  const existingSum = sumCompanyDeductionLines(existing)
  if (Math.abs(existingSum - nextAmount) < DEDUCTION_SUM_TOLERANCE) {
    return existing
  }
  const legacy = existing.find((row) => row.id === 'co-legacy')
  const description =
    legacy?.description ??
    existing.find((row) => row.description)?.description ??
    ''
  return [{ id: 'co-legacy', description, amount: nextAmount }]
}

/** Key: `YYYY-MM-DD|kind` — matches payroll attendance deduction lines. */
export function attendanceDeductionWaiveKey(date: string, kind: string): string {
  return `${String(date).slice(0, 10)}|${kind}`
}

export function readWaivedAttendanceDeductionKeys(notes: unknown): Set<string> {
  const parsed = parseSalaryNotesJson(notes)
  const raw = parsed?.waivedAttendanceDeductions
  const keys = new Set<string>()
  if (!Array.isArray(raw)) return keys
  for (const item of raw) {
    if (typeof item === 'string' && item.includes('|')) {
      keys.add(item)
      continue
    }
    if (item && typeof item === 'object') {
      const row = item as Record<string, unknown>
      const date = String(row.date || '').slice(0, 10)
      const kind = String(row.kind || 'absent')
      if (date) keys.add(attendanceDeductionWaiveKey(date, kind))
    }
  }
  return keys
}

export function waivedAttendanceDeductionsPayload(keys: Iterable<string>): string[] {
  return [...new Set([...keys].filter(Boolean))].sort()
}
