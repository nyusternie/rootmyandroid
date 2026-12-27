// @vitest-environment happy-dom
// apps/web/src/scripts/oem-hub.test.ts — the manufacturer-hub view
// beacon (the SEO wave, 2026-12-27): manufacturer_hub_view with the
// oem slug as detail, fired ONCE on load on /manufacturers/<slug>/
// paths, silent elsewhere. The module reads window.location at import
// time — every test re-imports against a FRESH window (the 2026-12-21
// architecture law: a fresh happy-dom Window per test, closed in
// afterEach; the support.test.ts mount pattern).
import { Window } from 'happy-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

let win: Window | undefined

async function loadModule(url: string) {
  win = new Window({ url })
  const g = globalThis as any
  g.window = win
  g.document = win.document
  const rmaEvent = vi.fn()
  ;(win as any).rmaEvent = rmaEvent
  vi.resetModules()
  await import('./oem-hub')
  return rmaEvent
}

describe('oem-hub view beacon', () => {
  afterEach(() => {
    win?.happyDOM?.close()
    win = undefined
  })

  it('fires manufacturer_hub_view with the slug on a hub path', async () => {
    const rmaEvent = await loadModule('https://rootmyandroid.com/manufacturers/samsung/')
    expect(rmaEvent).toHaveBeenCalledTimes(1)
    expect(rmaEvent).toHaveBeenCalledWith('manufacturer_hub_view', { detail: 'samsung' })
  })

  it('the bare (no trailing slash) path parses too; the slug detail carries', async () => {
    const rmaEvent = await loadModule('https://rootmyandroid.com/manufacturers/budget')
    expect(rmaEvent).toHaveBeenCalledWith('manufacturer_hub_view', { detail: 'budget' })
  })

  it('stays silent on non-hub paths', async () => {
    const rmaEvent = await loadModule('https://rootmyandroid.com/kernels')
    expect(rmaEvent).not.toHaveBeenCalled()
  })

  it('never crashes when rmaEvent is absent', async () => {
    win = new Window({ url: 'https://rootmyandroid.com/manufacturers/xiaomi/' })
    const g = globalThis as any
    g.window = win
    g.document = win.document
    vi.resetModules()
    await expect(import('./oem-hub')).resolves.toBeTruthy()
  })
})
