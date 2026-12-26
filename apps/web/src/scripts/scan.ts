// src/scripts/scan.ts — /scan page logic (framework-free).
// Connects to a PHYSICAL Android device over USB — ADB via WebUSB, 100%
// client-side: the browser IS the ADB host (HANDOFF.md §10.2). Collects
// READ-ONLY facts only (getprop dump, package list, su presence check —
// never writes, never flashes, never executes su; HANDOFF §10.4 and
// AGENTS.md rule 6 apply unconditionally), analyzes them with the pure core
// in src/lib/scan-report.ts, and renders the report on the page.
// Nothing is transmitted (HANDOFF §10.6) — the only network calls are the
// standard first-party analytics beacons (analytics.ts).
//
// Library API surface verified against the installed type definitions:
//   @yume-chan/adb 2.6.4, @yume-chan/adb-daemon-webusb 2.3.2,
//   @yume-chan/adb-credential-web 2.1.0 (node_modules/@yume-chan/*/esm/*.d.ts).
import { Adb, AdbDaemonTransport } from '@yume-chan/adb'
import {
  AdbDaemonWebUsbDevice,
  AdbDaemonWebUsbDeviceManager,
} from '@yume-chan/adb-daemon-webusb'
import AdbWebCredentialStore from '@yume-chan/adb-credential-web'
import { analyzeDevice, parseGetprop, parsePmListPackages, rootReadiness } from '../lib/scan-report'
import { saveAudit } from '../lib/api.js'
import type { RawDeviceFacts, ScanReport } from '../lib/scan-report'

function $(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el
}

const connectPanel = $('connect-panel')
const connectBtn = $('connect-btn') as HTMLButtonElement
const noWebusb = $('no-webusb')
const statusPanel = $('status')
const progressList = $('progress')
const errorBox = $('error')
const reportBox = $('report')
// The completed scan, kept for the explicit save flow — the report never
// leaves this browser until the visitor enters an account number.
let currentReport: ScanReport | null = null

function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ] as string
  )
}

// ---- dashboard rendering -----------------------------------------------------
// Every dynamic value passes through escapeHtml. Colors only visualize states
// the report already computed (bootloader state, verified-boot color name,
// patch age) — no new device claims are introduced here.

type Tone = 'ok' | 'info' | 'warn' | 'danger' | 'dim'

// Full class strings (never interpolated fragments) so the Tailwind scanner
// sees every utility literally in this file.
const TONE_TILE_BORDER: Record<Tone, string> = {
  ok: 'border-t-ok',
  info: 'border-t-accent',
  warn: 'border-t-warn',
  danger: 'border-t-danger',
  dim: 'border-t-faint',
}
const TONE_DOT: Record<Tone, string> = {
  ok: 'bg-ok shadow-[0_0_6px_var(--color-ok)]',
  info: 'bg-accent shadow-[0_0_6px_var(--color-accent)]',
  warn: 'bg-warn shadow-[0_0_6px_var(--color-warn)]',
  danger: 'bg-danger shadow-[0_0_6px_var(--color-danger)]',
  dim: 'bg-faint',
}
const TONE_STROKE: Record<Tone, string> = {
  ok: 'stroke-ok',
  info: 'stroke-accent',
  warn: 'stroke-warn',
  danger: 'stroke-danger',
  dim: 'stroke-faint',
}
const TONE_TEXT: Record<Tone, string> = {
  ok: 'text-ok',
  info: 'text-accent',
  warn: 'text-warn',
  danger: 'text-danger',
  dim: 'text-ink',
}

function chip(v: string): string {
  return `<span class="rounded-full border border-line bg-inset px-[0.65rem] py-[0.2rem] font-mono text-[0.78rem] text-dim">${escapeHtml(v)}</span>`
}

// Semicircle gauge geometry: viewBox 200x120, center (100,100), r=80 — the
// arc length of the half-circle is π·80 ≈ 251.33.
const GAUGE_LEN = Math.PI * 80

function gaugeTick(days: number): string {
  const a = (Math.min(days, 365) / 365) * Math.PI
  const x1 = 100 - 74 * Math.cos(a)
  const y1 = 100 - 74 * Math.sin(a)
  const x2 = 100 - 66 * Math.cos(a)
  const y2 = 100 - 66 * Math.sin(a)
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" />`
}

// Meter color thresholds are a DISPLAY heuristic only (labeled as such in the
// rendered caption) — not a security audit.
function patchTone(ageDays: number | null): Tone {
  if (ageDays === null) return 'dim'
  if (ageDays < 90) return 'ok'
  if (ageDays <= 180) return 'warn'
  return 'danger'
}

function renderGauge(report: ScanReport): string {
  const age = report.patchAgeDays
  const tone = patchTone(age)
  const frac = age === null ? 0 : Math.min(age / 365, 1)
  const center =
    age === null
      ? `<div class="text-[2.2rem] font-bold leading-none">?</div><div class="mt-[0.25rem] text-[0.72rem] uppercase tracking-[0.06em] text-faint">patch age unknown</div>`
      : `<div class="text-[2.2rem] font-bold leading-none" data-countup="${age}">${age}</div><div class="mt-[0.25rem] text-[0.72rem] uppercase tracking-[0.06em] text-faint">days since patch</div>`
  const dateLine =
    report.securityPatch === null
      ? 'security patch: unknown'
      : `patch: ${report.securityPatch}`
  return `<div class="text-center">
    <div class="relative mx-auto max-w-[240px]">
      <svg viewBox="0 0 200 120" role="img" aria-label="Security patch age gauge" class="block w-full">
        <path class="fill-none stroke-inset" stroke-width="12" stroke-linecap="round" d="M 20 100 A 80 80 0 0 1 180 100" />
        <path class="fill-none ${TONE_STROKE[tone]} transition-[stroke-dasharray] duration-[900ms] ease-in-out motion-reduce:transition-none" stroke-width="12" stroke-linecap="round" d="M 20 100 A 80 80 0 0 1 180 100" style="stroke-dasharray: 0 ${GAUGE_LEN.toFixed(2)}" data-target="${(frac * GAUGE_LEN).toFixed(2)}" />
        <g class="stroke-line" stroke-width="2">${[0, 90, 180, 270, 365].map(gaugeTick).join('')}</g>
      </svg>
      <div class="pointer-events-none absolute inset-x-0 bottom-[0.35rem]">${center}</div>
    </div>
    <div class="mx-auto mt-[0.15rem] flex max-w-[240px] justify-between font-mono text-[0.85rem] text-faint"><span>0d</span><span>365d</span></div>
    <div class="mt-[0.35rem] text-[0.85rem] text-faint">${escapeHtml(dateLine)}</div>
  </div>`
}

// AOSP verified-boot state names ARE colors (green/orange/yellow/red) — map
// each name to its same-named tone; anything else stays neutral.
function verifiedBootTone(state: string): Tone {
  switch (state) {
    case 'green':
      return 'ok'
    case 'orange':
    case 'yellow':
      return 'warn'
    case 'red':
      return 'danger'
    default:
      return 'dim'
  }
}

function tile(tone: Tone, label: string, state: string, caption: string): string {
  return `<div class="rounded-[0.65rem] border border-line border-t-[3px] ${TONE_TILE_BORDER[tone]} bg-inset px-[1rem] py-[0.9rem]">
    <div class="flex items-center gap-[0.45rem]"><span class="h-[8px] w-[8px] rounded-full ${TONE_DOT[tone]} animate-pulse-dot motion-reduce:animate-none"></span><span class="text-[0.72rem] uppercase tracking-[0.06em] text-faint">${escapeHtml(label)}</span></div>
    <div class="mt-[0.4rem] text-[1.35rem] font-bold capitalize ${TONE_TEXT[tone]}">${escapeHtml(state)}</div>
    <div class="mt-[0.3rem] text-[0.85rem] text-faint">${caption}</div>
  </div>`
}

function show(el: HTMLElement, msg: string): void {
  el.textContent = msg
  el.hidden = !msg
}

// §10.5.7 — the device-busy case is a STOP-EVERYTHING alert (owner order
// 2026-12-22): a full-screen overlay — tinted, blurred backdrop, centered
// card — that cannot be missed, instead of a line buried in the connect
// panel. The inline error box keeps the same guidance for after the
// dismiss. One overlay at a time; backdrop tap, Esc or the button
// closes it. Reachable only on desktop WebUSB browsers, so focusing the
// dismiss button moves keyboard focus into the dialog (a11y) with no
// on-screen-keyboard risk.
// A CLI command chip with its own click-to-copy icon (owner order
// 2026-12-22): clipboard write, ✓ feedback, and the house fallback —
// on a blocked clipboard the command text gets SELECTED so Ctrl+C
// works (same posture as the support code row).
function commandChip(cmd: string): HTMLSpanElement {
  const wrap = document.createElement('span')
  wrap.className = 'scan-cmd'
  const code = document.createElement('code')
  code.textContent = cmd
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.className = 'scan-alert-copy'
  copy.setAttribute('aria-label', `Copy command: ${cmd}`)
  copy.title = 'Copy'
  const COPY_ICON =
    '<svg viewBox="0 0 16 16" aria-hidden="true" class="h-[0.85rem] w-[0.85rem]" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3.5V9A1.5 1.5 0 0 0 4 10.5h2"/></svg>'
  copy.innerHTML = COPY_ICON
  copy.addEventListener('click', () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(cmd)
        copy.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" class="h-[0.85rem] w-[0.85rem]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.5 3.5L13 5"/></svg>'
        copy.classList.add('scan-alert-copy-done')
        copy.setAttribute('aria-label', `Copied: ${cmd}`)
        window.rmaEvent?.('scan_copy_command')
        setTimeout(() => {
          copy.innerHTML = COPY_ICON
          copy.classList.remove('scan-alert-copy-done')
          copy.setAttribute('aria-label', `Copy command: ${cmd}`)
        }, 1600)
      } catch {
        // Clipboard blocked — select the visible command text instead.
        const range = document.createRange()
        range.selectNodeContents(code)
        const sel = window.getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
        copy.title = 'Press Ctrl+C'
      }
    })()
  })
  wrap.append(code, copy)
  return wrap
}

function showBusyAlert(): void {
  document.querySelector('.scan-alert-overlay')?.remove()
  const overlay = document.createElement('div')
  overlay.className = 'scan-alert-overlay'
  overlay.setAttribute('role', 'alertdialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-labelledby', 'scan-alert-title')
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove()
  })
  const escClose = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      overlay.remove()
      document.removeEventListener('keydown', escClose)
    }
  }
  document.addEventListener('keydown', escClose)
  const card = document.createElement('div')
  card.className = 'scan-alert'
  const title = document.createElement('h2')
  title.id = 'scan-alert-title'
  // Owner order 2026-12-22: the BLOCKED emoji rides the title.
  title.textContent = 'Device is busy 🛑'
  const text = document.createElement('p')
  text.append('Another browser tab or program already holds this device’s USB interface. Close it and try again. If a local ADB server is running, check with ')
  text.append(commandChip('adb devices'))
  text.append(', stop it with ')
  text.append(commandChip('adb kill-server'))
  text.append(', and retry.')
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'btn btn-primary scan-alert-dismiss'
  btn.textContent = 'Got it'
  btn.addEventListener('click', () => overlay.remove())
  card.append(title, text, btn)
  overlay.appendChild(card)
  document.body.appendChild(overlay)
  btn.focus()
}

function progress(msg: string): void {
  const li = document.createElement('li')
  li.className =
    "relative pl-[1.4rem] animate-scan-in motion-reduce:animate-none before:absolute before:left-0 before:font-bold before:text-ok before:content-['✓']"
  li.textContent = msg
  progressList.appendChild(li)
}

// Run a READ-ONLY shell command and return stdout as text. Prefers the shell
// protocol (separate stdout/stderr + exit code); falls back to the legacy
// protocol (mixed output) on devices without shell v2 support. (API surface
// verified against @yume-chan/adb 2.6.4: AdbSubprocessService.shellProtocol
// is `undefined` when the device lacks the shell_v2 feature.)
async function runShellText(adb: Adb, command: string): Promise<string> {
  const shell = adb.subprocess.shellProtocol
  if (shell) {
    const r = await shell.spawnWaitText(command)
    return r.stdout
  }
  return adb.subprocess.noneProtocol.spawnWaitText(command)
}

// READ-ONLY collection (HANDOFF §10.4). Each step surfaces in the progress
// list as it resolves (§10.5.4).
async function collectFacts(adb: Adb): Promise<RawDeviceFacts> {
  progress('Reading system properties (getprop)…')
  const getpropText = await runShellText(adb, 'getprop')

  progress('Listing installed packages (pm list packages — read-only)…')
  const pmText = await runShellText(adb, 'pm list packages')

  progress('Checking for an su binary (command -v su — su is never executed)…')
  const suText = await runShellText(adb, 'command -v su')

  return {
    getprop: parseGetprop(getpropText),
    pmListPackages: parsePmListPackages(pmText),
    suPath: suText.trim() || null,
  }
}

// ---- The explicit save flow (the web-scanner scan signal) -----------------
// The referral scan milestone's web half (api lane §3: "wire it when the
// web scanner gains an api call") + the audit-slot semantics verified at
// source in their working tree: audit_type 'device' is the app's
// device-scan class (fires the referral milestone); r.46 — device-type
// saves stay FREE for all accounts (verified live 2026-12-20: planless
// account, HTTP 201 charged:0; the earlier "any-Guardian required (402)"
// note was the never-built gates-addendum expectation — wrong); the first
// save into a (device, audit_type) slot rides the audit_report service
// charge — currently a 0-charge stub, so NO price copy is shown until the
// api lane activates it. The device id is derived (SHA-256 of the build
// fingerprint) so refreshes land in the same slot.
const readyPanel = $('ready-panel')
const romCatalog = $('rom-catalog')
const savePanel = $('save-panel')
const saveAccountInput = $('save-account') as HTMLInputElement
const saveBtn = $('save-btn') as HTMLButtonElement
const saveMsg = $('save-msg')

async function deriveDeviceId(fingerprint: string, model: string): Promise<string> {
  const bytes = new TextEncoder().encode(`web-scan:${fingerprint}:${model}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return (
    'web-' +
    Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16)
  )
}

function saveSay(text: string, ok: boolean): void {
  saveMsg.hidden = false
  saveMsg.className = ok ? 'small mt-2 mb-0 text-ok' : 'small mt-2 mb-0'
  saveMsg.textContent = text
}

saveBtn.addEventListener('click', () => {
  void (async () => {
    const report = currentReport
    if (report === null) return
    // Fail-proof source: the store — never the (disabled) field.
    const account = (() => {
      try {
        return (localStorage.getItem('rma.guardian.account') ?? '').replace(/\D/g, '')
      } catch {
        return ''
      }
    })()
    if (!/^\d{16}$/.test(account)) {
      saveSay(
        'Create an account (or look yours up) on the account page — rootmyandroid.com/account — then scan again to save.',
        false,
      )
      return
    }
    saveBtn.disabled = true
    saveSay('Saving…', false)
    try {
      const res = await saveAudit({
        accountNumber: account,
        deviceId: await deriveDeviceId(report.fingerprint, report.model),
        auditType: 'device',
        deviceName: `${report.brand} ${report.model}`.trim(),
        collectedAt: new Date().toISOString(),
        snapshot: { kind: 'web-scan', report },
      })
      if (res.ok) {
        window.rmaEvent?.('scan_report_saved', {})
        saveSay('Report saved to your account — it appears with your device audits.', true)
      } else if (res.status === 402) {
        saveSay(
          'Saving reports requires an active Guardian plan (Lite or Pro). Plans are on the account page: rootmyandroid.com/account',
          false,
        )
      } else if (res.status === 404) {
        saveSay('Account not found. Check the number and try again.', false)
      } else if (res.status === 413) {
        saveSay('This report is too large to save. The scan itself stays in your browser.', false)
      } else {
        saveSay('Could not save the report. Please try again in a moment.', false)
      }
    } catch {
      saveSay('Network error. Is the API reachable?', false)
    } finally {
      saveBtn.disabled = false
    }
  })()
})

function spacedAccount(digits: string): string {
  return digits.replace(/(.{4})(?=.)/g, '$1 ')
}

// ACCOUNT-ENTRY IS /account-ONLY (owner ruling 2026-12-22 + the
// same-day clarifications): the field below is DISABLED+READONLY and
// PRE-POPULATED from the store /account writes — typed entry is
// impossible, and NO account is ever created or accepted here. No
// store → the honest account-page note; the visitor signs in there.
function ensureSaveAccountNumber(): void {
  let stored = ''
  try {
    stored = localStorage.getItem('rma.guardian.account') ?? ''
  } catch {
    /* storage unavailable — the honest note below */
  }
  if (/^\d{16}$/.test(stored)) {
    saveAccountInput.value = spacedAccount(stored)
    saveSay('Using the account saved on this device.', true)
    return
  }
  saveSay(
    'Create an account (or look yours up) on the account page — rootmyandroid.com/account — then scan again to save.',
    false,
  )
}

function renderReport(report: ScanReport): void {
  // --- Device hero ------------------------------------------------------------
  const heroChips = [report.codename, report.hardware, report.abi]
    .filter((v) => v !== 'unknown')
    .map(chip)
    .join('')
  $('report-device').innerHTML = `<div class="flex items-center justify-between gap-[1rem]">
    <div>
      <div class="text-[1.8rem] font-bold capitalize tracking-[-0.01em]">${escapeHtml(report.brand)} ${escapeHtml(report.model)}</div>
      <div class="mt-[0.15rem] text-[0.85rem] capitalize text-faint">${escapeHtml(report.manufacturer)}</div>
      <div class="mt-[0.7rem] flex flex-wrap gap-[0.4rem]">${heroChips}</div>
    </div>
    <svg viewBox="0 0 48 80" aria-hidden="true" class="h-[120px] w-[72px] flex-none fill-inset stroke-faint stroke-2">
      <rect x="6" y="4" width="36" height="72" rx="8" />
      <line x1="18" y1="10" x2="30" y2="10" stroke-linecap="round" />
      <line x1="14" y1="68" x2="34" y2="68" stroke-linecap="round" />
    </svg>
  </div>`

  // --- Build: patch-age gauge + version stats ---------------------------------
  $('report-build').innerHTML = `<div class="grid grid-cols-1 items-center gap-[1.25rem] min-[640px]:grid-cols-[240px_1fr]">
    ${renderGauge(report)}
    <div class="grid grid-cols-2 gap-[0.9rem]">
      <div class="rounded-[0.65rem] border border-line bg-inset px-[1rem] py-[0.9rem] transition-colors hover:border-faint"><div class="text-[1.9rem] font-bold">${escapeHtml(report.androidRelease)}</div><div class="text-[0.72rem] uppercase tracking-[0.06em] text-faint">Android</div></div>
      <div class="rounded-[0.65rem] border border-line bg-inset px-[1rem] py-[0.9rem] transition-colors hover:border-faint"><div class="text-[1.9rem] font-bold">${report.sdk === null ? '?' : report.sdk}</div><div class="text-[0.72rem] uppercase tracking-[0.06em] text-faint">SDK level</div></div>
    </div>
  </div>
  <div class="mt-[1rem] flex flex-wrap items-baseline gap-[0.6rem] text-[0.9rem] text-dim"><span class="text-[0.75rem] uppercase tracking-[0.06em] text-faint">Build tags</span>${chip(report.buildTags)}</div>
  <div class="mt-[1rem] text-[0.75rem] uppercase tracking-[0.06em] text-faint">Build fingerprint</div>
  <div class="mt-[0.35rem] overflow-x-auto break-all rounded-[0.5rem] border border-line bg-inset px-[0.8rem] py-[0.6rem] font-mono text-[0.8rem] text-dim">${escapeHtml(report.fingerprint)}</div>
  <p class="mt-[1rem] text-[0.85rem] text-faint">Meter colors are a display heuristic (green &lt; 90 days, amber 90–180, red &gt; 180) — not a security audit.</p>`

  // --- Bootloader / verified boot: three status tiles --------------------------
  // Captions only restate what the report's next-steps logic and the detection
  // comments already imply — no new device claims.
  const bootTone: Tone =
    report.bootloader.state === 'unlocked'
      ? 'ok'
      : report.bootloader.state === 'locked'
        ? 'info'
        : 'dim'
  const bootCaption =
    report.bootloader.state === 'unlocked'
      ? 'The ROM catalog is your next step — see below.'
      : report.bootloader.state === 'locked'
        ? 'The bootloader guide below is the next step.'
        : "Couldn't be verified — reported unknown, never a guess."
  const oemLabel =
    report.oemUnlockAllowed === null
      ? 'unknown'
      : report.oemUnlockAllowed
        ? 'allowed'
        : 'not allowed'
  const evidence =
    report.bootloader.evidence.length > 0
      ? `<div class="mt-[0.9rem] overflow-x-auto break-all rounded-[0.5rem] border border-line bg-inset px-[0.8rem] py-[0.6rem] font-mono text-[0.8rem] text-faint">${escapeHtml(report.bootloader.evidence.join(' · '))}</div>`
      : ''
  $('report-boot').innerHTML = `<div class="grid grid-cols-1 gap-[0.9rem] min-[640px]:grid-cols-3">
    ${tile(bootTone, 'Bootloader', report.bootloader.state, bootCaption)}
    ${tile(verifiedBootTone(report.verifiedBootState), 'Verified boot', report.verifiedBootState, '<span class="font-mono">ro.boot.verifiedbootstate</span>')}
    ${tile(report.oemUnlockAllowed === true ? 'ok' : 'dim', 'OEM-unlocking toggle', oemLabel, 'Developer-options toggle — not the lock state.')}
  </div>${evidence}`

  // --- Root indicators (heuristic — HANDOFF §10.4) ----------------------------
  const su = report.rootIndicators.suPresent
  const apps = report.rootIndicators.rootPackages
  $('report-root').innerHTML = `<div class="grid grid-cols-1 gap-[0.9rem] min-[640px]:grid-cols-2">
    ${tile(su ? 'warn' : 'dim', 'su binary on PATH', su ? 'FOUND' : 'not found', 'Checked with <span class="font-mono">command -v</span> — su is never executed.')}
    ${tile(apps.length > 0 ? 'warn' : 'dim', 'Known root apps', String(apps.length), apps.length > 0 ? `<span class="mt-[0.4rem] flex flex-wrap gap-[0.4rem]">${apps.map(chip).join('')}</span>` : 'none found')}
  </div>
  <p class="mt-[1rem] text-[0.85rem] text-faint">Heuristic only — absence does not prove the device is unrooted.</p>`

  // First next step is the state-driven primary action — emphasize it.
  $('report-next').innerHTML = report.nextSteps
    .map(
      (s, i) =>
        `<div><a class="btn${i === 0 ? ' btn-primary' : ''}" href="${escapeHtml(s.href)}">${escapeHtml(s.label)}</a></div>`
    )
    .join('')

  // --- Step #4: the READY TO ROOT verdict (owner order 2026-12-22) --------
  // The loudest panel on the page: ok-tinted card, big ✓ or !, the
  // state-specific headline/body/CTA verbatim from the pure core. The
  // scan_ready_root beacon carries the kind (the funnel answers "how
  // many scans end in rooted/ready/one-step-first/unverified").
  const ready = rootReadiness(report)
  const readyMark = ready.kind === 'unverified' ? '!' : '✓'
  const readyMarkTone = ready.kind === 'unverified' ? 'border-warn/60 text-warn' : 'border-ok/60 text-ok'
  $('ready-verdict').innerHTML = `<div class="flex items-start gap-[1rem]">
    <div class="flex h-[3rem] w-[3rem] flex-none items-center justify-center rounded-full border-2 ${readyMarkTone} text-[1.7rem] font-bold leading-none">${readyMark}</div>
    <div>
      <div class="text-[1.6rem] font-bold leading-tight text-ink">${escapeHtml(ready.headline)}</div>
      <p class="mt-[0.4rem] mb-0 text-[0.95rem] leading-relaxed text-dim">${escapeHtml(ready.body)}</p>
      <div class="mt-[0.9rem] flex flex-wrap gap-[0.6rem]">
        <a class="btn btn-primary" href="${escapeHtml(ready.cta.href)}" data-rma-event="scan_ready_root_cta">${escapeHtml(ready.cta.label)}</a>
        <button type="button" class="btn" data-rma-event="scan_ready_root_guru" id="ready-guru-cta">Ask a Resident Guru</button>
      </div>
    </div>
  </div>`
  // The Resident Gurus CTA (owner order 2026-12-22): opens the 24x7
  // Support drawer straight onto the Gurus tab — the automated lane.
  // The button lives inside the freshly rendered #ready-verdict, so the
  // listener attaches here, once per render.
  $('ready-verdict')
    .querySelector('#ready-guru-cta')
    ?.addEventListener('click', () => window.rmaOpenGurus?.())
  window.rmaEvent?.('scan_ready_root', ready.kind)

  // The save flow is available to every visitor; the account field is
  // NEVER empty (owner order 2026-12-20): a stored number prefills it
  // (r.67), and a visitor with none gets a freshly generated account
  // minted through the API at the moment the save panel appears — the
  // number only exists once the server assigns it, so the mint is the
  // only honest "auto-generate". No "Create your account" CTA exists
  // (same owner order: just do it automatically, then show them the
  // number; account switching lives on the Account screen). A failed
  // mint leaves the field to the visitor with a visible note; the save
  // validation still guards it.
  readyPanel.hidden = false
  savePanel.hidden = false
  romCatalog.hidden = false
  ensureSaveAccountNumber()

  reportBox.hidden = false
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Sweep the gauge arc from 0 to its target on the frame after reveal (the
  // transition is suppressed under prefers-reduced-motion by the class).
  const fill = reportBox.querySelector<SVGPathElement>('.transition-[stroke-dasharray]')
  if (fill) {
    const target = fill.dataset.target ?? '0'
    requestAnimationFrame(() => {
      fill.style.strokeDasharray = `${target} ${GAUGE_LEN.toFixed(2)}`
    })
  }
  // Count the gauge number up in sync with the arc sweep. Skipped under
  // prefers-reduced-motion — the final value is already rendered.
  const numEl = reportBox.querySelector<HTMLElement>('[data-countup]')
  if (numEl && !reducedMotion) {
    const target = Number(numEl.dataset.countup ?? '0')
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / 900, 1)
      // ease-in-out quad, matching the arc sweep's easing
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      numEl.textContent = String(Math.round(target * eased))
      if (t < 1) requestAnimationFrame(tick)
    }
    numEl.textContent = '0'
    requestAnimationFrame(tick)
  }
  reportBox.scrollIntoView({
    behavior: reducedMotion ? 'auto' : 'smooth',
    block: 'start',
  })
}

let busy = false

async function run(manager: AdbDaemonWebUsbDeviceManager): Promise<void> {
  if (busy) return
  busy = true
  connectBtn.disabled = true
  show(errorBox, '')
  reportBox.hidden = true
  progressList.textContent = ''
  statusPanel.hidden = false

  let adb: Adb | null = null
  let disconnected = false
  try {
    window.rmaEvent?.('scan_connect')

    // §10.5.2 — device picker (ADB interface filter merged in by the library;
    // default filter class 255 / subclass 66 / protocol 1 "as defined by
    // Google" per AdbDefaultInterfaceFilter in @yume-chan/adb-daemon-webusb).
    progress('Waiting for device selection…')
    const device = await manager.requestDevice()
    if (!device) {
      // Verified in the installed source (manager.js): `undefined` is
      // returned when the picker is cancelled (NotFoundError) OR when the
      // chosen device exposes no ADB interface.
      window.rmaEvent?.('scan_cancelled')
      // THE RETRY-WITH-HINTS STATE (admin analytics review §2: the 82%
      // cancel cliff): the three measured likely causes render AT the
      // button — a live retry path, not a dead form. The inline box up
      // top stays as the record; the hints are the attention layer.
      const hints = document.getElementById('connect-hints')
      if (hints) {
        hints.hidden = false
        hints.scrollIntoView?.({ block: 'nearest' })
      }
      show(
        errorBox,
        'No device selected — or the selected device exposes no ADB interface. Pick your Android device in the chooser and try again.'
      )
      return
    }

    progress(`Opening USB connection to ${device.name || device.serial}…`)
    const connection = await device.connect()

    // §10.5.3 — the device shows its RSA "Allow USB debugging" prompt while
    // authenticate() runs. The credential keypair is generated in-browser
    // (WebCrypto) and stored locally (IndexedDB) by @yume-chan/adb-credential-web.
    progress('Waiting for authorization — check the device for the “Allow USB debugging” prompt and tap Allow…')
    const credentialStore = new AdbWebCredentialStore('rootmyandroid.com')
    const transport = await AdbDaemonTransport.authenticate({
      serial: device.serial,
      connection,
      credentialStore,
    })
    window.rmaEvent?.('scan_authorized')

    adb = new Adb(transport)
    // §10.5.6 — surface a mid-scan disconnect as its own error state.
    adb.disconnected.then(
      () => {
        disconnected = true
      },
      () => {}
    )

    const raw = await collectFacts(adb)
    if (disconnected) throw new Error('disconnected')

    const report = analyzeDevice(raw)
    currentReport = report
    renderReport(report)
    progress('Scan complete.')
    window.rmaEvent?.('scan_complete')
  } catch (e) {
    // Failure analytics: the stage detail is what turns '86 connects, 9
    // completions' into an actionable funnel (server caps detail at 150
    // chars; rmaEvent itself caps at 500 — pre-truncate to stay inside).
    const fail = (stage: string) => window.rmaEvent?.('scan_failed', stage.slice(0, 140))
    if (disconnected || (e instanceof Error && e.message === 'disconnected')) {
      fail('disconnected')
      show(errorBox, 'The device disconnected mid-scan. Reconnect it and try again.')
    } else if (e instanceof AdbDaemonWebUsbDevice.DeviceBusyError) {
      fail('busy')
      show(
        errorBox,
        'The device is busy — another browser tab or program already holds its USB interface. Close it and try again. If a local ADB server is running (adb devices), stop it with `adb kill-server` and retry.'
      )
      showBusyAlert()
    } else if (adb === null) {
      // Failure before/while authenticating: the RSA prompt was denied,
      // revoked, or USB debugging is off.
      fail('auth')
      show(
        errorBox,
        'Could not authorize with the device. Make sure USB debugging is enabled, tap “Allow” on the device prompt, and try again.'
      )
    } else {
      fail(`collect: ${e instanceof Error ? e.message : 'unknown error'}`)
      show(
        errorBox,
        `Scan failed: ${e instanceof Error ? e.message : 'unknown error'}. Reconnect the device and try again.`
      )
    }
  } finally {
    // Release the USB interface so the device (and other tabs) can use it.
    if (adb) {
      try {
        await adb.close()
      } catch {
        // best-effort cleanup only
      }
    }
    busy = false
    connectBtn.disabled = false
  }
}

// THE MOBILE RULING (owner, verbatim 2026-12-23: a phone CANNOT scan
// itself — "VERY BLATANT MESSAGE … USE A DESKTOP/LAPTOP" + the
// /downloads redirect for the APK; admin analytics review §1: 93% of
// /scan traffic is mobile). Runs BEFORE the WebUSB check: the panel is
// product truth on every mobile browser regardless of WebUSB support.
// Detection: coarse pointer OR a mobile UA (either is conclusive enough
// for a message; the panel hides the dead-end connect flow entirely).
const isMobile =
  window.matchMedia?.('(pointer: coarse)')?.matches === true ||
  /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)

// THE COPY-LINK FEEDBACK TOAST (.toast lives in global.css @layer
// components site-wide). MIRRORED BUILDER: rewards.ts owns the same
// idiom (the /rewards toast, owner order 2026-12-22) — keep the
// element shape + the auto-dismiss in sync. The ?. guards satisfy the
// timer-outlives-DOM law (a torn-down test DOM reads as null).
const FUNNEL_TOAST_MS = 2500
let funnelToast: HTMLElement | null = null
let funnelToastTimer: ReturnType<typeof setTimeout> | undefined
function showFunnelToast(text: string): void {
  if (funnelToast === null) {
    funnelToast = document.createElement('p')
    funnelToast.className = 'toast'
    funnelToast.setAttribute('role', 'status')
    funnelToast.setAttribute('aria-live', 'polite')
    document.body.appendChild(funnelToast)
  }
  funnelToast.textContent = text
  funnelToast.classList.remove('toast-open')
  const raf =
    window.requestAnimationFrame?.bind(window) ?? ((cb: () => void) => setTimeout(cb, 16))
  raf(() => funnelToast?.classList.add('toast-open'))
  if (funnelToastTimer !== undefined) clearTimeout(funnelToastTimer)
  funnelToastTimer = setTimeout(() => funnelToast?.classList.remove('toast-open'), FUNNEL_TOAST_MS)
}

const mobileNotice = document.getElementById('mobile-notice')
if (isMobile && mobileNotice) {
  connectPanel.hidden = true
  mobileNotice.hidden = false
  // Same beacon series as no_webusb (scan_unsupported) with a DISTINCT
  // detail so the admin lane can count mobile catches vs the baseline
  // (their handoff's suggested detail, verbatim: mobile_notice_view).
  window.rmaEvent?.('scan_unsupported', 'mobile_notice_view')

  // THE DEAD-END FUNNEL (admin handoff 2026-12-25): the panel is a
  // ROUTER — every step fires a named recovery beacon so the
  // fire-watch reads the whole chain: dead-end → APK → (app-side)
  // first scan → account_created → plan. The primary + Guardian CTA
  // hrefs are static anchors (auto-tracked downloads too); these
  // listeners add the funnel's own names on top.
  document.getElementById('mobile-app-scan-btn')?.addEventListener('click', () => {
    window.rmaEvent?.('mobile_app_scan_offer_click')
    // The guided-install recovery chip (admin handoff
    // HANDOFF-2026-12-25-hazel-guided-install): the APK tap reveals it
    // — the PANEL lane seeds only through the chip (the widget's own
    // APK chip is the other lane, detail 'chat').
    document.getElementById('hazel-install-chip')?.removeAttribute('hidden')
  })

  // The recovery chip opens the support drawer seeded with the install
  // question (beacon detail 'panel' — the chat lane's own chip seeds
  // with detail 'chat'; support.ts owns the distinction).
  document.getElementById('hazel-install-chip')?.addEventListener('click', () => {
    window.rmaOpenHazelInstall?.()
  })

  // The Guardian-intent secondary: revealed ONLY on a site-internal
  // /guardian* referrer (both the /guardian brochure and
  // /guardian-angel — startsWith covers both, per the handoff's
  // "/guardian*"). A malformed referrer or a cross-origin one keeps
  // the line hidden — the intent is only shown when we can SEE it,
  // never guessed.
  const guardianOffer = document.getElementById('guardian-app-offer')
  if (guardianOffer) {
    let fromGuardian = false
    try {
      if (document.referrer !== '') {
        const ref = new URL(document.referrer)
        fromGuardian = ref.origin === location.origin && ref.pathname.startsWith('/guardian')
      }
    } catch {
      // unparsable referrer — stays hidden, honest
    }
    if (fromGuardian) guardianOffer.hidden = false
  }
  document.getElementById('guardian-app-scan-btn')?.addEventListener('click', () => {
    window.rmaEvent?.('mobile_guardian_app_offer_click')
  })

  // Tertiary — the return-to-desktop path: copy this page's URL. The
  // toast confirms; the clipboard-blocked fallback names the URL in
  // the toast itself (the /rewards pattern, tightened for a phone).
  document.getElementById('copy-scan-link')?.addEventListener('click', async () => {
    const link = `${location.origin}/scan`
    try {
      await navigator.clipboard.writeText(link)
      showFunnelToast('Scan link copied.')
      window.rmaEvent?.('mobile_scan_copy_link')
    } catch {
      showFunnelToast('Clipboard unavailable — rootmyandroid.com/scan')
    }
  })
}

// §10.5.1 — no WebUSB in this browser: static fallback panel, no connect UI.
// (AdbDaemonWebUsbDeviceManager.BROWSER is `undefined` exactly when
// navigator.usb is missing — verified in the installed manager.js source.)
const manager = AdbDaemonWebUsbDeviceManager.BROWSER
if (!manager) {
  connectPanel.hidden = true
  noWebusb.hidden = false
  // Quantifies the structurally disqualified audience (no WebUSB: Safari,
  // Firefox, ALL mobile browsers) — the denominator for /scan pageviews
  // that can never reach scan_connect.
  window.rmaEvent?.('scan_unsupported', 'no_webusb')
} else {
  connectBtn.addEventListener('click', () => void run(manager))
}
