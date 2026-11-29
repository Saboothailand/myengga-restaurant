export type PayrollListBucketMode = 'pay_type' | 'payment_method'

export type PayrollListBucketKey = 'monthly' | 'daily' | 'bank' | 'cash'

export type PayrollListBucket<T> = {
  key: PayrollListBucketKey
  items: T[]
}

export function payrollListBucketMode(sortKey: string): PayrollListBucketMode {
  return sortKey === 'pay' ? 'payment_method' : 'pay_type'
}

/** Table section order: monthly then daily, or bank then cash (when sorted by Pay). */
export function payrollListBuckets<T>(
  empList: T[],
  mode: PayrollListBucketMode,
  isDaily: (row: T) => boolean,
  isBank: (row: T) => boolean,
): PayrollListBucket<T>[] {
  if (mode === 'payment_method') {
    const bank: T[] = []
    const cash: T[] = []
    for (const row of empList) {
      if (isBank(row)) bank.push(row)
      else cash.push(row)
    }
    const out: PayrollListBucket<T>[] = []
    if (bank.length) out.push({ key: 'bank', items: bank })
    if (cash.length) out.push({ key: 'cash', items: cash })
    return out
  }
  const monthly: T[] = []
  const daily: T[] = []
  for (const row of empList) {
    if (isDaily(row)) daily.push(row)
    else monthly.push(row)
  }
  const out: PayrollListBucket<T>[] = []
  if (monthly.length) out.push({ key: 'monthly', items: monthly })
  if (daily.length) out.push({ key: 'daily', items: daily })
  return out
}

export function payrollListBucketLabels(
  key: PayrollListBucketKey,
  count: number,
  section: 'active' | 'terminated',
): { labelEn: string; labelTh: string } {
  const term = section === 'terminated'
  switch (key) {
    case 'bank':
      return term
        ? {
            labelEn: `Terminated · Bank transfer · ${count} employees`,
            labelTh: `ลาออก · โอนธนาคาร · ${count} คน`,
          }
        : {
            labelEn: `Bank transfer · ${count} employees`,
            labelTh: `โอนธนาคาร · ${count} คน`,
          }
    case 'cash':
      return term
        ? {
            labelEn: `Terminated · Cash · ${count} employees`,
            labelTh: `ลาออก · เงินสด · ${count} คน`,
          }
        : {
            labelEn: `Cash payout · ${count} employees`,
            labelTh: `จ่ายเงินสด · ${count} คน`,
          }
    case 'monthly':
      return term
        ? {
            labelEn: `Terminated · Monthly · ${count} employees`,
            labelTh: `ลาออก · รายเดือน · ${count} คน`,
          }
        : {
            labelEn: `Monthly Salary · ${count} employees`,
            labelTh: `เงินเดือนรายเดือน · ${count} คน`,
          }
    case 'daily':
      return term
        ? {
            labelEn: `Terminated · Daily · ${count} employees`,
            labelTh: `ลาออก · รายวัน · ${count} คน`,
          }
        : {
            labelEn: `Daily Wage · ${count} employees`,
            labelTh: `ค่าจ้างรายวัน · ${count} คน`,
          }
    default:
      return { labelEn: `${count} employees`, labelTh: `${count} คน` }
  }
}

export type PayrollLineSubtotalSlice = {
  base: number
  net: number
  attendanceDays: number
}

export function payrollListBucketSubtotal(
  key: PayrollListBucketKey,
  items: PayrollLineSubtotalSlice[],
  fmt: (n: number) => string,
): { labelEn: string; labelTh: string } {
  if (key === 'bank' || key === 'cash') {
    const net = items.reduce((s, line) => s + line.net, 0)
    return {
      labelEn: `Subtotal net pay: ${fmt(net)}`,
      labelTh: `รวมย่อยสุทธิ: ${fmt(net)}`,
    }
  }
  if (key === 'monthly') {
    const base = items.reduce((s, line) => s + line.base, 0)
    return {
      labelEn: `Subtotal: ${fmt(base)}`,
      labelTh: `รวมย่อย: ${fmt(base)}`,
    }
  }
  let base = 0
  let workDays = 0
  for (const line of items) {
    base += line.base
    workDays += line.attendanceDays
  }
  return {
    labelEn: `Subtotal: ${fmt(base)} (${workDays} days in period)`,
    labelTh: `รวมย่อย: ${fmt(base)} (${workDays} วันในงวด)`,
  }
}

export function payrollListBucketHeaderTone(
  key: PayrollListBucketKey,
  section: 'active' | 'terminated',
): {
  hdrClass: string
  dotClass: string
  subClass: string
} {
  const term = section === 'terminated'
  if (key === 'bank') {
    return term
      ? {
          hdrClass: 'bg-rose-50 border-rose-200 text-rose-900',
          dotClass: 'bg-[#245EA8]',
          subClass: 'bg-rose-50 border-rose-200 text-[#245EA8]',
        }
      : {
          hdrClass: 'bg-[#EAF2FB] border-[#c5d8ef] text-[#172B46]',
          dotClass: 'bg-[#245EA8]',
          subClass: 'bg-[#EAF2FB] border-[#c5d8ef] text-[#245EA8]',
        }
  }
  if (key === 'cash') {
    return term
      ? {
          hdrClass: 'bg-rose-50/80 border-rose-100 text-rose-900',
          dotClass: 'bg-slate-500',
          subClass: 'bg-rose-50/80 border-rose-100 text-slate-700',
        }
      : {
          hdrClass: 'bg-slate-50 border-slate-200 text-slate-700',
          dotClass: 'bg-slate-500',
          subClass: 'bg-slate-50 border-slate-200 text-slate-600',
        }
  }
  if (key === 'monthly') {
    return term
      ? {
          hdrClass: 'bg-rose-50 border-rose-200 text-rose-900',
          dotClass: 'bg-rose-600',
          subClass: 'bg-rose-50 border-rose-200 text-rose-800',
        }
      : {
          hdrClass: 'bg-[#EAF2FB] border-[#c5d8ef] text-[#172B46]',
          dotClass: 'bg-[#245EA8]',
          subClass: 'bg-[#EAF2FB] border-[#c5d8ef] text-[#245EA8]',
        }
  }
  return term
    ? {
        hdrClass: 'bg-rose-50/80 border-rose-100 text-rose-900',
        dotClass: 'bg-rose-500',
        subClass: 'bg-rose-50/80 border-rose-100 text-rose-700',
      }
    : {
        hdrClass: 'bg-slate-50 border-slate-200 text-slate-700',
        dotClass: 'bg-slate-500',
        subClass: 'bg-slate-50 border-slate-200 text-slate-600',
      }
}
