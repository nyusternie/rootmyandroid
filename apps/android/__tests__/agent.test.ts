/**
 * apps/android/__tests__/agent.test.ts — pure-core tests for the
 * on-device agent loop (agent.ts): the JSON action parser, the tool
 * catalog, the repeat guard, the result cap, the ChatML prompt build +
 * trimming, the bounded loop (done / tool / unknown tool / repeat /
 * invalid reply / tool throw / step cap / complete failure / prompt too
 * long) and the step formatter.
 *
 * @format
 */

import {
  AGENT_MAX_STEPS,
  AGENT_RESULT_CAP,
  AGENT_SYSTEM_PROMPT,
  actionKey,
  buildAgentPrompt,
  extractJsonObject,
  formatAgentStep,
  parseAgentAction,
  runAgentLoop,
  toolCatalogText,
  truncateResult,
  type AgentStep,
  type AgentToolSpec,
} from '../agent';

const SPECS: AgentToolSpec[] = [
  { name: 'device_facts', description: 'device name, model, android' },
  { name: 'storage', description: 'storage total/free/used' },
  { name: 'apps_list', args: 'query?, limit?', description: 'installed apps' },
];

describe('extractJsonObject', () => {
  it('parses the first balanced object and ignores surrounding prose', () => {
    expect(extractJsonObject('sure: {"tool":"storage","args":{}} thanks')).toEqual({
      tool: 'storage',
      args: {},
    });
  });

  it('ignores braces inside strings', () => {
    expect(extractJsonObject('{"done":"a } b { c"}')).toEqual({ done: 'a } b { c' });
  });

  it('returns null on junk or non-objects', () => {
    expect(extractJsonObject('no json here')).toBeNull();
    expect(extractJsonObject('[1,2]')).toBeNull();
    expect(extractJsonObject('')).toBeNull();
  });
});

describe('parseAgentAction', () => {
  it('parses a tool action', () => {
    expect(parseAgentAction('{"tool":"storage","args":{}}')).toEqual({
      kind: 'tool',
      tool: 'storage',
      args: {},
    });
  });

  it('defaults missing args to an empty object', () => {
    expect(parseAgentAction('{"tool":"device_facts"}')).toEqual({
      kind: 'tool',
      tool: 'device_facts',
      args: {},
    });
  });

  it('strips a trailing call suffix from the tool name', () => {
    expect(parseAgentAction('{"tool":"device_facts()","args":{}}')).toEqual({
      kind: 'tool',
      tool: 'device_facts',
      args: {},
    });
    expect(parseAgentAction('{"tool":"read(path)","args":{}}')).toEqual({
      kind: 'tool',
      tool: 'read',
      args: {},
    });
  });

  it('parses a done action', () => {
    expect(parseAgentAction('{"done":"55 GB total"}')).toEqual({
      kind: 'done',
      summary: '55 GB total',
    });
  });

  it('returns null for a reply that is not an action', () => {
    expect(parseAgentAction('I think you have 55 GB free.')).toBeNull();
    expect(parseAgentAction('{"foo":"bar"}')).toBeNull();
    expect(parseAgentAction('{"tool":""}')).toBeNull();
  });
});

describe('toolCatalogText', () => {
  it('renders one line per tool with the args hint', () => {
    const text = toolCatalogText(SPECS);
    expect(text).toContain('- device_facts() — device name, model, android');
    expect(text).toContain('- apps_list(query?, limit?) — installed apps');
  });
});

describe('actionKey + repeat guard key', () => {
  it('is order-independent over the args', () => {
    expect(actionKey('fs_list', { path: '/a', b: 1 })).toBe(
      actionKey('fs_list', { b: 1, path: '/a' }),
    );
  });
});

describe('truncateResult', () => {
  it('collapses whitespace and caps the length', () => {
    const out = truncateResult('a\n\n b   c', 100);
    expect(out).toBe('a b c');
    const long = truncateResult('x'.repeat(AGENT_RESULT_CAP + 50));
    expect(long.length).toBe(AGENT_RESULT_CAP);
    expect(long.endsWith('…')).toBe(true);
  });
});

describe('buildAgentPrompt', () => {
  it('carries the system prompt, catalog, history and transcript', () => {
    const prompt = buildAgentPrompt(
      SPECS,
      [{ role: 'user', content: 'earlier question' }, { role: 'assistant', content: 'earlier answer' }],
      [
        { role: 'user', content: 'how much storage?' },
        { role: 'assistant', content: '{"tool":"storage","args":{}}' },
        { role: 'user', content: 'result: {"free_gib":"21.00"}' },
      ],
    );
    expect(prompt).toContain(AGENT_SYSTEM_PROMPT);
    expect(prompt).toContain('TOOLS:');
    expect(prompt).toContain('earlier question');
    expect(prompt).toContain('earlier answer');
    expect(prompt).toContain('how much storage?');
    expect(prompt).toContain('{"tool":"storage","args":{}}');
    expect(prompt).toContain('result: {"free_gib":"21.00"}');
    expect(prompt.endsWith('<|im_start|>assistant\n')).toBe(true);
  });

  it('drops the oldest history first when the prompt exceeds the cap', () => {
    const history = Array.from({ length: 10 }, (_, i) => ({
      role: (i % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
      content: `h${i} ${'x'.repeat(200)}`,
    }));
    const prompt = buildAgentPrompt(SPECS, history, [{ role: 'user', content: 'goal' }], 1200);
    expect(prompt.length).toBeLessThanOrEqual(1200);
    expect(prompt).toContain('goal');
    expect(prompt).not.toContain('h0 ');
    expect(prompt).toContain('h9 ');
  });

  it('keeps the goal and drops the oldest transcript steps when history is gone', () => {
    const transcript = [
      { role: 'user' as const, content: 'goal' },
      { role: 'assistant' as const, content: '{"tool":"storage","args":{}}' },
      { role: 'user' as const, content: `result: ${'y'.repeat(300)}` },
      { role: 'assistant' as const, content: '{"tool":"health","args":{}}' },
      { role: 'user' as const, content: `result: ${'z'.repeat(300)}` },
    ];
    const prompt = buildAgentPrompt(SPECS, [], transcript, 900);
    expect(prompt).toContain('goal');
    expect(prompt.length).toBeLessThanOrEqual(900);
  });
});

describe('runAgentLoop', () => {
  it('returns the summary on an immediate done', async () => {
    const steps: AgentStep[] = [];
    const outcome = await runAgentLoop('hello', {
      specs: SPECS,
      complete: async () => '{"done":"Hi there"}',
      runTool: async () => 'never',
      onStep: (s) => steps.push(s),
    });
    expect(outcome.ok).toBe(true);
    expect(outcome.summary).toBe('Hi there');
    expect(steps.map((s) => s.kind)).toEqual(['done']);
  });

  it('runs a tool, feeds the result back, and finishes on done', async () => {
    const prompts: string[] = [];
    const replies = [
      '{"tool":"storage","args":{}}',
      '{"done":"21 GiB free"}',
    ];
    const runTool = jest.fn(async () => '{"free_gib":"21.00"}');
    const outcome = await runAgentLoop('how much space?', {
      specs: SPECS,
      complete: async (p) => {
        prompts.push(p);
        return replies[prompts.length - 1];
      },
      runTool,
    });
    expect(outcome.ok).toBe(true);
    expect(outcome.summary).toBe('21 GiB free');
    expect(runTool).toHaveBeenCalledWith('storage', {});
    expect(prompts.length).toBe(2);
    expect(prompts[1]).toContain('result: {"free_gib":"21.00"}');
    expect(outcome.steps.map((s) => s.kind)).toEqual(['action', 'result', 'done']);
  });

  it('feeds an unknown tool back as an error', async () => {
    const replies = ['{"tool":"nope","args":{}}', '{"done":"unknown"}'];
    let i = 0;
    const prompts: string[] = [];
    const outcome = await runAgentLoop('q', {
      specs: SPECS,
      complete: async (p) => {
        prompts.push(p);
        return replies[i++];
      },
      runTool: async () => 'never',
    });
    expect(outcome.ok).toBe(true);
    expect(prompts[1]).toContain('unknown tool "nope"');
    expect(outcome.steps.some((s) => s.kind === 'error')).toBe(true);
  });

  it('refuses a repeated tool call with the same args', async () => {
    const replies = [
      '{"tool":"storage","args":{}}',
      '{"tool":"storage","args":{}}',
      '{"done":"done"}',
    ];
    let i = 0;
    const runTool = jest.fn(async () => '{"free_gib":"21.00"}');
    const outcome = await runAgentLoop('q', {
      specs: SPECS,
      complete: async () => replies[i++],
      runTool,
    });
    expect(runTool).toHaveBeenCalledTimes(1);
    expect(outcome.ok).toBe(true);
    const errors = outcome.steps.filter((s) => s.kind === 'error');
    expect(errors.length).toBe(1);
    expect(errors[0].kind === 'error' && errors[0].message).toContain('repeat refused');
  });

  it('feeds a malformed reply back with the corrective error', async () => {
    const replies = ['I cannot answer that', '{"done":"ok"}'];
    let i = 0;
    const prompts: string[] = [];
    const outcome = await runAgentLoop('q', {
      specs: SPECS,
      complete: async (p) => {
        prompts.push(p);
        return replies[i++];
      },
      runTool: async () => 'never',
    });
    expect(outcome.ok).toBe(true);
    expect(prompts[1]).toContain('reply with EXACTLY one JSON object');
    expect(outcome.steps[0].kind).toBe('invalid');
  });

  it('turns a thrown tool error into the tool result', async () => {
    const replies = ['{"tool":"storage","args":{}}', '{"done":"failed"}'];
    let i = 0;
    const prompts: string[] = [];
    const outcome = await runAgentLoop('q', {
      specs: SPECS,
      complete: async (p) => {
        prompts.push(p);
        return replies[i++];
      },
      runTool: async () => {
        throw new Error('boom');
      },
    });
    expect(outcome.ok).toBe(true);
    expect(prompts[1]).toContain('result: error: boom');
  });

  it('stops at the step cap with reason cap', async () => {
    const outcome = await runAgentLoop('q', {
      specs: SPECS,
      maxSteps: 2,
      complete: async () => '{"tool":"storage","args":{}}',
      runTool: async () => '{}',
    });
    expect(outcome.ok).toBe(false);
    expect(outcome.reason).toBe('cap');
    expect(outcome.steps.length).toBe(4);
  });

  it('returns complete_failed when the completion throws', async () => {
    const outcome = await runAgentLoop('q', {
      specs: SPECS,
      complete: async () => {
        throw new Error('down');
      },
      runTool: async () => '{}',
    });
    expect(outcome.ok).toBe(false);
    expect(outcome.reason).toBe('complete_failed');
  });

  it('returns prompt_too_long when the prompt cannot fit', async () => {
    // the catalog is the only part buildAgentPrompt cannot trim — a
    // catalog that alone blows the 12000-char cap stops the loop.
    const huge: AgentToolSpec[] = [{ name: 'x', description: 'y'.repeat(13000) }];
    const outcome = await runAgentLoop('q', {
      specs: huge,
      complete: async () => '{"done":"ok"}',
      runTool: async () => '{}',
    });
    expect(outcome.ok).toBe(false);
    expect(outcome.reason).toBe('prompt_too_long');
  });

  it('exposes AGENT_MAX_STEPS as the default cap', () => {
    expect(AGENT_MAX_STEPS).toBe(8);
  });
});

describe('formatAgentStep', () => {
  it('renders one line per step kind', () => {
    expect(
      formatAgentStep({ kind: 'action', step: 1, tool: 'storage', args: {}, actionJson: '{}' }),
    ).toBe('→ storage()');
    expect(
      formatAgentStep({
        kind: 'action',
        step: 1,
        tool: 'fs_list',
        args: { path: '/sdcard' },
        actionJson: '{}',
      }),
    ).toBe('→ fs_list({"path":"/sdcard"})');
    expect(formatAgentStep({ kind: 'result', step: 1, tool: 'storage', result: '{"a":1}' })).toBe(
      '← {"a":1}',
    );
    expect(formatAgentStep({ kind: 'error', step: 1, tool: 'x', message: 'bad' })).toBe('! bad');
    expect(formatAgentStep({ kind: 'invalid', step: 1, raw: 'hmm' })).toBe('? hmm');
    expect(formatAgentStep({ kind: 'done', step: 1, summary: 'ok' })).toBe('✓ ok');
  });
});
