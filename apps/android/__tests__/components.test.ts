/**
 * apps/android/__tests__/components.test.ts
 *
 * Component-level package control (components manager) — the pure
 * decision/command layer in apps.ts. All command forms and receipts
 * are MEASURED on redfin (Pixel 5, Android 14, 2026-12-04): root tier
 * (uid 0) toggles via `pm disable/enable <pkg>/<component>`; the
 * shell tier (uid 2000) is refused by the platform with a hard
 * SecurityException — the denial signature is kept verbatim.
 * Fixtures: __tests__/fixtures/components/*.json.
 */
import receipts from './fixtures/components/receipts-redfin-20261204.json';
import list from './fixtures/components/list-rootmyandroid-20261204.json';
import {
  compShort,
  disableCompCmd,
  enableCompCmd,
  parseCompReceipt,
  isShellComponentDenial,
  compStateLabel,
  compActionFor,
  isCriticalComponentPkg,
} from '../apps';

const LAUNCHER = 'com.google.android.apps.nexuslauncher'; // measured on redfin 2026-12-04

describe('component command forms (measured on redfin)', () => {
  it('abbreviates in-package class names to the pm shorthand', () => {
    expect(compShort('com.rootmyandroid', 'com.rootmyandroid.BootCompletedReceiver')).toBe(
      '.BootCompletedReceiver',
    );
  });

  it('keeps foreign full class names whole — never a bogus shorthand', () => {
    expect(compShort('com.rootmyandroid', 'androidx.profileinstaller.ProfileInstallReceiver')).toBe(
      'androidx.profileinstaller.ProfileInstallReceiver',
    );
  });

  it('builds the exact command rootzd runs at uid 0', () => {
    expect(disableCompCmd(list.pkg, 'com.rootmyandroid.BootCompletedReceiver')).toBe(
      'pm disable com.rootmyandroid/.BootCompletedReceiver',
    );
    expect(enableCompCmd(list.pkg, 'com.rootmyandroid.BootCompletedReceiver')).toBe(
      'pm enable com.rootmyandroid/.BootCompletedReceiver',
    );
  });
});

describe('pm receipt parsing (measured root-tier output)', () => {
  it('parses the disable receipt', () => {
    expect(parseCompReceipt(receipts.rootDisable)).toEqual({ state: 'disabled' });
  });

  it('parses the enable receipt', () => {
    expect(parseCompReceipt(receipts.rootEnable)).toEqual({ state: 'enabled' });
  });

  it('returns null on anything unparseable — never guesses', () => {
    expect(parseCompReceipt('')).toBeNull();
    expect(parseCompReceipt('Success')).toBeNull();
    expect(parseCompReceipt(receipts.shellDenial)).toBeNull();
  });

  it('recognizes the measured shell-tier denial signature', () => {
    expect(isShellComponentDenial(receipts.shellDenial)).toBe(true);
    expect(isShellComponentDenial(receipts.rootDisable)).toBe(false);
  });
});

describe('component state labels', () => {
  it('labels every PackageManager COMPONENT_ENABLED_STATE_*', () => {
    expect(compStateLabel(0)).toBe('Default');
    expect(compStateLabel(1)).toBe('Enabled');
    expect(compStateLabel(2)).toBe('Disabled');
    expect(compStateLabel(3)).toBe('Disabled (User)');
    expect(compStateLabel(4)).toBe('Disabled Until Used');
  });

  it('says Unknown off the map', () => {
    expect(compStateLabel(9)).toBe('Unknown');
  });
});

describe('toggle decisions (owner ruling 2026-12-04)', () => {
  it('refuses the app family outright, naming what it carries', () => {
    const d = compActionFor('com.rootmyandroid.rootz', LAUNCHER);
    expect(d.status).toBe('refused');
    expect(d.reason).toContain('never toggleable');
  });

  it('refuses framework and telephony components', () => {
    expect(compActionFor('android', LAUNCHER).status).toBe('refused');
    expect(compActionFor('com.android.phone', LAUNCHER).status).toBe('refused');
  });

  it('warns on SystemUI components with the consequence named', () => {
    const d = compActionFor('com.android.systemui', LAUNCHER);
    expect(d.status).toBe('warn');
    expect(d.reason).toContain('status bar');
  });

  it('warns on the current default launcher components', () => {
    const d = compActionFor(LAUNCHER, LAUNCHER);
    expect(d.status).toBe('warn');
    expect(d.reason).toContain('home screen');
  });

  it('allows ordinary apps without a warning', () => {
    expect(compActionFor('io.theficos.usuals', LAUNCHER)).toEqual({ status: 'ok', reason: '' });
  });

  it('SystemUI stays on the warning list even without a known launcher', () => {
    expect(compActionFor('com.android.systemui', null).status).toBe('warn');
    expect(compActionFor(LAUNCHER, null).status).toBe('ok');
  });

  it('isCriticalComponentPkg matches the ruled list only', () => {
    expect(isCriticalComponentPkg('com.android.systemui', LAUNCHER)).toBe(true);
    expect(isCriticalComponentPkg(LAUNCHER, LAUNCHER)).toBe(true);
    expect(isCriticalComponentPkg(LAUNCHER, 'other.launcher')).toBe(false);
    expect(isCriticalComponentPkg('com.android.phone', LAUNCHER)).toBe(false);
  });
});

describe('the listing contract (AppsModule bridge shape)', () => {
  it('fixture rows carry names and enabled states the UI renders', () => {
    expect(list.receivers).toHaveLength(2);
    const boot = list.receivers.find((r) => r.name.endsWith('BootCompletedReceiver'));
    expect(boot?.state).toBe(0); // restored by the measured roundtrip
    // Foreign-named components keep whole names in commands:
    const foreign = list.receivers.find((r) => r.name.startsWith('androidx.'))!;
    expect(disableCompCmd(list.pkg, foreign.name)).toBe(`pm disable ${list.pkg}/${foreign.name}`);
  });
});
