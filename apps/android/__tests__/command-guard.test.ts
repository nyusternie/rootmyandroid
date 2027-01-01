/**
 * apps/android/__tests__/command-guard.test.ts — the app-side
 * CommandGuard mirror (command-guard.ts): the segment split, the
 * env-assignment strip, and the risk classes for the safe / caution /
 * dangerous / destructive families.
 *
 * @format
 */

import { classifyCommand, decideCommand, splitSegments, stripEnvAssignments } from '../command-guard';

describe('splitSegments', () => {
  it('splits on ; | || && outside quotes', () => {
    expect(splitSegments('getprop ro.build.version.release; id')).toEqual([
      'getprop ro.build.version.release',
      'id',
    ]);
    expect(splitSegments('a | b || c && d')).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps quoted separators inside the segment', () => {
    expect(splitSegments('echo "a;b|c"')).toEqual(['echo "a;b|c"']);
  });
});

describe('stripEnvAssignments', () => {
  it('strips leading KEY=VALUE assignments', () => {
    expect(stripEnvAssignments('FOO=1 BAR=2 getprop x')).toBe('getprop x');
    expect(stripEnvAssignments('ls -la')).toBe('ls -la');
  });
});

describe('decideCommand', () => {
  it('a read-only command is safe and allowed', () => {
    const d = decideCommand('df -h /data');
    expect(d.risk).toBe('safe');
    expect(d.allow).toBe(true);
    expect(d.needsApproval).toBe(false);
    expect(d.findings).toEqual([]);
  });

  it('getprop / pm list / df are safe', () => {
    expect(decideCommand('getprop ro.product.model').risk).toBe('safe');
    expect(decideCommand('pm list packages').risk).toBe('safe');
    expect(decideCommand('du -sh /data/local/tmp').risk).toBe('safe');
  });

  it('settings put is caution and needs approval', () => {
    const d = decideCommand('settings put global adb_enabled 1');
    expect(d.risk).toBe('caution');
    expect(d.allow).toBe(false);
    expect(d.needsApproval).toBe(true);
    expect(d.findings[0].key).toBe('settings put');
  });

  it('rm is dangerous and needs approval', () => {
    const d = decideCommand('rm /sdcard/foo');
    expect(d.risk).toBe('dangerous');
    expect(d.needsApproval).toBe(true);
  });

  it('pm clear / rm -rf / dd of= are destructive', () => {
    for (const cmd of ['pm clear com.a', 'pm uninstall com.a', 'rm -rf /sdcard/x', 'dd if=/dev/zero of=/dev/block/x', 'reboot']) {
      const d = decideCommand(cmd);
      if (cmd === 'reboot') {
        expect(d.risk).toBe('caution');
      } else {
        expect(d.risk).toBe('destructive');
        expect(d.allow).toBe(false);
        expect(d.needsApproval).toBe(false);
      }
    }
  });

  it('takes the MAX risk across segments', () => {
    const d = decideCommand('df -h; pm clear com.a');
    expect(d.risk).toBe('destructive');
  });

  it('env-prefixed commands still classify', () => {
    expect(decideCommand('FOO=1 rm /x').risk).toBe('dangerous');
  });

  it('classifyCommand returns a finding per segment', () => {
    const findings = classifyCommand('df -h; pm clear com.a');
    expect(findings.length).toBe(2);
    expect(findings[0].risk).toBe('safe');
    expect(findings[1].risk).toBe('destructive');
  });
});
