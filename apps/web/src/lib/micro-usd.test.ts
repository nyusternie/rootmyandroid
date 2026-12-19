// src/lib/micro-usd.test.ts — the µGURU/µUSD display formatter. The worked
// examples come from the ledger record (rootmyandroid-api/docs/ai-pricing.md:
// 525,000 nUSD = $0.000525; 15,525,000 nUSD = $0.015525) and the GraphQL
// overflow rationale (an Int balance caps at $2,147.48 — strings must
// survive far beyond float/Int precision unchanged).
import { describe, expect, it } from 'vitest'
import { formatMicroUsd } from './micro-usd'

describe('formatMicroUsd', () => {
  it('formats the ledger examples', () => {
    expect(formatMicroUsd('0')).toBe('0')
    expect(formatMicroUsd('500000')).toBe('0.5')
    expect(formatMicroUsd('5000000')).toBe('5')
    expect(formatMicroUsd('525')).toBe('0.000525')
    expect(formatMicroUsd('15525000')).toBe('15.525')
    expect(formatMicroUsd('123456789')).toBe('123.456789')
  })

  it('keeps float-overflowing values exact (never Number())', () => {
    expect(formatMicroUsd('2147483647000000')).toBe('2147483647')
    expect(formatMicroUsd('9007199254740993000000')).toBe('9007199254740993')
  })

  it('fail-closes on junk — never invents a balance', () => {
    expect(formatMicroUsd(null)).toBe('0')
    expect(formatMicroUsd(undefined)).toBe('0')
    expect(formatMicroUsd('')).toBe('0')
    expect(formatMicroUsd('12.5')).toBe('0')
    expect(formatMicroUsd('-5')).toBe('0')
    expect(formatMicroUsd('abc')).toBe('0')
  })
})
