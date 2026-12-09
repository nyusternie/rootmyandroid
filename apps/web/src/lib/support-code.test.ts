// src/lib/support-code.test.ts — pins the A0 resume-code wire shape: the
// code is id (32 hex) ++ token (64 hex), parsed leniently (case,
// whitespace, hyphens) and fail-closed on anything else. The widths mirror
// the REAL wire contract: the conversation id in the API route regex
// ([0-9a-f]{32}, rootmyandroid-api src/index.js) and the 64-hex bearer
// token returned exactly once at creation (src/lib/support.js). Synthetic
// fixtures only — never real ids/tokens (repo rule 3a).
import { describe, expect, it } from 'vitest'
import { parseResumeCode, resumeCodeFrom } from './support-code'

// Obviously-synthetic hex: repeating two-char units, no real entropy.
const ID = '1f'.repeat(16) // 32 hex
const TOKEN = '2a'.repeat(32) // 64 hex
const CODE = ID + TOKEN // 96 hex

describe('resumeCodeFrom', () => {
  it('concatenates id + token into the 96-hex code', () => {
    expect(resumeCodeFrom(ID, TOKEN)).toBe(CODE)
    expect(CODE).toHaveLength(96)
  })
})

describe('parseResumeCode', () => {
  it('round-trips the canonical code into the id/token pair', () => {
    expect(parseResumeCode(resumeCodeFrom(ID, TOKEN))).toEqual({ id: ID, token: TOKEN })
  })

  it('splits at exactly 32 hex — the API route’s id width', () => {
    const parsed = parseResumeCode(CODE)
    expect(parsed?.id).toHaveLength(32)
    expect(parsed?.token).toHaveLength(64)
    expect(parsed?.id).toBe(ID)
    expect(parsed?.token).toBe(TOKEN)
  })

  it('accepts uppercase and pasted group separators', () => {
    const grouped = (CODE.match(/.{1,8}/g) ?? []).join(' - ')
    expect(parseResumeCode(`  ${CODE.toUpperCase()}\n`)).toEqual({ id: ID, token: TOKEN })
    expect(parseResumeCode(grouped)).toEqual({ id: ID, token: TOKEN })
  })

  it('rejects shapes that cannot be a resume code (fail-closed)', () => {
    expect(parseResumeCode('')).toBeNull()
    expect(parseResumeCode(CODE.slice(0, 95))).toBeNull() // truncated
    expect(parseResumeCode(CODE + '0')).toBeNull() // too long
    expect(parseResumeCode(ID)).toBeNull() // id alone
    expect(parseResumeCode(TOKEN)).toBeNull() // token alone
    expect(parseResumeCode(CODE.replace('1', 'g'))).toBeNull() // non-hex
    expect(parseResumeCode('   \n\t  ')).toBeNull() // whitespace only
  })
})
