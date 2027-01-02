/**
 * apps/android/agent.ts — the on-device agent loop (the Concierge's
 * tool-calling core). Owner order 2027-01-01: "the BIGGER TASK is to
 * enable TOOLS for our AI agents ... a Pi.dev-like experience within the
 * Concierge ... if you want to know disk size, you can run bash, if you
 * need to query a website, you can do that too".
 *
 * PURE (no react-native imports) — jest covers it whole. The protocol is
 * the measured agent-demo loop (apps/rootzd/tools/agent-demo.mjs): ONE
 * JSON action per turn, fed back through the ChatML prompt —
 *   {"tool": "<name>", "args": { ... }}
 *   {"done": "<concise answer for the user>"}
 * The on-device Qwen3-4B was measured to work at temperature 0.6 with a
 * repeat guard (greedy decoding loops; 2026-11-12).
 *
 * Context law: llama-server runs `-c 4096` and the harness prompt cap is
 * 12000 chars (harness.ts HARNESS_MAX_PROMPT_CHARS) — the catalog stays
 * short, every tool result is truncated (AGENT_RESULT_CAP), and
 * buildAgentPrompt drops the oldest history first, then the oldest
 * transcript steps, to fit the cap.
 *
 * @format
 */

import {
  HARNESS_MAX_MESSAGE_CHARS,
  HARNESS_MAX_MESSAGES,
  HARNESS_MAX_PROMPT_CHARS,
} from './harness';

/** The hard step cap: one tool call per step, then the loop stops and
 *  the UI renders the honest no-answer line. */
export const AGENT_MAX_STEPS = 8;

/** Per-result character cap fed back into the prompt (the 4096-token
 *  context is the binding constraint — a full app list would blow it). */
export const AGENT_RESULT_CAP = 400;

/** The tool catalog entry — pure description; the implementations live
 *  in agent-tools.ts (the native-module registry). */
export interface AgentToolSpec {
  name: string;
  /** The arg hint shown in the catalog, e.g. "query?, limit?" or "pkg". */
  args?: string;
  description: string;
}

/** The agent's system prompt — the tool contract (replaces the plain
 *  harness prompt for the agent lane). */
export const AGENT_SYSTEM_PROMPT = [
  'You are the Rootz Agent on this Android device. You can call the tools below to read real device facts.',
  '',
  'Reply with EXACTLY one JSON object per turn, nothing else:',
  '  {"tool": "<name>", "args": { ... }}',
  '  {"done": "<concise answer for the user>"}',
  '',
  'RULES:',
  '1. Call a tool when you need a fact you do not have. Report only values a tool returned — never invent.',
  '2. If a tool returns an error or an empty result, say unknown — never guess.',
  '3. Never repeat a tool call you already made with the same args.',
  '4. Use done only when you can answer the user.',
].join('\n');

/** The compact catalog text appended to the system prompt (one line per
 *  tool: `- name(args) — description`). */
export function toolCatalogText(specs: AgentToolSpec[]): string {
  return specs
    .map((t) => `- ${t.name}(${t.args ?? ''}) — ${t.description}`)
    .join('\n');
}

export type AgentAction =
  | { kind: 'tool'; tool: string; args: Record<string, unknown> }
  | { kind: 'done'; summary: string };

/** Extract the first balanced JSON object from the model text (the
 *  agent-demo extractJson algorithm — braces inside strings ignored). */
export function extractJsonObject(text: string): Record<string, unknown> | null {
  const s = String(text ?? '');
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '{') continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (esc) {
        esc = false;
        continue;
      }
      if (c === '\\') {
        esc = true;
        continue;
      }
      if (c === '"') inStr = !inStr;
      if (inStr) continue;
      if (c === '{') depth++;
      if (c === '}') {
        depth--;
        if (depth === 0) {
          try {
            const parsed = JSON.parse(s.slice(i, j + 1));
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              return parsed as Record<string, unknown>;
            }
            return null;
          } catch {
            break;
          }
        }
      }
    }
  }
  return null;
}

/** Parse ONE model reply into an action, or null when the reply is not a
 *  valid action (the loop feeds back a corrective error). */
export function parseAgentAction(text: string): AgentAction | null {
  const obj = extractJsonObject(text);
  if (!obj) return null;
  if (typeof obj.done === 'string') return { kind: 'done', summary: obj.done };
  if (typeof obj.tool === 'string' && obj.tool.trim()) {
    const rawArgs = obj.args;
    const args =
      rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs)
        ? (rawArgs as Record<string, unknown>)
        : {};
    // Models mimic the catalog's `name(args)` form and emit
    // "device_facts()" — strip a trailing call suffix so the lookup
    // finds the real tool (measured on the Pixel 3, 2027-01-01).
    const tool = obj.tool.trim().replace(/\(.*\)$/, '').trim();
    if (!tool) return null;
    return { kind: 'tool', tool, args };
  }
  return null;
}

/** The canonical key for the repeat guard (same tool + same args). */
export function actionKey(tool: string, args: Record<string, unknown>): string {
  const sorted: Record<string, unknown> = {};
  for (const k of Object.keys(args).sort()) sorted[k] = args[k];
  return `${tool}:${JSON.stringify(sorted)}`;
}

/** Collapse whitespace and cap a tool result for the prompt. */
export function truncateResult(text: string, cap: number = AGENT_RESULT_CAP): string {
  const flat = String(text ?? '').replace(/\s+/g, ' ').trim();
  return flat.length > cap ? `${flat.slice(0, Math.max(0, cap - 1))}…` : flat;
}

/** One transcript entry fed back into the ChatML prompt. */
export interface AgentTranscriptEntry {
  role: 'user' | 'assistant';
  content: string;
}

/** The prior conversation turn (HarnessMessage-compatible). */
export interface AgentHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

function assembleAgentPrompt(
  specs: AgentToolSpec[],
  history: AgentHistoryMessage[],
  transcript: AgentTranscriptEntry[],
): string {
  let prompt = `<|im_start|>system\n${AGENT_SYSTEM_PROMPT}\n\nTOOLS:\n${toolCatalogText(specs)}\n<|im_end|>\n`;
  for (const m of history) {
    const role = m.role === 'assistant' ? 'assistant' : 'user';
    prompt += `<|im_start|>${role}\n${m.content.slice(0, HARNESS_MAX_MESSAGE_CHARS)}<|im_end|>\n`;
  }
  for (const m of transcript) {
    const role = m.role === 'assistant' ? 'assistant' : 'user';
    prompt += `<|im_start|>${role}\n${m.content.slice(0, HARNESS_MAX_MESSAGE_CHARS)}<|im_end|>\n`;
  }
  prompt += '<|im_start|>assistant\n';
  return prompt;
}

/** Build the ChatML agent prompt: system + catalog, the prior chat
 *  history (capped), the current run's transcript (goal first, then the
 *  action/result pairs). When the prompt exceeds `cap`, the OLDEST
 *  history entry is dropped first, then the OLDEST transcript step pair
 *  (the goal at transcript[0] always stays). */
export function buildAgentPrompt(
  specs: AgentToolSpec[],
  history: AgentHistoryMessage[],
  transcript: AgentTranscriptEntry[],
  cap: number = HARNESS_MAX_PROMPT_CHARS,
): string {
  let hist = history.slice(-HARNESS_MAX_MESSAGES);
  let tr = transcript.slice();
  let prompt = assembleAgentPrompt(specs, hist, tr);
  while (prompt.length > cap && hist.length > 0) {
    hist = hist.slice(1);
    prompt = assembleAgentPrompt(specs, hist, tr);
  }
  while (prompt.length > cap && tr.length > 1) {
    tr = [tr[0], ...tr.slice(2)];
    prompt = assembleAgentPrompt(specs, hist, tr);
  }
  return prompt;
}

/** One rendered step of an agent run (the UI task view + the tests). */
export type AgentStep =
  | { kind: 'action'; step: number; tool: string; args: Record<string, unknown>; actionJson: string }
  | { kind: 'result'; step: number; tool: string; result: string }
  | { kind: 'error'; step: number; tool: string; message: string }
  | { kind: 'invalid'; step: number; raw: string }
  | { kind: 'done'; step: number; summary: string };

/** The one-line label for a step (the task view rows). */
export function formatAgentStep(step: AgentStep): string {
  switch (step.kind) {
    case 'action': {
      const argText = Object.keys(step.args).length > 0 ? ` ${JSON.stringify(step.args)}` : '';
      return `→ ${step.tool}(${argText.trim()})`;
    }
    case 'result':
      return `← ${step.result}`;
    case 'error':
      return `! ${step.message}`;
    case 'invalid':
      return `? ${step.raw}`;
    case 'done':
      return `✓ ${step.summary}`;
    default:
      return '';
  }
}

export interface AgentLoopDeps {
  /** One model completion over the ChatML prompt (llama-server
   *  /completion for the local lane). */
  complete: (prompt: string) => Promise<string>;
  /** Run a tool by name → the text result fed back to the model. */
  runTool: (name: string, args: Record<string, unknown>) => Promise<string>;
  /** The tool catalog the model may call. */
  specs: AgentToolSpec[];
  /** The prior chat turns (the conversation context). */
  history?: AgentHistoryMessage[];
  /** Step cap override (tests). */
  maxSteps?: number;
  /** Per-result cap override (tests). */
  resultCap?: number;
  /** Live step callback (the UI task view). */
  onStep?: (step: AgentStep) => void;
}

export interface AgentOutcome {
  /** true = the model emitted a valid done action. */
  ok: boolean;
  /** The done summary (empty when !ok). */
  summary: string;
  /** Every step of the run, in order. */
  steps: AgentStep[];
  /** Why the run ended without a done (honest reason for the UI). */
  reason?: 'cap' | 'complete_failed' | 'prompt_too_long';
}

/**
 * Run the bounded agent loop: build the prompt → complete → parse ONE
 * action → run the tool (or finish) → feed the result back → repeat.
 * Every failure is fed back to the model as an error result (unknown
 * tool, repeat refused, tool failure); a malformed reply gets the
 * corrective error. The loop stops at maxSteps (ok: false, reason cap).
 */
export async function runAgentLoop(goal: string, deps: AgentLoopDeps): Promise<AgentOutcome> {
  const maxSteps = deps.maxSteps ?? AGENT_MAX_STEPS;
  const resultCap = deps.resultCap ?? AGENT_RESULT_CAP;
  const steps: AgentStep[] = [];
  const transcript: AgentTranscriptEntry[] = [{ role: 'user', content: goal }];
  const seen = new Set<string>();
  const push = (step: AgentStep) => {
    steps.push(step);
    try {
      deps.onStep?.(step);
    } catch {
      // a listener failure never breaks the loop
    }
  };
  for (let step = 1; step <= maxSteps; step++) {
    const prompt = buildAgentPrompt(deps.specs, deps.history ?? [], transcript);
    if (prompt.length > HARNESS_MAX_PROMPT_CHARS) {
      return { ok: false, summary: '', steps, reason: 'prompt_too_long' };
    }
    let reply: string;
    try {
      reply = await deps.complete(prompt);
    } catch {
      return { ok: false, summary: '', steps, reason: 'complete_failed' };
    }
    const action = parseAgentAction(reply);
    if (!action) {
      const raw = String(reply ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
      push({ kind: 'invalid', step, raw });
      transcript.push({ role: 'assistant', content: raw });
      transcript.push({
        role: 'user',
        content:
          'error: reply with EXACTLY one JSON object — {"tool":"<name>","args":{...}} or {"done":"<summary>"}',
      });
      continue;
    }
    if (action.kind === 'done') {
      push({ kind: 'done', step, summary: action.summary });
      return { ok: true, summary: action.summary, steps };
    }
    const actionJson = JSON.stringify({ tool: action.tool, args: action.args });
    push({ kind: 'action', step, tool: action.tool, args: action.args, actionJson });
    if (!deps.specs.some((s) => s.name === action.tool)) {
      const message = `error: unknown tool "${action.tool}"`;
      push({ kind: 'error', step, tool: action.tool, message });
      transcript.push({ role: 'assistant', content: actionJson });
      transcript.push({ role: 'user', content: message });
      continue;
    }
    const key = actionKey(action.tool, action.args);
    if (seen.has(key)) {
      const message =
        'error: repeat refused — that exact tool call was already made; pick a different call or answer with done';
      push({ kind: 'error', step, tool: action.tool, message });
      transcript.push({ role: 'assistant', content: actionJson });
      transcript.push({ role: 'user', content: message });
      continue;
    }
    seen.add(key);
    let result: string;
    try {
      result = await deps.runTool(action.tool, action.args);
    } catch (e) {
      result = `error: ${e instanceof Error ? e.message : String(e)}`;
    }
    const capped = truncateResult(result, resultCap);
    push({ kind: 'result', step, tool: action.tool, result: capped });
    transcript.push({ role: 'assistant', content: actionJson });
    transcript.push({ role: 'user', content: `result: ${capped}` });
  }
  return { ok: false, summary: '', steps, reason: 'cap' };
}
