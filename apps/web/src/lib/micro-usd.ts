// src/lib/micro-usd.ts — display formatting for integer micro-unit strings
// (µGURU = µUSD: 1 GURU = $1.00 fixed, 6 decimals — owner ruling
// 2026-11-26; one stored unit is exactly one micro-dollar). Balances
// travel as strings and can exceed float precision at reseller scale, so
// this NEVER goes through Number(): insert a decimal point six from the
// right, trim trailing zeros, then a bare trailing point. Junk fails
// closed to '0' — a render helper must never invent a balance.
export function formatMicroUsd(value: string | null | undefined): string {
  if (typeof value !== 'string' || value === '' || !/^\d+$/.test(value)) return '0'
  const digits = value.padStart(7, '0')
  const whole = digits.slice(0, -6)
  const frac = digits.slice(-6).replace(/0+$/, '')
  return frac !== '' ? `${whole}.${frac}` : whole
}

// The open-top-up converter (owner ruling 2026-12-21: NO packs — any
// amount, minimum 1.00 GURU / $1.00): a USD decimal string → integer cents
// → integer µGURU string (1 cent = 10,000 µGURU; $1.00 = 1,000,000).
// Pure integer math — the never-a-float law; a malformed string or a
// sub-minimum amount fails closed to '' (the caller refuses the purchase).
export function amountMicroGuru(raw: string): string {
  const t = raw.trim().replace(/^\$+/, '')
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return ''
  const [whole, frac = ''] = t.split('.')
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0') || '0')
  if (cents < 100) return ''
  return String(cents * 10000)
}
