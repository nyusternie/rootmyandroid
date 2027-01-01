// @vitest-environment happy-dom
// src/scripts/support.test.ts — boundary tests for the visitor support
// widget: the module is imported FRESH per test (vi.resetModules — it
// builds its DOM at import time and mounts to document.body), every /v1
// call is answered by a fetch stub whose routes assert the wire contract
// (the api.test.js pattern), and the UI is driven with real DOM events
// (happy-dom supplies the document). Coverage plan Phase 2 (admin handoff
// 2026-12-21): support.ts is the single largest uncovered file in the
// repo (1,605 lines, 21% of the whole denominator).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'
import { resumeCodeFrom } from '../lib/support-code.js'

const BASE = 'https://rootmyandroid.com/v1'

// Per-test fresh Window (the 2026-12-21 architecture law — this file
// predates it). The shared-window timer debt is the TAB-1 flake root
// (AGENTS 2026-12-25 PART 4): armed pollers + debounces from earlier
// tests survived the old body-wipe reset and fired into later tests
// under load. close() kills every armed timer at every test boundary.
let win: Window = new Window()

afterEach(() => {
  win.happyDOM.close()
  vi.unstubAllGlobals()
})

type FetchMock = ReturnType<typeof vi.fn>
type FetchCall = [input: RequestInfo | URL, init?: RequestInit]
const callsOf = (m: FetchMock): FetchCall[] => m.mock.calls as unknown as FetchCall[]

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function bodyOf(init?: RequestInit): Record<string, unknown> {
  return init?.body ? JSON.parse(String(init.body)) : {}
}

function header(init: RequestInit | undefined, name: string): string | undefined {
  return new Headers(init?.headers).get(name) ?? undefined
}

async function mount(fetchMock: FetchMock, url = '/', seed?: () => void): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  vi.stubGlobal('sessionStorage', win.sessionStorage)
  vi.stubGlobal('location', win.location)
  vi.stubGlobal('history', win.history)
  // The fresh-Window refactor's timer half (2026-12-31): bind the timer
  // globals to the fresh window so happyDOM.close() cancels every armed
  // timer at the test boundary. Without this, poll chains armed by an
  // earlier test survive on the shared environment setTimeout, fire into
  // the NEXT test and write their saved session into that test's
  // localStorage (the create-never-observed flake — measured live:
  // the guided-install create waits timed out on a pre-seeded session).
  vi.stubGlobal('setTimeout', win.setTimeout.bind(win))
  vi.stubGlobal('clearTimeout', win.clearTimeout.bind(win))
  vi.stubGlobal('setInterval', win.setInterval.bind(win))
  vi.stubGlobal('clearInterval', win.clearInterval.bind(win))
  win.location.href = `https://rootmyandroid.com${url}`
  seed?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./support')
}

async function freshMount(fetchMock: FetchMock): Promise<void> {
  await mount(fetchMock)
}

function q<T extends HTMLElement>(sel: string): T {
  const el = document.querySelector(sel)
  if (!el) throw new Error(`missing ${sel}`)
  return el as T
}

function byClass(cls: string): HTMLElement {
  const el = document.querySelector(`.${cls}`)
  if (!el) throw new Error(`missing .${cls}`)
  return el as HTMLElement
}

function typeInto(input: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function click(sel: string): void {
  ;(document.querySelector(sel) as HTMLElement).click()
}

function openPanel(): void {
  // The rail era: the Hazel tab is the neutral opener (anonymous → her
  // free lane, unchanged; signed-in flows re-pick their agent after).
  click('.support-rail-hazel')
}

// Docked drawer (owner order 2026-12-22): open state = the panel class +
// the body push class — the panel element itself is never display:none.
function drawerOpen(): boolean {
  const panel = byClass('support-panel')
  return panel.classList.contains('support-panel-open') && document.body.classList.contains('support-dock-open')
}

// The conversation id is 32-hex (the API route regex) and the bearer is
// 64-hex — the A0 save code is id ++ token (96 hex, support-code.ts).
const CONV_ID = 'a1b2c3d4'.repeat(4)
const CONV_TOKEN = 'e'.repeat(64)
const ACCOUNT = '1234567890123456'

function pollResponse(messages: unknown[] = [], status = 'open', pending?: unknown): Response {
  return jsonResponse(200, {
    ok: true,
    messages,
    conversation: { status },
    ...(pending ? { pending_guru: pending } : {}),
  })
}

describe('support widget', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('mounts to the page and opens onto the anonymous greeting with the recovery entry', async () => {
    await freshMount(vi.fn(async () => pollResponse()))
    expect(document.querySelector('.support-widget')).not.toBeNull()
    expect(drawerOpen()).toBe(false)

    openPanel()
    expect(drawerOpen()).toBe(true)
    const greeting = byClass('support-msg-system')
    expect(greeting.textContent).toContain('no sign-in, no email needed')
    // Vertically centered intro (owner order 2026-12-22): the greeting
    // rides the support-greeting class (my-auto in the tall drawer).
    expect(greeting.classList.contains('support-greeting')).toBe(true)
    // A0: the greeting carries the "Resume a previous chat" entry.
    expect(greeting.textContent).toContain('Resume a previous chat')
    // The tab row is GONE (owner order 2026-12-28: no tabs within the
    // chat — the rail owns every surface switch).
    expect(document.querySelector('.support-tabs')).toBeNull()
    expect([...document.querySelectorAll('.support-tab')].some((b) => b.textContent === 'Human support')).toBe(false)
    expect((byClass('support-agent-input-row') as HTMLDivElement).hidden).toBe(true)
    expect(byClass('support-sub').textContent).toBe('No sign-in needed')
    // The anonymous free lane IS Hazel's — the header carries her chip.
    expect((byClass('support-head-agent') as HTMLElement).hidden).toBe(false)
    expect(byClass('support-head-agent').textContent).toContain('Hazel')
    expect(byClass('support-head-agent').textContent).toContain('free support')
  })

  it('sends an anonymous first message: creates the conversation, renders the thread, shows the save-code card', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/support/conversations` && init?.method === 'POST') {
        return jsonResponse(200, { ok: true, conversation_id: CONV_ID, token: CONV_TOKEN })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        return pollResponse([
          { id: 1, sender: 'visitor', body: 'How do I root a Pixel 5?', ts: 1_700_000_000 },
        ])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await freshMount(fetchMock)
    openPanel()

    typeInto(q('textarea.support-composer-input'), 'How do I root a Pixel 5?')
    expect((q('button.support-send') as HTMLButtonElement).disabled).toBe(false)
    click('.support-send')

    await vi.waitFor(() => {
      expect(document.querySelector('.support-save-code')).not.toBeNull()
    }, { timeout: 20000 })
    // Wire contract: the creation POST is anonymous realtime.
    const create = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/support/conversations`)
    expect(bodyOf(create?.[1])).toEqual({
      mode: 'realtime',
      body: 'How do I root a Pixel 5?',
      email: undefined,
      account_number: undefined,
    })
    // The poll presents the bearer on the wire.
    const poll = callsOf(fetchMock).find(
      ([u]) => String(u).startsWith(`${BASE}/support/conversations/${CONV_ID}/messages`),
    )
    expect(header(poll?.[1], 'x-support-token')).toBe(CONV_TOKEN)

    // The visitor bubble renders with the exact body; the code card shows
    // the id++token resume code; the persistent code row appears.
    expect(document.querySelector('.support-msg-visitor')!.textContent).toContain('How do I root a Pixel 5?')
    expect(byClass('support-save-code').textContent).toContain('reopen it on any device')
    expect(byClass('support-save-code').textContent).not.toContain(resumeCodeFrom(CONV_ID, CONV_TOKEN)) // the hex wall is gone
    expect((byClass('support-code-row') as HTMLDivElement).hidden).toBe(false)
    // The session persisted.
    expect(JSON.parse(localStorage.getItem('rma-support')!).id).toBe(CONV_ID)
  })

  it('resumes from a pasted save-code through the recovery card (probe-then-store)', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        return pollResponse([
          { id: 2, sender: 'admin', body: 'Team reply from before', ts: 1_700_000_100 },
        ])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await freshMount(fetchMock)
    openPanel()

    // Recovery entry on the greeting opens the card; the resume button
    // stays disabled until a well-formed code is pasted.
    click('.support-msg-system .support-link')
    const recovery = byClass('support-recovery') as HTMLDivElement
    expect(recovery.hidden).toBe(false)
    const resumeBtn = [...recovery.querySelectorAll('button')].find(
      (b) => b.textContent === 'Resume chat',
    ) as HTMLButtonElement
    expect(resumeBtn.disabled).toBe(true)

    typeInto(q('input.support-recovery-input'), 'garbage')
    expect(resumeBtn.disabled).toBe(true)

    typeInto(q('input.support-recovery-input'), resumeCodeFrom(CONV_ID, CONV_TOKEN))
    expect(resumeBtn.disabled).toBe(false)
    resumeBtn.click()

    await vi.waitFor(() => {
      expect(document.querySelector('.support-msg-team')).not.toBeNull()
    }, { timeout: 20000 })
    // The code path PROBES the poll route with the pair before storing.
    const probe = callsOf(fetchMock).find(
      ([u, i]) =>
        String(u) === `${BASE}/support/conversations/${CONV_ID}/messages` &&
        header(i, 'x-support-token') === CONV_TOKEN,
    )
    expect(probe).toBeDefined()
    expect(document.querySelector('.support-msg-team')!.textContent).toContain('Team reply from before')
    expect((byClass('support-recovery') as HTMLDivElement).hidden).toBe(true)
  })

  it('renders resume failures neutrally for 404 and 401 (the codes never reach the visitor)', async () => {
    for (const status of [404, 401]) {
      const fetchMock = vi.fn(async () => jsonResponse(status, { ok: false, error: 'gone' }))
      await freshMount(fetchMock)
      openPanel()
      click('.support-msg-system .support-link')
      typeInto(q('input.support-recovery-input'), resumeCodeFrom(CONV_ID, CONV_TOKEN))
      ;([...byClass('support-recovery').querySelectorAll('button')].find(
        (b) => b.textContent === 'Resume chat',
      ) as HTMLButtonElement).click()

      await vi.waitFor(() => {
        expect((byClass('support-recovery').querySelector('.support-error') as HTMLElement).hidden).toBe(false)
      }, { timeout: 20000 })
      const text = byClass('support-recovery').querySelector('.support-error')!.textContent
      expect(text).toContain('We couldn’t find that chat')
      // Nothing was stored — a failed resume leaves the widget as it was.
      expect(localStorage.getItem('rma-support')).toBeNull()
    }
  })

  it('auto-resumes from a ?supportid= link and spends the param on success', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/support/resume` && init?.method === 'POST') {
        return jsonResponse(200, { ok: true, conversation_id: CONV_ID, token: CONV_TOKEN })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        return pollResponse([{ id: 1, sender: 'visitor', body: 'resumed thread', ts: 1 }])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mount(fetchMock, `/?supportid=${'b'.repeat(64)}`)

    // The panel auto-opens directly on the resumed thread.
    await vi.waitFor(() => {
      expect(drawerOpen()).toBe(true)
    }, { timeout: 20000 })
    await vi.waitFor(() => {
      expect(document.querySelector('.support-msg-visitor')!.textContent).toContain('resumed thread')
    }, { timeout: 20000 })
    // Wire: the link token was exchanged server-side.
    const exchange = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/support/resume`)
    expect(bodyOf(exchange?.[1])).toEqual({ token: 'b'.repeat(64) })
    // Spent param: the URL no longer carries it.
    expect(window.location.search).toBe('')
  })

  it('disables the composer on a closed conversation and names it in the header', async () => {
    const fetchMock = vi.fn(async () =>
      pollResponse([{ id: 1, sender: 'visitor', body: 'hi', ts: 1 }], 'closed'),
    )
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()

    await vi.waitFor(() => {
      expect((q('textarea.support-composer-input') as HTMLTextAreaElement).disabled).toBe(true)
    }, { timeout: 20000 })
    const closedNote = [...document.querySelectorAll('.support-note')].find(
      (n) => n.textContent!.includes('This conversation is closed'),
    ) as HTMLElement
    expect(closedNote.hidden).toBe(false)
    expect(byClass('support-sub').textContent).toContain('closed')
  })

  it('surfaces a 429 send as the calm rate note, 503 as the down note, 401 as the stale note', async () => {
    const cases: Array<[number, string, RegExp]> = [
      [429, 'rate_limited', /Slow down a little/],
      [503, 'support_not_configured', /hello@rootmyandroid\.com/],
      [401, 'gone', /This chat session expired/],
    ]
    for (const [status, wireError, noteText] of cases) {
      const fetchMock = vi.fn(async () => jsonResponse(status, { ok: false, error: wireError }))
      await mount(fetchMock, '/', () => {
        localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
      })
      openPanel()

      typeInto(q('textarea.support-composer-input'), 'hello?')
      click('.support-send')
      await vi.waitFor(() => {
        const note = [...document.querySelectorAll('.support-note')].find((n) =>
          n.textContent!.match(noteText),
        )
        expect(note).toBeDefined()
        expect((note as HTMLElement).hidden).toBe(false)
      }, { timeout: 20000 })
    }
  })
})

// retry: 2 — the webhost-VM flake interim (measured 2026-12-25: this
// describe's create/turn tests fail under box-load spikes — load avg 20
// measured — with a create POST never observed in-window, while passing
// 10x on the workstation; the same interim the composer test already
// carries at test level. The per-test-fresh-Window refactor stays the
// recorded queue item (the real fix).
describe('support widget — Guru tab (signed-in visitors)', { retry: 2 }, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  // Boots a signed-in widget with an existing conversation: account in
  // localStorage + stored session, then import + open the panel.
  async function mountSignedIn(fetchMock: FetchMock): Promise<void> {
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
  }

  // Signed-in but NO stored thread — the fresh-thread TAB-1 flows.
  async function mountAccountOnly(fetchMock: FetchMock): Promise<void> {
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
  }

  it('renders the PERMANENT RAIL — three agent tabs with live avatars (the launcher era is over) — and the header carries the signed-in state', async () => {
    await mountAccountOnly(vi.fn(async () => pollResponse()))
    const tabs = [...document.querySelectorAll('.support-rail-btn')]
    expect(tabs.length).toBe(3)
    expect((tabs[0].querySelector('img') as HTMLImageElement).getAttribute('src')).toBe(
      'https://media.rootmyandroid.com/img/personas/hazel.webp',
    )
    expect((tabs[1].querySelector('img') as HTMLImageElement).getAttribute('src')).toBe(
      'https://media.rootmyandroid.com/img/personas/sage.webp',
    )
    expect((tabs[2].querySelector('img') as HTMLImageElement).getAttribute('src')).toBe(
      'https://media.rootmyandroid.com/img/personas/the-elder.webp',
    )
    expect(tabs.map((t) => t.getAttribute('aria-label'))).toEqual([
      'Chat with Hazel — free support',
      'Chat with Sage — billed per turn in GURU',
      'Chat with The Elder — billed per turn in GURU',
    ])
    openPanel()
    expect(byClass('support-sub').textContent).toBe('Signed in — the Gurus bill your account')
  })

  it('gives unsigned visitors the Gurus tab with a real /account path (no silent no-op)', async () => {
    await freshMount(vi.fn(async () => pollResponse()))
    // Anonymous + a Sage/Elder rail click: opens the honest /account path
    // — GURU turns bill, no bypass, and no pick applies.
    click('.support-rail-sage')
    const signin = byClass('support-agent-signin') as HTMLDivElement
    expect(signin.hidden).toBe(false)
    expect(signin.textContent).toContain('bills your GURU energy')
    const link = signin.querySelector('a') as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('/account')
    // The picker + the TAB-1 input stay hidden for unsigned visitors.
    expect((document.querySelector('.support-guru-state') as HTMLElement).hidden).toBe(true)
    expect((byClass('support-agent-input-row') as HTMLDivElement).hidden).toBe(true)
  })

  it('fresh TAB-1 turn: the typed question creates the thread and the turn fires directly; a 402 says where the message went', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/support/conversations` && init?.method === 'POST') {
        return jsonResponse(200, { ok: true, conversation_id: CONV_ID, token: CONV_TOKEN })
      }
      if (url.endsWith(`/conversations/${CONV_ID}/guru`) && init?.method === 'POST') {
        // Insufficient balance — the honest numbers, verbatim.
        return jsonResponse(402, {
          ok: false, error: 'insufficient_guru_balance', requiredUsd: '0.005', balanceUsd: '0.00',
        })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        return pollResponse([{ id: 1, sender: 'visitor', body: 'Unlock my bootloader?', ts: 1 }])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountAccountOnly(fetchMock)
    openPanel()

    // No thread yet: the default note is SILENT (de-clutter order) — the
    // placeholder carries the pick hint; Send stays disabled until a Guru
    // is picked AND a question is typed.
    expect((q('button.support-agent-send') as HTMLButtonElement).disabled).toBe(true)
    expect((q('textarea.support-agent-input') as HTMLTextAreaElement).placeholder).toContain('Pick a Guru')
    ;(q('.support-rail-sage') as HTMLElement).click()
    // The picked state rides the button, not a sentence: "Ask Sage".
    expect((q('button.support-agent-send') as HTMLButtonElement).textContent).toBe('Ask Sage')
    expect((q('button.support-agent-send') as HTMLButtonElement).disabled).toBe(true) // no text yet
    typeInto(q('textarea.support-agent-input'), 'Unlock my bootloader?')
    expect((q('button.support-agent-send') as HTMLButtonElement).disabled).toBe(false)
    click('button.support-agent-send')
    // Wire: the create carried the typed question as its first message
    // and the stored account (owner order 2027-01-01: the pending-order
    // row + checkout choice need the account on the conversation).
    await vi.waitFor(() => {
      const create = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/support/conversations`)
      expect(create).toBeDefined()
      expect(bodyOf(create?.[1])).toEqual({
        mode: 'realtime',
        body: 'Unlock my bootloader?',
        email: undefined,
        account_number: ACCOUNT,
        agent_lane: true, // the Gurus' picker lane opts out of auto-Hazel
      })
    }, { timeout: 20000 })
    // The A0 save-code card rode the creation; the question renders in the
    // shared thread; the input was consumed.
    await vi.waitFor(() => {
      expect(document.querySelector('.support-save-code')).not.toBeNull()
    }, { timeout: 20000 })
    expect(document.querySelector('.support-msg-visitor')!.textContent).toContain('Unlock my bootloader?')
    expect((q('textarea.support-agent-input') as HTMLTextAreaElement).value).toBe('')

    // No confirmation gate (owner ruling 2026-12-22): the turn POST fired
    // right after the create — and its 402 shows the balance story with
    // the numbers verbatim, plus where the question went.
    await vi.waitFor(() => {
      const guruPost = callsOf(fetchMock).find(
        ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
      )
      expect(guruPost).toBeDefined()
      expect(bodyOf(guruPost?.[1])).toEqual({ guru: 'sage', account_number: ACCOUNT })
    }, { timeout: 20000 })
    await vi.waitFor(() => {
      expect(byClass('support-agent-card').textContent).toContain('Insufficient GURU energy')
    }, { timeout: 20000 })
    expect(byClass('support-agent-card').textContent).toContain('estimated at 0.005 USD')
    expect(byClass('support-agent-card').textContent).toContain('your energy is 0.00 USD')
    const note = [...document.querySelectorAll('.support-note')].find((n) =>
      n.textContent!.includes('was saved to this chat'),
    ) as HTMLElement
    expect(note).toBeDefined()
    expect(note.hidden).toBe(false)
  })

  it('posts the typed TAB-1 question with the turn — message first, then the guru POST, no gate', async () => {
    let phase = 0
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith(`/conversations/${CONV_ID}/guru/quote`)) {
        return jsonResponse(200, {
          ok: true, mode: 'assisted', quoteUsd: '0.005', balanceUsd: '5.00', sufficient: true,
        })
      }
      if (url.endsWith(`/conversations/${CONV_ID}/messages`) && init?.method === 'POST') {
        phase = 1
        return jsonResponse(200, {
          ok: true,
          message: { id: 9, sender: 'visitor', body: 'Why is my bootloader locked?', ts: 2 },
        })
      }
      if (url.endsWith(`/conversations/${CONV_ID}/guru`) && init?.method === 'POST') {
        return jsonResponse(200, { ok: true })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        return phase === 0
          ? pollResponse()
          : pollResponse([
              { id: 9, sender: 'visitor', body: 'Why is my bootloader locked?', ts: 2 },
              {
                id: 3, sender: 'visitor', author: 'sage',
                guru: { name: 'Sage', status: 'complete', chargeUsd: '0.005', cachedShare: 0 },
                body: 'Unlock it in Settings.', ts: 5,
              },
            ])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountSignedIn(fetchMock)
    openPanel()

    // The input froze while the turn is in flight — the held question is
    // the one being asked (§2.2).
    ;(q('.support-rail-sage') as HTMLElement).click()
    typeInto(q('textarea.support-agent-input'), 'Why is my bootloader locked?')
    click('button.support-agent-send')
    await vi.waitFor(() => {
      expect(callsOf(fetchMock).find(
        ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
      )).toBeDefined()
    }, { timeout: 20000 })
    // Wire: the visitor message POST precedes the turn POST, and carries
    // the typed question verbatim.
    const msgPost = callsOf(fetchMock).find(
      ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/messages`) && i?.method === 'POST',
    )!
    const guruPost = callsOf(fetchMock).find(
      ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
    )!
    expect(bodyOf(msgPost[1])).toEqual({ body: 'Why is my bootloader locked?', agent_lane: true })
    expect(bodyOf(guruPost[1])).toEqual({ guru: 'sage', account_number: ACCOUNT })
    expect(callsOf(fetchMock).indexOf(msgPost)).toBeLessThan(callsOf(fetchMock).indexOf(guruPost))
    // The held question is consumed after the turn.
    expect((q('textarea.support-agent-input') as HTMLTextAreaElement).value).toBe('')
  })

  it('surfaces the /guru top-up CTA when the quote wire reports an empty balance', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/guru/quote')) {
        return jsonResponse(200, {
          ok: true, mode: 'assisted', quoteUsd: '0.005', balanceUsd: '0.00', sufficient: false,
        })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) return pollResponse()
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountSignedIn(fetchMock)
    openPanel()
    await vi.waitFor(() => {
      expect(byClass('support-guru-text').textContent).toContain('top up on /guru')
    }, { timeout: 20000 })
    // The balance rides the header (owner order 2026-12-22) — the user
    // self-monitors.
    expect(byClass('support-guru-balance').textContent).toContain('0.00')
    expect((byClass('support-guru-balance') as HTMLAnchorElement).getAttribute('href')).toBe('/guru')
    const topUp = [...document.querySelectorAll('.support-agent-card a')].find(
      (a) => a.textContent === 'Top up your GURU energy →',
    ) as HTMLAnchorElement
    expect(topUp.hidden).toBe(false)
    expect(topUp.getAttribute('href')).toBe('/guru')
  })

  it('exposes window.rmaOpenGurus: opens the drawer straight onto the Resident Gurus tab (the /scan CTA lane)', async () => {
    await mountSignedIn(vi.fn(async () => pollResponse()))
    expect(typeof window.rmaOpenGurus).toBe('function')
    expect(drawerOpen()).toBe(false)
    window.rmaOpenGurus!()
    await vi.waitFor(() => {
      expect(drawerOpen()).toBe(true)
    }, { timeout: 20000 })
    // Lands on the agent lane DIRECTLY ON SAGE (the rail-era CTA: the tab
    // IS the pick) — the automated solution lane.
    expect(byClass('support-agent-card').hidden).toBe(false)
    expect((q('textarea.support-agent-input') as HTMLTextAreaElement).hidden).toBe(false)
    expect((q('.support-rail-sage') as HTMLElement).classList.contains('support-rail-btn-active')).toBe(true)
    expect((q('button.support-agent-send') as HTMLButtonElement).textContent).toBe('Ask Sage')
    // The ACTIVE AGENT rides the header (owner order 2026-12-28).
    expect((byClass('support-head-agent') as HTMLElement).hidden).toBe(false)
    expect(byClass('support-head-agent').textContent).toContain('Sage')
    expect(byClass('support-head-agent').textContent).toContain('GURU energy')
  })

  it('renders the PERMANENT RAIL for signed-in visitors — no tab row, no in-chat picker (owner order 2026-12-28)', async () => {
    await mountSignedIn(vi.fn(async () => pollResponse()))
    // No tab row, no picker cards — the rail owns agent selection.
    expect(document.querySelector('.support-tabs')).toBeNull()
    expect(document.querySelector('.support-agent-pick-row')).toBeNull()
    expect(byClass('support-title').textContent).toBe('24x7 Concierge') // static brand line (owner order 2026-12-22)
    expect((byClass('support-agent-card') as HTMLDivElement).hidden).toBe(false)
    // The rail: Hazel (free) + Sage + The Elder, all live avatars.
    const tabs = [...document.querySelectorAll('.support-rail-btn')]
    expect(tabs.length).toBe(3)
    expect((byClass('support-rail') as HTMLElement).parentElement).toBe(byClass('support-widget'))
    expect(tabs.every((t) => (t.querySelector('img') as HTMLImageElement) !== null)).toBe(true)
  })

  it('runs a GURU-billed Sage turn — NO confirmation gate: send fires it; the receipt carries the cost', async () => {
    let phase = 0
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith(`/conversations/${CONV_ID}/guru/quote`)) {
        // The silent balance probe (tab entry + post-turn refresh).
        return jsonResponse(200, {
          ok: true, mode: 'assisted', quoteUsd: '0.005', balanceUsd: '5.00', sufficient: true,
        })
      }
      if (url.endsWith(`/conversations/${CONV_ID}/guru`) && init?.method === 'POST') {
        phase = 1
        return jsonResponse(200, { ok: true })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        // phase 1 (after the POST): the completed turn + its receipt AND
        // the pending row — one deterministic poll payload, no 4 s timer
        // dependency (the scheduled poll stays beyond waitFor's window).
        return phase === 0
          ? pollResponse()
          : pollResponse(
              [
                {
                  id: 3, sender: 'visitor', author: 'sage',
                  guru: { name: 'Sage', status: 'complete', chargeUsd: '0.005', cachedShare: 1 },
                  body: 'Reboot to bootloader, then flash.', ts: 5,
                },
              ],
              'open',
              { guru: 'sage', name: 'Sage', submitted_ts: 1 },
            )
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountSignedIn(fetchMock)
    openPanel()

    // Owner ruling 2026-12-22: the balance rides the header (the silent
    // probe answered at tab entry) — the user self-monitors.
    await vi.waitFor(() => {
      expect(byClass('support-guru-balance').textContent).toContain('5.00')
    }, { timeout: 20000 })

    // Pick Sage, ask, send → the turn FIRES — no quote card, no confirm
    // button, nothing between the question and the thinking row.
    ;(q('.support-rail-sage') as HTMLElement).click()
    typeInto(q('textarea.support-agent-input'), 'How do I unlock the bootloader?')
    click('button.support-agent-send')
    await vi.waitFor(() => {
      expect(document.querySelector('.support-thinking')!.textContent).toContain('Sage is thinking')
    }, { timeout: 20000 })
    const guruCall = callsOf(fetchMock).find(
      ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
    )
    expect(guruCall).toBeDefined()
    expect(bodyOf(guruCall?.[1])).toEqual({ guru: 'sage', account_number: ACCOUNT })
    // The typed question posted as a visitor message right before the turn.
    const msgPost = callsOf(fetchMock).find(
      ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/messages`) && i?.method === 'POST',
    )
    expect(msgPost).toBeDefined()
    expect(bodyOf(msgPost?.[1])).toEqual({ body: 'How do I unlock the bootloader?', agent_lane: true })
    expect(callsOf(fetchMock).indexOf(msgPost!)).toBeLessThan(callsOf(fetchMock).indexOf(guruCall!))

    // Complete: the receipt renders the charge string verbatim, and the
    // first-Sage-turn transparency note rode the thread.
    await vi.waitFor(() => {
      expect(document.querySelector('.support-receipt')).not.toBeNull()
    }, { timeout: 20000 })
    expect(document.querySelector('.support-receipt')!.textContent).toBe('Charged 0.005 USD from GURU energy')
    expect(document.body.textContent).toContain('Sage is a Resident Guru')
  })

  it('§3.1 never-fail timer: the pending row shows a VISIBLE per-second count that advances while the turn runs', async () => {
    // The poll carries a turn already 10s in — the thinking row must SHOW
    // the wait (owner order 2026-12-28: "show them how long they're
    // already waiting"), ticking up each second — never a static label.
    const submitted = Math.floor(Date.now() / 1000) - 10
    await mountSignedIn(vi.fn(async () => pollResponse([], 'open', { guru: 'sage', name: 'Sage', submitted_ts: submitted })))
    openPanel()
    await vi.waitFor(() => {
      const text = document.querySelector('.support-thinking')?.textContent ?? ''
      expect(text).toContain('Sage is thinking… ')
      expect(text).toMatch(/\d+s/)
    }, { timeout: 5000 })
    const first = Number((document.querySelector('.support-thinking')!.textContent!.match(/(\d+)s/) ?? ['0', '0'])[1])
    // The 1s interval advances the count while the turn runs.
    await vi.waitFor(() => {
      const text = document.querySelector('.support-thinking')?.textContent ?? ''
      const now = Number((text.match(/(\d+)s/) ?? ['0', '0'])[1])
      expect(now).toBeGreaterThan(first)
    }, { timeout: 5000 })
    // Hygiene (the timer-outlives-DOM law): kill through startNewChat so
    // the row AND its 1s ticker die with the window — never a bare-interval
    // zombie (the support.test flake class).
    const newChat = [...document.querySelectorAll('button.support-link')].find(
      (b) => b.textContent === 'Start a new chat',
    ) as HTMLButtonElement
    newChat.click()
    expect(document.querySelector('.support-thinking')).toBeNull()
  })

  it('STREAMING (api 2026-12-29): pending_guru.partial renders as the live answer — thinking-only while null, in-place growth, terminal row replaces it', async () => {
    // The wire (api handoff 2026-12-29): while a turn is pending the poll
    // carries partial — null until the first content chunk, then the
    // growing answer. The poll cadence tightens to 1s while pending, so
    // the phases advance on real 1s timers — each stage waits within the
    // 5s network-guard window.
    // STAGE-GATED, never call-count-gated: under full-suite contention the
    // 1s poll chain can fire several polls inside one waitFor DOM sample
    // — a call-count mock would coalesce the whole lifecycle (partial →
    // growth → terminal) before the test ever sampled the intermediate
    // states (the streaming test's own full-file red, 2026-12-30). The
    // payload FREEZES at each stage until the test observed that phase,
    // so every DOM state is deterministic at any load.
    const submitted = Math.floor(Date.now() / 1000) - 10
    let stage = 0
    const terminal = [
      {
        id: 3, sender: 'sage', author: 'sage',
        guru: { name: 'Sage', status: 'complete', chargeUsd: '0.005', cachedShare: 0 },
        body: 'Hello streamed… Here is the rest of the answer.', ts: 5,
      },
    ]
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.startsWith(`${BASE}/support/conversations/`) && url.includes('/messages')) {
        if (stage === 0) {
          return pollResponse([], 'open', { guru: 'sage', name: 'Sage', submitted_ts: submitted, partial: null })
        }
        if (stage === 1) {
          return pollResponse([], 'open', { guru: 'sage', name: 'Sage', submitted_ts: submitted, partial: 'Hello streamed…' })
        }
        if (stage === 2) {
          return pollResponse([], 'open', { guru: 'sage', name: 'Sage', submitted_ts: submitted, partial: 'Hello streamed… Here is the rest of the answer.' })
        }
        return pollResponse(terminal, 'open')
      }
      return pollResponse()
    })
    await mountSignedIn(fetchMock)
    openPanel()

    // Phase 1 — partial null: the thinking indicator ONLY (no body).
    // Stage 0 freezes here — no atomic race with the +1s poll.
    await vi.waitFor(() => {
      expect(document.querySelector('.support-thinking')!.textContent).toContain('Sage is thinking')
      expect(document.querySelector('.support-msg-sage .support-msg-body')).toBeNull()
    }, { timeout: 5000 })
    stage = 1

    // Phase 2 — first content: the growing answer renders in Sage's own
    // bubble styling, and the §3.1 timer line stays visible below it.
    await vi.waitFor(() => {
      expect(document.querySelector('.support-msg-sage .support-msg-body')?.textContent).toBe('Hello streamed…')
    }, { timeout: 5000 })
    expect(document.querySelector('.support-thinking')).not.toBeNull()
    const bodyEl = document.querySelector('.support-msg-sage .support-msg-body') as HTMLElement
    stage = 2

    // Phase 3 — growth: the SAME node updates in place (never a
    // remove/recreate per poll — that would flicker mid-stream).
    await vi.waitFor(() => {
      expect(bodyEl.textContent).toContain('Here is the rest of the answer.')
    }, { timeout: 5000 })
    expect(document.querySelector('.support-msg-sage .support-msg-body')).toBe(bodyEl)
    stage = 3

    // Phase 4 — terminal: the pending row clears and the final thread row
    // (receipt + all) replaces the streamed partial.
    await vi.waitFor(() => {
      expect(document.querySelector('.support-thinking')).toBeNull()
      expect(document.querySelector('.support-msg-sage .support-msg-body')?.textContent).toContain('Here is the rest of the answer.')
    }, { timeout: 5000 })
    expect(document.querySelector('.support-msg-sage .support-msg-body')).not.toBe(bodyEl)
    expect(bodyEl.isConnected).toBe(false)

    // Hygiene (the timer-outlives-DOM law): kill through startNewChat so
    // the 1s pending-poll chain + the ticker die with the window.
    const newChat = [...document.querySelectorAll('button.support-link')].find(
      (b) => b.textContent === 'Start a new chat',
    ) as HTMLButtonElement
    newChat.click()
    expect(document.querySelector('.support-thinking')).toBeNull()
  })

  it('renders a failed Sage turn with the apology and the free retry (no new visitor message)', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        return pollResponse([
          {
            id: 2, sender: 'visitor', author: 'sage',
            guru: { name: 'Sage', status: 'failed', chargeUsd: null, cachedShare: 0 },
            body: '…', ts: 4,
          },
        ])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountSignedIn(fetchMock)
    openPanel()
    await vi.waitFor(() => {
      expect(document.querySelector('.support-msg-failed-note')).not.toBeNull()
    }, { timeout: 20000 })
    expect(document.querySelector('.support-msg-failed-note')!.textContent).toContain('Sage could not answer that turn.')
    // The retry re-POSTs the guru route — no new visitor message.
    ;(document.querySelector('.support-retry-row button') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      const guruPost = callsOf(fetchMock).find(
        ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
      )
      expect(guruPost).toBeDefined()
    }, { timeout: 20000 })
    const guruPost = callsOf(fetchMock).find(
      ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
    )!
    expect(bodyOf(guruPost[1])).toEqual({ guru: 'sage', account_number: ACCOUNT })
  })

  it('degrades the Guru UI on a 404 turn (pre-BE-1 backends) with NO fallback surface (owner ruling 2026-12-23)', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith(`/conversations/${CONV_ID}/guru`) && init?.method === 'POST') {
        return jsonResponse(404, { ok: false, error: 'not_found' })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) return pollResponse()
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountSignedIn(fetchMock)
    openPanel()
    // Sending hits the 404 turn POST → capability lost.
    ;(q('.support-rail-sage') as HTMLElement).click()
    typeInto(q('textarea.support-agent-input'), 'hello?')
    click('button.support-agent-send')
    await vi.waitFor(() => {
      expect(byClass('support-guru-text').textContent).toContain('unavailable right now')
    }, { timeout: 20000 })
    expect((q('.support-rail-sage') as HTMLButtonElement).disabled).toBe(true)
    // Owner ruling 2026-12-23: no Human support tab, no fallback to
    // humans anywhere — humans monitor silently. A signed-in visitor on a
    // degraded Guru lane sees the unavailable note and NO composer.
    expect([...document.querySelectorAll('.support-tab')].some((b) => b.textContent === 'Human support')).toBe(false)
    expect(byClass('support-agent-card').textContent).toContain('The Resident Gurus are unavailable right now.')
    // The composer CONTAINER is what hides (the shared class means the
    // textarea alone never carries the flag) — assert the container.
    expect(((q('textarea.support-composer-input') as HTMLElement).closest('div.support-composer') as HTMLElement)!.hidden).toBe(true)
    expect(byClass('support-title').textContent).toBe('24x7 Concierge') // static brand line (owner order 2026-12-22) — tabs carry the surface
  })

  it('collapses the picker to Sage-only in AUTOMATED mode (plan-covered, no GURU burn)', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/guru/quote')) {
        return jsonResponse(200, { ok: true, mode: 'automated', quoteUsd: '0', balanceUsd: '0', sufficient: true })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) return pollResponse()
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountSignedIn(fetchMock)
    openPanel()
    await vi.waitFor(() => {
      expect(byClass('support-guru-text').textContent).toContain('no GURU energy is charged')
    }, { timeout: 20000 })
    // The Elder button STAYS VISIBLE in automated mode (owner order
    // 2026-12-29, superseding the r.85 collapse — the rail shows all
    // three agents at every width); Sage runs the turn — pick, then ask,
    // and the turn fires with no gate.
    expect((q('.support-rail-elder') as HTMLElement).hidden).toBe(false)
    ;(q('.support-rail-sage') as HTMLElement).click()
    typeInto(q('textarea.support-agent-input'), 'Run my morning audit')
    click('button.support-agent-send')
    await vi.waitFor(() => {
      const guruPost = callsOf(fetchMock).find(
        ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
      )
      expect(guruPost).toBeDefined()
    }, { timeout: 20000 })
    // The plan-covered note stays (owner-ruled r.85 display).
    expect(byClass('support-guru-text').textContent).toContain('no GURU energy is charged')
  })

  it('renders the Hazel card (free) beside the Gurus and a Hazel pick fires the free turn — no quote, no GURU', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith(`/conversations/${CONV_ID}/guru`) && init?.method === 'POST') {
        return jsonResponse(202, { ok: true, agent: 'hazel', mode: 'free', status: 'pending', pending_guru: { guru: 'hazel', name: 'Hazel', submitted_ts: 1 } })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) return pollResponse()
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mountSignedIn(fetchMock)
    openPanel() // the Hazel tab — her lane is the free one
    expect((q('button.support-agent-send') as HTMLButtonElement).textContent).toBe('Ask Hazel')
    typeInto(q('textarea.support-agent-input'), 'what plans do you offer?')
    click('button.support-agent-send')
    await vi.waitFor(() => {
      const guruPost = callsOf(fetchMock).find(
        ([u, i]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`) && i?.method === 'POST',
      )
      expect(guruPost).toBeDefined()
      expect(bodyOf(guruPost?.[1])).toEqual({ guru: 'hazel', account_number: ACCOUNT })
    }, { timeout: 20000 })
  })
})

describe('support widget — email nudge + verify code', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('nudges for an email after a quiet minute, mints the code, and confirms it', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith(`/conversations/${CONV_ID}/email`) && init?.method === 'POST') {
        return jsonResponse(200, { ok: true, email: 'visitor@example.com' })
      }
      if (url.endsWith(`/conversations/${CONV_ID}/email/verify`)) {
        return jsonResponse(200, { ok: true, email: 'visitor@example.com' })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        // A visitor message sent over an hour ago and no team reply — the
        // nudge condition (NUDGE_AFTER_MS = 60 s).
        return pollResponse([
          { id: 1, sender: 'visitor', body: 'anyone there?', ts: Math.floor(Date.now() / 1000) - 3600 },
        ])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()

    await vi.waitFor(() => {
      expect((byClass('support-nudge') as HTMLDivElement).hidden).toBe(false)
    }, { timeout: 20000 })

    // Invalid email is refused client-side.
    typeInto(q('input.support-nudge-input'), 'not-an-email')
    ;([...byClass('support-nudge').querySelectorAll('button')].find((b) => b.textContent === 'Save') as HTMLElement).click()
    expect(byClass('support-nudge').querySelector('.support-error')!.textContent).toContain('Enter a valid email address')

    // Valid email mints the code — the verify card takes over.
    typeInto(q('input.support-nudge-input'), 'visitor@example.com')
    ;([...byClass('support-nudge').querySelectorAll('button')].find((b) => b.textContent === 'Save') as HTMLElement).click()
    const verifyCard = document.querySelectorAll('.support-nudge')[1] as HTMLDivElement
    await vi.waitFor(() => {
      expect(verifyCard.hidden).toBe(false)
    }, { timeout: 20000 })
    expect(verifyCard.textContent).toContain('visitor@example.com')
    const verifyInput = verifyCard.querySelector('input') as HTMLInputElement
    const verifyBtn = [...verifyCard.querySelectorAll('button')].find((b) => b.textContent === 'Confirm') as HTMLButtonElement
    expect(verifyBtn.disabled).toBe(true)

    // A separated code unlocks Confirm; the wire carries it compacted.
    const code = 'a1b2c3d4'.repeat(4) // the mailed one-time code is 32-hex
    typeInto(verifyInput, `${code.slice(0, 16)}-${code.slice(16)}`)
    expect(verifyBtn.disabled).toBe(false)
    verifyBtn.click()
    await vi.waitFor(() => {
      const verifyCall = callsOf(fetchMock).find(([u]) => String(u).endsWith(`/conversations/${CONV_ID}/email/verify`))
      expect(verifyCall).toBeDefined()
      expect(bodyOf(verifyCall?.[1])).toEqual({ code })
    }, { timeout: 20000 })
    // Confirmed + retired: the nudge never comes back.
    await vi.waitFor(() => {
      expect(document.body.textContent).toContain('confirmed')
    }, { timeout: 20000 })
  })

  it('never nags while a Guru answer is the newest message (2026-12-22 amendment)', async () => {
    const now = Math.floor(Date.now() / 1000)
    const fetchMock = vi.fn(async () =>
      pollResponse([
        { id: 1, sender: 'visitor', body: 'is my phone the problem?', ts: now - 3600 },
        {
          id: 2, sender: 'visitor', author: 'sage',
          guru: { name: 'Sage', status: 'complete', chargeUsd: '0.001', cachedShare: 0 },
          body: 'Probably not the phone alone.', ts: now - 3500,
        },
      ]),
    )
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()

    await vi.waitFor(() => {
      expect(document.querySelector('.support-receipt')).not.toBeNull()
    }, { timeout: 20000 })
    // The 60-second window is long past — but the NEWEST message is Sage's
    // answer, so the "team looks away right now" nudge stays hidden.
    expect((byClass('support-nudge') as HTMLDivElement).hidden).toBe(true)
  })
})

describe('support widget — conversation switcher (owner ruling 2026-12-22: multiple conversations for every Guru-access visitor, an easy switch)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const OTHER_ID = 'b2c3d4e5'.repeat(4)
  const OTHER_TOKEN = 'f'.repeat(64)

  // Signed-in mount with the active session AND a seeded registry.
  async function mountThreaded(fetchMock: FetchMock, threads: unknown[]): Promise<void> {
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
      localStorage.setItem('rma-support-threads', JSON.stringify(threads))
    })
  }

  it('seeds the registry from the pre-existing single session (the one-time migration)', async () => {
    const fetchMock = vi.fn(async () => pollResponse())
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
      // No rma-support-threads yet — the old single-session browser.
    })
    openPanel()
    const registry = JSON.parse(localStorage.getItem('rma-support-threads') ?? '[]')
    expect(registry).toEqual([
      { id: CONV_ID, token: CONV_TOKEN, title: 'Previous conversation', lastTs: expect.any(Number) },
    ])
    // The bar (Resident Gurus tab, signed-in default) carries the migrated
    // thread's title and the count.
    expect(byClass('support-thread-label').textContent).toBe('Previous conversation')
    expect(byClass('support-thread-count').textContent).toBe('1')
  })

  it('switches the active thread to a registry row and polls that conversation with its bearer', async () => {
    const fetchMock = vi.fn(async () => pollResponse())
    await mountThreaded(fetchMock, [
      { id: OTHER_ID, token: OTHER_TOKEN, title: 'Pixel 5 walkthrough', lastTs: 100 },
      { id: CONV_ID, token: CONV_TOKEN, title: 'F-Droid scan question', lastTs: 50 },
    ])
    openPanel()
    expect(byClass('support-thread-bar').hidden).toBe(false)
    expect(byClass('support-thread-label').textContent).toBe('F-Droid scan question')
    // Open the list: both registry rows render, newest first.
    click('.support-thread-btn')
    const rows = document.querySelectorAll('.support-thread-row')
    expect(rows.length).toBe(2)
    expect(rows[0].textContent).toContain('Pixel 5 walkthrough')
    ;(rows[0] as HTMLElement).click()
    // The switch polls the other conversation's route with ITS bearer.
    await vi.waitFor(() => {
      const pollCall = callsOf(fetchMock).find(([u]) =>
        String(u).endsWith(`/conversations/${OTHER_ID}/messages`),
      )
      expect(pollCall).toBeDefined()
      expect(header(pollCall?.[1], 'x-support-token')).toBe(OTHER_TOKEN)
    }, { timeout: 20000 })
    // The label follows the switch; the list closed behind it.
    expect(byClass('support-thread-label').textContent).toBe('Pixel 5 walkthrough')
    expect(byClass('support-thread-list').hidden).toBe(true)
  })

  it('starts a new conversation from the list without losing the registry', async () => {
    const fetchMock = vi.fn(async () => pollResponse())
    await mountThreaded(fetchMock, [
      { id: OTHER_ID, token: OTHER_TOKEN, title: 'Pixel 5 walkthrough', lastTs: 100 },
      { id: CONV_ID, token: CONV_TOKEN, title: 'F-Droid scan question', lastTs: 50 },
    ])
    openPanel()
    click('.support-thread-btn')
    ;(document.querySelector('.support-thread-new') as HTMLElement).click()
    // Greeting back, no active session — the registry is untouched and the
    // count survives on the bar.
    expect(document.querySelector('.support-greeting')).not.toBeNull()
    expect(JSON.parse(localStorage.getItem('rma-support-threads') ?? '[]')).toHaveLength(2)
    expect(byClass('support-thread-label').textContent).toBe('Conversations')
    expect(byClass('support-thread-count').textContent).toBe('2')
  })

  it('KEEPS the sticky pick across a new conversation and every thread switch (owner bug report 2026-12-23 — the rail era restatement)', async () => {
    const fetchMock = vi.fn(async () => pollResponse())
    await mountThreaded(fetchMock, [
      { id: OTHER_ID, token: OTHER_TOKEN, title: 'Pixel 5 walkthrough', lastTs: 100 },
      { id: CONV_ID, token: CONV_TOKEN, title: 'F-Droid scan question', lastTs: 50 },
    ])
    ;(q('.support-rail-sage') as HTMLElement).click() // pick Sage + open
    typeInto(q('textarea.support-agent-input'), 'how do i root my phone?')
    const send = q('button.support-agent-send') as HTMLButtonElement
    expect(send.textContent).toBe('Ask Sage')
    expect(send.disabled).toBe(false)
    // New conversation: the pick SURVIVES — the rail tab stays active and
    // the Send button keeps the picked state.
    click('.support-thread-btn')
    ;(document.querySelector('.support-thread-new') as HTMLElement).click()
    expect((q('.support-rail-sage') as HTMLElement).classList.contains('support-rail-btn-active')).toBe(true)
    expect((q('button.support-agent-send') as HTMLButtonElement).textContent).toBe('Ask Sage')
    // Thread switch: the pick survives there too.
    click('.support-thread-btn')
    ;(document.querySelectorAll('.support-thread-row')[0] as HTMLElement).click()
    await vi.waitFor(() => {
      expect(
        callsOf(fetchMock).some(([u]) => String(u).endsWith(`/conversations/${OTHER_ID}/messages`)),
      ).toBe(true)
    }, { timeout: 20000 })
    expect((q('.support-rail-sage') as HTMLElement).classList.contains('support-rail-btn-active')).toBe(true)
    expect((document.querySelector('.support-guru-card') as HTMLElement).hidden).toBe(false)
  })

  it('drops a dead-bearer thread from the registry on the stale 401 path', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(401, { ok: false, error: 'invalid_token' }))
    await mountThreaded(fetchMock, [
      { id: CONV_ID, token: CONV_TOKEN, title: 'F-Droid scan question', lastTs: 50 },
    ])
    openPanel()
    await vi.waitFor(() => {
      expect(JSON.parse(localStorage.getItem('rma-support-threads') ?? '[]')).toHaveLength(0)
    }, { timeout: 20000 })
  })
  it('keeps the picked Guru across thread switches and new conversations (owner bug report 2026-12-23: the Send button was disabled on every switch)', async () => {
    const fetchMock = vi.fn(async () => pollResponse())
    await mountThreaded(fetchMock, [
      { id: OTHER_ID, token: OTHER_TOKEN, title: 'Pixel 5 walkthrough', lastTs: 100 },
      { id: CONV_ID, token: CONV_TOKEN, title: 'F-Droid scan question', lastTs: 50 },
    ])
    openPanel()
    // Pick Sage, type a question — the Send button is the picked state.
    byClass('support-rail-sage').click()
    typeInto(q('textarea.support-agent-input'), 'next question')
    const agentSend = q('button.support-agent-send')
    expect(agentSend.textContent).toBe('Ask Sage')
    expect((agentSend as HTMLButtonElement).disabled).toBe(false)
    // Switch threads: the pick SURVIVES — the button still reads "Ask
    // Sage" and re-enables on typing (no plane-icon re-pick required).
    click('.support-thread-btn')
    ;(document.querySelectorAll('.support-thread-row')[0] as HTMLElement).click()
    await vi.waitFor(() => {
      expect(
        callsOf(fetchMock).some(([u]) => String(u).endsWith(`/conversations/${OTHER_ID}/messages`)),
      ).toBe(true)
    }, { timeout: 20000 })
    expect(agentSend.textContent).toBe('Ask Sage')
    expect((agentSend as HTMLButtonElement).disabled).toBe(true) // empty input, pick kept
    typeInto(q('textarea.support-agent-input'), 'and on this thread?')
    expect((agentSend as HTMLButtonElement).disabled).toBe(false)
    // New conversation: the pick survives there too.
    click('.support-thread-btn')
    ;(document.querySelector('.support-thread-new') as HTMLElement).click()
    expect(agentSend.textContent).toBe('Ask Sage')
    typeInto(q('textarea.support-agent-input'), 'fresh thread question')
    expect((agentSend as HTMLButtonElement).disabled).toBe(false)
  })
})

describe('HAZEL — the free CS agent, composer auto-respond lane (owner ruling 2026-12-23)', () => {
  it('the composer lane (the unsigned surface) carries NO agent_lane — the server auto-fires Hazel there', { timeout: 120000, retry: 3 }, async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/support/conversations` && init?.method === 'POST') {
        return jsonResponse(201, { ok: true, conversation_id: CONV_ID, token: CONV_TOKEN })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) return pollResponse()
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    // Unsigned mount: the composer is the input; its sends create the
    // thread. freshMount clears storage — no account, no session.
    await freshMount(fetchMock)
    vi.resetModules()
    document.body.innerHTML = ''
    await mount(fetchMock)
    openPanel()
    typeInto(q('textarea.support-composer-input'), 'where is my account number?')
    click('button.support-send:not(.support-agent-send)')
    await vi.waitFor(() => {
      const create = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/support/conversations`)
      expect(create).toBeDefined()
      expect(bodyOf(create?.[1])).toEqual({ mode: 'realtime', body: 'where is my account number?' })
    }, { timeout: 30000 })
  })
})

describe('clickable choices (owner order 2026-12-23) — code-owned buttons under agent answers', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('nav buttons render verbatim under a completed Hazel answer and route the page', async () => {
    const fetchMock = vi.fn(async () =>
      pollResponse([
        { id: 1, sender: 'visitor', body: 'hi', ts: 1 },
        {
          id: 2,
          sender: 'hazel',
          author: 'hazel',
          body: 'The free scan lives on the site.',
          ts: 2,
          choices: [
            { label: 'Run the free scan', kind: 'nav', route: '/scan' },
            { label: 'View the plans', kind: 'nav', route: '/pricing' },
          ],
        },
      ]),
    )
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()

    await vi.waitFor(() => {
      const btns = [...document.querySelectorAll('.support-msg .support-choice-btn')] as HTMLButtonElement[]
      expect(btns.length).toBe(2)
      expect(btns[0].textContent).toBe('Run the free scan')
      expect(btns[1].textContent).toBe('View the plans')
    }, { timeout: 20000 })
    click('.support-msg .support-choice-btn')
    await vi.waitFor(() => {
      expect(window.location.pathname).toBe('/scan')
    }, { timeout: 20000 })
  })

  it('reply buttons send the label as the visitor message down the composer lane, one-shot', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/support/conversations/${CONV_ID}/messages` && init?.method === 'POST') {
        return jsonResponse(201, { ok: true, message: { id: 3, sender: 'visitor', body: 'Continue with the next step', ts: 3 } })
      }
      return pollResponse([
        {
          id: 2,
          sender: 'hazel',
          author: 'hazel',
          body: 'Step one done.',
          ts: 2,
          choices: [{ label: 'Continue with the next step', kind: 'reply' }],
        },
      ])
    })
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()

    await vi.waitFor(() => {
      expect(document.querySelectorAll('.support-msg .support-choice-btn').length).toBe(1)
    }, { timeout: 20000 })
    click('.support-msg .support-choice-btn')
    await vi.waitFor(() => {
      const msgPost = callsOf(fetchMock).find(
        ([u, i]) => String(u) === `${BASE}/support/conversations/${CONV_ID}/messages` && i?.method === 'POST',
      )
      expect(msgPost).toBeDefined()
      expect(bodyOf(msgPost?.[1])).toEqual({ body: 'Continue with the next step' })
    }, { timeout: 20000 })
    // One shot: the row disabled as the message left.
    expect((q('.support-msg .support-choice-btn') as HTMLButtonElement).disabled).toBe(true)
  })

  it('guru buttons hand the thread to the named Resident Guru — sticky pick, beacon, one-shot (the 2026-12-26 conversion-leak fix)', async () => {
    const events: Array<[string] | [string, string]> = []
    const fetchMock = vi.fn(async () =>
      pollResponse([
        { id: 1, sender: 'visitor', body: 'root my Pixel 5, is it safe?', ts: 1 },
        {
          id: 2,
          sender: 'hazel',
          author: 'hazel',
          body: 'Sage walks you through the whole procedure — he should take this one.',
          ts: 2,
          choices: [
            { label: 'Talk to Sage', kind: 'guru', guru: 'sage' },
            { label: 'Talk to The Elder', kind: 'guru', guru: 'elder' },
          ],
        },
      ]),
    )
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      ;(win as unknown as { rmaEvent: (name: string, detail?: string) => void }).rmaEvent = (
        name: string,
        detail?: string,
      ) => {
        events.push(detail === undefined ? [name] : [name, detail])
      }
    })
    openPanel()

    await vi.waitFor(() => {
      const btns = [...document.querySelectorAll('.support-msg .support-choice-btn')] as HTMLButtonElement[]
      expect(btns.length).toBe(2)
      expect(btns[0].textContent).toBe('Talk to Sage')
      expect(btns[1].textContent).toBe('Talk to The Elder')
    }, { timeout: 20000 })
    click('.support-msg .support-choice-btn')
    await vi.waitFor(() => {
      expect(events).toContainEqual(['support_guru_choice', 'sage'])
    }, { timeout: 20000 })
    // The sticky pick landed: the Sage card carries the active state and
    // the Send button IS the confirmation ("Ask Sage" — the 2026-12-22
    // de-clutter law).
    const sageTab = q('.support-rail-sage') as HTMLElement
    expect(sageTab.classList.contains('support-rail-btn-active')).toBe(true)
    const send = q('.support-agent-send') as HTMLButtonElement
    expect(send.textContent).toBe('Ask Sage')
    // One shot: the row disabled as the pick happened.
    expect((q('.support-msg .support-choice-btn') as HTMLButtonElement).disabled).toBe(true)
  })

  it('guru buttons for ANONYMOUS visitors land the honest sign-in card — GURU turns are billed, no bypass', async () => {
    const fetchMock = vi.fn(async () =>
      pollResponse([
        {
          id: 2,
          sender: 'hazel',
          author: 'hazel',
          body: 'The Elder is the one for kernel questions.',
          ts: 2,
          choices: [{ label: 'Talk to The Elder', kind: 'guru', guru: 'elder' }],
        },
      ]),
    )
    await mount(fetchMock, '/', () => {
      // The conversation they chatted in — but NO account: anonymous on the
      // free Hazel lane.
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()

    await vi.waitFor(() => {
      expect(document.querySelectorAll('.support-msg .support-choice-btn').length).toBe(1)
    }, { timeout: 20000 })
    click('.support-msg .support-choice-btn')
    await vi.waitFor(() => {
      // TAB 1: the agent surface is visible and the honest sign-in card
      // with it (anonymous => no picker, no agent input — the account is
      // the only billed lane in).
      const signin = document.querySelector('.support-agent-signin') as HTMLElement
      expect(signin.hidden).toBe(false)
    }, { timeout: 20000 })
  })

  it('a FAILED turn renders no choice buttons even if a stray set rides the row (belt)', async () => {
    const fetchMock = vi.fn(async () =>
      pollResponse([
        {
          id: 2,
          sender: 'hazel',
          author: 'hazel',
          body: 'boom',
          ts: 2,
          guru: { name: 'Hazel', status: 'failed', chargeUsd: null, cachedShare: null },
          choices: [{ label: 'View the plans', kind: 'nav', route: '/pricing' }],
        },
      ]),
    )
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()

    await vi.waitFor(() => {
      expect(document.querySelectorAll('.support-msg-hazel').length).toBe(1)
    }, { timeout: 20000 })
    expect(document.querySelectorAll('.support-msg .support-choice-btn').length).toBe(0)
  })

  it('checkout buttons run a FRESH PayPal checkout for the choice plan and navigate to the approve URL (the pending-order close, 2027-01-01)', async () => {
    const events: Array<[string, unknown]> = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/billing/paypal/checkout` && init?.method === 'POST') {
        return jsonResponse(200, {
          ok: true,
          order_id: 'ORD-9',
          approve_url: 'https://www.paypal.com/checkoutnow?token=ORD-9',
        })
      }
      return pollResponse([
        {
          id: 2,
          sender: 'system',
          body: 'Your Rootz LITE order is still waiting — finish it here.',
          ts: 2,
          choices: [{ label: 'Pay with PayPal — Rootz LITE · $2.00', kind: 'checkout', plan: 'rootz_lite' }],
        },
      ])
    })
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      ;(win as unknown as { rmaEvent: (name: string, detail?: unknown) => void }).rmaEvent = (
        name: string,
        detail?: unknown,
      ) => {
        events.push(detail === undefined ? [name, undefined] : [name, detail])
      }
    })
    openPanel()

    await vi.waitFor(() => {
      const btns = [...document.querySelectorAll('.support-msg .support-choice-btn')] as HTMLButtonElement[]
      expect(btns.length).toBe(1)
      expect(btns[0].textContent).toBe('Pay with PayPal — Rootz LITE · $2.00')
    }, { timeout: 20000 })
    click('.support-msg .support-choice-btn')
    await vi.waitFor(() => {
      const call = callsOf(fetchMock).find(
        ([u, i]) => String(u) === `${BASE}/billing/paypal/checkout` && i?.method === 'POST',
      )
      expect(call).toBeDefined()
      expect(bodyOf(call?.[1])).toEqual({ account_number: ACCOUNT, plan: 'rootz_lite' })
    }, { timeout: 20000 })
    await vi.waitFor(() => {
      expect(window.location.href).toContain('paypal.com/checkoutnow')
    }, { timeout: 20000 })
    expect(events).toContainEqual(['paypal_order_created', { plan: 'rootz_lite', order: 'ORD-9' }])
    // One shot: the row disabled while the checkout runs.
    expect((q('.support-msg .support-choice-btn') as HTMLButtonElement).disabled).toBe(true)
  })
})

// ---- THE DEAD-AIR FIX (admin handoffs 2026-12-26: the web half —
// docs/HANDOFF-2026-12-26-web-dead-air-fix.md + v2 §2/§3). A visitor who
// types on the Gurus tab without a picked Guru used to hit total silence
// (production receipt: conversation 3a778e59…, message 251 — the only
// message, zero replies). The fix: the unpicked send is NEVER a silent
// no-op — the question posts (agent_lane: true, so the api's SYSTEM
// nudge owns it server-side), the picker guard scrolls + chips, and the
// nudge itself renders as a system bubble with the Sage/Elder pick
// buttons. NEVER blocks the send (admin spec, verbatim).
describe('the dead-air fix (2026-12-26) — the picker guard + the system nudge row', { retry: 2 }, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('an UNPICKED send (the emailed-resume entry) posts the question (agent_lane), fires the guard — hint chip + rail flash — and never a turn', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/support/resume` && init?.method === 'POST') {
        return jsonResponse(200, { ok: true, conversation_id: CONV_ID, token: CONV_TOKEN })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) {
        return pollResponse([{ id: 1, sender: 'visitor', body: 'Rootz signer mismatch?', ts: 1 }])
      }
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })
    // The rail era's one signed-in UNPICKED entry: the emailed resume link
    // auto-opens the drawer with no pick (every rail click picks).
    await mount(fetchMock, `/?supportid=${'a'.repeat(64)}`, () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(drawerOpen()).toBe(true)
    }, { timeout: 20000 })

    // NO pick: typing enables the Send button (the pick is the
    // affordance, never the blocker) and surfaces the hint chip.
    const input = q('textarea.support-agent-input') as HTMLTextAreaElement
    typeInto(input, 'Rootz signer mismatch?')
    expect((q('button.support-agent-send') as HTMLButtonElement).disabled).toBe(false)
    const hint = q('.support-agent-hint') as HTMLElement
    expect(hint.hidden).toBe(false)
    expect(hint.textContent).toContain('Pick Hazel, Sage or The Elder')

    // The send fires the guard: the chip + the rail flash (the rail is
    // always on screen — no scroll-jack).
    click('button.support-agent-send')
    expect(byClass('support-rail').classList.contains('support-rail-flash')).toBe(true)
    // …and the message WENT THROUGH on the agent lane (no auto-Hazel
    // there — the api nudge owns it).
    await vi.waitFor(() => {
      const post = callsOf(fetchMock).find(
        ([u, i]) =>
          String(u) === `${BASE}/support/conversations/${CONV_ID}/messages` &&
          i?.method === 'POST',
      )
      expect(post).toBeDefined()
      expect(bodyOf(post?.[1])).toMatchObject({
        body: 'Rootz signer mismatch?',
        agent_lane: true,
      })
      // The composer clears once the send settles (it rides the same
      // async continuation — never a fresh assertion race).
      expect((q('textarea.support-agent-input') as HTMLTextAreaElement).value).toBe('')
    }, { timeout: 20000 })
    // NO turn fired — the unpicked lane never reaches the guru endpoint.
    const guruCall = callsOf(fetchMock).find(([u]) => String(u).endsWith(`/conversations/${CONV_ID}/guru`))
    expect(guruCall).toBeUndefined()
    // The chip stays up pointing at the rail until a pick lands.
    expect((q('.support-agent-hint') as HTMLElement).hidden).toBe(false)
    // Hygiene (the timer-outlives-DOM law): this test armed the 4s poll
    // chain with a live session — end through startNewChat so the chain
    // DIES with the window instead of joining the cross-test zombie load
    // that drowns the later guided-install waits (measured: pre-edit file
    // 4.3s green; with two un-killed chains the guided trio hangs).
    const newChat = [...document.querySelectorAll('button.support-link')].find(
      (b) => b.textContent === 'Start a new chat',
    ) as HTMLButtonElement
    newChat.click()
  })

  it('the api system nudge renders as a SYSTEM bubble — no avatar, no name — with working Sage/Elder pick buttons', async () => {
    const events: Array<[string] | [string, string]> = []
    const fetchMock = vi.fn(async () =>
      pollResponse([
        { id: 1, sender: 'visitor', body: 'Rootz signer mismatch?', ts: 1 },
        {
          id: 2,
          sender: 'system',
          // The api's BILLING-ACCURATE copy (v2 §2) — rendered verbatim,
          // never paraphrased client-side.
          body: 'Hi there 👋 This is the Gurus tab, where Sage and The Elder answer. Each turn draws a small amount of GURU energy — top up any amount from $1.00 at /guru (1.00 GURU = $1.00). Rootz plan holders: your plan covers turns on rooting topics at $0.00.',
          ts: 2,
          choices: [
            { label: 'Talk to Sage', kind: 'guru', guru: 'sage' },
            { label: 'Talk to The Elder', kind: 'guru', guru: 'elder' },
          ],
        },
      ]),
    )
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      ;(win as unknown as { rmaEvent: (name: string, detail?: string) => void }).rmaEvent = (
        name: string,
        detail?: string,
      ) => {
        events.push(detail === undefined ? [name] : [name, detail])
      }
    })
    openPanel()

    await vi.waitFor(() => {
      const nudge = document.querySelector('.support-msg-nudge') as HTMLElement
      expect(nudge).not.toBeNull()
      expect(nudge.classList.contains('support-msg-system')).toBe(true)
    }, { timeout: 20000 })
    const nudge = q('.support-msg-nudge') as HTMLElement
    // A SYSTEM bubble: distinct styling, no avatar, no agent-name head —
    // and the api copy renders verbatim.
    expect(nudge.querySelectorAll('img').length).toBe(0)
    expect(nudge.textContent).toContain('1.00 GURU = $1.00')
    // The Sage/Elder pick buttons ride the nudge (renderChoices —
    // shape-gated, not sender-gated).
    const btns = [...nudge.querySelectorAll('.support-choice-btn')] as HTMLButtonElement[]
    expect(btns.length).toBe(2)
    expect(btns[0].textContent).toBe('Talk to Sage')
    btns[0].click()
    await vi.waitFor(() => {
      expect(events).toContainEqual(['support_guru_choice', 'sage'])
    }, { timeout: 20000 })
    // The sticky pick landed off the nudge's button: the Send button IS
    // the confirmation ("Ask Sage" — the 2026-12-22 de-clutter law).
    expect((q('.support-agent-send') as HTMLButtonElement).textContent).toBe('Ask Sage')
    // Hygiene: kill the poll chain this test armed (see the note above).
    const newChat2 = [...document.querySelectorAll('button.support-link')].find(
      (b) => b.textContent === 'Start a new chat',
    ) as HTMLButtonElement
    newChat2.click()
  })
})

// ---- The GUARANTEED scan quick-action (owner order 2026-12-24: "she
// need to offer a 'SCAN' button, directly in the chat"; admin handoff
// docs/HANDOFF-2026-12-24-hazel-scan-button.md): a persistent chip on
// Hazel's lane, visible from tab open — before any turn, independent of
// the greeting or the model emitting INTENT:scan. The click fires the
// hazel_scan_offer_click beacon (this build's funnel metric) and routes
// /scan exactly like the catalog's own nav choice.
describe('the guaranteed scan chip (owner order 2026-12-24)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('is present at panel open, before any turn — no session, no greeting dependency race', async () => {
    await freshMount(vi.fn(async () => pollResponse()))
    openPanel()
    const chip = q<HTMLButtonElement>('.support-scan-chip-row .support-choice-btn')
    expect(chip.textContent).toBe('Run the free scan')
    // Composer-adjacent: the chip sits above the free composer, inside
    // the open drawer's view — never inside a message row.
    expect(chip.closest('.support-msg')).toBeNull()
  })

  it('survives a resumed session — the greeting is gone, the chip is not (persistence)', async () => {
    const fetchMock = vi.fn(async () => pollResponse())
    await mount(fetchMock, '/', () => {
      localStorage.setItem('rma-support', JSON.stringify({ id: CONV_ID, token: CONV_TOKEN }))
    })
    openPanel()
    await vi.waitFor(() => {
      expect(document.querySelector('.support-greeting')).toBeNull()
    }, { timeout: 20000 })
    expect(document.querySelector('.support-scan-chip-row .support-choice-btn')).not.toBeNull()
  })

  it('click fires the beacon and routes /scan', async () => {
    const events: string[] = []
    await mount(vi.fn(async () => pollResponse()), '/', () => {
      ;(win as unknown as { rmaEvent: (name: string) => void }).rmaEvent = (name: string) =>
        events.push(name)
    })
    openPanel()
    click('.support-scan-chip-row .support-choice-btn')
    expect(events).toEqual(['hazel_scan_offer_click'])
    await vi.waitFor(() => {
      expect(window.location.pathname).toBe('/scan')
    }, { timeout: 20000 })
  })
})

// ---- The context-aware chip (admin handoff 2026-12-25, the mobile
// dead-end funnel: "the guaranteed scan chip becomes context-aware —
// its mobile variant offers the app scan instead"): on mobile the
// chip is a DIRECT APK anchor (a phone cannot WebUSB-scan itself, the
// 12-23 ruling) and the beacon carries the app_scan detail; the
// desktop button + /scan route are pinned by the suite above.
describe('the context-aware scan chip — mobile variant (admin handoff 2026-12-25)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('mobile: direct APK anchor, app_scan detail on the beacon, no /scan navigation', async () => {
    const events: Array<[string] | [string, string]> = []
    await mount(vi.fn(async () => pollResponse()), '/', () => {
      ;(win as unknown as { matchMedia: unknown }).matchMedia = vi
        .fn()
        .mockReturnValue({ matches: true })
      ;(win as unknown as { rmaEvent: (name: string, detail?: string) => void }).rmaEvent = (
        name: string,
        detail?: string,
      ) => {
        events.push(detail === undefined ? [name] : [name, detail])
      }
    })
    openPanel()
    const chip = q('.support-scan-chip-row .support-choice-btn') as HTMLAnchorElement
    expect(chip.textContent).toBe('Scan on this phone instead')
    expect(chip.tagName).toBe('A')
    // byte-identical to Download.astro's main-APK href (same-source law)
    expect(chip.getAttribute('href')).toBe(
      'https://github.com/nyusternie/rootmyandroid/releases/download/android-apk/rootmyandroid.apk',
    )
    // The test suppresses the anchor's default navigation only — the
    // production handler (the beacon) runs on click as shipped.
    chip.addEventListener('click', (e) => e.preventDefault())
    chip.click()
    expect(events).toContainEqual(['hazel_scan_offer_click', 'app_scan'])
    expect(window.location.pathname).not.toBe('/scan')
  })
})

// retry: 2 — the same webhost-VM flake interim the Guru-tab describe
// carries (the 2026-12-25 measured class: under box-load spikes a
// create POST resolves but is never observed in-window; passing 10x
// calm). The guided tests joined the class 2026-12-26 (evening box at
// load 9+ flipped the exact same trio signature) — the same interim,
// the same recorded real fix (the fresh-Window refactor stays queued).
describe("Hazel's guided install (admin handoffs 2026-12-25: the APK tap seeds the conversation, the api half walks the sideload steps)", { retry: 2 }, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const INSTALL_QUESTION = "I'm downloading the Android app — how do I install it?"

  // The fetch mock routing the create + the poll (the seeded question
  // creates the conversation on the composer lane — agentLane stays
  // OFF the wire so the server's free auto-Hazel answers).
  const seededFetch = () =>
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/support/conversations`) {
        return jsonResponse(201, {
          ok: true,
          conversation_id: CONV_ID,
          token: CONV_TOKEN,
          messages: [],
          conversation: { status: 'open' },
        })
      }
      if (url.startsWith(`${BASE}/support/conversations/`)) return pollResponse()
      return jsonResponse(404, { ok: false, error: 'not_found' })
    })

  it('the APK chip tap seeds the guided conversation: beacon hazel_install_guide chat + the create carries the install question + the Help chip reveals', async () => {
    const fetchMock = seededFetch()
    const events: Array<[string] | [string, string]> = []
    await mount(fetchMock, '/', () => {
      ;(win as unknown as { matchMedia: unknown }).matchMedia = vi
        .fn()
        .mockReturnValue({ matches: true })
      ;(win as unknown as { rmaEvent: (name: string, detail?: string) => void }).rmaEvent = (
        name: string,
        detail?: string,
      ) => {
        events.push(detail === undefined ? [name] : [name, detail])
      }
    })
    openPanel()
    // The Help chip starts hidden (revealed by the APK tap only).
    const chips = [...win.document.querySelectorAll('.support-scan-chip-row .support-choice-btn')]
    expect(chips.length).toBe(2)
    expect((chips[1] as unknown as HTMLElement).hidden).toBe(true)
    const apkChip = chips[0] as unknown as HTMLAnchorElement
    apkChip.addEventListener('click', (e) => e.preventDefault())
    apkChip.click()
    expect(events).toContainEqual(['hazel_install_guide', 'chat'])
    // 20000 like every wire wait in this file: the webhost VM runs the
    // full suite under load and the default 1 s waitFor burned two CI
    // runs on this create (the flake class, 2026-12-26).
    await vi.waitFor(() => {
      const create = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/support/conversations`)
      expect(create).toBeDefined()
      expect(bodyOf(create?.[1]).body).toBe(INSTALL_QUESTION)
    }, { timeout: 20000 })
    expect((chips[1] as unknown as HTMLElement).hidden).toBe(false)
  })

  it('the revealed Help chip re-seeds (the stuck-again path)', async () => {
    const fetchMock = seededFetch()
    await mount(fetchMock, '/', () => {
      ;(win as unknown as { matchMedia: unknown }).matchMedia = vi
        .fn()
        .mockReturnValue({ matches: true })
    })
    openPanel()
    const chips = [...win.document.querySelectorAll('.support-scan-chip-row .support-choice-btn')]
    const apkChip = chips[0] as unknown as HTMLAnchorElement
    apkChip.addEventListener('click', (e) => e.preventDefault())
    apkChip.click()
    const helpChip = chips[1] as unknown as HTMLElement
    await vi.waitFor(() => {
      expect(helpChip.hidden).toBe(false)
    }, { timeout: 20000 })
    // A human taps the chip after the first turn SETTLES — the save-code
    // card is the settle marker (rendered at the END of the create
    // branch, after the poll; finally => sending=false is a microtask
    // away). Waiting on the composer alone was NOT enough under VM load:
    // the composer clears BEFORE the poll completes, so the re-seed tap
    // could still land mid-send and the sending guard correctly drops
    // it (the box full-suite flake, 2026-12-26).
    await vi.waitFor(() => {
      expect(win.document.querySelector('.support-save-code')).not.toBeNull()
    }, { timeout: 20000 })
    await new Promise((r) => setTimeout(r, 25))
    helpChip.click()
    // Second seed: the session exists now, so the question posts as a
    // message into the SAME thread (no second create).
    await vi.waitFor(() => {
      const creates = callsOf(fetchMock).filter(([u]) => String(u) === `${BASE}/support/conversations`)
      expect(creates.length).toBe(1)
      const posts = callsOf(fetchMock).filter(([u]) => String(u).startsWith(`${BASE}/support/conversations/${CONV_ID}`))
      expect(posts.some(([u, init]) => String(u).endsWith('/messages') && bodyOf(init).body === INSTALL_QUESTION)).toBe(true)
    }, { timeout: 20000 })
  })

  it('window.rmaOpenHazelInstall seeds with the panel detail (the /scan dead-end panel chip)', async () => {
    const fetchMock = seededFetch()
    const events: Array<[string] | [string, string]> = []
    await mount(fetchMock, '/', () => {
      ;(win as unknown as { matchMedia: unknown }).matchMedia = vi
        .fn()
        .mockReturnValue({ matches: true })
      ;(win as unknown as { rmaEvent: (name: string, detail?: string) => void }).rmaEvent = (
        name: string,
        detail?: string,
      ) => {
        events.push(detail === undefined ? [name] : [name, detail])
      }
    })
    ;(window as unknown as { rmaOpenHazelInstall: () => void }).rmaOpenHazelInstall()
    expect(events).toContainEqual(['hazel_install_guide', 'panel'])
    await vi.waitFor(() => {
      const create = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/support/conversations`)
      expect(bodyOf(create?.[1]).body).toBe(INSTALL_QUESTION)
    }, { timeout: 20000 })
  })
})
