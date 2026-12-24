// src/scripts/guardian.ts — /guardian page logic (framework-free).
//
// The Guardian Angel control page: account number → the devices paired to
// it → the selected device's details. The list comes from
// POST /v1/guardian/devices/list (contract:
// docs/HANDOFF-2026-11-25-guardian-device-list.md). Until the API team
// ships that route the call answers 404 not_found, and the page says so
// instead of pretending the account has no devices.
//
// Nothing here touches a phone: pairing, protection and the launcher icon
// are on-device actions in the Guardian Angel app.

import { fetchGuardianMedia, guardianConsent, listDeviceAudits, listGuardianDevices, listGuardianMedia } from '../lib/api.js'

const LS_ACCOUNT = 'rma.guardian.account'
const LS_DEVICE = 'rma.guardian.device'
const LS_SHOW_ALL = 'rma.guardian.showall'

/** Rows per page in the Installed-apps panel (owner order 2026-11-26). */
const APPS_PER_PAGE = 20

type GuardianDevice = {
  device_id?: string
  device_name?: string | null
  created_at?: string
}

type InstalledApp = {
  package?: string
  label?: string
  version?: string
  system?: boolean
}

/** The installed-app snapshot the app uploads (audit_type guardian-apps). */
type AppsSnapshot = {
  count?: number
  collected_at?: string
  apps?: InstalledApp[]
}

/** One media/camera-roll index row (POST /v1/guardian/media/list). The
 *  slot names the collector: 'media' (shared media) or 'camera' (the
 *  camera roll) — api src/lib/guardian-media.js MEDIA_SLOTS. */
type MediaRow = {
  id?: number
  slot?: string
  content_type?: string
  size_bytes?: number
  label?: string | null
  captured_at?: string | null
  created_at?: string
}

/** One consent row from a grant/revoke response (the rail has no
 *  read-only route — state renders from action responses). */
type ConsentRow = {
  scope?: string
  granted_at?: string | null
  revoked_at?: string | null
}

/** The four r.26 monitoring scopes — mirrors the api's CONSENT_SCOPES
 *  (src/lib/guardian.js); a drift here sends invalid_scope 400s. */
const CONSENT_SCOPES = ['messages', 'calls', 'media', 'camera']

/** "image/jpeg" → "photo" · "video/mp4" → "video" (row affordances stay
 *  human words; the raw type rides beside them for the technical reader). */
function mediaKind(contentType: string | undefined): 'photo' | 'video' | 'file' {
  if (contentType?.startsWith('image/')) return 'photo'
  if (contentType?.startsWith('video/')) return 'video'
  return 'file'
}

/** Bytes → "1.2 MB" / "340 KB" (camera-roll rows read as photos, not as
 *  numbers — but the size is the one honest signal a thumbnail-less list
 *  can give about what the blob holds). */
function formatBytes(bytes: number | undefined): string {
  const n = Number(bytes ?? 0)
  if (!n) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing #${id}`)
  return found as T
}

/** "3f2a9c1e-…" → "3f2a9c1e…" (UUIDs are long; the picker stays readable). */
function shortId(id: string): string {
  return `${id.slice(0, 8)}…`
}

/** ISO timestamp → "25 Nov 2026" (the page never shows a raw ISO string). */
function formatDate(iso: string | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

document.addEventListener('DOMContentLoaded', () => {
  const accountInput = el<HTMLInputElement>('account-number')
  const deviceSelect = el<HTMLSelectElement>('device-select')
  const loadBtn = el<HTMLButtonElement>('load-devices-btn')
  const statusEl = el<HTMLParagraphElement>('conn-status')
  const infoName = el<HTMLElement>('devinfo-name')
  const infoPaired = el<HTMLElement>('devinfo-paired')
  const infoId = el<HTMLElement>('devinfo-id')
  const appsFilter = el<HTMLInputElement>('apps-filter')
  const appsShowAll = el<HTMLInputElement>('apps-show-all')
  const appsPager = el<HTMLDivElement>('apps-pager')
  const appsPrev = el<HTMLButtonElement>('apps-prev')
  const appsNext = el<HTMLButtonElement>('apps-next')
  const appsPage = el<HTMLSpanElement>('apps-page')
  const appsRefresh = el<HTMLButtonElement>('apps-refresh')
  const appsStatus = el<HTMLParagraphElement>('apps-status')
  const appsList = el<HTMLUListElement>('apps-list')
  const consentRows = el<HTMLElement>('consent-rows')
  const consentStatus = el<HTMLParagraphElement>('consent-status')
  const mediaRefresh = el<HTMLButtonElement>('media-refresh')
  const mediaStatus = el<HTMLParagraphElement>('media-status')
  const mediaList = el<HTMLUListElement>('media-list')
  const mediaViewer = el<HTMLElement>('media-viewer')
  const mediaLocked = el<HTMLElement>('media-locked')

  let devices: GuardianDevice[] = []
  let apps: InstalledApp[] = []
  let appsWhen = ''
  let appsPageNo = 1
  /** Media index rows for the selected device (PRO accounts only — a
   *  Lite account never gets here; its 402 renders the locked state). */
  let mediaRows: MediaRow[] = []
  /** The live object URL for the blob being viewed — revoked the moment a
   *  new view replaces it (camera-roll blobs are whole photos; leaking the
   *  URLs leaks memory fast on a long browsing session). */
  let mediaUrl = ''
  /** Packages that have a curated /app/<package> page (dist/apps.json).
   *  Empty until the manifest loads; rows simply do not link before that. */
  let curated = new Set<string>()
  let curatedLoaded = false
  let loadedAccount = ''
  // Account whose request is in flight (prevents duplicate auto-loads).
  let loadingAccount = ''
  let autoLoadTimer = 0

  const storedAccount = localStorage.getItem(LS_ACCOUNT) ?? ''
  const storedDevice = localStorage.getItem(LS_DEVICE) ?? ''
  // ACCOUNT-ENTRY IS /account-ONLY (owner ruling 2026-12-22 + the
  // same-day clarifications): the field is DISABLED+READONLY and
  // PRE-POPULATED from the store /account writes — typed entry is
  // impossible; every flow below reads the STORE, never the field.
  accountInput.value = storedAccount

  function setAppsStatus(text: string, tone: 'ok' | 'warn' | 'muted'): void {
    appsStatus.textContent = text
    appsStatus.className =
      tone === 'ok'
        ? 'text-[1.05rem] text-ok'
        : tone === 'warn'
          ? 'text-[1.05rem] text-warn'
          : 'text-[1.05rem] text-body'
  }

  /** The apps the panel is showing right now: the "Show all apps" toggle
   *  first (a stock Pixel shares ~300 packages and nearly all of them are
   *  system ones, so the default view is user-installed apps only), then
   *  the text filter. Paging happens in renderApps. */
  function visibleApps(): InstalledApp[] {
    const needle = appsFilter.value.trim().toLowerCase()
    const hideSystem = !appsShowAll.checked
    return apps.filter((app) => {
      if (hideSystem && app.system) return false
      if (!needle) return true
      return (
        (app.label ?? '').toLowerCase().includes(needle) ||
        (app.package ?? '').toLowerCase().includes(needle)
      )
    })
  }

  function renderApps(): void {
    const needle = appsFilter.value.trim().toLowerCase()
    appsList.innerHTML = ''
    const matched = visibleApps()
    const pages = Math.max(1, Math.ceil(matched.length / APPS_PER_PAGE))
    appsPageNo = Math.min(Math.max(1, appsPageNo), pages)
    const start = (appsPageNo - 1) * APPS_PER_PAGE
    const shown = matched.slice(start, start + APPS_PER_PAGE)
    for (const app of shown) {
      const li = document.createElement('li')
      li.className = 'border-b border-line'
      // System apps never link: they are Android's own packages, there is
      // nothing for us to explain (owner ruling 2026-11-26). A user app links
      // only when a curated /app/<package> page exists — the manifest
      // (dist/apps.json) is the single source of truth, so a row can never
      // point at a 404.
      const linked = !app.system && curated.has(app.package ?? '')
      const row = document.createElement(linked ? 'a' : 'div')
      // Linked rows read as clickable: a tinted background, a brighter left
      // rule, and the "Details ›" affordance nudging right, all on the same
      // 150ms colour/transform transition. Unlinked rows stay inert — they
      // are not links, so they must not answer the pointer.
      row.className = linked
        ? 'group flex w-full flex-wrap items-baseline justify-between gap-x-3 rounded-[0.35rem] border-l-[3px] border-l-accent bg-raise py-[0.35rem] pl-2 pr-1 text-left no-underline transition-colors duration-150 hover:border-l-accent-hover hover:bg-accent/10 focus-visible:border-l-accent-hover focus-visible:bg-accent/10 active:border-l-accent-hover active:bg-accent/16'
        : 'flex w-full flex-wrap items-baseline justify-between gap-x-3 border-l-[3px] border-l-transparent py-[0.35rem] pl-2 pr-1 text-left'
      if (linked) row.setAttribute('href', `/app/${app.package}`)
      const name = document.createElement('span')
      // mr-auto parks the label on the left and lets the package name (and
      // "Details ›" after it) sit at the right edge — otherwise a linked row
      // pushes the package name into the middle while an unlinked row keeps it
      // right, so the package column zig-zags down the list.
      name.className = linked
        ? 'mr-auto font-semibold text-ink text-[1rem]'
        : 'mr-auto text-body text-[1rem]'
      name.textContent = app.label || app.package || '(unnamed)'
      const meta = document.createElement('span')
      meta.className = 'text-faint text-[0.85rem]'
      meta.textContent = `${app.package ?? ''}${app.system ? ' · system' : ''}`
      row.append(name, meta)
      if (linked) {
        const affordance = document.createElement('span')
        // Touch devices never fire :hover, so the press state (active:)
        // carries the same nudge — the row answers a finger as well as a
        // pointer (measured on the Pixel 5, 2026-11-26).
        affordance.className =
          'text-accent text-[0.85rem] font-semibold transition-transform duration-150 group-hover:translate-x-[2px] group-active:translate-x-[2px]'
        affordance.textContent = 'Details ›'
        row.append(affordance)
      }
      li.appendChild(row)
      appsList.appendChild(li)
    }
    if (!shown.length) {
      const li = document.createElement('li')
      li.className = 'text-faint text-[0.95rem] py-2'
      li.textContent = !apps.length
        ? ''
        : needle
          ? 'No app matches that filter.'
          : 'No user-installed apps on this device.'
      appsList.appendChild(li)
    }
    // The pager only exists when there is somewhere to go.
    appsPager.classList.toggle('hidden', pages <= 1)
    appsPrev.disabled = appsPageNo <= 1
    appsNext.disabled = appsPageNo >= pages
    appsPage.textContent = `Page ${appsPageNo} of ${pages}`
  }

  /** Read the build-time manifest of curated app pages. Failure is not an
   *  error the user needs to see: without it the list still renders, rows
   *  just do not link. */
  async function loadCurated(): Promise<void> {
    if (curatedLoaded) return
    curatedLoaded = true
    try {
      const res = await fetch('/apps.json', { headers: { accept: 'application/json' } })
      if (!res.ok) return
      const data = await res.json()
      if (Array.isArray(data?.packages)) {
        curated = new Set(data.packages.map((pkg: unknown) => String(pkg)))
      }
    } catch {
      /* no manifest → no links */
    }
  }

  /** Load the selected device's app inventory (audit_type guardian-apps). */
  async function loadApps(): Promise<void> {
    const account = loadedAccount || storedDigits()
    const deviceId = deviceSelect.value
    apps = []
    appsPageNo = 1
    renderApps()
    if (!account || account.length !== 16 || !deviceId) {
      setAppsStatus('Pick a device above.', 'muted')
      return
    }
    setAppsStatus('Loading the shared app list…', 'muted')
    try {
      const [res] = await Promise.all([listDeviceAudits(account, 'guardian-apps'), loadCurated()])
      if (!res.ok) {
        setAppsStatus('Could not load the app list. Retry in a moment.', 'warn')
        return
      }
      const row = (res.data?.audits ?? []).find(
        (audit: { device_id?: string }) => audit.device_id === deviceId,
      )
      const snapshot: AppsSnapshot | undefined = row?.snapshot
      apps = Array.isArray(snapshot?.apps) ? snapshot!.apps! : []
      if (!apps.length) {
        setAppsStatus(
          'No app list shared yet — open Guardian Angel on the phone (it shares one per launch).',
          'warn',
        )
        return
      }
      appsWhen = formatDate(snapshot?.collected_at)
      setAppsStatus(appsStatusText(), 'ok')
      renderApps()
    } catch {
      setAppsStatus('Network error while loading the app list.', 'warn')
    }
  }

  // ---- Monitoring consent (r.26 §5) — the account holder's management
  // surface. The rail is grant/revoke ONLY (no read route): the four
  // scopes render as actions, and each action's response carries the
  // full per-device state, which is what the state lines render from.

  function setConsentStatus(text: string, tone: 'ok' | 'warn' | 'muted'): void {
    consentStatus.textContent = text
    consentStatus.className =
      tone === 'ok'
        ? 'text-ok text-[1.05rem]'
        : tone === 'warn'
          ? 'text-warn text-[1.05rem]'
          : 'text-body text-[1.05rem]'
  }

  /** One scope row: the scope name, its state line, Grant + Revoke. The
   *  buttons carry data-* attributes — one delegated listener serves all
   *  eight, and a rebuild never needs re-binding. */
  function buildConsentRows(): void {
    consentRows.innerHTML = ''
    for (const scope of CONSENT_SCOPES) {
      const row = document.createElement('div')
      row.className = 'row flex-wrap items-baseline gap-x-3 gap-y-1'
      const name = document.createElement('span')
      name.className = 'font-semibold text-ink text-[1.05rem] w-24'
      name.textContent = scope
      const state = document.createElement('span')
      state.id = `consent-state-${scope}`
      state.className = 'text-faint text-[0.95rem] min-w-0 flex-1'
      state.textContent = '—'
      const grant = document.createElement('button')
      grant.type = 'button'
      grant.className = 'btn btn-sm'
      grant.dataset.consent = 'grant'
      grant.dataset.scope = scope
      grant.textContent = 'Grant'
      const revoke = document.createElement('button')
      revoke.type = 'button'
      revoke.className = 'btn btn-sm'
      revoke.dataset.consent = 'revoke'
      revoke.dataset.scope = scope
      revoke.textContent = 'Revoke'
      row.append(name, state, grant, revoke)
      consentRows.appendChild(row)
    }
  }

  /** State lines from a consent response's `consents` list. A scope with
   *  granted_at and no revoked_at is live; revoked_at set means refused;
   *  absent from the list means the phone never acked it. */
  function renderConsents(consents: ConsentRow[]): void {
    for (const scope of CONSENT_SCOPES) {
      const line = document.getElementById(`consent-state-${scope}`)
      if (!line) continue
      const row = consents.find((c) => c.scope === scope)
      if (row?.revoked_at) line.textContent = `Revoked ${formatDate(row.revoked_at)}`
      else if (row?.granted_at) line.textContent = `Granted ${formatDate(row.granted_at)}`
      else line.textContent = 'Not acked by the phone'
    }
  }

  /** Device switch: consent state is per-device and there is no read
   *  route — the lines reset to '—' and say so honestly. */
  function resetConsentState(): void {
    for (const scope of CONSENT_SCOPES) {
      const line = document.getElementById(`consent-state-${scope}`)
      if (line) line.textContent = '—'
    }
    setConsentStatus(
      'State per device shows after your first Grant or Revoke here — the phone originates every acknowledgement on-device.',
      'muted',
    )
  }

  async function doConsent(action: 'grant' | 'revoke', scope: string): Promise<void> {
    const account = loadedAccount || storedDigits()
    const deviceId = deviceSelect.value
    if (!account || account.length !== 16 || !deviceId) {
      setConsentStatus('Pick a device above first.', 'warn')
      return
    }
    setConsentStatus(`${action === 'grant' ? 'Granting' : 'Revoking'} ${scope}…`, 'muted')
    try {
      const res = await guardianConsent(account, deviceId, scope, action)
      window.rmaEvent?.('guardian_consent_change', { scope, action })
      if (res.ok && Array.isArray(res.data?.consents)) {
        renderConsents(res.data.consents)
        setConsentStatus(
          `${scope} ${action === 'grant' ? 'granted' : 'revoked'} — recorded for this device.`,
          'ok',
        )
      } else if (res.status === 400 && res.data?.error === 'invalid_scope') {
        setConsentStatus('That scope is not one the API knows — refresh the page.', 'warn')
      } else if (res.status === 404) {
        setConsentStatus('Device not found — refresh the device list above.', 'warn')
      } else {
        setConsentStatus('Could not record that — retry in a moment.', 'warn')
      }
    } catch {
      setConsentStatus('Network error while recording that.', 'warn')
    }
  }

  consentRows.addEventListener('click', (event) => {
    const target = event.target as HTMLElement
    const action = target.dataset.consent
    if (action === 'grant' || action === 'revoke') {
      const scope = target.dataset.scope ?? ''
      if (scope) void doConsent(action, scope)
    }
  })

  // ---- Media & camera roll (the PRO-gated viewer). The gate is
  // SERVER-AUTHORITATIVE: media/list answers 402 plan_required for a
  // Lite account and THAT answer renders the locked upgrade state — the
  // client never guesses the tier. A 403 consent_required means the
  // phone has not granted the scope yet — also rendered honestly.

  function setMediaStatus(text: string, tone: 'ok' | 'warn' | 'muted'): void {
    mediaStatus.textContent = text
    mediaStatus.className =
      tone === 'ok'
        ? 'text-ok text-[1.05rem]'
        : tone === 'warn'
          ? 'text-warn text-[1.05rem]'
          : 'text-body text-[1.05rem]'
  }

  /** Drop any live blob view (object URL included) — called on every
   *  reload and device switch so a stale photo can never linger. */
  function clearViewer(): void {
    if (mediaUrl) {
      URL.revokeObjectURL(mediaUrl)
      mediaUrl = ''
    }
    mediaViewer.innerHTML = ''
    mediaViewer.hidden = true
  }

  function renderMediaLocked(): void {
    clearViewer()
    mediaRows = []
    mediaList.innerHTML = ''
    mediaLocked.hidden = false
    window.rmaEvent?.('guardian_media_locked')
    setMediaStatus(
      'Camera-roll viewing needs Guardian Angel Pro — upgrade below.',
      'warn',
    )
  }

  function renderMedia(): void {
    mediaLocked.hidden = true
    mediaList.innerHTML = ''
    if (!mediaRows.length) {
      const li = document.createElement('li')
      li.className = 'text-faint text-[0.95rem] py-2'
      li.textContent = 'No media shared yet — the phone uploads while it is synced.'
      mediaList.appendChild(li)
      setMediaStatus('Nothing shared yet.', 'muted')
      return
    }
    for (const row of mediaRows) {
      const id = Number(row.id ?? 0)
      if (!id) continue
      const li = document.createElement('li')
      li.className = 'border-b border-line'
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.dataset.mediaId = String(id)
      btn.dataset.mediaType = row.content_type ?? ''
      btn.className =
        'group flex w-full flex-wrap items-baseline justify-between gap-x-3 rounded-[0.35rem] border-l-[3px] border-l-transparent py-[0.35rem] pl-2 pr-1 text-left transition-colors duration-150 hover:border-l-accent-hover hover:bg-accent/10 focus-visible:border-l-accent-hover focus-visible:bg-accent/10 active:border-l-accent-hover active:bg-accent/16'
      const label = document.createElement('span')
      label.className = 'mr-auto font-semibold text-ink text-[1rem]'
      label.textContent = row.label?.trim() || `${mediaKind(row.content_type)} ${id}`
      const meta = document.createElement('span')
      meta.className = 'text-faint text-[0.85rem]'
      const parts = [
        row.slot === 'camera' ? 'camera roll' : 'shared media',
        mediaKind(row.content_type),
        formatBytes(row.size_bytes),
      ]
      const when = row.captured_at || row.created_at
      if (when) parts.push(formatDate(when))
      meta.textContent = parts.join(' · ')
      const affordance = document.createElement('span')
      affordance.className =
        'text-accent text-[0.85rem] font-semibold transition-transform duration-150 group-hover:translate-x-[2px] group-active:translate-x-[2px]'
      affordance.textContent = 'View ›'
      btn.append(label, meta, affordance)
      li.appendChild(btn)
      mediaList.appendChild(li)
    }
    setMediaStatus(`${mediaRows.length} item${mediaRows.length === 1 ? '' : 's'} shared.`, 'ok')
  }

  async function loadMedia(): Promise<void> {
    const account = loadedAccount || storedDigits()
    const deviceId = deviceSelect.value
    clearViewer()
    mediaRows = []
    mediaLocked.hidden = true
    if (!account || account.length !== 16 || !deviceId) {
      mediaList.innerHTML = ''
      setMediaStatus('Pick a device above.', 'muted')
      return
    }
    setMediaStatus('Loading the shared roll…', 'muted')
    try {
      const res = await listGuardianMedia(account, deviceId)
      if (res.ok && Array.isArray(res.data?.media)) {
        mediaRows = res.data.media
        renderMedia()
      } else if (res.status === 402 && res.data?.error === 'plan_required') {
        renderMediaLocked()
      } else if (res.status === 403 && res.data?.error === 'consent_required') {
        mediaList.innerHTML = ''
        setMediaStatus(
          'The phone has not granted media consent yet — the on-device prompt originates every scope.',
          'warn',
        )
      } else {
        mediaList.innerHTML = ''
        setMediaStatus('Could not load the roll. Retry in a moment.', 'warn')
      }
    } catch {
      mediaList.innerHTML = ''
      setMediaStatus('Network error while loading the roll.', 'warn')
    }
  }

  /** Fetch one blob and view it: photos as <img>, videos as a native
   *  <video controls>, anything else as an honest no-preview line — the
   *  roll is photos and videos by design, but the row's content-type is
   *  the truth, not the design. */
  async function viewMedia(id: number, contentType: string): Promise<void> {
    const account = loadedAccount || storedDigits()
    if (!account || account.length !== 16 || !id) return
    setMediaStatus('Opening…', 'muted')
    try {
      const res = await fetchGuardianMedia(account, id)
      if (!res.ok) {
        setMediaStatus('Could not open that item — retry in a moment.', 'warn')
        return
      }
      const blob = await res.blob()
      clearViewer()
      mediaUrl = URL.createObjectURL(blob)
      window.rmaEvent?.('guardian_media_view', { id: String(id) })
      const kind = mediaKind(contentType)
      if (kind === 'photo') {
        const img = document.createElement('img')
        img.src = mediaUrl
        img.alt = 'Shared photo'
        img.className = 'max-h-[32rem] w-auto max-w-full rounded-[0.5rem]'
        mediaViewer.appendChild(img)
      } else if (kind === 'video') {
        const video = document.createElement('video')
        video.src = mediaUrl
        video.controls = true
        video.playsInline = true
        video.className = 'max-h-[32rem] w-auto max-w-full rounded-[0.5rem]'
        mediaViewer.appendChild(video)
      } else {
        const note = document.createElement('p')
        note.className = 'text-faint text-[0.95rem]'
        note.textContent = `No preview for this file type (${contentType || 'unknown'}).`
        mediaViewer.appendChild(note)
      }
      mediaViewer.hidden = false
      mediaViewer.scrollIntoView({ block: 'nearest' })
      setMediaStatus(`${mediaRows.length} item${mediaRows.length === 1 ? '' : 's'} shared.`, 'ok')
    } catch {
      setMediaStatus('Network error while opening that item.', 'warn')
    }
  }

  mediaList.addEventListener('click', (event) => {
    const target = event.target as HTMLElement
    const id = Number(target.dataset.mediaId ?? 0)
    if (id) void viewMedia(id, target.dataset.mediaType ?? '')
  })

  mediaRefresh.addEventListener('click', () => {
    void loadMedia()
  })

  function setStatus(text: string, tone: 'ok' | 'warn' | 'muted'): void {
    statusEl.textContent = text
    statusEl.className =
      tone === 'ok'
        ? 'text-[1.15rem] text-ok'
        : tone === 'warn'
          ? 'text-[1.15rem] text-warn'
          : 'text-[1.15rem] text-body'
  }

  function option(value: string, label: string): HTMLOptionElement {
    const opt = document.createElement('option')
    opt.value = value
    opt.textContent = label
    return opt
  }

  function showDevice(device: GuardianDevice | null): void {
    infoName.textContent = device?.device_name || (device ? 'Unnamed device' : '—')
    infoPaired.textContent = formatDate(device?.created_at)
    infoId.textContent = device?.device_id || '—'
    if (device?.device_id) localStorage.setItem(LS_DEVICE, device.device_id)
  }

  /** Fill the picker; selection order: the last device used here, else the
   *  first row. */
  function setDevices(list: GuardianDevice[]): void {
    devices = list
    deviceSelect.innerHTML = ''
    const seen = new Set<string>()
    for (const device of list) {
      const id = String(device.device_id ?? '')
      if (!id || seen.has(id)) continue
      seen.add(id)
      const name = device.device_name || 'Guardian device'
      deviceSelect.appendChild(option(id, `${name} — ${shortId(id)}`))
    }
    if (!deviceSelect.options.length) {
      deviceSelect.appendChild(option('', 'No devices on this account yet'))
      showDevice(null)
      return
    }
    const preferred = [storedDevice].find((id) => id && seen.has(id))
    deviceSelect.value = preferred ?? deviceSelect.options[0].value
    showDevice(list.find((d) => d.device_id === deviceSelect.value) ?? null)
  }

  function storedDigits(): string {
    return (localStorage.getItem(LS_ACCOUNT) ?? '').replace(/[^0-9]/g, '')
  }

  async function loadDevices(): Promise<void> {
    const account = storedDigits()
    if (account.length !== 16) {
      setStatus(
        'Create an account (or look yours up) on the account page — rootmyandroid.com/account — then return here.',
        'warn',
      )
      return
    }
    loadBtn.disabled = true
    loadingAccount = account
    setStatus('Loading devices…', 'muted')
    try {
      const res = await listGuardianDevices(account)
      if (res.ok) {
        const list: GuardianDevice[] = res.data?.devices ?? []
        setDevices(list)
        loadedAccount = account
        void loadApps()
        void loadMedia()
        resetConsentState()
        setStatus(
          list.length === 1
            ? 'Device loaded — see below.'
            : list.length
              ? `Loaded ${list.length} devices — pick one below.`
              : 'No devices on this account yet — sync one in the Guardian Angel app.',
          list.length ? 'ok' : 'warn',
        )
      } else if (res.status === 404 && res.data?.error === 'account_not_found') {
        loadedAccount = ''
        setDevices([])
        setStatus('Account not found — check the 16-digit number.', 'warn')
      } else if (res.status === 429) {
        loadedAccount = ''
        setStatus('Too many list requests — wait a minute, then retry.', 'warn')
      } else if (res.status === 404) {
        loadedAccount = ''
        // A 404 WITHOUT account_not_found means the route itself is missing
        // (rollback, wrong host). The route shipped 2026-11-25
        // (docs/HANDOFF-REPLY-2026-11-25-guardian-device-list.md).
        loadedAccount = ''
        setDevices([])
        setStatus(
          'Device list unavailable — the API answered 404. Retry after the next deploy.',
          'warn',
        )
      } else {
        loadedAccount = ''
        setStatus('Could not load devices. Retry in a moment.', 'warn')
      }
    } catch {
      loadedAccount = ''
      setStatus('Network error. Is the API reachable?', 'warn')
    } finally {
      loadingAccount = ''
      loadBtn.disabled = false
    }
  }

  loadBtn.addEventListener('click', () => {
    void loadDevices()
  })

  deviceSelect.addEventListener('change', () => {
    showDevice(devices.find((d) => d.device_id === deviceSelect.value) ?? null)
    void loadApps()
    void loadMedia()
    resetConsentState()
  })

  /** "268 of 315 apps · shared 26 Nov 2026" — the shown count always
   *  matches the rows below it, so a filter or the system toggle can never
   *  leave a stale total on screen. */
  function appsStatusText(): string {
    const matched = visibleApps()
    const pages = Math.max(1, Math.ceil(matched.length / APPS_PER_PAGE))
    const parts = [`${matched.length} of ${apps.length} apps`]
    const needle = appsFilter.value.trim()
    if (needle) parts.push(`filter: ${needle}`)
    if (pages > 1) parts.push(`page ${appsPageNo} of ${pages}`)
    parts.push(`shared ${appsWhen || '—'}`)
    return parts.join(' · ')
  }

  appsFilter.addEventListener('input', () => {
    appsPageNo = 1
    renderApps()
    if (apps.length) setAppsStatus(appsStatusText(), 'ok')
  })

  appsShowAll.addEventListener('change', () => {
    localStorage.setItem(LS_SHOW_ALL, appsShowAll.checked ? '1' : '0')
    appsPageNo = 1
    renderApps()
    if (apps.length) setAppsStatus(appsStatusText(), 'ok')
  })

  /** Page moves keep the list in view — a Next press at the bottom of a
   *  full page otherwise leaves the new page's top above the viewport. */
  function goToPage(next: number): void {
    appsPageNo = next
    renderApps()
    if (apps.length) setAppsStatus(appsStatusText(), 'ok')
    appsList.scrollIntoView({ block: 'nearest' })
  }

  appsPrev.addEventListener('click', () => {
    goToPage(appsPageNo - 1)
  })

  appsNext.addEventListener('click', () => {
    goToPage(appsPageNo + 1)
  })

  appsRefresh.addEventListener('click', () => {
    void loadApps()
  })

  // Default: user-installed apps only — system packages are ~95% of a stock
  // Pixel's list and drown the view. "Show all apps" flips it, and the
  // choice sticks, so the panel opens the way it was left.
  appsShowAll.checked = localStorage.getItem(LS_SHOW_ALL) === '1'

  // The consent rows are static markup built once — the delegated listener
  // above serves every Grant/Revoke press.
  buildConsentRows()

  // Returning user: one request on load, so the page lands on their device.
  if (storedAccount.replace(/[^0-9]/g, '').length === 16) {
    void loadDevices()
  } else {
    setDevices([])
  }
})
