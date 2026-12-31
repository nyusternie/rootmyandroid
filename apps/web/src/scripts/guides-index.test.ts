// @vitest-environment happy-dom
// apps/web/src/scripts/guides-index.test.ts — the /guides searchable
// index (owner ruling 2026-12-22). The matcher is the pure core; the
// DOM wiring is fixture-tested against the PRODUCTION markup shapes
// (the lesson of the /rewards hidden-class incident: the fixture
// mirrors the real page byte-for-byte).
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { matchesCard, initGuidesIndex } from './guides-index'

const PAGE = `
<input id="guide-search" type="search" placeholder="Search guides…" aria-label="Search guides">
<div id="guide-grid">
  <a class="panel block text-inherit" href="/guide/what-is-rooting" data-search="root your android — what you gain, what you risk — the honest primer on android superuser access">
    <h2>Root Your Android — What You Gain, What You Risk</h2>
  </a>
  <a class="panel block text-inherit" href="/guide/check-bootloader-status" data-search="check your bootloader status — locked or unlocked, the fact that decides everything">
    <h2>Check Your Bootloader Status</h2>
  </a>
  <a class="panel block text-inherit" href="/guide/root-motorola-edge-60-fusion" data-search="how to root the motorola edge 60 fusion — the full step-by-step walkthrough">
    <h2>How To Root The Motorola Edge 60 Fusion</h2>
  </a>
</div>
<p id="guide-empty" hidden>No guides match that search.</p>
<span id="guide-count">3 guides</span>
`

describe('guides searchable index', () => {
  beforeEach(() => {
    document.body.innerHTML = PAGE
  })

  it('the matcher: empty needle shows all; case-insensitive substring otherwise', () => {
    expect(matchesCard('how to root the motorola', '')).toBe(true)
    expect(matchesCard('how to root the motorola', 'MOTOROLA')).toBe(true)
    expect(matchesCard('how to root the motorola', 'bootloader')).toBe(false)
  })

  it('typing filters the cards live and shows the honest empty state', () => {
    initGuidesIndex(document)
    const input = document.getElementById('guide-search') as HTMLInputElement
    const cards = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('#guide-grid a')
    )
    const empty = document.getElementById('guide-empty') as HTMLElement

    input.value = 'bootloader'
    input.dispatchEvent(new Event('input'))
    expect(cards[0].hidden).toBe(true)
    expect(cards[1].hidden).toBe(false)
    expect(cards[2].hidden).toBe(true)
    expect(empty.hidden).toBe(true)
    expect(document.getElementById('guide-count')!.textContent).toBe('1 of 3 guides')

    input.value = 'motorola edge'
    input.dispatchEvent(new Event('input'))
    expect(cards[2].hidden).toBe(false)
    expect(cards[0].hidden).toBe(true)

    input.value = 'nothing matches this'
    input.dispatchEvent(new Event('input'))
    expect(cards.every((c) => c.hidden)).toBe(true)
    expect(empty.hidden).toBe(false)

    input.value = ''
    input.dispatchEvent(new Event('input'))
    expect(cards.every((c) => !c.hidden)).toBe(true)
    expect(empty.hidden).toBe(true)
    expect(document.getElementById('guide-count')!.textContent).toBe('3 guides')
  })

  it('without the grid the module is a no-op (defensive)', () => {
    document.body.innerHTML = '<input id="guide-search">'
    expect(() => initGuidesIndex(document)).not.toThrow()
  })
})
