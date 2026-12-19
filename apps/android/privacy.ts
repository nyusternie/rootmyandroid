/**
 * apps/android/privacy.ts — Privacy Lockdown pure logic (owner
 * rulings 2026-12-18; design brief
 * docs/HANDOFF-2026-12-18-lock-state-privacy-toggles.md). The
 * executable spec for the lock-state radio/sensor privacy feature:
 * toggle metadata, the rootzd status-line parser, profile
 * serialization + validation, the relay-cut matrix, and the
 * battery-saver honest-state display. Every device-behavior fact
 * here was MEASURED on redfin (Pixel 5, Android 14) 2026-12-18 —
 * brief §4; the fixtures in __tests__/privacy.test.ts are captured
 * outputs, not inventions.
 *
 * The wire contracts mirrored here: rootzd src/privacy.rs (the
 * status JSON + TOGGLES) and PrivacyModule.kt (the profile prefs
 * shape) — keep all three in sync.
 */

/** A tri-state read: true/false, or null = could not be read (never
 * guessed — rule 3; missing reads stay "unknown" in the UI). */
export type Tri = boolean | null;

export type PrivacyStatus = {
  wifi: Tri;
  bluetooth: Tri;
  nfc: Tri;
  data: Tri;
  location: Tri;
  airplane: Tri;
  saver: Tri;
  saver_charging: Tri;
  camera_privacy: Tri;
  mic_privacy: Tri;
};

export type PrivacyToggle = {
  id: string;
  label: string;
  desc: string;
  /** Participates in lock/unlock automation. camera/mic are manual
   * standing toggles ONLY (owner ruling 2026-12-18: a silent no-op
   * while the keyguard is up — measured OFF_LOCKED and ON_LOCKED). */
  automation: boolean;
};

export const PRIVACY_TOGGLES: PrivacyToggle[] = [
  {
    id: 'wifi',
    label: 'Wi-Fi',
    desc: 'The Wi-Fi radio. On a Wi-Fi-only phone, cutting this at lock makes the device unreachable over the network until you unlock it.',
    automation: true,
  },
  {
    id: 'bluetooth',
    label: 'Bluetooth',
    desc: 'The Bluetooth radio (asynchronous — settles a few seconds after the switch).',
    automation: true,
  },
  {
    id: 'nfc',
    label: 'NFC',
    desc: 'The NFC radio. Measured: airplane mode does NOT touch NFC — this toggle is the only NFC switch.',
    automation: true,
  },
  {
    id: 'data',
    label: 'Mobile data',
    desc: 'The mobile-data switch. This phone has no SIM (measured), so the radio-level effect is unverified — the switch interface is verified.',
    automation: true,
  },
  {
    id: 'location',
    label: 'Location',
    desc: 'The master location switch (per-app location permissions are untouched).',
    automation: true,
  },
  {
    id: 'airplane',
    label: 'Airplane mode',
    desc: 'Cuts Wi-Fi and Bluetooth at once (measured: NFC unaffected). The same relay-cut warning applies.',
    automation: true,
  },
  {
    id: 'saver',
    label: 'Battery saver',
    desc: 'Engages ONLY on battery (measured: while charging, the switch silently does not engage — the UI shows the true state).',
    automation: true,
  },
  {
    id: 'camera',
    label: 'Camera privacy',
    desc: 'A manual standing toggle: blocks the camera for every app, and stays on through locks. Measured on Android 14: it cannot be changed while the screen is locked (a silent no-op) — set it while unlocked.',
    automation: false,
  },
  {
    id: 'mic',
    label: 'Microphone privacy',
    desc: 'A manual standing toggle: blocks the microphone for every app, and stays on through locks. Measured on Android 14: it cannot be changed while the screen is locked (a silent no-op) — set it while unlocked.',
    automation: false,
  },
];

/** The automation set (the receiver whitelist — PrivacyModule.kt
 * AUTOMATION_IDS mirrors this). */
export const AUTOMATION_IDS = PRIVACY_TOGGLES.filter((t) => t.automation).map((t) => t.id);

export const TOGGLE_IDS = PRIVACY_TOGGLES.map((t) => t.id);

export function validToggleId(id: string): boolean {
  return TOGGLE_IDS.includes(id);
}

/** The status line from `rootzd privacy status` (one JSON object;
 * missing reads arrive as null — never guessed). Returns null on any
 * shape mismatch: the UI then shows "unknown" rather than a
 * half-parsed lie. */
export function parsePrivacyStatus(raw: string): PrivacyStatus | null {
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof obj !== 'object' || obj === null) return null;
  const o = obj as Record<string, unknown>;
  const tri = (v: unknown): Tri => (typeof v === 'boolean' ? v : null);
  const keys: (keyof PrivacyStatus)[] = [
    'wifi',
    'bluetooth',
    'nfc',
    'data',
    'location',
    'airplane',
    'saver',
    'saver_charging',
    'camera_privacy',
    'mic_privacy',
  ];
  for (const k of keys) if (!(k in o)) return null;
  return {
    wifi: tri(o.wifi),
    bluetooth: tri(o.bluetooth),
    nfc: tri(o.nfc),
    data: tri(o.data),
    location: tri(o.location),
    airplane: tri(o.airplane),
    saver: tri(o.saver),
    saver_charging: tri(o.saver_charging),
    camera_privacy: tri(o.camera_privacy),
    mic_privacy: tri(o.mic_privacy),
  };
}

export type PrivacyProfile = {
  version: 1;
  /** Automation participants (validated against AUTOMATION_IDS —
   * camera/mic can never ride the receiver). */
  ids: string[];
  /** The relay-cut direct override (owner ruling 2026-12-18): required
   * before a profile that cuts the device's own network at lock can
   * be saved. */
  override: boolean;
};

export function parseProfile(raw: string | null): PrivacyProfile | null {
  if (!raw) return null;
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof obj !== 'object' || obj === null) return null;
  const o = obj as Record<string, unknown>;
  if (o.version !== 1) return null;
  if (!Array.isArray(o.ids)) return null;
  const ids: string[] = [];
  for (const id of o.ids) {
    if (typeof id !== 'string' || !AUTOMATION_IDS.includes(id)) return null;
    if (ids.includes(id)) return null; // malformed input — no silent repair
    ids.push(id);
  }
  return { version: 1, ids, override: o.override === true };
}

export function serializeProfile(p: PrivacyProfile): string {
  return JSON.stringify({ version: 1, ids: p.ids, override: p.override });
}

/** Fresh-install draft: nothing applies at lock until the holder picks
 * toggles and saves. Without this fallback the screen's edit + save
 * paths both no-op on a null profile (live-caught on redfin 2026-12-19:
 * first run, nothing saved yet, every automation-row tap dead). */
export const DEFAULT_PROFILE: PrivacyProfile = { version: 1, ids: [], override: false };

/** The relay-cut matrix (design brief §2.4): does this profile take
 * the device's own relay/heartbeat routes down at lock? On a
 * Wi-Fi-only phone either path is total: airplane on, or both Wi-Fi
 * and mobile data off. Drives the SSH-22-style warning + the
 * direct-override requirement. */
export function killsRelay(profile: PrivacyProfile): boolean {
  const ids = profile.ids;
  return ids.includes('airplane') || (ids.includes('wifi') && ids.includes('data'));
}

export const RELAY_CUT_WARNING =
  'Warning: this profile can cut this device\u2019s own network at lock. Like disabling SSH on port 22, it can lock the operator out \u2014 remote support, the relay and monitoring stop until the phone is unlocked. USB is the recovery path. Confirm the override below to proceed anyway.';

/** The saver honest-state display (owner ruling 2026-12-18): the
 * settings mirror lies while charging (measured — reads on while the
 * state is off), so the label comes from the true state read plus
 * the charging gate. */
export function saverStateLabel(status: PrivacyStatus): string {
  if (status.saver === true) return 'on';
  if (status.saver === false) {
    return status.saver_charging === true
      ? 'not engaged \u2014 charging'
      : status.saver_charging === false
        ? 'off'
        : 'off';
  }
  return 'unknown';
}

export function stateLabel(v: Tri): string {
  return v === true ? 'on' : v === false ? 'off' : 'unknown';
}
