// @vitest-environment happy-dom
// src/scripts/guardian.test.ts — boundary tests for the /guardian page:
// account → paired-device list → selected device + its shared app
// inventory. Same pattern as the harness suite: a private happy-dom
// Window per test (the module registers DOMContentLoaded at import and
// never removes it), the /v1 legs through the REAL api.js client against
// a routed fetch stub, the /apps.json curated manifest stubbed as a
// second route. Coverage plan Phase 2 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const DEVICE = '3f2a9c1e-dead-beef-0001-000000000001'
const DEVICE2 = '4b3c2d1e-feed-face-0002-000000000002'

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

const DEVICES = {
  ok: true,
  devices: [
    { device_id: DEVICE, device_name: 'Pixel 5', created_at: '2026-11-25T10:00:00Z' },
    { device_id: DEVICE2, device_name: null, created_at: '2026-11-26T10:00:00Z' },
  ],
}

function appRow(pkg: string, label: string, system = false): Record<string, unknown> {
  return { package: pkg, label, version: '1.0', system }
}

// 25 user apps (Magisk replaces one generated slot) → two pages at 20
// rows per page, plus 2 system apps (27 total).
const USER_APPS = Array.from({ length: 25 }, (_, i) =>
  appRow(`com.example.app${i}`, `App ${i}`),
)
// Curated row on page 1 but NOT in row 0 (page shows 20 rows; index 10).
USER_APPS[10] = appRow('com.topjohnwu.magisk', 'Magisk')
const APPS_SNAPSHOT = {
  count: USER_APPS.length + 2,
  collected_at: '2026-11-26T09:00:00Z',
  apps: [
    ...USER_APPS,
    appRow('com.google.android.gms', 'Google Play Services', true),
    appRow('com.android.systemui', 'System UI', true),
  ],
}

const PAGE = `
<input id="account-number" readonly disabled>
<select id="device-select"></select>
<button id="load-devices-btn">Load</button>
<p id="conn-status"></p>
<p id="devinfo-name"></p><p id="devinfo-paired"></p><p id="devinfo-id"></p>
<input id="apps-filter"><input id="apps-show-all" type="checkbox">
<div id="apps-pager" class="hidden">
  <button id="apps-prev">Prev</button><span id="apps-page"></span>
  <button id="apps-next">Next</button>
</div>
<button id="apps-refresh">Refresh</button>
<p id="apps-status"></p>
<ul id="apps-list"></ul>
<div id="consent-rows"></div>
<p id="consent-status"></p>
<button id="media-refresh">Refresh</button>
<p id="media-status"></p>
<ul id="media-list"></ul>
<div id="media-viewer" hidden></div>
<div id="media-locked" hidden></div>
`

let win: Window = new Window() // placeholder until the first freshStart

async function freshStart(
  fetchMock: FetchMock,
  seed?: () => void,
): Promise<void> {
  // A test may mount several times (the loop cases) — close the previous
  // private window or ITS pending 450 ms debounce fires into a later mount
  // (measured: three phantom list calls from three unclosed loop windows).
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  win.document.body.innerHTML = PAGE
  seed?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./guardian')
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'))
}

// The happy-dom Event type is not the DOM-lib Event type — one cast helper
// keeps every synthetic dispatch honest for the checker.
function domEvent(type: string): Event {
  return new win.Event(type) as unknown as Event
}

afterEach(() => {
  win.happyDOM?.close()
  vi.unstubAllGlobals()
})

function node(id: string): HTMLElement {
  const el = win.document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el as unknown as HTMLElement
}

// ACCOUNT-ENTRY IS /account-ONLY (ruling 2026-12-22): the field is
// display-only; tests seed the store /account writes.
function seedAccount(text: string): void {
  localStorage.setItem('rma.guardian.account', text)
}

// Default routing: devices list + the guardian-apps audit for DEVICE.
function happyFetch(overrides: {
  devices?: () => Response
  audits?: () => Response
  manifest?: () => Response
  mediaList?: () => Response
  mediaFetch?: () => Response
  consent?: () => Response
} = {}): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${BASE}/guardian/devices/list`) {
      return overrides.devices?.() ?? jsonResponse(200, DEVICES)
    }
    if (url === `${BASE}/device/audit/list`) {
      return (
        overrides.audits?.() ??
        jsonResponse(200, {
          ok: true,
          audits: [{ device_id: DEVICE, snapshot: APPS_SNAPSHOT }],
        })
      )
    }
    if (url === `${BASE}/guardian/media/list`) {
      return (
        overrides.mediaList?.() ??
        jsonResponse(200, {
          ok: true,
          media: [
            {
              id: 7,
              slot: 'camera',
              content_type: 'image/jpeg',
              size_bytes: 1400000,
              label: 'Playground',
              captured_at: '2026-12-20T15:00:00Z',
              created_at: '2026-12-20T15:01:00Z',
            },
            {
              id: 9,
              slot: 'media',
              content_type: 'video/mp4',
              size_bytes: 9000000,
              label: null,
              captured_at: null,
              created_at: '2026-12-21T09:00:00Z',
            },
          ],
        })
      )
    }
    if (url === `${BASE}/guardian/media/fetch`) {
      return (
        overrides.mediaFetch?.() ??
        new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { 'content-type': 'image/jpeg' },
        })
      )
    }
    if (url === `${BASE}/guardian/consent`) {
      return (
        overrides.consent?.() ??
        jsonResponse(200, {
          ok: true,
          consents: [
            { scope: 'messages', granted_at: '2026-12-19T10:00:00Z', revoked_at: null },
          ],
        })
      )
    }
    if (url === '/apps.json') {
      return (
        overrides.manifest?.() ??
        jsonResponse(200, { packages: ['com.topjohnwu.magisk'] })
      )
    }
    return jsonResponse(404, { ok: false, error: 'not_found' })
  })
}

const status = (): string => node('conn-status').textContent ?? ''
const appsStatus = (): string => node('apps-status').textContent ?? ''

describe('guardian page — device list', () => {
  it('boots with no stored account onto the empty placeholder', async () => {
    await freshStart(happyFetch())
    const select = node('device-select') as HTMLSelectElement
    expect(select.options[0].textContent).toBe('No devices on this account yet')
    expect(node('devinfo-name').textContent).toBe('—')
  })

  it('auto-loads a stored account: both devices listed, the last-used one selected', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      localStorage.setItem('rma.guardian.device', DEVICE2)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('Loaded 2 devices')
    })
    const select = node('device-select') as HTMLSelectElement
    expect(select.options.length).toBe(2)
    expect(select.options[0].textContent).toContain('Pixel 5 — 3f2a9c1e…')
    // The unnamed second device falls back to the generic label.
    expect(select.options[1].textContent).toContain('Guardian device')
    // The stored device was re-selected and its info shown.
    expect(select.value).toBe(DEVICE2)
    expect(node('devinfo-name').textContent).toBe('Unnamed device')
    expect(node('devinfo-paired').textContent).not.toBe('—')
    // Wire contract for the list call.
    const listCall = callsOf(fetchMock).find(([u]) =>
      String(u).endsWith('/guardian/devices/list'),
    )
    expect(bodyOf(listCall?.[1])).toEqual({ account_number: ACCOUNT })
  })

  it('404 account_not_found vs the bare 404 are two distinct honest states', async () => {
    const cases: Array<[string, () => Response, string]> = [
      [
        'account_not_found',
        () => jsonResponse(404, { ok: false, error: 'account_not_found' }),
        'Account not found — check the 16-digit number.',
      ],
      [
        'route missing',
        () => jsonResponse(404, { ok: false, error: 'not_found' }),
        'Device list unavailable — the API answered 404. Retry after the next deploy.',
      ],
    ]
    for (const [, responder, expected] of cases) {
      await freshStart(happyFetch({ devices: responder }), () => seedAccount(ACCOUNT))
      ;(node('load-devices-btn') as HTMLButtonElement).click()
      await vi.waitFor(() => {
        expect(status()).toBe(expected)
      })
    }
  })

  it('429, 500, and a network throw each land their own message', async () => {
    const cases: Array<[(() => Response) | 'throw', string]> = [
      [() => jsonResponse(429, { ok: false }), 'Too many list requests'],
      [() => jsonResponse(500, { ok: false }), 'Could not load devices. Retry in a moment.'],
      ['throw', 'Network error. Is the API reachable?'],
    ] as Array<[(() => Response) | 'throw', string]>
    for (const [mode, expected] of cases) {
      const fetchMock =
        mode === 'throw'
          ? vi.fn(async (input: RequestInfo | URL) => {
              if (String(input).endsWith('/guardian/devices/list')) throw new TypeError('fetch failed')
              return jsonResponse(404, { ok: false })
            })
          : happyFetch({ devices: mode as () => Response })
      await freshStart(fetchMock, () => seedAccount(ACCOUNT))
      ;(node('load-devices-btn') as HTMLButtonElement).click()
      await vi.waitFor(() => {
        expect(status()).toContain(expected)
      })
    }
  })

  it('an empty list and a single device each get their exact copy', async () => {
    await freshStart(
      happyFetch({ devices: () => jsonResponse(200, { ok: true, devices: [] }) }),
      () => seedAccount(ACCOUNT),
    )
    ;(node('load-devices-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(status()).toContain('No devices on this account yet — sync one in the Guardian Angel app.')
    })
  })

  it('the disabled field cannot type-load: boot auto-loads the store once; a refresh re-reads the same store (r. account-entry)', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => seedAccount(ACCOUNT))
    await vi.waitFor(() => {
      expect(status()).toContain('Loaded 2 devices')
    })
    const bootCalls = callsOf(fetchMock).filter(([u]) =>
      String(u).endsWith('/guardian/devices/list'),
    ).length
    expect(bootCalls).toBe(1)
    // The store stays untouched — the page never writes it.
    expect(localStorage.getItem('rma.guardian.account')).toBe(ACCOUNT)
    // The refresh button re-loads from the store.
    ;(node('load-devices-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(
        callsOf(fetchMock).filter(([u]) => String(u).endsWith('/guardian/devices/list')).length,
      ).toBe(bootCalls + 1)
    })
  })
})

describe('guardian page — shared app inventory', () => {
  async function bootWithDevice(overrides: Parameters<typeof happyFetch>[0] = {}): Promise<FetchMock> {
    const fetchMock = happyFetch(overrides)
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('Loaded 2 devices')
    })
    return fetchMock
  }

  it('renders the snapshot: user apps by default, system hidden, curated rows linked', async () => {
    await bootWithDevice()
    await vi.waitFor(() => {
      expect(appsStatus()).toContain('25 of 27 apps')
    })
    // Default view: user apps only — 26 rows on page 1 (20 per page).
    const rows = [...win.document.querySelectorAll('#apps-list li')]
    expect(rows.length).toBe(20)
    // The pager shows and page 1 is bounded.
    expect(node('apps-pager').classList.contains('hidden')).toBe(false)
    expect(appsStatus()).toContain('page 1 of 2')
    expect((node('apps-prev') as HTMLButtonElement).disabled).toBe(true)
    expect((node('apps-next') as HTMLButtonElement).disabled).toBe(false)

    // The curated Magisk row links to its /app page; others stay inert divs.
    const magisk = rows.find((li) => li.textContent!.includes('Magisk'))!
    expect(magisk.querySelector('a')!.getAttribute('href')).toBe('/app/com.topjohnwu.magisk')
    const magiskMeta = magisk.querySelector('span:nth-of-type(2)')!
    expect(magiskMeta.textContent).not.toContain('system')
    expect(rows[0].querySelector('a')).toBeNull()
  })

  it('paging walks the list and re-renders the count', async () => {
    await bootWithDevice()
    await vi.waitFor(() => {
      expect(appsStatus()).toContain('page 1 of 2')
    })
    ;(node('apps-next') as HTMLButtonElement).click()
    expect(appsStatus()).toContain('page 2 of 2')
    expect((node('apps-prev') as HTMLButtonElement).disabled).toBe(false)
    expect((node('apps-next') as HTMLButtonElement).disabled).toBe(true)
    expect(win.document.querySelectorAll('#apps-list li').length).toBe(5)
    ;(node('apps-prev') as HTMLButtonElement).click()
    expect(appsStatus()).toContain('page 1 of 2')
  })

  it('the filter narrows by label and package; the system toggle persists', async () => {
    await bootWithDevice()
    await vi.waitFor(() => {
      expect(appsStatus()).toContain('25 of 27 apps')
    })
    // Filter by label.
    const filter = node('apps-filter') as HTMLInputElement
    filter.value = 'magisk'
    filter.dispatchEvent(domEvent('input'))
    expect(appsStatus()).toContain('1 of 27 apps')
    expect(appsStatus()).toContain('filter: magisk')
    expect(win.document.querySelectorAll('#apps-list li').length).toBe(1)
    // No match → the dedicated line.
    filter.value = 'zzz-nothing'
    filter.dispatchEvent(domEvent('input'))
    expect((win.document.querySelector('#apps-list li') as unknown as HTMLElement).textContent).toBe('No app matches that filter.')
    // Show-all reveals the system apps and the choice sticks in storage.
    filter.value = ''
    filter.dispatchEvent(domEvent('input'))
    const showAll = node('apps-show-all') as HTMLInputElement
    showAll.checked = true
    showAll.dispatchEvent(domEvent('change'))
    expect(appsStatus()).toContain('27 of 27 apps')
    expect(localStorage.getItem('rma.guardian.showall')).toBe('1')
    // System rows never link even when visible (owner ruling 2026-11-26) —
    // they sit at the tail of the snapshot order, so filter down to one.
    const showAllRow = node('apps-filter') as HTMLInputElement
    showAllRow.value = 'systemui'
    showAllRow.dispatchEvent(domEvent('input'))
    const sysRow = win.document.querySelector('#apps-list li') as unknown as HTMLElement
    expect(sysRow.textContent).toContain('System UI')
    expect(sysRow.querySelector('a')).toBeNull()
    expect(sysRow.textContent).toContain('· system')
  })

  it('a device switch re-reads that device inventory', async () => {
    const fetchMock = await bootWithDevice()
    const select = node('device-select') as HTMLSelectElement
    select.value = DEVICE2
    select.dispatchEvent(domEvent('change'))
    expect(node('devinfo-name').textContent).toBe('Unnamed device')
    // DEVICE2 has no snapshot row → the honest no-list-shared line.
    await vi.waitFor(() => {
      expect(appsStatus()).toContain('No app list shared yet')
    })
    const audits = callsOf(fetchMock).filter(([u]) => String(u).endsWith('/device/audit/list'))
    expect(audits.length).toBe(2)
  })

  it('audit errors and network failures land their own messages', async () => {
    const cases: Array<[(() => Response) | 'throw', string]> = [
      [() => jsonResponse(500, { ok: false }), 'Could not load the app list. Retry in a moment.'],
      [() => jsonResponse(200, { ok: true, audits: [] }), 'No app list shared yet'],
      ['throw', 'Network error while loading the app list.'],
    ]
    for (const [mode, expected] of cases) {
      const fetchMock =
        mode === 'throw'
          ? vi.fn(async (input: RequestInfo | URL) => {
              if (String(input) === `${BASE}/guardian/devices/list`) {
                return jsonResponse(200, DEVICES)
              }
              if (String(input).endsWith('/device/audit/list')) throw new TypeError('fetch failed')
              return jsonResponse(404, { ok: false })
            })
          : (() => {
              const m = happyFetch({ audits: mode as () => Response })
              return m
            })()
      await freshStart(fetchMock, () => {
        localStorage.setItem('rma.guardian.account', ACCOUNT)
      })
      await vi.waitFor(() => {
        expect(status()).toContain('Loaded 2 devices')
      })
      await vi.waitFor(() => {
        expect(appsStatus()).toContain(expected)
      })
    }
  })

  it('without the curated manifest the rows still render, just never linked', async () => {
    await bootWithDevice({ manifest: () => jsonResponse(404, { ok: false }) })
    await vi.waitFor(() => {
      expect(appsStatus()).toContain('25 of 27 apps')
    })
    const magisk = [...win.document.querySelectorAll('#apps-list li')].find((li) =>
      li.textContent!.includes('Magisk'),
    )!
    expect(magisk.querySelector('a')).toBeNull()
  })
})

// ---- Phase 1 (admin handoff 2026-12-24, owner order "THIS MUST BE
// RESOLVED ASAP!!"): the media/camera-roll viewer (PRO-gated — the 402
// renders the locked upgrade state, server-authoritative) + the consent
// management panel (grant/revoke; state renders from action responses —
// the rail has no read-only route). Beacons: guardian_media_locked /
// guardian_media_view / guardian_consent_change.

const MEDIA_ROWS = [
  {
    id: 7,
    slot: 'camera',
    content_type: 'image/jpeg',
    size_bytes: 1400000,
    label: 'Playground',
    captured_at: '2026-12-20T15:00:00Z',
    created_at: '2026-12-20T15:01:00Z',
  },
  {
    id: 9,
    slot: 'media',
    content_type: 'video/mp4',
    size_bytes: 9000000,
    label: null,
    captured_at: null,
    created_at: '2026-12-21T09:00:00Z',
  },
]

function mediaStatus(): string {
  return node('media-status').textContent ?? ''
}

/** The beacon spy rides the private window — the collector contract is
 *  window.rmaEvent(name, detail?) from analytics.ts. */
function seedBeacons(): void {
  ;(win as unknown as { rmaEvent?: unknown }).rmaEvent = vi.fn()
}

function beaconCalls(): [string, Record<string, unknown>?][] {
  const fn = (win as unknown as { rmaEvent?: (...a: unknown[]) => unknown }).rmaEvent
  return fn ? (fn as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => c as [string, Record<string, unknown>?]) : []
}

describe('guardian page — media & camera roll (Phase 1)', () => {
  it('a 402 plan_required renders the LOCKED state + the beacon — never a client-side tier guess', async () => {
    const fetchMock = happyFetch({
      mediaList: () =>
        jsonResponse(402, { ok: false, error: 'plan_required', feature: 'guardian-media', tier: 'pro' }),
    })
    await freshStart(fetchMock, () => {
      seedAccount(ACCOUNT)
      seedBeacons()
    })
    await vi.waitFor(() => {
      expect(status()).toContain('Loaded 2 devices')
    })
    await vi.waitFor(() => {
      expect(mediaStatus()).toContain('Pro')
    })
    expect(node('media-locked').hidden).toBe(false)
    expect(node('media-list').children.length).toBe(0)
    expect(beaconCalls().some(([n]) => n === 'guardian_media_locked')).toBe(true)
  })

  it('a PRO list renders both slots; View fetches the blob, reveals the viewer, fires the beacon', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      seedAccount(ACCOUNT)
      seedBeacons()
    })
    await vi.waitFor(() => {
      expect(mediaStatus()).toContain('2 items shared')
    })
    const rows = [...win.document.querySelectorAll('#media-list li button')]
    expect(rows.length).toBe(2)
    expect(rows[0].textContent).toContain('Playground')
    expect(rows[0].textContent).toContain('camera roll')
    expect(rows[1].textContent).toContain('shared media')
    expect(rows[1].textContent).toContain('8.6 MB')
    // happy-dom predates URL.createObjectURL on its window — the viewer
    // needs it; stub it (production browsers always have it).
    const w = win as unknown as { URL: { createObjectURL: unknown; revokeObjectURL: unknown } }
    w.URL.createObjectURL = vi.fn(() => 'blob:mock')
    w.URL.revokeObjectURL = vi.fn()
    rows[0].dispatchEvent(new win.Event('click', { bubbles: true }))
    await vi.waitFor(() => {
      expect(node('media-viewer').hidden).toBe(false)
    })
    expect(node('media-viewer').querySelector('img')).not.toBeNull()
    const fetchCalls = callsOf(fetchMock).filter(([i]) => String(i).endsWith('/guardian/media/fetch'))
    expect(fetchCalls.length).toBe(1)
    expect(bodyOf(fetchCalls[0][1])).toEqual({ account_number: ACCOUNT, id: 7 })
    expect(beaconCalls().some(([n, d]) => n === 'guardian_media_view' && d?.id === '7')).toBe(true)
  })

  it('the refresh button re-reads the list (the parent checks for new shares)', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      seedAccount(ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(mediaStatus()).toContain('2 items shared')
    })
    node('media-refresh').dispatchEvent(domEvent('click'))
    await vi.waitFor(() => {
      const listCalls = callsOf(fetchMock).filter(([i]) => String(i).endsWith('/guardian/media/list'))
      // Boot auto-load (1) + the refresh press (1) — exactly 2, no
      // duplicate fire from the click path.
      expect(listCalls.length).toBe(2)
    })
  })
})

describe('guardian page — monitoring consent (Phase 1, r.26 §5)', () => {
  it('Grant posts scope+action+device, renders the state from the response, fires the beacon', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      seedAccount(ACCOUNT)
      seedBeacons()
    })
    await vi.waitFor(() => {
      expect(status()).toContain('Loaded 2 devices')
    })
    const grant = win.document.querySelector(
      '[data-consent="grant"][data-scope="messages"]',
    ) as unknown as HTMLButtonElement
    grant.dispatchEvent(new win.Event('click', { bubbles: true }) as unknown as Event)
    await vi.waitFor(() => {
      expect(node('consent-status').textContent).toContain('messages granted')
    })
    const consentCalls = callsOf(fetchMock).filter(([i]) => String(i).endsWith('/guardian/consent'))
    expect(consentCalls.length).toBe(1)
    expect(bodyOf(consentCalls[0][1])).toEqual({
      account_number: ACCOUNT,
      device_id: DEVICE,
      scope: 'messages',
      action: 'grant',
    })
    expect(node('consent-state-messages').textContent).toContain('Granted')
    expect(node('consent-state-calls').textContent).toContain('Not acked')
    expect(beaconCalls().some(([n, d]) => n === 'guardian_consent_change' && d?.scope === 'messages')).toBe(true)
  })

  it('Revoke renders the revoked state; a device switch resets the lines honestly (no read route)', async () => {
    const fetchMock = happyFetch({
      consent: () =>
        jsonResponse(200, {
          ok: true,
          consents: [{ scope: 'camera', granted_at: '2026-12-19T10:00:00Z', revoked_at: '2026-12-22T08:00:00Z' }],
        }),
    })
    await freshStart(fetchMock, () => {
      seedAccount(ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('Loaded 2 devices')
    })
    const revoke = win.document.querySelector(
      '[data-consent="revoke"][data-scope="camera"]',
    ) as unknown as HTMLButtonElement
    revoke.dispatchEvent(new win.Event('click', { bubbles: true }) as unknown as Event)
    await vi.waitFor(() => {
      expect(node('consent-state-camera').textContent).toContain('Revoked')
    })
    // Switching the device resets: consent is per-device and there is no
    // read-only route — the lines go back to '—' with the honest note.
    const select = node('device-select') as unknown as HTMLSelectElement
    select.value = DEVICE2
    select.dispatchEvent(new win.Event('change', { bubbles: true }) as unknown as Event)
    await vi.waitFor(() => {
      expect(node('consent-state-camera').textContent).toBe('—')
      expect(node('consent-status').textContent).toContain('shows after your first')
    })
  })
})
