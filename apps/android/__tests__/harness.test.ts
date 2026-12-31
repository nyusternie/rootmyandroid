/**
 * apps/android/__tests__/harness.test.ts — pure-core tests for the
 * on-device AI harness module (the mobile /harness twin): /props parse,
 * the canonical model table, the evidence block + guardrail, the ChatML
 * prompt build (1:1 with the daemons' execModel), the completion body,
 * the start command, and the light markdown segmenter.
 *
 * @format
 */

import {
  buildChatMlPrompt,
  canonicalModel,
  completionBody,
  elapsedSeconds,
  evidenceBlock,
  formatGiB,
  formatStamp,
  HARNESS_MAX_PROMPT_CHARS,
  HARNESS_SYSTEM_PROMPT,
  markdownLines,
  parseLlamaProps,
  promptWithinCap,
} from '../harness';

const DEVICE = {
  name: 'Pixel 5',
  model: 'Pixel 5 (redfin)',
  android: 'Android 14',
  total_ram_gib: 7.29,
  free_ram_gib: 3.71,
  thermal: 'nominal',
  battery_pct: 84,
  threads: 8,
};

describe('parseLlamaProps', () => {
  it('reads alias, ftype, build_info and the context size', () => {
    const props = parseLlamaProps(
      JSON.stringify({
        model_alias: 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf',
        model_ftype: 'Q4_K_M',
        build_info: 'b7234-abc',
        default_generation_settings: { n_ctx: 4096 },
      }),
    );
    expect(props).toEqual({
      alias: 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf',
      ftype: 'Q4_K_M',
      buildInfo: 'b7234-abc',
      context: 4096,
    });
  });

  it('returns null for garbage or empty input (never throws)', () => {
    expect(parseLlamaProps(null)).toBeNull();
    expect(parseLlamaProps('')).toBeNull();
    expect(parseLlamaProps('not json')).toBeNull();
    expect(parseLlamaProps('{}')).toEqual({ alias: '', ftype: '', buildInfo: '', context: 0 });
  });
});

describe('canonicalModel', () => {
  it('maps the measured Qwen3-4B Q4_K_M profile', () => {
    expect(canonicalModel('Qwen3-4B-Instruct-2507-Q4_K_M.gguf', 'Q4_K_M')).toEqual({
      name: 'Qwen3-4B-Instruct-2507',
      quantization: 'Q4_K_M',
    });
  });

  it('keeps unknown models honest (alias basename + ftype verbatim)', () => {
    expect(canonicalModel('llama-3.2-3b.Q8_0.gguf', 'Q8_0')).toEqual({
      name: 'llama-3.2-3b.Q8_0',
      quantization: 'Q8_0',
    });
    expect(canonicalModel('', '')).toEqual({ name: 'unknown', quantization: 'unknown' });
    expect(canonicalModel(undefined, undefined)).toEqual({
      name: 'unknown',
      quantization: 'unknown',
    });
  });
});

describe('evidenceBlock', () => {
  const props = {
    alias: 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf',
    ftype: 'Q4_K_M',
    buildInfo: 'b7234',
    context: 4096,
  };

  it('carries the guardrail and the real snapshot numbers', () => {
    const block = evidenceBlock(DEVICE, props, true, new Date('2026-12-31T12:34:56Z'));
    expect(block).toContain('Device snapshot from this phone.');
    expect(block).toContain('never invent app names, measurements, or evidence');
    expect(block).toContain('Device: Pixel 5 — Pixel 5 (redfin) — Android 14');
    expect(block).toContain('RAM: 7.29 GiB total, 3.71 GiB free');
    expect(block).toContain('Thermal: nominal — Battery: 84%');
    expect(block).toContain('Runtime: llama.cpp b7234 (CPU, 8 threads, context 4096)');
    expect(block).toContain('Agents: Rootz Agent (Qwen3-4B-Instruct-2507, Q4_K_M, running');
    expect(block).toContain('Snapshot collected: 2026-12-31 12:34 UTC');
  });

  it('marks a stopped server and unknown runtime honestly', () => {
    const block = evidenceBlock(DEVICE, null, false);
    expect(block).toContain('Runtime: llama.cpp unknown (CPU, 8 threads, context unknown)');
    expect(block).toContain('stopped');
  });
});

describe('buildChatMlPrompt', () => {
  it('matches the daemon ChatML shape (system + messages + assistant prefix)', () => {
    const prompt = buildChatMlPrompt([
      { role: 'user', content: 'how much ram?' },
      { role: 'assistant', content: '7.29 GiB total.' },
      { role: 'user', content: 'and free?' },
    ]);
    expect(prompt).toBe(
      `<|im_start|>system\n${HARNESS_SYSTEM_PROMPT}\n<|im_end|>\n` +
        '<|im_start|>user\nhow much ram?<|im_end|>\n' +
        '<|im_start|>assistant\n7.29 GiB total.<|im_end|>\n' +
        '<|im_start|>user\nand free?<|im_end|>\n' +
        '<|im_start|>assistant\n',
    );
  });

  it('caps message count (last 20) and per-message length (4000)', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({
      role: 'user' as const,
      content: `msg ${i}`,
    }));
    const prompt = buildChatMlPrompt(many);
    expect(prompt).not.toContain('msg 4<');
    expect(prompt).toContain('msg 5<');
    expect(prompt).toContain('msg 24<');
    const long = buildChatMlPrompt([{ role: 'user', content: 'x'.repeat(5000) }]);
    expect(long).toContain('x'.repeat(4000));
    expect(long).not.toContain('x'.repeat(4001));
  });

  it('the 12000-char cap gate', () => {
    expect(promptWithinCap('a'.repeat(HARNESS_MAX_PROMPT_CHARS))).toBe(true);
    expect(promptWithinCap('a'.repeat(HARNESS_MAX_PROMPT_CHARS + 1))).toBe(false);
  });
});

describe('completionBody', () => {
  it('matches the daemon request fields', () => {
    const body = completionBody('p');
    expect(body.prompt).toBe('p');
    expect(body.temperature).toBe(0.6);
    expect(body.n_predict).toBe(256);
    expect(body.cache_prompt).toBe(true);
    expect(body.stop).toEqual(['<|im_end|>', '\nuser:', '\nassistant:']);
  });
});

describe('markdownLines', () => {
  it('splits **bold**, bullets and headings', () => {
    const lines = markdownLines('**Storage**: free up space\n- item one\n# Title');
    expect(lines[0]).toEqual({
      kind: 'text',
      parts: [
        { bold: true, text: 'Storage' },
        { bold: false, text: ': free up space' },
      ],
    });
    expect(lines[1]).toEqual({
      kind: 'bullet',
      parts: [{ bold: false, text: 'item one' }],
    });
    expect(lines[2]).toEqual({
      kind: 'heading',
      parts: [{ bold: false, text: 'Title' }],
    });
  });

  it('handles plain text, multiple bolds, and CRLF', () => {
    expect(markdownLines('plain')).toEqual([
      { kind: 'text', parts: [{ bold: false, text: 'plain' }] },
    ]);
    expect(markdownLines('a **b** c **d** e')[0].parts).toEqual([
      { bold: false, text: 'a ' },
      { bold: true, text: 'b' },
      { bold: false, text: ' c ' },
      { bold: true, text: 'd' },
      { bold: false, text: ' e' },
    ]);
    expect(markdownLines('one\r\ntwo').length).toBe(2);
  });
});

describe('format helpers', () => {
  it('formatGiB + formatStamp', () => {
    expect(formatGiB(7.29)).toBe('7.29 GiB');
    expect(formatStamp(new Date('2026-12-31T09:05:00Z'))).toBe('2026-12-31 09:05 UTC');
  });

  it('elapsedSeconds', () => {
    expect(elapsedSeconds(null, 1000)).toBe(0);
    expect(elapsedSeconds(1000, 4500)).toBe(3);
    expect(elapsedSeconds(5000, 1000)).toBe(0);
  });
});
