/**
 * apps/android/agent-tools.ts — the Phase 1 READ-ONLY tool registry for
 * the on-device agent (agent.ts). Owner order 2027-01-01: "enable TOOLS
 * for our AI agents". Every tool rides an EXISTING native-module call —
 * no new native code: AuditModule (device facts, storage, health),
 * AppsModule (app list/detail, components, the rootzd read lanes),
 * PrivacyModule (privacy status).
 *
 * Root-only tools (the rootzd* calls) fail honestly on a non-rooted
 * phone — the run wrapper turns the thrown error into the tool result
 * string ("error: ...") which the model reads and reports as unknown.
 * Every result is truncated by the agent loop (AGENT_RESULT_CAP = 400).
 *
 * @format
 */

import { AppsModule, AuditModule, PrivacyModule, RootzdLaneModule } from './shared';
import { AdbWifiModule } from './adb-wifi';
import type { AgentToolSpec } from './agent';
import { formatFetchResult, isFetchableUrl, WEB_FETCH_TIMEOUT_MS } from './webfetch';
import { decideCommand } from './command-guard';

/** The holder-approval hook for guarded shell commands (CAUTION /
 *  DANGEROUS): the chat screen registers a ConfirmSheet-backed handler;
 *  without one every gated command is refused (fail-closed). */
export type AgentApprovalHandler = (
  cmd: string,
  reason: string,
  risk: 'caution' | 'dangerous',
) => Promise<boolean>;

let approvalHandler: AgentApprovalHandler | null = null;

export function setAgentApprovalHandler(handler: AgentApprovalHandler | null): void {
  approvalHandler = handler;
}

export interface AgentTool extends AgentToolSpec {
  run: (args: Record<string, unknown>) => Promise<string>;
}

function giB(bytes: number): string {
  return (Number(bytes) / 1024 / 1024 / 1024).toFixed(2);
}

function requireModule<T>(mod: T | undefined, name: string): T {
  if (!mod) throw new Error(`${name} is unavailable on this build`);
  return mod;
}

/** True when a wireless-ADB connection is available (the non-root lane,
 *  owner order 2027-01-01: "i need this working BEFORE USERS ROOT"). */
async function adbConnected(): Promise<boolean> {
  try {
    if (!AdbWifiModule?.getEndpoints || !AdbWifiModule?.runShell) return false;
    const ep = await AdbWifiModule.getEndpoints();
    return !!ep?.connectEndpoint;
  } catch {
    return false;
  }
}

/** Shell-quote a single path argument (single quotes, ' → '\''). */
function shQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'";
}

/** The Phase 1 read-only tools (the catalog the model sees + the
 *  implementations). */
export const AGENT_TOOLS: AgentTool[] = [
  {
    name: 'device_facts',
    description: 'device name, model, Android version, RAM, thermal, battery, threads',
    run: async () => {
      const audit = requireModule(AuditModule, 'AuditModule');
      if (typeof audit.getHarnessDevice !== 'function') {
        throw new Error('device facts are unavailable on this build');
      }
      const info = await audit.getHarnessDevice();
      return JSON.stringify(info);
    },
  },
  {
    name: 'storage',
    description: 'storage total / free / used in GiB',
    run: async () => {
      const audit = requireModule(AuditModule, 'AuditModule');
      const s = await audit.getStorage();
      return JSON.stringify({
        total_gib: giB(s.total_bytes),
        free_gib: giB(s.free_bytes),
        used_gib: giB(s.used_bytes),
      });
    },
  },
  {
    name: 'health',
    description: 'battery level %, temperature C, voltage mV, health',
    run: async () => {
      const audit = requireModule(AuditModule, 'AuditModule');
      const h = await audit.getHealth();
      return JSON.stringify(h);
    },
  },
  {
    name: 'apps_list',
    args: 'query?, limit?',
    description: 'installed apps: label | package | system/user | enabled/disabled',
    run: async (args) => {
      const apps = requireModule(AppsModule, 'AppsModule');
      const query = String(args.query ?? '').trim().toLowerCase();
      const rawLimit = Number(args.limit);
      const limit = Math.max(1, Math.min(50, Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 20));
      const all = await apps.listApps();
      const filtered = query
        ? all.filter(
            (a) =>
              a.label.toLowerCase().includes(query) || a.package.toLowerCase().includes(query),
          )
        : all;
      const sorted = filtered.slice().sort((a, b) => a.label.localeCompare(b.label));
      const rows = sorted
        .slice(0, limit)
        .map(
          (a) =>
            `${a.label} | ${a.package} | ${a.system_app ? 'system' : 'user'} | ${a.enabled ? 'enabled' : 'disabled'}`,
        );
      const head = `${filtered.length} apps${query ? ` matching "${query}"` : ''}${filtered.length > limit ? ` (first ${limit})` : ''}:`;
      return `${head}\n${rows.join('\n')}`;
    },
  },
  {
    name: 'app_detail',
    args: 'pkg',
    description: 'one package: version, target SDK, declared permission count',
    run: async (args) => {
      const pkg = String(args.pkg ?? '').trim();
      if (!pkg) throw new Error('pkg is required');
      const apps = requireModule(AppsModule, 'AppsModule');
      const d = await apps.getAppDetail(pkg);
      return JSON.stringify({
        package: d.package,
        version_name: d.version_name,
        version_code: d.version_code,
        target_sdk: d.target_sdk,
        permissions: (d.declared_permissions ?? []).length,
        top_permissions: (d.declared_permissions ?? []).slice(0, 8),
      });
    },
  },
  {
    name: 'components',
    args: 'pkg',
    description: 'component counts for one package (activities/services/receivers/providers)',
    run: async (args) => {
      const pkg = String(args.pkg ?? '').trim();
      if (!pkg) throw new Error('pkg is required');
      const apps = requireModule(AppsModule, 'AppsModule');
      const list = await apps.compsList(pkg);
      return JSON.stringify({
        package: pkg,
        activities: list.activities.length,
        services: list.services.length,
        receivers: list.receivers.length,
        providers: list.providers.length,
      });
    },
  },
  {
    name: 'firewall_state',
    description: 'rootzd firewall list (blocked apps + scopes; root only)',
    run: async () => {
      const apps = requireModule(AppsModule, 'AppsModule');
      return String(await apps.rootzdFirewallList());
    },
  },
  {
    name: 'cleanup_list',
    description: 'rootzd cache cleanup candidates (root only)',
    run: async () => {
      const apps = requireModule(AppsModule, 'AppsModule');
      return String(await apps.rootzdCleanupList());
    },
  },
  {
    name: 'corpses',
    description: 'rootzd corpse finder (leftover data; root only)',
    run: async () => {
      const apps = requireModule(AppsModule, 'AppsModule');
      return String(await apps.rootzdCorpses());
    },
  },
  {
    name: 'fs_list',
    args: 'path',
    description: 'list a directory (wireless ADB shell; falls back to rootzd when rooted)',
    run: async (args) => {
      const path = String(args.path ?? '').trim();
      if (!path) throw new Error('path is required');
      if (await adbConnected()) {
        return String(await AdbWifiModule!.runShell(`ls -la ${shQuote(path)}`));
      }
      const apps = requireModule(AppsModule, 'AppsModule');
      return String(await apps.rootzdFsList(path));
    },
  },
  {
    name: 'fs_read',
    args: 'path',
    description: 'read a text file (wireless ADB shell; falls back to rootzd when rooted)',
    run: async (args) => {
      const path = String(args.path ?? '').trim();
      if (!path) throw new Error('path is required');
      if (await adbConnected()) {
        return String(await AdbWifiModule!.runShell(`cat ${shQuote(path)}`));
      }
      const apps = requireModule(AppsModule, 'AppsModule');
      return String(await apps.rootzdFsRead(path));
    },
  },
  {
    name: 'fs_write',
    args: 'path, content',
    description: 'write a text file (wireless ADB; asks the holder to approve)',
    run: async (args) => {
      const path = String(args.path ?? '').trim();
      const content = String(args.content ?? '');
      if (!path) throw new Error('path is required');
      if (!(await adbConnected())) throw new Error('wireless ADB is not connected — set it up first');
      if (approvalHandler) {
        const ok = await approvalHandler(
          `write ${path} (${content.length} bytes)`,
          'writes a file on the device',
          'caution',
        );
        if (!ok) throw new Error('refused by the user');
      } else {
        throw new Error('refused: needs approval (no approval handler)');
      }
      await AdbWifiModule!.pushText(path, content, 420);
      return `wrote ${content.length} bytes to ${path}`;
    },
  },
  {
    name: 'fs_edit',
    args: 'path, old, new',
    description: 'replace an exact text snippet in a file (wireless ADB; asks the holder to approve)',
    run: async (args) => {
      const path = String(args.path ?? '').trim();
      const oldText = String(args.old ?? '');
      const newText = String(args.new ?? '');
      if (!path) throw new Error('path is required');
      if (!oldText) throw new Error('old is required');
      if (!(await adbConnected())) throw new Error('wireless ADB is not connected — set it up first');
      const current = String(await AdbWifiModule!.runShell(`cat ${shQuote(path)}`));
      if (!current.includes(oldText)) throw new Error('old text not found in the file');
      if (approvalHandler) {
        const ok = await approvalHandler(
          `edit ${path} (${oldText.length} -> ${newText.length} chars)`,
          'edits a file on the device',
          'caution',
        );
        if (!ok) throw new Error('refused by the user');
      } else {
        throw new Error('refused: needs approval (no approval handler)');
      }
      const next = current.replace(oldText, newText);
      await AdbWifiModule!.pushText(path, next, 420);
      return `edited ${path}`;
    },
  },
  {
    name: 'privacy_status',
    description: 'privacy lockdown status',
    run: async () => {
      const privacy = requireModule(PrivacyModule, 'PrivacyModule');
      return String(await privacy.status());
    },
  },
  {
    name: 'web_fetch',
    args: 'url',
    description: 'fetch a public web page (read-only GET) and return its text',
    run: async (args) => {
      const url = String(args.url ?? '').trim();
      if (!isFetchableUrl(url)) throw new Error('url must be a public http(s) URL');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), WEB_FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(url, {
          method: 'GET',
          signal: controller.signal,
          headers: { accept: 'text/html,text/plain,application/json;q=0.9,*/*;q=0.5' },
        });
        if (!res.ok) throw new Error(`http ${res.status}`);
        const body = await res.text();
        return formatFetchResult(url, body);
      } finally {
        clearTimeout(timer);
      }
    },
  },
  {
    name: 'shell',
    args: 'cmd',
    description: 'run one shell command (wireless ADB shell, no root needed; risky commands need the user\'s approval)',
    run: async (args) => {
      const cmd = String(args.cmd ?? '').trim();
      if (!cmd) throw new Error('cmd is required');
      const decision = decideCommand(cmd);
      if (decision.risk === 'destructive') {
        const reason = decision.findings.map((f) => f.reason).join(' ');
        throw new Error(`refused (destructive): ${reason}`);
      }
      if (decision.needsApproval) {
        const reason = decision.findings.map((f) => f.reason).join(' ');
        if (!approvalHandler) throw new Error(`refused: needs approval — ${reason}`);
        const ok = await approvalHandler(cmd, reason, decision.risk as 'caution' | 'dangerous');
        if (!ok) throw new Error('refused by the user');
      }
      if (await adbConnected()) {
        return String(await AdbWifiModule!.runShell(cmd));
      }
      const lane = requireModule(RootzdLaneModule, 'RootzdLaneModule');
      const out = await lane.runShell(cmd);
      return String(out ?? '');
    },
  },
];

/** The catalog specs (name + args hint + description) — what the prompt
 *  carries and what the loop validates tool names against. */
export const AGENT_TOOL_SPECS: AgentToolSpec[] = AGENT_TOOLS.map(
  ({ name, args, description }) => ({ name, args, description }),
);
/** Run one tool by name (unknown → an error string the model reads). */
export async function runAgentTool(name: string, args: Record<string, unknown>): Promise<string> {
  const tool = AGENT_TOOLS.find((t) => t.name === name);
  if (!tool) return `error: unknown tool "${name}"`;
  try {
    return await tool.run(args ?? {});
  } catch (e) {
    return `error: ${e instanceof Error ? e.message : String(e)}`;
  }
}
