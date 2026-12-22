// @vitest-environment happy-dom
// src/scripts/referral.test.ts — boundary tests for the /r/<code> referral
// deep-link landing: the code is read from the ORIGINAL path (the
// _redirects rewrite keeps it client-side) with the ?code= fallback.
// ACCOUNT-ENTRY IS /account-ONLY (owner ruling 2026-12-22): the landing
// takes NO account input — the CTA carries the code to
// /account?invite=<code> and the bind runs there after the sanctioned
// sign-in; this page never calls the API at all.
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const CODE = 'MMJKE7'

type FetchMock = ReturnType<typeof vi.fn>

const PAGE = `
<p>Invite <span data-ref-code></span> sent you.</p>
<a id="bind-cta" href="/account">Link invite to my account</a>
`

let win: Window = new Window()

async function freshStart(fetchMock: FetchMock, url: string): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('location', win.location)
  win.location.href = `https://rootmyandroid.com${url}`
  win.document.body.innerHTML = PAGE
  vi.stubGlobal('fetch', fetchMock)
  await import('./referral')
}

afterEach(() => {
  win.happyDOM.close()
  vi.unstubAllGlobals()
})

function cta(): HTMLAnchorElement {
  return win.document.getElementById('bind-cta') as unknown as HTMLAnchorElement
}

describe('referral landing (account-entry is /account-only — ruling 2026-12-22)', () => {
  it('reads the code from the /r/<code> path: rendered in every spot, riding the CTA to /account', async () => {
    const fetchMock = vi.fn()
    await freshStart(fetchMock, '/r/MMJKE7')
    const spots = [...win.document.querySelectorAll('[data-ref-code]')] as unknown as HTMLElement[]
    expect(spots.every((s) => s.textContent === CODE)).toBe(true)
    expect(cta().href).toBe(`https://rootmyandroid.com/account?invite=${CODE}`)
    // The landing itself never calls the API.
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('the ?code= query fallback works when the path carries nothing', async () => {
    const fetchMock = vi.fn()
    await freshStart(fetchMock, '/landing?code=abc123')
    const spots = [...win.document.querySelectorAll('[data-ref-code]')] as unknown as HTMLElement[]
    expect(spots.every((s) => s.textContent === 'ABC123')).toBe(true)
    expect(cta().href).toBe('https://rootmyandroid.com/account?invite=ABC123')
  })

  it('no code anywhere → the CTA is inert (never a wrong bind)', async () => {
    const fetchMock = vi.fn()
    await freshStart(fetchMock, '/r/')
    expect(cta().className).toContain('pointer-events-none')
    expect(cta().getAttribute('aria-disabled')).toBe('true')
    // The href stays the plain account page — no invite rides it.
    expect(cta().href).toBe('https://rootmyandroid.com/account')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
