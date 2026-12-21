// @vitest-environment happy-dom
// src/scripts/downloads.test.ts — boundary tests for the /downloads
// sideloading modal: the three-step explanation before an APK download, the
// per-app funnel events, and the Continue anchor carrying the SAME href
// (navigation stays a plain anchor click). Coverage plan Phase 3 (admin
// handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const PAGE = `
<a id="apk-1" data-apk-link href="/files/rootmyandroid.apk"
   data-rma-event-detail="app" data-apk-file="app-release.apk" data-apk-name="Root My Android">get</a>
<a id="apk-2" data-apk-link href="/files/rootz.apk"
   data-rma-event-detail="rootz" data-apk-file="rootz-release.apk" data-apk-name="Rootz">get</a>
<div id="sideload-modal" class="hidden">
  <span id="sideload-app"></span>
  <a id="sideload-continue" href="#">Continue</a>
  <button id="sideload-cancel">Cancel</button>
</div>
`

let win: Window = new Window()

async function freshStart(): Promise<void> {
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  ;(win as unknown as { rmaEvent: unknown }).rmaEvent = vi.fn()
  win.document.body.innerHTML = PAGE
  await import('./downloads')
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

const events = (): unknown[][] =>
  (win as unknown as { rmaEvent: ReturnType<typeof vi.fn> }).rmaEvent.mock.calls
const modal = (): HTMLElement => node('sideload-modal')

describe('downloads sideload modal', () => {
  it('an APK click opens the modal: label, continue href, funnel detail app/file', async () => {
    await freshStart()
    ;(node('apk-1') as HTMLAnchorElement).click()
    expect(modal().classList.contains('flex')).toBe(true)
    expect(modal().classList.contains('hidden')).toBe(false)
    expect(node('sideload-app').textContent).toBe('Root My Android')
    expect((node('sideload-continue') as HTMLAnchorElement).getAttribute('href')).toBe(
      '/files/rootmyandroid.apk',
    )
    // The dashboard breakdown key: "<app slug>/<file>".
    expect(node('sideload-continue').dataset.rmaEventDetail).toBe('app/app-release.apk')
    expect(events()).toContainEqual(['apk_sideload_modal_open', { app: 'app' }])
    // The continue anchor has the STATIC download event name for the
    // analytics per-element binding; the module never overwrites the name.
    expect(node('sideload-continue').dataset.rmaEvent).toBeUndefined()
  })

  it('the second APK swaps the modal to its own href, label, and detail', async () => {
    await freshStart()
    ;(node('apk-1') as HTMLAnchorElement).click()
    ;(node('apk-2') as HTMLAnchorElement).click()
    expect((node('sideload-continue') as HTMLAnchorElement).getAttribute('href')).toBe('/files/rootz.apk')
    expect(node('sideload-app').textContent).toBe('Rootz')
    expect(node('sideload-continue').dataset.rmaEventDetail).toBe('rootz/rootz-release.apk')
  })

  it('cancel closes with its event; backdrop and Escape close without one', async () => {
    await freshStart()
    ;(node('apk-1') as HTMLAnchorElement).click()
    ;(node('sideload-cancel') as HTMLButtonElement).click()
    expect(modal().classList.contains('hidden')).toBe(true)
    expect(events()).toContainEqual(['apk_sideload_cancel', { app: 'app' }])

    // Backdrop: a click whose target IS the modal root closes silently
    // (no cancel event).
    ;(node('apk-1') as HTMLAnchorElement).click()
    const before = events().length
    modal().dispatchEvent(new win.Event('click') as unknown as Event)
    expect(modal().classList.contains('hidden')).toBe(true)
    expect(events().length).toBe(before)

    // Escape closes too.
    ;(node('apk-1') as HTMLAnchorElement).click()
    win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }))
    expect(modal().classList.contains('hidden')).toBe(true)
  })

  it('Continue hides the modal and fires the continue event — the anchor itself navigates', async () => {
    await freshStart()
    ;(node('apk-1') as HTMLAnchorElement).click()
    ;(node('sideload-continue') as HTMLAnchorElement).click()
    expect(modal().classList.contains('hidden')).toBe(true)
    expect(events()).toContainEqual(['apk_sideload_continue', { app: 'app' }])
    // The href survived for the real navigation (analytics' download event
    // fires on the same anchor).
    expect((node('sideload-continue') as HTMLAnchorElement).getAttribute('href')).toBe(
      '/files/rootmyandroid.apk',
    )
  })
})
