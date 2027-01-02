/**
 * apps/android/__tests__/agent-tools.test.ts — the Phase 1 read-only
 * tool registry (agent-tools.ts) over mocked native modules: the catalog
 * names, the device facts / storage / health / apps / app detail
 * formatting, the unknown-tool + thrown-error paths.
 *
 * @format
 */

jest.mock('../shared', () => ({
  AuditModule: {
    getHarnessDevice: jest.fn(),
    getStorage: jest.fn(),
    getHealth: jest.fn(),
  },
  AppsModule: {
    listApps: jest.fn(),
    getAppDetail: jest.fn(),
    compsList: jest.fn(),
    rootzdFirewallList: jest.fn(),
    rootzdCleanupList: jest.fn(),
    rootzdCorpses: jest.fn(),
  },
  PrivacyModule: { status: jest.fn() },
}));

jest.mock('../relay-shell', () => ({
  runRelayShell: jest.fn(),
}));

import { AGENT_TOOL_SPECS, runAgentTool, setAgentApprovalHandler } from '../agent-tools';
import { AppsModule, AuditModule, PrivacyModule } from '../shared';
import { runRelayShell } from '../relay-shell';

const audit = AuditModule as unknown as Record<string, jest.Mock>;
const apps = AppsModule as unknown as Record<string, jest.Mock>;
const privacy = PrivacyModule as unknown as Record<string, jest.Mock>;
const relay = runRelayShell as unknown as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('AGENT_TOOL_SPECS', () => {
  it('lists the Phase 1 read-only tools', () => {
    const names = AGENT_TOOL_SPECS.map((s) => s.name);
    expect(names).toEqual([
      'device_facts',
      'storage',
      'health',
      'apps_list',
      'app_detail',
      'components',
      'firewall_state',
      'cleanup_list',
      'corpses',
      'read',
      'write',
      'edit',
      'privacy_status',
      'web_fetch',
      'bash',
    ]);
    expect(AGENT_TOOL_SPECS.every((s) => s.description.length > 0)).toBe(true);
  });
});

describe('runAgentTool', () => {
  it('device_facts returns the harness device JSON', async () => {
    audit.getHarnessDevice.mockResolvedValue({
      name: 'Pixel 3',
      model: 'Pixel 3',
      android: 'Android 12',
      total_ram_gib: 3.5,
      free_ram_gib: 1.7,
      thermal: 'nominal',
      battery_pct: 80,
      threads: 8,
    });
    const out = await runAgentTool('device_facts', {});
    expect(JSON.parse(out).name).toBe('Pixel 3');
  });

  it('storage converts bytes to GiB', async () => {
    audit.getStorage.mockResolvedValue({
      total_bytes: 55 * 1024 ** 3,
      free_bytes: 21 * 1024 ** 3,
      used_bytes: 34 * 1024 ** 3,
    });
    const out = await runAgentTool('storage', {});
    expect(JSON.parse(out)).toEqual({ total_gib: '55.00', free_gib: '21.00', used_gib: '34.00' });
  });

  it('health returns the health JSON', async () => {
    audit.getHealth.mockResolvedValue({
      level_percent: 80,
      temperature_c: 31,
      voltage_mv: 4000,
      health: 'good',
    });
    expect(JSON.parse(await runAgentTool('health', {}))).toEqual({
      level_percent: 80,
      temperature_c: 31,
      voltage_mv: 4000,
      health: 'good',
    });
  });

  it('apps_list filters by query and caps at limit', async () => {
    apps.listApps.mockResolvedValue([
      { package: 'com.a', label: 'Alpha', system_app: false, enabled: true },
      { package: 'com.b', label: 'Beta', system_app: true, enabled: false },
      { package: 'com.c', label: 'Alphabet', system_app: false, enabled: true },
    ]);
    const out = await runAgentTool('apps_list', { query: 'alpha', limit: 1 });
    expect(out).toContain('2 apps matching "alpha" (first 1):');
    expect(out).toContain('Alpha | com.a | user | enabled');
    expect(out).not.toContain('Beta');
  });

  it('app_detail summarises the package', async () => {
    apps.getAppDetail.mockResolvedValue({
      package: 'com.a',
      version_name: '1.2',
      version_code: 12,
      target_sdk: 33,
      declared_permissions: ['a', 'b', 'c'],
    });
    const out = JSON.parse(await runAgentTool('app_detail', { pkg: 'com.a' }));
    expect(out).toEqual({
      package: 'com.a',
      version_name: '1.2',
      version_code: 12,
      target_sdk: 33,
      permissions: 3,
      top_permissions: ['a', 'b', 'c'],
    });
  });

  it('app_detail requires a package', async () => {
    expect(await runAgentTool('app_detail', {})).toContain('error: pkg is required');
  });

  it('components counts the four component lists', async () => {
    apps.compsList.mockResolvedValue({
      pkg: 'com.a',
      activities: [{}],
      services: [{}, {}],
      receivers: [],
      providers: [{}],
    });
    expect(JSON.parse(await runAgentTool('components', { pkg: 'com.a' }))).toEqual({
      package: 'com.a',
      activities: 1,
      services: 2,
      receivers: 0,
      providers: 1,
    });
  });

  it('rootzd read tools return the module string', async () => {
    apps.rootzdFirewallList.mockResolvedValue('{"blocked":[]}');
    apps.rootzdCleanupList.mockResolvedValue('[]');
    apps.rootzdCorpses.mockResolvedValue('[]');
    expect(await runAgentTool('firewall_state', {})).toBe('{"blocked":[]}');
    expect(await runAgentTool('cleanup_list', {})).toBe('[]');
    expect(await runAgentTool('corpses', {})).toBe('[]');
  });

  it('privacy_status returns the module string', async () => {
    privacy.status.mockResolvedValue('{"camera":"locked"}');
    expect(await runAgentTool('privacy_status', {})).toBe('{"camera":"locked"}');
  });

  it('an unknown tool is an error string', async () => {
    expect(await runAgentTool('nope', {})).toBe('error: unknown tool "nope"');
  });

  it('a thrown module error becomes an error string', async () => {
    apps.rootzdCorpses.mockRejectedValue(new Error('rootzd unavailable'));
    expect(await runAgentTool('corpses', {})).toBe('error: rootzd unavailable');
  });

  it('web_fetch fetches a public URL and returns its text', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => '<html><body><p>Hello world</p></body></html>',
    })) as unknown as typeof fetch;
    try {
      const out = await runAgentTool('web_fetch', { url: 'https://example.com/' });
      expect(out).toBe('https://example.com/ → Hello world');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('web_fetch refuses loopback/private URLs without fetching', async () => {
    const origFetch = globalThis.fetch;
    const spy = jest.fn();
    globalThis.fetch = spy as unknown as typeof fetch;
    try {
      expect(await runAgentTool('web_fetch', { url: 'http://127.0.0.1:8399/completion' })).toContain(
        'error: url must be a public http(s) URL',
      );
      expect(spy).not.toHaveBeenCalled();
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('bash runs the command over the relay shell', async () => {
    relay.mockResolvedValue({ ok: true, output: 'Filesystem  Size  Used\n/data  55G  34G' });
    const out = await runAgentTool('bash', { cmd: 'df -h /data' });
    expect(out).toContain('/data');
    expect(relay).toHaveBeenCalledWith({ line: 'df -h /data' });
  });

  it('bash reports a relay error as an error string', async () => {
    relay.mockResolvedValue({ ok: false, error: 'relay dial failed: offline' });
    expect(await runAgentTool('bash', { cmd: 'ls' })).toBe('error: relay dial failed: offline');
  });

  it('bash requires a command', async () => {
    expect(await runAgentTool('bash', {})).toContain('error: cmd is required');
  });

  it('read cats the file and supports offset/limit', async () => {
    relay.mockResolvedValue({ ok: true, output: 'hello' });
    expect(await runAgentTool('read', { path: '/data/local/tmp/a.txt' })).toBe('hello');
    expect(relay).toHaveBeenCalledWith({ line: "cat '/data/local/tmp/a.txt'" });
    relay.mockClear();
    relay.mockResolvedValue({ ok: true, output: 'line2' });
    await runAgentTool('read', { path: '/a', offset: 2, limit: 3 });
    expect(relay).toHaveBeenCalledWith({ line: "sed -n '2,4p' '/a'" });
  });

  it('write asks the holder and writes the content in base64 chunks', async () => {
    const approve = jest.fn(async () => true);
    setAgentApprovalHandler(approve);
    relay.mockResolvedValue({ ok: true, output: '' });
    try {
      const out = await runAgentTool('write', { path: '/data/local/tmp/a.txt', content: 'hi' });
      expect(out).toContain('wrote 2 bytes');
      expect(approve).toHaveBeenCalledWith(
        'write /data/local/tmp/a.txt (2 bytes)',
        expect.any(String),
        'caution',
      );
      expect(relay).toHaveBeenCalledWith({
        line: "printf '%s' 'aGk=' | base64 -d > '/data/local/tmp/a.txt'",
      });
    } finally {
      setAgentApprovalHandler(null);
    }
  });

  it('write is refused without an approval handler or when denied', async () => {
    setAgentApprovalHandler(null);
    expect(await runAgentTool('write', { path: '/a', content: 'x' })).toContain('error: refused');
    expect(relay).not.toHaveBeenCalled();
    setAgentApprovalHandler(async () => false);
    try {
      expect(await runAgentTool('write', { path: '/a', content: 'x' })).toContain(
        'error: refused by the user',
      );
    } finally {
      setAgentApprovalHandler(null);
    }
  });

  it('edit replaces an exact snippet and writes the result back', async () => {
    setAgentApprovalHandler(async () => true);
    relay.mockResolvedValueOnce({ ok: true, output: 'alpha beta gamma' });
    relay.mockResolvedValue({ ok: true, output: '' });
    try {
      const out = await runAgentTool('edit', { path: '/a.txt', old: 'beta', new: 'BETA' });
      expect(out).toContain('edited');
      expect(relay).toHaveBeenCalledWith({ line: "cat '/a.txt'" });
      const last = relay.mock.calls[relay.mock.calls.length - 1][0].line as string;
      expect(last).toContain("base64 -d > '/a.txt'");
    } finally {
      setAgentApprovalHandler(null);
    }
  });

  it('edit reports a missing snippet', async () => {
    setAgentApprovalHandler(async () => true);
    relay.mockResolvedValue({ ok: true, output: 'alpha beta' });
    try {
      const out = await runAgentTool('edit', { path: '/a.txt', old: 'zzz', new: 'y' });
      expect(out).toContain('old text not found');
    } finally {
      setAgentApprovalHandler(null);
    }
  });
});
