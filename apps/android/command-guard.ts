/**
 * apps/android/command-guard.ts — the app-side MIRROR of the device
 * CommandGuard (apps/rootz/app/.../CommandGuard.kt, apps/rootzd/src/
 * guard.rs, apps/rootzd/tools/agent-demo.mjs — all four stay 1:1; the
 * 2026-12-18 guarded cmd-family + the rootzd privacy wrapper included).
 *
 * PURE (no react-native imports) — jest covers it whole. The agent's
 * shell tool classifies EVERY command line here BEFORE anything runs:
 * SAFE → runs automatically; CAUTION/DANGEROUS → the holder's
 * ConfirmSheet approval; DESTRUCTIVE → never runs (refused with the
 * rule's reason). Segment splitting respects quotes and the ; | || &&
 * separators; the risk of the line is the MAX risk of its segments.
 *
 * @format
 */

export type CommandRisk = 'safe' | 'caution' | 'dangerous' | 'destructive';

export interface GuardFinding {
  segment: string;
  risk: CommandRisk;
  key: string;
  reason: string;
}

export interface GuardDecision {
  risk: CommandRisk;
  /** true only for a fully SAFE line. */
  allow: boolean;
  /** CAUTION/DANGEROUS: the holder may approve (ConfirmSheet). */
  needsApproval: boolean;
  findings: GuardFinding[];
}

function riskRank(risk: CommandRisk): number {
  switch (risk) {
    case 'destructive':
      return 3;
    case 'dangerous':
      return 2;
    case 'caution':
      return 1;
    default:
      return 0;
  }
}

export function splitSegments(cmd: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quote = '\0';
  let i = 0;
  while (i < cmd.length) {
    const c = cmd[i];
    if (quote === '\0' && (c === '"' || c === "'")) {
      quote = c;
      cur += c;
    } else if (quote !== '\0' && c === quote) {
      quote = '\0';
      cur += c;
    } else if (quote === '\0' && (c === ';' || c === '|')) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      if (c === '|' && i + 1 < cmd.length && cmd[i + 1] === '|') i++;
    } else if (quote === '\0' && c === '&' && i + 1 < cmd.length && cmd[i + 1] === '&') {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      i++;
    } else {
      cur += c;
    }
    i++;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function stripEnvAssignments(segment: string): string {
  let s = segment;
  const env = /^[A-Za-z_][A-Za-z0-9_]*=\S*\s+/;
  while (env.test(s)) s = s.replace(env, '');
  return s;
}

interface Rule {
  risk: CommandRisk;
  key: string;
  reason: string;
  matches: (t: string[], v: string) => boolean;
}

const RULES: Rule[] = [
  { risk: 'destructive', key: 'pm clear', reason: 'ERASES all data of the target app. This is a wipe.', matches: (t, v) => v === 'pm' && t[1] === 'clear' },
  { risk: 'destructive', key: 'pm uninstall', reason: 'REMOVES the target app and its data.', matches: (t, v) => v === 'pm' && t[1] === 'uninstall' },
  { risk: 'destructive', key: 'rm -r/-f', reason: 'DELETES files with -r and/or -f. Gone means gone.', matches: (t, v) => v === 'rm' && t.slice(1).some((f) => f.startsWith('-') && /[rRf]/.test(f)) },
  { risk: 'destructive', key: 'dd of=', reason: 'Raw block-level WRITE. Can brick the device.', matches: (t, v) => v === 'dd' && t.slice(1).some((f) => f.startsWith('of=')) },
  { risk: 'destructive', key: 'mkfs', reason: 'FORMATS a filesystem. Irreversible.', matches: (_t, v) => v.startsWith('mkfs') },
  { risk: 'destructive', key: 'wipe', reason: 'WIPES device data partitions.', matches: (_t, v) => v === 'wipe' },
  { risk: 'destructive', key: 'fastboot flash/unlock', reason: 'Bootloader-level flash/unlock — unlock WIPES the device.', matches: (_t, v) => v === 'fastboot' },
  { risk: 'destructive', key: 'recovery --wipe_data', reason: 'Boots into recovery to WIPE user data.', matches: (t, v) => v === 'recovery' && t.some((x) => x.includes('wipe')) },
  { risk: 'destructive', key: 'rootzd account', reason: "RE-MARRIES the daemon to a different account — hands that account the device's root lane. Holder-local only (owner order 2026-12-20).", matches: (t, v) => v === 'rootzd' && t[1] === 'account' },
  { risk: 'dangerous', key: 'rm', reason: 'DELETES the named file(s).', matches: (_t, v) => v === 'rm' },
  { risk: 'dangerous', key: 'am force-stop', reason: 'FORCE-KILLS the target app.', matches: (t, v) => v === 'am' && t[1] === 'force-stop' },
  { risk: 'dangerous', key: 'pm disable-user', reason: 'DISABLES the target app for this user.', matches: (t, v) => v === 'pm' && ['disable-user', 'disable'].includes(t[1]) },
  { risk: 'dangerous', key: 'kill', reason: 'SENDS a signal to a process.', matches: (_t, v) => v === 'kill' || v === 'killall' || v === 'pkill' },
  { risk: 'dangerous', key: 'mount', reason: 'MOUNTS/REMOUNTS a filesystem. (Bare mount with no arguments only lists and is NOT gated.)', matches: (t, v) => v === 'mount' && t.length > 1 },
  { risk: 'dangerous', key: 'iptables', reason: 'REWRITES the device firewall — a bad rule can cut the network.', matches: (_t, v) => v === 'iptables' },
  { risk: 'dangerous', key: 'ip6tables', reason: 'REWRITES the device firewall (IPv6) — same binary as iptables on-device; without this the v6 stack bypasses the iptables ruling.', matches: (_t, v) => v === 'ip6tables' },
  { risk: 'caution', key: 'settings put', reason: 'CHANGES a system setting.', matches: (t, v) => v === 'settings' && t[1] === 'put' },
  { risk: 'caution', key: 'setprop', reason: 'CHANGES a runtime system property.', matches: (_t, v) => v === 'setprop' },
  { risk: 'caution', key: 'device_config put', reason: 'CHANGES a DeviceConfig flag.', matches: (t, v) => v === 'device_config' && ['put', 'delete'].includes(t[1]) },
  { risk: 'caution', key: 'appops set', reason: 'CHANGES an AppOps permission.', matches: (t, v) => v === 'appops' && t[1] === 'set' },
  { risk: 'caution', key: 'pm enable', reason: 'RE-ENABLES a disabled app.', matches: (t, v) => v === 'pm' && t[1] === 'enable' },
  { risk: 'caution', key: 'pm suspend/trim', reason: 'CHANGES package state.', matches: (t, v) => v === 'pm' && ['suspend', 'unsuspend', 'trim-caches'].includes(t[1]) },
  { risk: 'caution', key: 'svc', reason: 'TOGGLES radios/services.', matches: (_t, v) => v === 'svc' },
  { risk: 'caution', key: 'cmd sensor_privacy', reason: 'TOGGLES the camera/microphone privacy switch — blocks or restores that sensor for every app.', matches: (t, v) => v === 'cmd' && t[1] === 'sensor_privacy' && ['enable', 'disable'].includes(t[2]) },
  { risk: 'caution', key: 'cmd nfc', reason: 'TOGGLES the NFC radio on/off.', matches: (t, v) => v === 'cmd' && t[1] === 'nfc' && ['enable', 'disable', 'enable-nfc', 'disable-nfc'].includes(t[2]) },
  { risk: 'caution', key: 'cmd power set-mode', reason: 'TOGGLES the device power mode (battery saver).', matches: (t, v) => v === 'cmd' && t[1] === 'power' && t[2] === 'set-mode' },
  { risk: 'caution', key: 'cmd connectivity airplane-mode', reason: 'TOGGLES airplane mode — cuts every radio.', matches: (t, v) => v === 'cmd' && t[1] === 'connectivity' && t[2] === 'airplane-mode' },
  { risk: 'caution', key: 'rootzd privacy set', reason: "TOGGLES a radio/sensor through rootzd's privacy op.", matches: (t, v) => v === 'rootzd' && t[1] === 'privacy' && t[2] === 'set' },
  { risk: 'caution', key: 'reboot', reason: 'REBOOTS the device.', matches: (_t, v) => v === 'reboot' },
  { risk: 'caution', key: 'logcat -c', reason: 'CLEARS the log buffer — destroys log evidence.', matches: (t, v) => v === 'logcat' && t.slice(1).some((f) => f === '-c' || f === '--clear') },
  { risk: 'caution', key: 'input', reason: 'INJECTS keys/taps into the foreground app.', matches: (_t, v) => v === 'input' },
  { risk: 'caution', key: 'su', reason: 'REQUESTS privilege escalation.', matches: (_t, v) => v === 'su' },
  { risk: 'caution', key: 'sh -c/script', reason: 'RUNS an arbitrary script — the guard cannot see inside it.', matches: (_t, v) => v === 'sh' || v === 'bash' || v.endsWith('.sh') },
];

export function classifyCommand(cmd: string): GuardFinding[] {
  return splitSegments(cmd).map((raw) => {
    const segment = stripEnvAssignments(raw);
    const tokens = segment.split(/\s+/).filter((t) => t.length > 0);
    const verb = (tokens[0] || '').toLowerCase();
    const rule = RULES.find((r) => r.matches(tokens, verb));
    return rule
      ? { segment, risk: rule.risk, key: rule.key, reason: rule.reason }
      : { segment, risk: 'safe' as CommandRisk, key: '', reason: '' };
  });
}

export function decideCommand(cmd: string): GuardDecision {
  const findings = classifyCommand(cmd);
  let risk: CommandRisk = 'safe';
  for (const f of findings) {
    if (riskRank(f.risk) > riskRank(risk)) risk = f.risk;
  }
  return {
    risk,
    allow: risk === 'safe',
    needsApproval: risk === 'caution' || risk === 'dangerous',
    findings: findings.filter((f) => f.risk !== 'safe'),
  };
}
