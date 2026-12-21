// src/lib/micro-usd.test.ts — the µGURU/µUSD display formatter. The worked
// examples come from the ledger record (rootmyandroid-api/docs/ai-pricing.md:
// 525,000 nUSD = $0.000525; 15,525,000 nUSD = $0.015525) and the GraphQL
// overflow rationale (an Int balance caps at $2,147.48 — strings must
// survive far beyond float/Int precision unchanged).
import { describe, expect, it } from 'vitest'
import { amountMicroGuru, formatMicroUsd } from './micro-usd'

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

describe('amountMicroGuru (open top-up, owner ruling 2026-12-21)', () => {
  it('converts USD decimals to integer µGURU strings', () => {
    expect(amountMicroGuru('1.00')).toBe('1000000')
    expect(amountMicroGuru('1.01')).toBe('1010000') // 1 cent = 10,000 µGURU
    expect(amountMicroGuru('2.50')).toBe('2500000')
    expect(amountMicroGuru('20')).toBe('20000000')
    expect(amountMicroGuru('$5.00')).toBe('5000000') // a leading $ is tolerated
    expect(amountMicroGuru(' 12.34 ')).toBe('12340000')
  })

  it('enforces the 1.00 GURU ($1.00) minimum — below is refused', () => {
    expect(amountMicroGuru('0.99')).toBe('')
    expect(amountMicroGuru('0.01')).toBe('') // 1 cent converts (10,000 µGURU) but sits under the minimum
    expect(amountMicroGuru('0')).toBe('')
    expect(amountMicroGuru('')).toBe('')
  })

  it('fail-closes on junk — never invents an amount', () => {
    expect(amountMicroGuru('abc')).toBe('')
    expect(amountMicroGuru('1.234')).toBe('') // 3+ decimals: not money
    expect(amountMicroGuru('-5')).toBe('')
    expect(amountMicroGuru('1e5')).toBe('')
    expect(amountMicroGuru('9999999')).toBe('') // 7+ whole digits: out of range
  })
})
