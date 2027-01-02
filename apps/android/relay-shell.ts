// apps/android/relay-shell.ts
/**
 * apps/android/relay-shell.ts — the agent's shared shell lane (owner
 * order 2027-01-01: the pi.dev-style tools ride the SAME relay command
 * rail the web /terminal uses — one implementation for both clients).
 *
 * Runs ONE shell command line through the relay tunnel (dialKeyMode →
 * E2E session → stdin line → stdout/stderr frames). The device side is
 * the Rootz app's RelayDaemon (wireless ADB, CommandGuard) or rootzd
 * (rooted) — the client never implements ADB or a shell itself.
 *
 * The command boundary: after the command line we send a sentinel
 * line (`echo __RMA_DONE__`) — the device executes stdin lines in
 * order, so the sentinel's appearance in stdout marks the end of the
 * command's output.
 *
 * @format
 */

import { AuditModule } from './shared';
import {
  clientHello,
  openInner,
  parseFrame,
  processWelcome,
  sealInner,
  setRandomSource,
  utf8Encode,
  Utf8Decoder,
  type ClientSession,
} from './e2e';
import { appRandomSource } from './random';
import { dialKeyMode, listRelayDevices, type RelayStorage } from './relay-client';
import { PREF_ACCOUNT } from './shared';

setRandomSource(appRandomSource);

export const RELAY_SHELL_DONE = '__RMA_DONE__';
export const RELAY_SHELL_TIMEOUT_MS = 20_000;
export const TERM_DEVICE_PREF = 'rma.terminal.device';

const prefStorage: RelayStorage = {
  get: (key: string) => {
    try {
      return Promise.resolve(AuditModule?.getPref?.(key) ?? null).catch(() => null);
    } catch {
      return Promise.resolve(null);
    }
  },
  set: (key: string, value: string) => {
    try {
      return Promise.resolve(AuditModule?.setPref?.(key, value))
        .then(() => undefined)
        .catch(() => undefined);
    } catch {
      return Promise.resolve(undefined);
    }
  },
};

/** The account digits from the store (the account-entry ruling: the
 *  store is the only source). */
export async function storedAccountNumber(): Promise<string> {
  const raw = await prefStorage.get(PREF_ACCOUNT);
  return String(raw ?? '').replace(/\D/g, '');
}

/** The relay device to dial: the Terminal's last-picked device pref,
 *  else the account's first paired relay device. */
export async function resolveRelayDevice(
  accountNumber: string,
): Promise<{ device: string } | { error: string }> {
  const stored = await prefStorage.get(TERM_DEVICE_PREF);
  if (stored && /^[0-9a-fA-F]{64}$/.test(stored)) return { device: stored.toLowerCase() };
  const res = await listRelayDevices(accountNumber);
  if (!res.ok) return { error: `relay device list failed (${res.status})` };
  const rows = Array.isArray(res.data?.devices) ? res.data.devices : [];
  const first = rows[0]?.device_id;
  if (typeof first !== 'string' || !/^[0-9a-fA-F]{64}$/.test(first)) {
    return { error: 'no paired relay device' };
  }
  return { device: first.toLowerCase() };
}

/** The sentinel line sent after the command: a leading newline makes the
 *  boundary unambiguous even when the command's output has no trailing
 *  newline (the sentinel output is "\n__RMA_DONE__\n"). */
export function shellSentinelLine(): string {
  return `printf '\\n${RELAY_SHELL_DONE}\\n'`;
}

/** Strip the sentinel from the collected output (exact: everything before
 *  the "\n__RMA_DONE__" boundary — trailing newlines of the command's own
 *  output are preserved). */
export function cleanShellOutput(raw: string): string {
  const marker = '\n' + RELAY_SHELL_DONE;
  const idx = raw.indexOf(marker);
  return idx >= 0 ? raw.slice(0, idx) : raw;
}

export type RelayShellOutcome = { ok: true; output: string } | { ok: false; error: string };

/** Run one shell command line over the relay tunnel. */
export async function runRelayShell(opts: {
  account?: string;
  device?: string;
  line: string;
  timeoutMs?: number;
}): Promise<RelayShellOutcome> {
  const timeoutMs = opts.timeoutMs ?? RELAY_SHELL_TIMEOUT_MS;
  const account = opts.account ?? (await storedAccountNumber());
  if (!account) return { ok: false, error: 'not signed in — no account number' };
  let device = opts.device;
  if (!device) {
    const resolved = await resolveRelayDevice(account);
    if ('error' in resolved) return { ok: false, error: resolved.error };
    device = resolved.device;
  }
  const dial = await dialKeyMode({ device, account, storage: prefStorage });
  if (!dial.ok) return { ok: false, error: `relay dial failed: ${dial.error}` };
  const socket = dial.socket;

  return await new Promise<RelayShellOutcome>((resolve) => {
    let done = false;
    const hello = clientHello();
    let session: ClientSession = hello.session;
    try {
      socket.send(hello.frame);
    } catch {
      resolve({ ok: false, error: 'relay socket closed' });
      return;
    }
    const out = new Utf8Decoder();
    let collected = '';
    const finish = (result: RelayShellOutcome) => {
      if (done) return;
      done = true;
      try {
        if (session?.key) socket.send(sealInner(session, { kind: 'close' }));
      } catch {
        /* socket going away */
      }
      try {
        socket.close();
      } catch {
        /* already closed */
      }
      resolve(result);
    };
    const timer = setTimeout(() => finish({ ok: false, error: 'relay shell timeout' }), timeoutMs);

    socket.addEventListener('message', (event) => {
      if (done || typeof event.data !== 'string') return;
      const frame = parseFrame(event.data);
      if (frame.kind === 'welcome') {
        try {
          processWelcome(session, frame, device);
          socket.send(sealInner(session, { kind: 'stdin', d: utf8Encode(opts.line + '\n') }));
          socket.send(
            sealInner(session, { kind: 'stdin', d: utf8Encode(shellSentinelLine() + '\n') }),
          );
        } catch (e) {
          finish({ ok: false, error: e instanceof Error ? e.message : String(e) });
        }
        return;
      }
      if (frame.kind === 'enc' && session) {
        const inner = openInner(session, frame);
        if (!inner) return;
        if (inner.kind === 'stdout' || inner.kind === 'stderr') {
          collected += out.decode(inner.d, { stream: true });
          if (collected.includes(RELAY_SHELL_DONE)) {
            clearTimeout(timer);
            finish({ ok: true, output: cleanShellOutput(collected) });
          }
          return;
        }
        if (inner.kind === 'approval_required') {
          clearTimeout(timer);
          finish({
            ok: false,
            error: `approval required on the device (${inner.risk}: ${inner.command})`,
          });
          return;
        }
        if (inner.kind === 'exit') {
          clearTimeout(timer);
          finish({ ok: true, output: cleanShellOutput(collected) });
          return;
        }
        return;
      }
      if (frame.kind === 'error') {
        clearTimeout(timer);
        finish({ ok: false, error: frame.error || 'relay error' });
      }
    });
    socket.addEventListener('close', () => {
      clearTimeout(timer);
      finish({ ok: true, output: cleanShellOutput(collected) });
    });
    socket.addEventListener('error', () => {
      clearTimeout(timer);
      finish({ ok: false, error: 'relay socket error' });
    });
  });
}
