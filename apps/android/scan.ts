// apps/android/scan.ts — pure parsing + detection core for the Device scan
// tab. Port of apps/web/src/lib/scan-report.ts (same rules, same SOURCE
// policy: every rule carries a source; absent values render "unknown" —
// never a guess). No React, no NativeModules: every function is
// fixture-testable in jest (CI has no USB device).
//
// First CONFIRMING fixture: __tests__/fixtures/scan/redfin-2026-11-13.json
// (Google Pixel 5, Android 14, captured over USB adb 2026-11-13) — confirms
// ro.boot.flash.locked=0 + ro.boot.vbmeta.device_state="unlocked" on a
// device with a known-unlocked bootloader, and ro.boot.verifiedbootstate
// "orange" (AOSP AVB's unlocked color).

/** Raw, JSON-serializable facts collected from the device by ScanModule. */
export interface RawScanFacts {
  /** Parsed output of `getprop` (see parseGetprop). */
  getprop: Record<string, string>
  /** Resolved `command -v su` path, or null when absent. */
  suPath: string | null
  /** Known root-app package IDs present in PackageManager (heuristic). */
  rootPackages: string[]
}

export type BootloaderState = 'locked' | 'unlocked' | 'unknown'

// Known root-app package IDs. Heuristic ONLY — an installed app does not
// prove an active su daemon; the UI labels this heuristic. SOURCE: package
// ID named in HANDOFF.md §10.4 (2026-10-27); Magisk presence CONFIRMED on
// redfin 2026-11-13 (fixture — installed + su at /product/bin/su).
export const KNOWN_ROOT_PACKAGES: readonly string[] = ['com.topjohnwu.magisk']

export interface ScanResult {
  brand: string
  manufacturer: string
  model: string
  codename: string
  hardware: string
  abi: string
  fingerprint: string
  android: string
  sdk: number | null
  securityPatch: string | null
  /** Whole days between securityPatch and `now`; null when patch unknown. */
  patchAgeDays: number | null
  build: string
  buildTags: string
  bootloader: BootloaderState
  bootloaderEvidence: string[]
  verifiedBootState: string
  /** sys.oem_unlock_allowed — the OEM-unlocking TOGGLE, NOT the lock state. */
  oemUnlockAllowed: boolean | null
  rooted: boolean
  rootedEvidence: string[]
  integrity: string
  /** The full parsed getprop map — rendered verbatim in the properties list. */
  props: Record<string, string>
}

/** Whole days between a YYYY-MM-DD patch string and `now`; null if unusable. */
function daysSincePatch(patch: string | undefined, now: Date): number | null {
  if (!patch || !/^\d{4}-\d{2}-\d{2}$/.test(patch)) return null
  const ms = Date.parse(`${patch}T00:00:00Z`)
  if (Number.isNaN(ms)) return null
  // Clamp at 0: a patch date in the future indicates clock skew somewhere —
  // report 0 rather than a negative age.
  return Math.max(0, Math.floor((now.getTime() - ms) / 86_400_000))
}

/**
 * Parse `getprop` output into a key→value map.
 * Line format: `[ro.product.brand]: [google]`.
 * SOURCE for the format: toybox getprop prints "[%s]: [%s]" — CONFIRMED
 * against the redfin fixture (2026-11-13, captured from the live device).
 * Non-matching lines are skipped; a trailing \r is tolerated; an empty
 * value (`[key]: []`) maps to ''.
 */
export function parseGetprop(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const rawLine of text.split('\n')) {
    const line = rawLine.replace(/\r$/, '')
    const m = /^\[([^\]]+)\]: \[(.*)\]$/.exec(line)
    if (m) out[m[1]] = m[2]
  }
  return out
}

/**
 * The FAILED-READ honesty contract (admin handoff
 * HANDOFF-2026-12-20-fdroid-scan-bug.md, ask 2): a null/blank
 * getpropText is NEVER a table of unknowns — a failed read is not an
 * absent property. Returns the honest scan-failure message (with the
 * native reason from getpropError when present, so support can read
 * the diagnosis straight off the user's screen), or null when the read
 * succeeded. Covers old builds too: text null/blank with NO error
 * field (pre-fix modules) still yields the failure state — a real
 * getprop dump is never blank.
 */
export function scanReadFailure(raw: {
  getpropText?: string | null
  getpropError?: string | null
}): string | null {
  const text = typeof raw.getpropText === 'string' ? raw.getpropText.trim() : ''
  if (text !== '') return null
  const reason =
    typeof raw.getpropError === 'string' && raw.getpropError !== ''
      ? ` (${raw.getpropError})`
      : ''
  return `The scan could not read your device properties${reason} — this is a bug on our side, not an unsupported device. Please tell support, and include this message.`
}

/** Reference time for patch-age math; inject in tests for determinism. */
export interface AnalyzeOptions {
  now?: Date
}

/**
 * The rules engine: raw device facts → ScanResult. Ported 1:1 from
 * apps/web/src/lib/scan-report.ts analyzeDevice() — that file carries the
 * full SOURCE comments per rule. Absent keys NEVER produce an assumption —
 * they produce 'unknown'.
 */
export function analyzeScan(raw: RawScanFacts, opts: AnalyzeOptions = {}): ScanResult {
  const now = opts.now ?? new Date()
  const p = raw.getprop
  const get = (k: string): string | undefined => {
    const v: string | undefined = p[k]
    return typeof v === 'string' && v !== '' ? v : undefined
  }
  const val = (k: string): string => get(k) ?? 'unknown'

  // --- Bootloader / unlock state -------------------------------------------
  const evidence: string[] = []
  let state: BootloaderState = 'unknown'
  // SOURCE: CONFIRMED on redfin 2026-11-13 (fixture: flash.locked=0 on a
  // device with a known-unlocked bootloader) — ro.boot.flash.locked
  // "1" = locked, "0" = unlocked.
  const flashLocked = get('ro.boot.flash.locked')
  if (flashLocked === '1') {
    state = 'locked'
    evidence.push('ro.boot.flash.locked=1')
  } else if (flashLocked === '0') {
    state = 'unlocked'
    evidence.push('ro.boot.flash.locked=0')
  }
  // SOURCE: CONFIRMED on redfin 2026-11-13 (fixture: the literal string
  // "unlocked" observed) — ro.boot.vbmeta.device_state carries the literal
  // strings "locked" / "unlocked".
  const vbmeta = get('ro.boot.vbmeta.device_state')
  if (vbmeta === 'locked' || vbmeta === 'unlocked') {
    evidence.push(`ro.boot.vbmeta.device_state=${vbmeta}`)
    if (state === 'unknown') {
      state = vbmeta
    } else if (state !== vbmeta) {
      // Indicators disagree — never assume: fall back to "unknown" and
      // keep both readings as evidence.
      state = 'unknown'
      evidence.push('CONFLICT: ro.boot.flash.locked vs ro.boot.vbmeta.device_state')
    }
  }

  // sys.oem_unlock_allowed: the Developer-options TOGGLE state only. It does
  // NOT indicate the current lock state — kept as a separate field for that
  // reason. SOURCE: "1"/"0"; value 1 observed on redfin 2026-11-13 (fixture).
  const oem = get('sys.oem_unlock_allowed')
  const oemUnlockAllowed = oem === '1' ? true : oem === '0' ? false : null

  // ro.boot.verifiedbootstate: reported raw. Known value set per AOSP AVB
  // (green/orange/yellow/red) — "orange" observed on redfin 2026-11-13
  // (fixture, unlocked bootloader); the raw string is surfaced either way.
  const verifiedBootState = get('ro.boot.verifiedbootstate') ?? 'unknown'

  // --- Root indicators (heuristic — same as the web /scan) ------------------
  const suPresent = typeof raw.suPath === 'string' && raw.suPath.length > 0
  const rootedEvidence: string[] = []
  if (suPresent) rootedEvidence.push(`su binary on PATH: ${raw.suPath} (heuristic root indicator)`)
  for (const id of raw.rootPackages) rootedEvidence.push(`Root app installed: ${id} (heuristic)`)

  // --- Build fields ----------------------------------------------------------
  const model = `${val('ro.product.model')} (${val('ro.product.device')})`
  const sdkRaw = get('ro.build.version.sdk')
  const sdkParsed = sdkRaw === undefined ? Number.NaN : Number.parseInt(sdkRaw, 10)
  const sdk = Number.isNaN(sdkParsed) ? null : sdkParsed
  const android =
    sdk === null ? `${val('ro.build.version.release')} (SDK unknown)` : `${val('ro.build.version.release')} (SDK ${sdk})`
  const build = get('ro.build.display.id') ?? val('ro.build.fingerprint')
  const securityPatch = get('ro.build.version.security_patch') ?? null

  // --- Integrity -------------------------------------------------------------
  // Derived locally from the bootloader state ONLY. The real Play Integrity
  // verdict needs Google's server-side API and is NOT computable on-device —
  // this row never claims more than that derivation.
  const integrity = state === 'unlocked' ? 'Failing (unlocked bootloader)' : 'Unknown'

  return {
    brand: val('ro.product.brand'),
    manufacturer: val('ro.product.manufacturer'),
    model,
    codename: val('ro.product.device'),
    hardware: val('ro.hardware'),
    abi: val('ro.product.cpu.abi'),
    fingerprint: val('ro.build.fingerprint'),
    android,
    sdk,
    securityPatch,
    patchAgeDays: daysSincePatch(securityPatch ?? undefined, now),
    build,
    buildTags: val('ro.build.tags'),
    bootloader: state,
    bootloaderEvidence: evidence,
    verifiedBootState,
    oemUnlockAllowed,
    rooted: suPresent || raw.rootPackages.length > 0,
    rootedEvidence,
    integrity,
    props: p,
  }
}

/** UI tone for the Bootloader row: unlocked = warn, locked = good baseline. */
export function bootloaderTone(state: BootloaderState): 'good' | 'warn' | undefined {
  return state === 'unlocked' ? 'warn' : state === 'locked' ? 'good' : undefined
}

/** UI label for the Bootloader row. */
export function bootloaderLabel(state: BootloaderState): string {
  return state === 'locked' ? 'Locked' : state === 'unlocked' ? 'Unlocked' : 'Unknown'
}

/** UI tone for the Integrity row: only the failing derivation is warn-toned. */
export function integrityTone(integrity: string): 'warn' | undefined {
  return integrity.startsWith('Failing') ? 'warn' : undefined
}

/** Root-readiness verdict kinds — the web rootReadiness() twin
 *  (apps/web/src/lib/scan-report.ts): the certificate badge's verdict.
 *  An unknown bootloader NEVER gets a root promise. */
export type RootReadinessKind =
  | 'rooted'
  | 'ready'
  | 'ready_after_unlock'
  | 'toggle_off'
  | 'toggle_unknown'
  | 'unverified';

/** Root readiness from the scan facts (web rootReadiness twin, same order:
 *  rooted → unlocked → locked (toggle on / off / unknown) → unknown). */
export function rootReadiness(
  r: Pick<ScanResult, 'rooted' | 'bootloader' | 'oemUnlockAllowed'>,
): RootReadinessKind {
  if (r.rooted) return 'rooted';
  if (r.bootloader === 'unlocked') return 'ready';
  if (r.bootloader === 'locked') {
    if (r.oemUnlockAllowed === true) return 'ready_after_unlock';
    if (r.oemUnlockAllowed === false) return 'toggle_off';
    return 'toggle_unknown';
  }
  return 'unverified';
}
