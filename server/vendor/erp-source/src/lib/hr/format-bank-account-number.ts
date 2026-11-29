/** Group employee bank account digits as 3-3-3-… A short remainder stays as the last group. */
export function formatBankAccountNumber(value: string | null | undefined): string {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (!digits) return ''
  const groups: string[] = []
  for (let i = 0; i < digits.length; i += 3) {
    groups.push(digits.slice(i, i + 3))
  }
  return groups.join('-')
}

export function displayBankAccountNumber(
  value: string | null | undefined,
  empty = '—',
): string {
  return formatBankAccountNumber(value) || empty
}
