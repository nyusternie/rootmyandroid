// apps/android/telemetry.ts — first-party app telemetry (owner rulings
// 2026-12-15, ruling 18 + the GlitchTip posture A they ride on):
//   - Crash reports: the NATIVE side owns them (TelemetryModule.kt —
//     sentry-android, initialized ONLY after explicit consent; nothing
//     is captured or held before that).
//   - Usage analytics: THIS module. Extends the existing first-party
//     system — same D1, same privacy model: the app sends NO identifier
//     at all (the server derives the same daily-rotated salted hash it
//     computes for web beacons). NEVER send: account numbers, device
//     identifiers, install IDs, PII of any kind. Names of OUR features
//     only.
// Transport per the handoff spec: fire-and-forget, in-memory queue only
// (nothing survives uninstall), no batch > 10, never blocks the UI,
// never retries into a loop, failures dropped silently. With usage
// consent OFF nothing is RECORDED at all — "not collect and hold".
// The endpoint (POST /v1/analytics/app) IS LIVE — api commit f7c7e89,
// shipped 2026-12-17 (ruling 18, their §5 spec), verified collecting:
// the production app_events table has been filling since that day.
// The stale pre-ship comment that claimed otherwise misled the
// 2026-12-24 analytics review (admin lane
// HANDOFF-2026-12-24-mobile-funnel-apps.md, premise corrected same
// day). Failures are still swallowed by design; nothing flows before
// consent either way.
import { AuditModule } from './shared'
import { IS_FDROID_BUILD } from './build-flavor'
import { activeLocale } from './i18n'
import { Platform } from 'react-native'

// ---------------------------------------------------------------------------
// Preference keys (AuditModule's rooted_audit store; the crash key is
// written by the native TelemetryModule, the rest by this module).
// ---------------------------------------------------------------------------

/** '1' = crash-report consent (native-owned — TelemetryModule). */
export const PREF_TELEMETRY_CRASH = 'telemetry_crash'
/** '1' = usage-statistics consent (JS-owned). */
export const PREF_TELEMETRY_USAGE = 'telemetry_usage'
/** Session liveness marker for the first-crash detector (below). */
export const PREF_SESSION_MARKER = 'session_marker'
/** 'asked' = the share prompt already showed once — never again (below). */
export const PREF_SHARE_PROMPT = 'share_prompt_state'

// ---------------------------------------------------------------------------
// Share-prompt gate (pure) — the "Are you enjoying Root My Android?" sheet
// (owner order 2026-12-17, ships with the telemetry version). Anti-annoyance
// rules, learned from the F-Droid Tracking-tag corpus (2026-12-17): ask ONCE
// EVER, only after a real success moment (a completed scan), never twice in
// one session (the crash-consent sheet already asked), and any answer —
// share, no-thanks, or backdrop tap — is FINAL. "asked" is written when the
// sheet SHOWS, so no crash/reinstall-less edge can re-ask; the system share
// chooser is the only destination picker, and the sheet itself collects
// nothing (corpus lesson: prompts that nag are the same sin as pre-checked
// consent boxes — HadithSearcher got TAGGED for that exact pattern).
// ---------------------------------------------------------------------------

/** Eligible to show the share sheet: never asked before AND no other ask
 * (crash consent) has happened this session. */
export function shouldAskForShare(prefValue: string | null | undefined, sessionAsked: boolean): boolean {
  if (prefValue === 'asked') return false;
  if (sessionAsked) return false;
  return true;
}

// ---------------------------------------------------------------------------
// First-crash detector (pure) — the consent sheet is triggered by an
// ABNORMAL app close, never by a first launch ("DO NOT ASK BEFORE IT IS
// ACTUALLY REQUIRED" — owner, 2026-12-15). The marker protocol: 'active'
// is written at launch; a normal backgrounding writes 'ended'. On the
// next launch, a stale 'active' means the previous session never got to
// record an end — the app closed unexpectedly. A force-kill from recents
// while foregrounded counts as abnormal too (the user did experience the
// app dying on them); that is the accepted false-positive class.
// ---------------------------------------------------------------------------

export type StartupClass = 'first' | 'clean' | 'crash'

export function classifyStartup(marker: string | null | undefined): StartupClass {
  if (marker === null || marker === undefined || marker === '') return 'first'
  if (marker === 'active') return 'crash'
  return 'clean'
}

// ---------------------------------------------------------------------------
// Beacon queue (pure) — in-memory, consent-gated at record time.
// ---------------------------------------------------------------------------

export const BATCH_MAX = 10

export interface TelemetryEvent {
  name: string
  detail?: string
  /** Unix epoch seconds. */
  ts: number
  /** The four funnel dimensions (admin handoff 2026-12-24: flavor /
   * app_version / android / locale — the server accepts + stores all
   * four, api analytics.js:838-846; NULL until this build, all 721
   * rows). Sanitized client-side to the server's own guards — a value
   * that would store as NULL is simply not sent. */
  flavor?: string
  app_version?: string
  android?: string
  locale?: string
}

/** The four dimension fields, pre-sanitize. */
export interface TelemetryDims {
  flavor?: string
  app_version?: string
  android?: string
  locale?: string
}

/** Client-side mirror of the server's guards (api analytics.js
 * APP_FLAVORS / cleanVersion / cleanLang): only values the server
 * would STORE are queued — junk is dropped, not sent to die as NULL. */
export function sanitizeDims(d: TelemetryDims | undefined | null): TelemetryDims {
  if (!d) return {}
  const out: TelemetryDims = {}
  if (d.flavor === 'fdroid' || d.flavor === 'appstore' || d.flavor === 'sideload') {
    out.flavor = d.flavor
  }
  if (typeof d.app_version === 'string' && /^[0-9A-Za-z.+_-]{1,20}$/.test(d.app_version)) {
    out.app_version = d.app_version
  }
  if (typeof d.android === 'string' && /^[0-9A-Za-z.+_-]{1,20}$/.test(d.android)) {
    out.android = d.android
  }
  if (typeof d.locale === 'string' && /^[a-zA-Z-]{2,20}$/.test(d.locale)) {
    out.locale = d.locale
  }
  return out
}

export interface TelemetrySink {
  record: (name: string, detail?: string) => void
  flush: () => Promise<void>
}

export function createTelemetrySink(opts: {
  /** Usage-consent check, evaluated at record time — with consent OFF
   * nothing is queued or held ("not collect and hold"). */
  allowed: () => boolean
  /** Fire-and-forget transport; failures are the caller's to swallow. */
  post: (body: string) => Promise<unknown>
  /** Injectable clock for tests. */
  now: () => number
  /** The four funnel dimensions, read at record time (admin handoff
   * 2026-12-24); absent = the legacy {name, detail, ts} payload. */
  dims?: () => TelemetryDims | undefined | null
}): TelemetrySink {
  const q: TelemetryEvent[] = []
  let flushing = false

  async function flush(): Promise<void> {
    if (flushing || q.length === 0) return
    flushing = true
    const batch = q.splice(0, BATCH_MAX) // no request carries more than 10 events
    try {
      await opts.post(JSON.stringify({ events: batch }))
    } catch {
      /* dropped silently — never retry, never block, never persist */
    } finally {
      flushing = false
      // Drain-continue: a successful (or dropped — the batch is already
      // gone either way) flush leaves later-queued events waiting; keep
      // going while anything remains. This is NOT a retry loop: a failed
      // batch was spliced out and will never be re-sent.
      if (q.length > 0) void flush()
    }
  }

  function record(name: string, detail?: string): void {
    if (!opts.allowed()) return
    q.push({ name, detail, ts: Math.round(opts.now() / 1000), ...sanitizeDims(opts.dims?.()) })
    if (q.length >= BATCH_MAX) void flush()
  }

  return { record, flush }
}

// ---------------------------------------------------------------------------
// App-open dimension string (names of OUR build facts only): build
// flavor + the Android SDK level. The endpoint schema LANDED 2026-12-17
// (api f7c7e89) — the app version and UI locale now ride every event as
// the four dimension fields (dims, above); the detail string stays for
// the dashboard's human-readable app_open line.
// ---------------------------------------------------------------------------

/** The four funnel dimensions as the app knows them (admin handoff
 * 2026-12-24): flavor + OS release + UI locale synchronously; the
 * app version arrives from the native side async (UpdateModule
 * getAppVersion) — callers cache it in a ref and feed it in. Absent
 * values are dropped (sanitizeDims) — the server stores NULL. */
export function appDims(appVersion?: string | null): TelemetryDims {
  return sanitizeDims({
    flavor: IS_FDROID_BUILD ? 'fdroid' : 'appstore',
    app_version: appVersion ?? undefined,
    // Platform.constants is a platform union in the RN types — the
    // Android member carries Release ('14', '13', …); cast to the
    // narrow shape (jest/other runtimes have no constants at all).
    android: (Platform.constants as { Release?: string } | undefined)?.Release,
    locale: activeLocale(),
  })
}

export function appOpenDetail(): string {
  // Platform.Version is the Android SDK int on device; guard for non-Android
  // runtimes (jest) so the detail string stays well-formed everywhere.
  const sdk = typeof Platform.Version === 'number' ? Platform.Version : 0
  return `${IS_FDROID_BUILD ? 'fdroid' : 'appstore'}|sdk${String(sdk)}`
}

// ---------------------------------------------------------------------------
// Wiring helpers (side-effecting; the pure core above is what jest pins).
// ---------------------------------------------------------------------------

/** Usage-consent read: '1' or null/absent (off is the default). */
export async function readUsageConsent(): Promise<boolean> {
  try {
    const v = await AuditModule?.getPref?.(PREF_TELEMETRY_USAGE)
    return v === '1'
  } catch {
    return false
  }
}

/** Persist the usage-consent toggle (Settings surface). */
export async function writeUsageConsent(on: boolean): Promise<void> {
  try {
    await AuditModule?.setPref?.(PREF_TELEMETRY_USAGE, on ? '1' : '0')
  } catch {
    /* consent persistence is best-effort; a failed write just means the
       toggle reverts on restart — nothing is recorded meanwhile. */
  }
}
