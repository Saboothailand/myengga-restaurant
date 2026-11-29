/** THB discount allocation — mirrors src/lib/prinkpak/pricing/money.ts */

export function floorMoneyTHB(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  return Math.floor(amount)
}

export function allocateDiscountToLines(lineBases: number[], totalDiscount: number): number[] {
  const n = lineBases.length
  if (n === 0 || totalDiscount <= 0) return lineBases.map(() => 0)

  const baseSum = lineBases.reduce((s, v) => s + Math.max(0, v), 0)
  if (baseSum <= 0) return lineBases.map(() => 0)

  const cappedTotal = Math.min(totalDiscount, baseSum)
  const raw = lineBases.map((base) => (base > 0 ? (cappedTotal * base) / baseSum : 0))
  const allocated = raw.map((r) => Math.floor(r))
  let remainder = cappedTotal - allocated.reduce((s, v) => s + v, 0)

  const ranked = lineBases
    .map((base, index) => ({ index, base }))
    .filter((row) => row.base > 0)
    .sort((a, b) => b.base - a.base || a.index - b.index)

  let rankPtr = 0
  while (remainder > 0 && ranked.length > 0) {
    const target = ranked[rankPtr % ranked.length]
    allocated[target.index] += 1
    remainder -= 1
    rankPtr += 1
  }

  return allocated
}

export function pctDiscountOnBase(base: number, pct: number): number {
  if (base <= 0 || pct <= 0) return 0
  const after = Math.max(0, Math.floor(base - (base * pct) / 100))
  return base - after
}
