/**
 * apps/android/__tests__/relay-shell.test.ts — the pure helpers of the
 * shared relay shell lane (owner order 2027-01-01: the agent's shell
 * rides the same relay tunnel the web /terminal uses).
 *
 * @format
 */

jest.mock('../shared', () => ({
  AuditModule: { getPref: jest.fn(), setPref: jest.fn() },
  PREF_ACCOUNT: 'account_number',
}));

jest.mock('../relay-client', () => ({
  dialKeyMode: jest.fn(),
  listRelayDevices: jest.fn(),
}));

jest.mock('../random', () => ({
  appRandomSource: { randomBytes: (n: number) => new Uint8Array(n) },
}));

import {
  cleanShellOutput,
  shellSentinelLine,
  RELAY_SHELL_DONE,
  resolveRelayDevice,
  storedAccountNumber,
} from '../relay-shell';
import { AuditModule } from '../shared';
import { listRelayDevices } from '../relay-client';

const audit = AuditModule as unknown as Record<string, jest.Mock>;
const list = listRelayDevices as unknown as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('cleanShellOutput', () => {
  it('strips the sentinel and keeps the command output verbatim', () => {
    expect(cleanShellOutput(`hello\nworld\n\n${RELAY_SHELL_DONE}\n`)).toBe('hello\nworld\n');
    expect(cleanShellOutput(`abc\n${RELAY_SHELL_DONE}\n`)).toBe('abc');
    expect(cleanShellOutput(`\n${RELAY_SHELL_DONE}\n`)).toBe('');
  });
  it('leaves output without a sentinel untouched', () => {
    expect(cleanShellOutput('abc')).toBe('abc');
  });
});

describe('shellSentinelLine', () => {
  it('prints a leading newline + the sentinel', () => {
    expect(shellSentinelLine()).toContain(RELAY_SHELL_DONE);
    expect(shellSentinelLine()).toContain('printf');
  });
});

describe('storedAccountNumber', () => {
  it('reads the account from the store and strips non-digits', async () => {
    audit.getPref.mockResolvedValue('1234 5678 9012 3456');
    expect(await storedAccountNumber()).toBe('1234567890123456');
    expect(audit.getPref).toHaveBeenCalledWith('account_number');
  });
});

describe('resolveRelayDevice', () => {
  it('prefers the stored Terminal device pref', async () => {
    audit.getPref.mockResolvedValue('A'.repeat(64));
    expect(await resolveRelayDevice('1'.repeat(16))).toEqual({ device: 'a'.repeat(64) });
    expect(list).not.toHaveBeenCalled();
  });
  it('falls back to the first paired relay device', async () => {
    audit.getPref.mockResolvedValue(null);
    list.mockResolvedValue({ ok: true, status: 200, data: { devices: [{ device_id: 'B'.repeat(64) }] } });
    expect(await resolveRelayDevice('1'.repeat(16))).toEqual({ device: 'b'.repeat(64) });
  });
  it('reports no paired device', async () => {
    audit.getPref.mockResolvedValue(null);
    list.mockResolvedValue({ ok: true, status: 200, data: { devices: [] } });
    expect(await resolveRelayDevice('1'.repeat(16))).toEqual({ error: 'no paired relay device' });
  });
});
