// The /pricing FAQ — the ruled-record pins (admin handoff
// docs/HANDOFF-2026-12-26-web-pricing-faq.md, delivered by the admin lane
// 2026-12-26; every answer sourced, zero invention). The schema in
// Pricing.astro builds from the same array — these pins guard the copy laws
// on the contract dict (the other five locales are typed `typeof en`, so
// parity is compiler-enforced).
import { describe, expect, it } from 'vitest'
import pricing from './en/pricing'

const faq = pricing.faq

describe('/pricing FAQ (admin handoff 2026-12-26)', () => {
  it('carries the seven ruled questions in handoff order', () => {
    expect(faq).toHaveLength(7)
    expect(faq.map((f) => f.q)).toEqual([
      "What's free forever?",
      'What happens when my plan lapses?',
      "What's the minimum crypto payment?",
      'Can I pay with PayPal?',
      'How does GURU billing work?',
      "What's the refund policy?",
      'Do discounts exist?',
    ])
  })

  it('the free answer: scans free forever + guides + support (r.46)', () => {
    const a = faq[0].a
    expect(a).toContain('free forever')
    expect(a).toContain('guides')
    expect(a).toContain('support')
  })

  it('the lapse answer: stays-done + the retention windows + OPTION A clock semantics (owner ruling 2026-12-26: the clock runs from the backup\'s CREATION, always — plan active or not)', () => {
    const a = faq[1].a
    expect(a).toContain('stays done')
    expect(a).toContain('72 hours')
    expect(a).toContain('365 days')
    // OPTION A (ruled 2026-12-26): post-lapse nothing changes — backups
    // age out on their normal schedule; the clock NEVER restarts at
    // expiry. Pin the ruling verbatim.
    expect(a).toContain("the backup's creation")
    expect(a).toContain('plan active or not')
    expect(a).not.toMatch(/from expiry|restarts/i)
  })

  it('the crypto answer: $1.00 product minimum, dynamic per-coin minimums — never a hard-coded floor (r.120)', () => {
    const a = faq[2].a
    expect(a).toContain('$1.00')
    expect(a).toContain('re-checked')
    expect(a).not.toMatch(/\$\d+\.\d\d minimum per coin|floor/)
  })

  it('the PayPal answer: live on the three rails surfaces (verified 2026-12-24)', () => {
    const a = faq[3].a
    expect(a).toContain('PayPal')
    expect(a).toContain('Rootz')
    expect(a).toContain('Guardian Angel')
  })

  it('the GURU answer: open top-up, the peg with explicit decimals, once per turn, never plan time', () => {
    const a = faq[4].a
    expect(a).toContain('1.00 GURU = $1.00 USD')
    expect(a).toContain('once per turn')
    expect(a).toContain('never buys plan time')
    expect(a).toContain('no packs')
  })

  it('the refund answer mirrors the LIVE /refunds policy (ruled 2026-12-23): 14-day PayPal-only, crypto final, GURU non-refundable', () => {
    const a = faq[5].a
    expect(a).toContain('14-day')
    expect(a).toContain('PayPal')
    expect(a).toContain('no reason required')
    expect(a).toContain('non-refundable')
    expect(a).toContain('final')
  })

  it('the discounts answer is the r.43 negative — and NO answer anywhere promises a discount or a subscription', () => {
    expect(faq[6].a).toBe('No. Prices are the prices.')
    for (const f of faq) {
      expect(f.a).not.toMatch(/subscription|subscribe|% off|save \$/i)
    }
  })

  it('money law: every dollar figure carries explicit decimals', () => {
    for (const f of faq) {
      for (const m of f.a.matchAll(/\$\d+(\.\d+)?/g)) {
        expect(m[0]).toMatch(/\$\d+\.\d\d$/)
      }
    }
  })
})
