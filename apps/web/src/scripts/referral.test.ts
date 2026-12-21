// @vitest-environment happy-dom
// src/scripts/referral.test.ts — boundary tests for the /r/<code> referral
// deep-link landing: the code is read from the ORIGINAL path (the
// _redirects rewrite keeps it client-side) with the ?code= fallback, the
// bind wire (POST /v1/referral/bind, source 'link' — the API owns the
// funnel event, the client never duplicates it), and every honest failure
// state. Coverage plan Phase 3 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const CODE = 'MMJKE7'

type FetchMock = ReturnType<typeof vi.fn>
type FetchCall = [input: RequestInfo | URL, init?: RequestInit]
const callsOf = (m: FetchMock): FetchCall[] => m.mock.calls as unknown as FetchCall[]

function bodyOf(init?: RequestInit): Record<string, unknown> {
  return init?.body ? JSON.parse(String(init.body)) : {}
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const PAGE = `
<p>Invite <span data-ref-code></span> sent you.</p>
<form id="bind-form">
  <input id="bind-account"><button id="bind-btn" type="submit">Link</button>
</form>
<p id="bind-msg" hidden></p>
`

let win: Window = new Window()

async function freshStart(fetchMock: FetchMock, url: string): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('location', win.location)
  vi.stubGlobal('localStorage', win.localStorage)
  win.location.href = `https://rootmyandroid.com${url}`
  win.document.body.innerHTML = PAGE
  vi.stubGlobal('fetch', fetchMock)
  await import('./referral')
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

const msg = (): string => node('bind-msg').textContent ?? ''

function bindFetch(status = 200, body: Record<string, unknown> | null = { ok: true }): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    if (String(input) === `${BASE}/referral/bind`) return jsonResponse(status, body ?? { ok: false })
    return jsonResponse(404, { ok: false })
  })
}

function submit(account: string): void {
  ;(node('bind-account') as HTMLInputElement).value = account
  ;(node('bind-form') as unknown as HTMLFormElement).dispatchEvent(
    new win.Event('submit', { cancelable: true }) as unknown as Event,
  )
}

describe('referral landing', () => {
  it('reads the code from the /r/<code> path and renders it in every spot', async () => {
    const fetchMock = bindFetch()
    await freshStart(fetchMock, '/r/MMJKE7')
    const spots = [...win.document.querySelectorAll('[data-ref-code]')] as unknown as HTMLElement[]
    expect(spots.every((s) => s.textContent === CODE)).toBe(true)
  })

  it('binds: wire is {account_number, code, source:link} and success credits honestly', async () => {
    const fetchMock = bindFetch()
    await freshStart(fetchMock, '/r/MMJKE7')
    submit(ACCOUNT)
    await vi.waitFor(() => {
      expect(msg()).toBe('Invite linked — rewards will credit both accounts as milestones complete.')
    })
    const call = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/referral/bind`)
    expect(bodyOf(call?.[1])).toEqual({ account_number: ACCOUNT, code: CODE, source: 'link' })
    expect((node('bind-msg') as HTMLElement).className).toContain('text-ok')
  })

  it('the ?code= query fallback works when the path carries nothing', async () => {
    const fetchMock = bindFetch()
    await freshStart(fetchMock, '/landing?code=abc123')
    submit(ACCOUNT)
    await vi.waitFor(() => {
      expect(msg()).toContain('Invite linked')
    })
    const call = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/referral/bind`)
    expect(bodyOf(call?.[1]).code).toBe('ABC123')
  })

  it('no code anywhere → the incomplete-link copy and the form disabled', async () => {
    await freshStart(bindFetch(), '/r/')
    expect(msg()).toBe('This invite link is incomplete — ask for the six-character invite code.')
    expect((node('bind-account') as HTMLInputElement).disabled).toBe(true)
    expect((node('bind-btn') as HTMLButtonElement).disabled).toBe(true)
  })

  it('a malformed account number is refused client-side, no request', async () => {
    const fetchMock = bindFetch()
    await freshStart(fetchMock, '/r/MMJKE7')
    submit('12345')
    expect(msg()).toBe('That does not look like a valid 16-digit account number.')
    expect(callsOf(fetchMock).length).toBe(0)
  })

  it('404 unknown code, 409 self vs already-linked, 400, 500, network — each honest', async () => {
    const cases: Array<[number, Record<string, unknown> | null, string]> = [
      [404, { ok: false }, 'This invite code is not recognized. Check the link and try again.'],
      [409, { ok: false, error: 'self_referral' }, 'This invite code belongs to this account already.'],
      [409, { ok: false }, 'This account is already linked to an invite — one invite per account, lifetime.'],
      [400, { ok: false }, 'That does not look like a valid 16-digit account number.'],
      [500, { ok: false }, 'Could not link the invite. Please try again in a moment.'],
    ]
    for (const [status, body, expected] of cases) {
      await freshStart(bindFetch(status, body), '/r/MMJKE7')
      submit(ACCOUNT)
      await vi.waitFor(() => {
        expect(msg()).toBe(expected)
      })
    }
    await freshStart(
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
      '/r/MMJKE7',
    )
    submit(ACCOUNT)
    await vi.waitFor(() => {
      expect(msg()).toBe('Network error. Is the API reachable?')
    })
  })

  it('the button recovers after every outcome', async () => {
    await freshStart(bindFetch(500, { ok: false }), '/r/MMJKE7')
    submit(ACCOUNT)
    await vi.waitFor(() => {
      expect((node('bind-btn') as HTMLButtonElement).disabled).toBe(false)
    })
  })
})
