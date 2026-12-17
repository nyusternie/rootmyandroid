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
// The endpoint (POST /v1/analytics/app, api lane's §5) does not exist
// yet: the wire shape below is provisional (the api team owns the final
// schema — additive only) and every POST failing is swallowed by
// design. Nothing flows before consent either way.
import { AuditModule } from './shared'
import { IS_FDROID_BUILD } from './build-flavor'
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
    q.push({ name, detail, ts: Math.round(opts.now() / 1000) })
    if (q.length >= BATCH_MAX) void flush()
  }

  return { record, flush }
}

// ---------------------------------------------------------------------------
// App-open dimension string (names of OUR build facts only): build
// flavor + the Android SDK level. The app version and UI locale join
// when the api lane lands its endpoint schema (additive, their §5).
// ---------------------------------------------------------------------------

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
