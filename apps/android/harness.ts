/**
 * apps/android/harness.ts — the on-device AI harness pure core (the
 * mobile twin of the web /harness page): llama-server /health + /props
 * parsing, the ChatML prompt + device-evidence block (web parity), the
 * light markdown segmenter for assistant bubbles, and the rootzd-parity
 * start command. PURE (no react-native imports) — jest covers it whole.
 *
 * @format
 */

export interface HarnessDeviceInfo {
  name: string;
  model: string;
  android: string;
  total_ram_gib: number;
  free_ram_gib: number;
  thermal: string;
  battery_pct: number;
  threads: number;
}

export interface HarnessProps {
  alias: string;
  ftype: string;
  buildInfo: string;
  context: number;
}

export interface HarnessMessage {
  role: 'user' | 'assistant';
  content: string;
}

export const HARNESS_LLAMA_URL = 'http://127.0.0.1:8399';

/** Same system prompt the Rootz app / rootzd daemons use (harness.rs:33,
 *  RelayDaemon.kt execModel). */
export const HARNESS_SYSTEM_PROMPT =
  'You are the Rootz Agent on this Android device. Answer concisely and do not claim to have run commands. You may explain device evidence.';

export const HARNESS_MAX_MESSAGES = 20;
export const HARNESS_MAX_MESSAGE_CHARS = 4000;
export const HARNESS_MAX_PROMPT_CHARS = 12000;

/** The measured Qwen3-4B Q4_K_M profile (harness-snapshot.example.json,
 *  the same table the Rootz app's HarnessHeartbeat.profileFor uses). */
const KNOWN_PROFILE = {
  name: 'Qwen3-4B-Instruct-2507',
  quantization: 'Q4_K_M',
};

export function parseLlamaProps(raw: string | null | undefined): HarnessProps | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const gen = obj.default_generation_settings as Record<string, unknown> | undefined;
    const nCtx = typeof gen?.n_ctx === 'number' ? (gen.n_ctx as number) : 0;
    return {
      alias: typeof obj.model_alias === 'string' ? (obj.model_alias as string) : '',
      ftype: typeof obj.model_ftype === 'string' ? (obj.model_ftype as string) : '',
      buildInfo: typeof obj.build_info === 'string' ? (obj.build_info as string) : '',
      context: nCtx,
    };
  } catch {
    return null;
  }
}

/** alias/ftype → the display model name + quantization (unknown models
 *  stay honest: the alias basename + ftype verbatim). */
export function canonicalModel(
  alias: string | undefined,
  ftype: string | undefined,
): { name: string; quantization: string } {
  const lower = String(alias ?? '').toLowerCase();
  if (lower.includes('qwen3-4b') && lower.includes('q4_k_m')) return KNOWN_PROFILE;
  const base = String(alias ?? '').replace(/\.[^.]+$/, '');
  return {
    name: base || 'unknown',
    quantization: String(ftype ?? '') || 'unknown',
  };
}

export function formatGiB(value: number): string {
  return `${Number(value).toFixed(2)} GiB`;
}

export function formatStamp(date: Date = new Date()): string {
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/** The device-evidence block prepended to every model request — the web
 *  /harness evidenceText twin (guardrail included). */
export function evidenceBlock(
  device: HarnessDeviceInfo,
  props: HarnessProps | null,
  healthy: boolean,
  now: Date = new Date(),
): string {
  const model = canonicalModel(props?.alias, props?.ftype);
  const runtime = props?.buildInfo || 'unknown';
  const context = props?.context ? String(props.context) : 'unknown';
  return [
    'Device snapshot from this phone. Use ONLY this evidence; never invent app names, measurements, or evidence — if it is not here, say unknown.',
    `Device: ${device.name} — ${device.model} — ${device.android}`,
    `RAM: ${formatGiB(device.total_ram_gib)} total, ${formatGiB(device.free_ram_gib)} free`,
    `Thermal: ${device.thermal} — Battery: ${device.battery_pct}%`,
    `Runtime: llama.cpp ${runtime} (CPU, ${device.threads} threads, context ${context})`,
    `Agents: Rootz Agent (${model.name}, ${model.quantization}, ${
      healthy ? 'running' : 'stopped'
    }, endpoint ${HARNESS_LLAMA_URL.replace('http://', '')})`,
    `Snapshot collected: ${formatStamp(now)}`,
  ].join('\n');
}

/** ChatML prompt build — 1:1 with the Rootz app's RelayDaemon.execModel /
 *  rootzd harness.rs (1-20 messages, 4000 chars/message, 12000-char cap). */
export function buildChatMlPrompt(messages: HarnessMessage[]): string {
  const capped = messages.slice(-HARNESS_MAX_MESSAGES);
  let prompt = `<|im_start|>system\n${HARNESS_SYSTEM_PROMPT}\n<|im_end|>\n`;
  for (const message of capped) {
    const role = message.role === 'assistant' ? 'assistant' : 'user';
    const content = message.content.slice(0, HARNESS_MAX_MESSAGE_CHARS);
    prompt += `<|im_start|>${role}\n${content}<|im_end|>\n`;
  }
  prompt += '<|im_start|>assistant\n';
  return prompt;
}

export function promptWithinCap(prompt: string): boolean {
  return prompt.length <= HARNESS_MAX_PROMPT_CHARS;
}

/** The llama-server /completion request body (daemon parity). */
export function completionBody(prompt: string, temperature = 0.6, nPredict = 256) {
  return {
    prompt,
    temperature,
    n_predict: nPredict,
    cache_prompt: true,
    stop: ['<|im_end|>', '\nuser:', '\nassistant:'],
  };
}

export interface MarkdownPart {
  bold: boolean;
  text: string;
}

export interface MarkdownLine {
  kind: 'heading' | 'bullet' | 'text';
  parts: MarkdownPart[];
}

function inlineParts(line: string): MarkdownPart[] {
  const parts: MarkdownPart[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line)) !== null) {
    if (match.index > last) parts.push({ bold: false, text: line.slice(last, match.index) });
    parts.push({ bold: true, text: match[1] });
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push({ bold: false, text: line.slice(last) });
  if (parts.length === 0) parts.push({ bold: false, text: line });
  return parts;
}

/** Light markdown for model replies (the web appendMarkdown twin):
 *  **bold**, '- ' bullets, '#' headings. The raw markdown stays in the
 *  message list so a copy copies the original text. */
export function markdownLines(text: string): MarkdownLine[] {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((raw): MarkdownLine => {
      let line = raw;
      if (/^#{1,6}\s+/.test(line)) {
        line = line.replace(/^#{1,6}\s+/, '');
        return { kind: 'heading', parts: inlineParts(line) };
      }
      if (/^\s*[-*]\s+/.test(line)) {
        line = line.replace(/^\s*[-*]\s+/, '');
        return { kind: 'bullet', parts: inlineParts(line) };
      }
      return { kind: 'text', parts: inlineParts(line) };
    });
}

/** "thinking" elapsed label (the NEVER-FAIL timer pattern). */
export function elapsedSeconds(startedAtMs: number | null, nowMs: number): number {
  if (startedAtMs === null) return 0;
  return Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
}

/** The Concierge's Local AI Harness thread cap (the persisted local chat). */
export const HARNESS_LOCAL_CHAT_MAX = 40;

/** Parse the persisted local chat (concierge_local_chat pref) — a JSON
 *  array of {role, content}; malformed rows are dropped, the tail is
 *  capped at HARNESS_LOCAL_CHAT_MAX. Never throws. */
export function parseLocalChat(raw: string | null | undefined): HarnessMessage[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m) =>
          m &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.length > 0,
      )
      .slice(-HARNESS_LOCAL_CHAT_MAX)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content as string }));
  } catch {
    return [];
  }
}

export function serializeLocalChat(messages: HarnessMessage[]): string {
  return JSON.stringify(messages.slice(-HARNESS_LOCAL_CHAT_MAX));
}
