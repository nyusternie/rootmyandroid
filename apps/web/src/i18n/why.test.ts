// The /why Gallery of Solutions — slug parity across all seven locales.
// The dictionaries are typed `typeof en` (compiler-enforced shape), and
// this test pins the one thing types cannot: the 15 slugs stay identical
// and in the same order in every locale, so every localized homepage tile
// links to a page that exists in its own locale (LOCKSTEP).
import { describe, expect, it } from 'vitest'
import en from './en/why'
import zh from './zh/why'
import ru from './ru/why'
import ko from './ko/why'
import es from './es/why'
import ar from './ar/why'
import de from './de/why'

const slugs = en.solutions.map((s) => s.slug)

describe('/why Gallery of Solutions', () => {
  it('carries the fifteen ruled solutions in order', () => {
    expect(slugs).toEqual([
      'ai-harness',
      'de-googled-os',
      'parental-controls',
      'custom-roms',
      'remove-bloatware',
      'maintained-kernels',
      'block-ads-everywhere',
      'app-firewall',
      'complete-backups',
      'deep-customization',
      'tracker-scanner',
      'privacy-lockdown',
      'disk-cleanup',
      'secure-device-sync',
      'root-management',
    ])
  })

  it('every locale carries the same slugs in the same order', () => {
    for (const dict of [zh, ru, ko, es, ar, de]) {
      expect(dict.solutions.map((s) => s.slug)).toEqual(slugs)
    }
  })
})
