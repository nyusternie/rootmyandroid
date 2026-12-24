// @vitest-environment happy-dom
// src/scripts/modal.test.ts — the site-wide attention modal (owner order
// 2026-12-23: anything that MUST capture the user's attention takes a
// full-focus overlay; a11y-dialog 8.1.5 is the engine). Pins: on-demand
// build, the tone classes + <body> data-* label plumbing (per-locale),
// the English fallbacks, the dismiss path (the lib hides), and the
// confirm button (act runs, then hides).
import { existsSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { closeModal, showModal } from './modal'

function root() {
  return document.getElementById('rma-modal')
}

describe('the attention modal (owner order 2026-12-23)', () => {
  afterEach(() => {
    closeModal()
    root()?.remove()
    // modal.ts caches its instance; reset by reloading the module state via a fresh import queue is unnecessary — the instance binds to the removed node, so rebuild on next show.
  })

  it('builds on demand with the a11y wiring + the warn tone by default', () => {
    expect(root()).toBeNull()
    showModal({ body: 'Something needs your attention.' })
    const el = root()
    expect(el).not.toBeNull()
    expect(el!.getAttribute('aria-labelledby')).toBe('rma-modal-title')
    const title = el!.querySelector('h2')
    expect(title!.className).toContain('text-warn')
    expect(title!.textContent).toContain('Hold on')
    expect(el!.querySelector('p')!.textContent).toBe('Something needs your attention.')
    const dismiss = el!.querySelector<HTMLButtonElement>('#rma-modal-dismiss')
    expect(dismiss!.textContent).toBe('Got it')
    // The overlay is the attention layer: fixed, above everything, dimmed.
    expect(el!.className).toContain('z-[100]')
    expect(el!.className).toContain('bg-black/60')
  })

  it('renders the ok tone with the confirmed title', () => {
    showModal({ tone: 'ok', body: 'Payment received — your balance has been credited.' })
    const el = root()!
    expect(el.querySelector('h2')!.className).toContain('text-ok')
    expect(el.querySelector('h2')!.textContent).toContain('Confirmed')
  })

  it('reads per-locale labels + tone titles from the <body> data-* attributes', () => {
    document.body.setAttribute('data-modal-dismiss', 'Entendido')
    document.body.setAttribute('data-modal-warn', 'Un momento')
    document.body.setAttribute('data-modal-ok', 'Confirmado')
    showModal({ body: 'x' })
    const el = root()!
    expect(el.querySelector('h2')!.textContent).toContain('Un momento')
    expect(el.querySelector<HTMLButtonElement>('#rma-modal-dismiss')!.textContent).toBe('Entendido')
    document.body.removeAttribute('data-modal-dismiss')
    document.body.removeAttribute('data-modal-warn')
    document.body.removeAttribute('data-modal-ok')
  })

  it('a custom title overrides the tone title', () => {
    showModal({ body: 'x', title: 'Erase everything?' })
    expect(root()!.querySelector('h2')!.textContent).toContain('Erase everything?')
  })

  it('the confirm button runs the act, then hides the dialog', () => {
    const act = vi.fn()
    showModal({ body: 'Erase the corpse?', confirm: { label: 'Erase', act } })
    const el = root()!
    const confirm = el.querySelector<HTMLButtonElement>('#rma-modal-confirm')
    expect(confirm!.hidden).toBe(false)
    expect(confirm!.textContent).toBe('Erase')
    confirm!.click()
    expect(act).toHaveBeenCalledTimes(1)
    expect(el.getAttribute('aria-hidden')).toBe('true')
  })

  it('no confirm option hides the confirm button', () => {
    showModal({ body: 'x' })
    expect(root()!.querySelector<HTMLButtonElement>('#rma-modal-confirm')!.hidden).toBe(true)
  })

  it('the dismiss button hides the dialog via the lib (data-a11y-dialog-hide)', () => {
    showModal({ body: 'x' })
    const el = root()!
    // a11y-dialog v8 REMOVES aria-hidden on show (attribute absent = open)
    expect(el.hasAttribute('aria-hidden')).toBe(false)
    el.querySelector<HTMLButtonElement>('#rma-modal-dismiss')!.click()
    expect(el.getAttribute('aria-hidden')).toBe('true')
  })

  it('the HIDE CONTRACT lives in global.css — the overlay the lib closes must also LEAVE THE SCREEN (owner-reported live bug 2026-12-24: /pay "Hold on" — Got it clicked, overlay stayed painted; a11y-dialog ships no CSS, so global.css owns the hide)', async () => {
    // happy-dom does not apply global.css, so the contract is pinned on the
    // stylesheet source itself — the exact regression class: a modal that
    // closes state-wise but never visually.
    // cwd-independent: CI runs this suite from apps/web, but a root-level
    // invocation (vitest --root apps/web) keeps cwd at the monorepo root.
    const cssPath = existsSync(`${process.cwd()}/src/styles/global.css`)
      ? `${process.cwd()}/src/styles/global.css`
      : `${process.cwd()}/apps/web/src/styles/global.css`
    const css = readFileSync(cssPath, 'utf8')
    expect(css).toMatch(/#rma-modal\[aria-hidden='true'\]\s*{[^}]*display:\s*none/)
    // THE LAYER LAW (the first fix's own defect): Tailwind v4 cascade layers
    // beat specificity — utilities (where #rma-modal's own `flex` utility
    // lives) defeat ANY components-layer rule. The hide rule must therefore
    // sit OUTSIDE every @layer block (unlayered author styles outrank all
    // layers). Brace-depth scan: at the rule's position the depth MUST be 0.
    const ruleAt = css.indexOf('#rma-modal[aria-hidden')
    expect(ruleAt).toBeGreaterThanOrEqual(0)
    let depth = 0
    for (let i = 0; i < ruleAt; i++) {
      if (css[i] === '{') depth++
      else if (css[i] === '}') depth--
    }
    expect(depth).toBe(0)
  })
})
