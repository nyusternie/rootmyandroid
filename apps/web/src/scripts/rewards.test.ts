// @vitest-environment happy-dom
// src/scripts/rewards.test.ts — boundary tests for the /rewards page:
// the lookup → summary flow (the EXISTING account wire), the honest
// history states (404-pending / empty / rows with unknown-key
// passthrough), the no-code fail-closed card, and the invite-link copy.
// Every /v1 call runs through the real api.js client against a routed
// fetch stub.
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'

type FetchMock = ReturnType<typeof vi.fn>

const ACCOUNT_DATA = {
  account_number: ACCOUNT,
  referral_code: 'MMJKE7',
  referral_earned: '250000',
}

const PAGE = `
<form id="lookup-form">
  <input id="rewards-account">
  <button id="lookup-btn" type="submit">Look up</button>
</form>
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

async function freshStart(fetchMock: FetchMock): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  vi.stubGlobal('location', win.location)
  win.location.href = 'https://rootmyandroid.com/rewards'
  win.document.body.innerHTML = PAGE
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

function lookup(): void {
  const input = node('rewards-account') as unknown as HTMLInputElement
  input.value = ACCOUNT
  ;(node('lookup-form') as unknown as HTMLFormElement).dispatchEvent(
    new win.Event('submit', { cancelable: true }) as unknown as Event,
  )
}

// happy-dom resolves microtasks; a couple of awaits suffice for the
// fetch stubs to settle.
const settle = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

describe('rewards page', () => {
  it('renders the summary from the account wire and the honest pending line while the history route is not live', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) {
        return new (win.document.defaultView ?? window).Response(JSON.stringify(ACCOUNT_DATA), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      // The history route (not live yet on the API lane) — 404.
      return new (win.document.defaultView ?? window).Response('{"error":"not_found"}', {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })
    })
    await freshStart(fetchMock)
    lookup()
    await settle()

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
      if (url === `${BASE}/accounts/${ACCOUNT}`) {
        return new (win.document.defaultView ?? window).Response(JSON.stringify(ACCOUNT_DATA), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new (
        win.document.defaultView ?? window
      ).Response(
        JSON.stringify({
          referrals: [
            {
              masked_account: '•••• 1234',
              bound_at: '2026-12-22T01:23:45Z',
              milestones: [
                { key: 'first_scan', at: '2026-12-22T02:00:00Z', credited_micro_guru: '525000' },
                { key: 'plan_upgrade', at: null, credited_micro_guru: null },
                { key: 'stellar_launch', at: '2026-12-23T02:00:00Z', credited_micro_guru: '1000000' },
              ],
            },
            {
              masked_account: '•••• 9876',
              bound_at: '2026-12-21T01:23:45Z',
              milestones: [],
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    })
    await freshStart(fetchMock)
    lookup()
    await settle()
    await vi.waitFor(() => {
      expect(node('history-body').textContent).toContain('•••• 1234')
    })

    const body = node('history-body')
    expect(body.textContent).toContain('•••• 1234')
    expect(body.textContent).toContain('linked 2026-12-22')
    // Known key → localized label; the credited µGURU renders as GURU.
    expect(body.textContent).toContain('First scan')
    expect(body.textContent).toContain('0.525 GURU')
    // Unknown milestone key renders VERBATIM — honest, never guessed.
    expect(body.textContent).toContain('stellar_launch')
    // Pending milestone: the quiet em dash, no date, no amount.
    expect(body.textContent).toContain('Plan upgrade — —')
    // A referral with no milestones yet still renders its row.
    expect(body.textContent).toContain('•••• 9876')
  })

  it('renders the empty-history line on an empty 200', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) {
        return new (win.document.defaultView ?? window).Response(JSON.stringify(ACCOUNT_DATA), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new (win.document.defaultView ?? window).Response('{"referrals":[]}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    })
    await freshStart(fetchMock)
    lookup()
    await settle()
    await vi.waitFor(() => {
      expect(node('history-body').textContent).toContain('No referrals yet')
    })
  })

  it('stays fail-closed when the account has no invite code: no-code line, no copy button', async () => {
    const fetchMock = vi.fn(async () =>
      new (win.document.defaultView ?? window).Response(
        JSON.stringify({ ...ACCOUNT_DATA, referral_code: null }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    )
    await freshStart(fetchMock)
    lookup()
    await settle()
    expect(node('summary-panel').hidden).toBe(false)
    expect(node('no-code').hidden).toBe(false)
    expect(node('invite-copy').hidden).toBe(true)
    expect(node('referral-code').textContent).toBe('——')
  })

  it('rejects a malformed number with the honest message and no fetch', async () => {
    const fetchMock = vi.fn()
    await freshStart(fetchMock)
    const input = node('rewards-account') as unknown as HTMLInputElement
    input.value = '12345'
    ;(node('lookup-form') as unknown as HTMLFormElement).dispatchEvent(
      new win.Event('submit', { cancelable: true }) as unknown as Event,
    )
    await settle()
    expect(node('rewards-error').textContent).toContain('16-digit')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('surfaces account-not-found on a 404 wire', async () => {
    const fetchMock = vi.fn(async () =>
      new (win.document.defaultView ?? window).Response('{"error":"not_found"}', {
        status: 404,
        headers: { 'content-type': 'application/json' },
      }),
    )
    await freshStart(fetchMock)
    lookup()
    await settle()
    expect(node('rewards-error').textContent).toContain('Account not found')
    expect(node('summary-panel').hidden).toBe(true)
  })

  it('copies the invite link, reports the event; clipboard failure surfaces the link', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) {
        return new (win.document.defaultView ?? window).Response(JSON.stringify(ACCOUNT_DATA), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new (win.document.defaultView ?? window).Response('{"referrals":[]}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    })
    await freshStart(fetchMock)
    lookup()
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

    // Clipboard unavailable → the link surfaces for manual copy.
    vi.stubGlobal('navigator', {})
    ;(node('invite-copy') as HTMLButtonElement).click()
    await settle()
    expect(node('rewards-notice').textContent).toContain('/r/MMJKE7')
  })
})
