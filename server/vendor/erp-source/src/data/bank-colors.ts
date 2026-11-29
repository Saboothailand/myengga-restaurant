/**
 * Thai (and common) bank names with brand colors for payroll / payment UI.
 * Display as button with background color and white text.
 */
export interface BankInfo {
  code: string
  nameEn: string
  nameTh: string
  /** Hex color for button background; use white text */
  color: string
}

/** Salary receiving accounts — most used retail banks in Thailand, rank 1 first. */
export const THAI_SALARY_BANK_RANK: string[] = [
  'KBANK',
  'SCB',
  'BBL',
  'KTB',
  'BAY',
  'TMB',
  'GSB',
  'BAAC',
  'UOB',
  'CIMB',
]

export const BANKS: BankInfo[] = [
  { code: 'BBL', nameEn: 'Bangkok Bank', nameTh: 'ธนาคารกรุงเทพ', color: '#1e4598' },
  { code: 'KTB', nameEn: 'Krungthai Bank', nameTh: 'ธนาคารกรุงไทย', color: '#1ba5e1' },
  { code: 'KBANK', nameEn: 'Kasikorn Bank', nameTh: 'ธนาคารกสิกรไทย', color: '#138f2d' },
  { code: 'SCB', nameEn: 'Siam Commercial Bank', nameTh: 'ธนาคารไทยพาณิชย์', color: '#4e2870' },
  { code: 'BAY', nameEn: 'Bank of Ayudhya', nameTh: 'ธนาคารกรุงศรีอยุธยา', color: '#e21e35' },
  { code: 'GSB', nameEn: 'Government Savings Bank', nameTh: 'ธนาคารออมสิน', color: '#00a651' },
  { code: 'BAAC', nameEn: 'Bank for Agriculture', nameTh: 'ธนาคารเพื่อการเกษตร', color: '#009639' },
  { code: 'TMB', nameEn: 'TMB Thanachart Bank', nameTh: 'ธนาคารทหารไทยธนชาต', color: '#e31837' },
  { code: 'UOB', nameEn: 'UOB Bank', nameTh: 'ยูโอบี', color: '#00a651' },
  { code: 'CIMB', nameEn: 'CIMB Thai Bank', nameTh: 'ซีไอเอ็มบี ไทย', color: '#8b0000' },
  { code: 'TISCO', nameEn: 'Tisco Bank', nameTh: 'ธนาคารทิสโก้', color: '#003366' },
  { code: 'KKP', nameEn: 'Kiatnakin Phatra Bank', nameTh: 'ธนาคารเกียรตินาคินภัทร', color: '#00529b' },
  { code: 'CITI', nameEn: 'Citi Bank', nameTh: 'ซิตี้แบงก์', color: '#003b6f' },
  { code: 'OTHER', nameEn: 'Other', nameTh: 'อื่นๆ', color: '#6b7280' },
]

export function thaiSalaryBanksTop10(): BankInfo[] {
  return THAI_SALARY_BANK_RANK.map((code) => BANKS.find((bank) => bank.code === code)).filter(
    (bank): bank is BankInfo => Boolean(bank),
  )
}

const byCode = new Map<string, BankInfo>()
const byNameLower = new Map<string, BankInfo>()
BANKS.forEach((b) => {
  byCode.set(b.code.toUpperCase(), b)
  byNameLower.set(b.nameEn.toLowerCase(), b)
  byNameLower.set(b.nameTh, b)
})

/** Older labels still stored on employees. */
const BANK_NAME_ALIASES: Record<string, string> = {
  kasikornbank: 'KBANK',
  'kasikorn bank': 'KBANK',
  citibank: 'CITI',
  'citi bank': 'CITI',
  tmbthanachart: 'TMB',
  'tmb thanachart': 'TMB',
  'tmb thanachart bank': 'TMB',
  uob: 'UOB',
  'uob bank': 'UOB',
  'cimb thai': 'CIMB',
  'cimb thai bank': 'CIMB',
  'kiatnakin phatra': 'KKP',
  'kiatnakin phatra bank': 'KKP',
}
for (const [alias, code] of Object.entries(BANK_NAME_ALIASES)) {
  const bank = byCode.get(code)
  if (bank) byNameLower.set(alias, bank)
}

/** "{Name} Bank" — space before a capital Bank. Names that already start with Bank stay as-is. */
export function formatPayrollBankName(codeOrName: string | null | undefined): string {
  const raw = String(codeOrName ?? '').trim()
  if (!raw || raw === '-' || raw === '—') return ''
  const bank = getBankByCodeOrName(raw)
  const known = bank && bank.code !== 'OTHER' ? bank.nameEn : ''
  const base = known || raw
  if (/ Bank$/.test(base) || /^Bank\b/.test(base)) return base
  if (/bank$/i.test(base)) {
    const stem = base.replace(/\s*bank$/i, '').trim()
    return stem ? `${stem} Bank` : 'Bank'
  }
  return `${base} Bank`
}

export function getBankByCodeOrName(codeOrName: string | null | undefined): BankInfo | null {
  if (!codeOrName || !codeOrName.trim()) return null
  const u = codeOrName.trim().toUpperCase()
  if (byCode.has(u)) return byCode.get(u)!
  const lower = codeOrName.trim().toLowerCase()
  if (byNameLower.has(lower)) return byNameLower.get(lower)!
  for (const b of BANKS) {
    if (b.nameEn.toLowerCase().includes(lower) || b.nameTh.includes(codeOrName.trim())) return b
  }
  return BANKS[BANKS.length - 1] // Other
}

export function getBankColor(codeOrName: string | null | undefined): string {
  return getBankByCodeOrName(codeOrName)?.color ?? '#6b7280'
}
