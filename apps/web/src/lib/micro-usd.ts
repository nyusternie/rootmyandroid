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
