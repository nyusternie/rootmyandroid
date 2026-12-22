// @vitest-environment happy-dom
// src/scripts/rewards.test.ts — boundary tests for the /rewards page:
// ACCOUNT-ENTRY IS /account-ONLY (owner ruling 2026-12-22 + the
// same-day clarification: the display field is a READONLY, pre-populated
// input — typed entry impossible; the code only writes .value, never
// reads it; every flow uses the stored account). Tests cover the
// stored-account summary flow (the EXISTING account wire), the honest
// history states (404-pending / empty / rows with unknown-key
// passthrough), the no-store sign-in line, the no-code fail-closed
// card, and the invite-link copy. Every /v1 call runs through the real
// api.js client against a routed fetch stub.
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const ACCOUNT_SPACED = '1234 5678 9012 3456'

type FetchMock = ReturnType<typeof vi.fn>

const ACCOUNT_DATA = {
  account_number: ACCOUNT,
  referral_code: 'MMJKE7',
  referral_earned: '250000',
}

const PAGE = `
<p id="no-account" hidden>Go to the account page</p>
<input id="rewards-account" readonly disabled>
<p id="rewards-notice" hidden></p>
<p id="rewards-error" hidden></p>
<div id="summary-panel" hidden>
  <code id="referral-code">——</code>
  <span id="referral-earned">0</span>
  <p id="no-code" hidden></p>
  <button id="invite-copy" hidden>Copy invite link</button>
</div>
<div id="history-panel" hidden>
  <div id="history-body"></div>
</div>
`

let win: Window = new Window()

async function freshStart(fetchMock: FetchMock, stored = true): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  vi.stubGlobal('location', win.location)
  win.location.href = 'https://rootmyandroid.com/rewards'
  win.document.body.innerHTML = PAGE
  if (stored) win.localStorage.setItem('rma.guardian.account', ACCOUNT)
  vi.stubGlobal('fetch', fetchMock)
  await import('./rewards')
}

afterEach(() => {
  win.happyDOM.close()
  vi.unstubAllGlobals()
})

function node(id: string): HTMLElement {
  const el = win.document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el as unknown as HTMLElement
}

const settle = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

function ok(body: unknown): Response {
  return new (win.document.defaultView ?? window).Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  }) as unknown as Response
}

function status(body: unknown, code: number): Response {
  return new (win.document.defaultView ?? window).Response(JSON.stringify(body), {
    status: code,
    headers: { 'content-type': 'application/json' },
  }) as unknown as Response
}

describe('rewards page', () => {
  it('renders the summary from the stored account and the honest pending line while the history route is not live', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) return ok(ACCOUNT_DATA)
      // The history route (not live yet on the API lane) — 404.
      return status({ error: 'not_found' }, 404)
    })
    await freshStart(fetchMock)
    await settle()

    // The readonly display is PRE-POPULATED from the store, formatted.
    expect((node('rewards-account') as unknown as HTMLInputElement).value).toBe(ACCOUNT_SPACED)
    expect(node('rewards-account').hasAttribute('readonly')).toBe(true)
    expect(node('rewards-account').hasAttribute('disabled')).toBe(true)
    expect(node('no-account').hidden).toBe(true)

    expect(node('summary-panel').hidden).toBe(false)
    expect(node('referral-code').textContent).toBe('MMJKE7')
    // µGURU string → GURU display (250000 µGURU = 0.25 GURU).
    expect(node('referral-earned').textContent).toBe('0.25')
    expect(node('invite-copy').hidden).toBe(false)

    // The history probe fired at the proposed route and rendered the
    // honest pending line — never an error, never mock rows.
    const urls = fetchMock.mock.calls.map((c) => String(c[0]))
    expect(urls).toContain(`${BASE}/referrals/${ACCOUNT}`)
    await vi.waitFor(() => {
      expect(node('history-panel').hidden).toBe(false)
      expect(node('history-body').textContent).toContain('on its way')
    })
    expect(node('rewards-error').hidden).toBe(true)
  })

  it('renders history rows when the route answers 200 — masked accounts, milestone labels, unknown keys verbatim, pending as —', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) return ok(ACCOUNT_DATA)
      // The API's real r.79 slate (their as-built) + one fake key.
      return ok({
        referrals: [
          {
            masked_account: '•••• 1234',
            bound_at: '2026-12-22T01:23:45Z',
            milestones: [
              { key: 'scan', at: '2026-12-22T02:00:00Z', credited_micro_guru: '500000' },
              { key: 'monthly', at: '2026-12-23T02:00:00Z', credited_micro_guru: '1000000' },
              { key: 'guardian_pro', at: null, credited_micro_guru: null },
              { key: 'rootz_pro', at: null, credited_micro_guru: null },
              { key: 'stellar_launch', at: '2026-12-24T02:00:00Z', credited_micro_guru: null },
            ],
          },
          {
            masked_account: '•••• 9876',
            bound_at: '2026-12-21T01:23:45Z',
            milestones: [],
          },
        ],
      })
    })
    await freshStart(fetchMock)
    await settle()
    await vi.waitFor(() => {
      expect(node('history-body').textContent).toContain('•••• 1234')
    })

    const body = node('history-body')
    expect(body.textContent).toContain('linked 2026-12-22')
    // The real slate maps to labels; credited µGURU renders as GURU.
    expect(body.textContent).toContain('First scan')
    expect(body.textContent).toContain('0.5 GURU')
    expect(body.textContent).toContain('Monthly plan')
    expect(body.textContent).toContain('1 GURU')
    // NOT-reached milestones: the quiet em dash (at=null).
    expect(body.textContent).toContain('Guardian Pro plan — —')
    expect(body.textContent).toContain('Rootz Pro plan — —')
    // REACHED but uncredited (their null semantics: the T+24h scan
    // review window or capped rows) → "credit pending", never a promise.
    expect(body.textContent).toContain('credit pending')
    // Unknown milestone key renders VERBATIM — honest, never guessed
    // (at set + credited null on the fake key → the pending state).
    expect(body.textContent).toContain('stellar_launch')
    // A referral with no milestones yet still renders its row.
    expect(body.textContent).toContain('•••• 9876')
  })

  it('renders the empty-history line on an empty 200', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) return ok(ACCOUNT_DATA)
      return ok({ referrals: [] })
    })
    await freshStart(fetchMock)
    await settle()
    await vi.waitFor(() => {
      expect(node('history-body').textContent).toContain('No referrals yet')
    })
  })

  it('stays fail-closed when the account has no invite code: no-code line, no copy button', async () => {
    const fetchMock = vi.fn(async () => ok({ ...ACCOUNT_DATA, referral_code: null }))
    await freshStart(fetchMock)
    await settle()
    expect(node('summary-panel').hidden).toBe(false)
    expect(node('no-code').hidden).toBe(false)
    expect(node('invite-copy').hidden).toBe(true)
    expect(node('referral-code').textContent).toBe('——')
  })

  it('shows the sign-in line and stays silent with no stored account — ZERO input, ZERO fetch', async () => {
    const fetchMock = vi.fn()
    await freshStart(fetchMock, /* stored */ false)
    await settle()
    expect(node('no-account').hidden).toBe(false)
    expect(node('no-account').textContent).toContain('account page')
    expect((node('rewards-account') as unknown as HTMLInputElement).value).toBe('')
    expect(node('summary-panel').hidden).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('surfaces account-not-found on a 404 wire (stored account deleted server-side)', async () => {
    const fetchMock = vi.fn(async () => status({ error: 'not_found' }, 404))
    await freshStart(fetchMock)
    await settle()
    expect(node('rewards-error').textContent).toContain('Account not found')
    expect(node('summary-panel').hidden).toBe(true)
  })

  it('copies the invite link, reports the event; clipboard failure surfaces the link', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) return ok(ACCOUNT_DATA)
      return ok({ referrals: [] })
    })
    await freshStart(fetchMock)
    await settle()
    window.rmaEvent = vi.fn() as unknown as typeof window.rmaEvent
    const clip = vi.fn(async (_text: string) => {})
    vi.stubGlobal('navigator', { clipboard: { writeText: clip } })
    ;(node('invite-copy') as HTMLButtonElement).click()
    await settle()
    expect(clip).toHaveBeenCalledTimes(1)
    expect(String(clip.mock.calls[0][0])).toBe('https://rootmyandroid.com/r/MMJKE7')
    expect(
      (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.some(
        (c) => c[0] === 'referral_invite_copy',
      ),
    ).toBe(true)
    expect(node('rewards-notice').textContent).toContain('copied')

    // THE TOAST (owner order 2026-12-22): unmissable copy feedback —
    // role=status, the copied text, the open class.
    const toast = win.document.querySelector('p.toast') as HTMLElement | null
    expect(toast).not.toBeNull()
    expect(toast!.getAttribute('role')).toBe('status')
    expect(toast!.textContent).toContain('Invite link copied.')
    await vi.waitFor(() => {
      expect(toast!.classList.contains('toast-open')).toBe(true)
    })

    // Clipboard unavailable → the link surfaces for manual copy + the
    // unavailable toast says so.
    vi.stubGlobal('navigator', {})
    ;(node('invite-copy') as HTMLButtonElement).click()
    await settle()
    expect(node('rewards-notice').textContent).toContain('/r/MMJKE7')
    expect(toast!.textContent).toContain('Clipboard unavailable')
  })

  it('the toast auto-dismisses after its timeout (one show, one open window)', async () => {
    vi.useFakeTimers()
    try {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url === `${BASE}/accounts/${ACCOUNT}`) return ok(ACCOUNT_DATA)
        return ok({ referrals: [] })
      })
      // Real timers must run for the module load, then fake for the
      // toast window: mount with real timers first is complex — simpler,
      // run the whole test under fake timers and flush microtasks.
      await freshStart(fetchMock)
      await Promise.resolve()
      await Promise.resolve()
      const clip = vi.fn(async (_text: string) => {})
      vi.stubGlobal('navigator', { clipboard: { writeText: clip } })
      ;(node('invite-copy') as HTMLButtonElement).click()
      await Promise.resolve()
      await Promise.resolve()
      const toast = win.document.querySelector('p.toast') as HTMLElement | null
      await vi.waitFor(() => {
        expect(toast!.classList.contains('toast-open')).toBe(true)
      })
      vi.advanceTimersByTime(2600)
      expect(toast!.classList.contains('toast-open')).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })
})
