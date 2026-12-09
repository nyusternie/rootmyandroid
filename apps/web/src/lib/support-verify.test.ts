// src/lib/support-verify.test.ts — pins the A1 one-time-code wire shape:
// 32 hex chars (the API mints randomHex(16), rootmyandroid-api
// src/lib/support.js setConversationEmail; the code is emailed and never
// appears in any API response), parsed leniently (case, whitespace,
// hyphens) and fail-closed on anything else. Synthetic fixtures only —
// never real codes (repo rule 3a).
import { describe, expect, it } from 'vitest'
import { parseVerifyCode } from './support-verify'

// Obviously-synthetic hex: repeating two-char units, no real entropy.
const CODE = '3c'.repeat(16) // 32 hex

describe('parseVerifyCode', () => {
  it('accepts the canonical 32-hex code', () => {
    expect(parseVerifyCode(CODE)).toBe(CODE)
    expect(CODE).toHaveLength(32)
  })

  it('normalizes case and strips pasted separators', () => {
    const grouped = (CODE.match(/.{1,8}/g) ?? []).join(' - ')
    expect(parseVerifyCode(`  ${CODE.toUpperCase()}\n`)).toBe(CODE)
    expect(parseVerifyCode(grouped)).toBe(CODE)
  })

  it('rejects shapes that cannot be the code (fail-closed)', () => {
    expect(parseVerifyCode('')).toBeNull()
    expect(parseVerifyCode(CODE.slice(0, 31))).toBeNull() // truncated
    expect(parseVerifyCode(CODE + '0')).toBeNull() // too long
    expect(parseVerifyCode(CODE.replace('3', 'g'))).toBeNull() // non-hex
    expect(parseVerifyCode('   \n\t  ')).toBeNull() // whitespace only
    expect(parseVerifyCode('123456')).toBeNull() // OTP-style 6 digits — NOT our shape
  })
})
