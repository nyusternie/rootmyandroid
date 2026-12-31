// src/scripts/harness.ts — /harness page logic (framework-free).
//
// Device picker: the account's real paired devices
// (POST /v1/relay/devices/list — the same route /terminal uses).
// Agent registry: the dedicated harness route first
// (POST /v1/harness/agents/list, Option B). Until that route ships the API
// answers 404, and the page falls back to the latest `harness-agents` audit
// snapshot (POST /v1/device/audit/list — the same pipeline Guardian Angel
// uses for its app inventory). Until the Rootz harness writes a heartbeat,
// the page keeps the labeled HARNESS_SAMPLE and says exactly that. Contract:
// docs/HANDOFF-2026-11-26-harness-page.md.
//
// The registry is metadata only. The separate chat panel sends prompts to
// the device's local model through the E2E relay (harness-relay.ts); prompts
// and replies are never sent to this site's API or stored here.

import { listDeviceAudits, listHarnessAgents, listRelayDevices } from '../lib/api.js'
import { runRelayCommand, type RelayResult } from '../lib/harness-relay.js'
import {
  HARNESS_SAMPLE,
  formatAge,
  formatContext,
  formatGiB,
  formatStamp,
  isAccountNotFound,
  memoryBudget,
  parseHarnessSnapshot,
  readHarnessRouteResponse,
  statusLabel,
  type HarnessAgentStatus,
  type HarnessSnapshot,
} from '../lib/harness.js'

const LS_ACCOUNT = 'rma.harness.account'
// ACCOUNT-ENTRY IS /account-ONLY (owner ruling 2026-12-22 + the
// same-day clarifications): the field is DISABLED+READONLY and
// PRE-POPULATED — typed entry is impossible; every flow reads the
// store /account writes, with this page's legacy key as a fallback
// for visitors who loaded before the ruling.
const ACCOUNT_STORE = 'rma.guardian.account'
const LS_DEVICE = 'rma.harness.device'
// The chat conversation is saved in THIS browser only (per device) so a
// refresh keeps it — never sent to our API (the relay carries it E2E).
const CHAT_STORE_PREFIX = 'rma.harness.chat.'
const CHAT_STORE_MAX = 40
const AUDIT_TYPE = 'harness-agents'

/** Same display format as the API: digits grouped in 4s. */
function formatAccountNumber(input: string): string {
  return input.replace(/[^0-9]/g, '').replace(/(.{4})(?=.)/g, '$1 ')
}

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing #${id}`)
  return found as T
}

const statusTone: Record<HarnessAgentStatus, string> = {
  running: 'border-ok/45 bg-ok/12 text-ok-ink',
  idle: 'border-warn/45 bg-warn/12 text-warn-ink',
  stopped: 'border-line bg-inset text-faint',
}

const badgeTone = {
  sample: 'border-warn/45 bg-warn/12 text-warn-ink',
  device: 'border-ok/45 bg-ok/12 text-ok-ink',
  none: 'border-line bg-inset text-faint',
}

document.addEventListener('DOMContentLoaded', () => {
  const accountInput = el<HTMLInputElement>('account-number')
  const deviceSelect = el<HTMLSelectElement>('device-select')
  const loadBtn = el<HTMLButtonElement>('load-devices-btn')
  const syncBtn = el<HTMLButtonElement>('sync-btn')
  const planRequiredEl = el<HTMLElement>('plan-required')
  const demoBtn = el<HTMLButtonElement>('demo-btn')
  const statusEl = el<HTMLParagraphElement>('sync-status')
  const sourceEl = el<HTMLParagraphElement>('sync-source')
  const badgeEl = el<HTMLSpanElement>('snapshot-badge')
  const noteEl = el<HTMLParagraphElement>('snapshot-note')
  const agentList = el<HTMLDivElement>('agent-list')
  const agentTemplate = el<HTMLTemplateElement>('agent-card-template')
  const chatLog = el<HTMLDivElement>('chat-log')
  const chatForm = el<HTMLFormElement>('chat-form')
  const chatInput = el<HTMLTextAreaElement>('chat-input')
  const chatSend = el<HTMLButtonElement>('chat-send-btn')
  const chatCopy = el<HTMLButtonElement>('chat-copy-btn')
  const chatClear = el<HTMLButtonElement>('chat-clear-btn')
  const chatStatus = el<HTMLParagraphElement>('chat-status')
  const relayTestBtn = el<HTMLButtonElement>('relay-test-btn')
  const relayTestStatus = el<HTMLParagraphElement>('relay-test-status')
  const relaySetup = el<HTMLDetailsElement>('relay-setup')
  const setupAction = el<HTMLElement>('setup-action')
  const relayTestDetail = el<HTMLDetailsElement>('relay-test-detail')
  const relayTestDetailText = el<HTMLPreElement>('relay-test-detail-text')

  const fields = {
    deviceName: el<HTMLElement>('device-name'),
    deviceModel: el<HTMLElement>('device-model'),
    deviceTotalRam: el<HTMLElement>('device-total-ram'),
    deviceFreeRam: el<HTMLElement>('device-free-ram'),
    deviceThermal: el<HTMLElement>('device-thermal'),
    deviceBattery: el<HTMLElement>('device-battery'),
    runtimeName: el<HTMLElement>('runtime-name'),
    runtimeBackend: el<HTMLElement>('runtime-backend'),
    collectedAt: el<HTMLElement>('collected-at'),
    lastSync: el<HTMLElement>('last-sync'),
    statAgents: el<HTMLElement>('stat-agents'),
    statRunning: el<HTMLElement>('stat-running'),
    statFree: el<HTMLElement>('stat-free'),
    budgetUsed: el<HTMLElement>('budget-used'),
    budgetFree: el<HTMLElement>('budget-free'),
    budgetPct: el<HTMLElement>('budget-pct'),
    budgetHeadroom: el<HTMLElement>('budget-headroom'),
    budgetFill: el<HTMLElement>('budget-fill'),
    daemonVersion: el<HTMLElement>('daemon-version'),
  }

  let loadedAccount = ''
  let loadingAccount = ''
  let autoLoadTimer = 0
  /** Set when the synced device's daemon is too old to approve a browser. */
  let daemonGate: string | null = null
  /** The last SYNCED device snapshot (never the labeled sample) — the
   *  chat's device-evidence block is built from it. */
  let currentSnapshot: HarnessSnapshot | null = null

  /** The device-evidence block prepended to each model request (web-only,
   *  works for both daemons): the real numbers from the synced snapshot +
   *  the no-invention guardrail (the model previously invented app names
   *  and measurements — conversation review 2026-12-31). */
  function evidenceText(snapshot: HarnessSnapshot): string {
    const d = snapshot.device
    const r = snapshot.runtime
    const agents =
      snapshot.agents
        .map(
          (a) =>
            `${a.name} (${a.model}, ${a.quantization}, ${a.status}, resident ${
              a.resident_gib > 0 ? formatGiB(a.resident_gib) : 'not resident'
            })`,
        )
        .join('; ') || 'none'
    return [
      'Device snapshot from this phone. Use ONLY this evidence; never invent app names, measurements, or evidence — if it is not here, say unknown.',
      `Device: ${d.name} — ${d.model} — ${d.android}`,
      `RAM: ${formatGiB(d.total_ram_gib)} total, ${formatGiB(d.free_ram_gib)} free`,
      `Thermal: ${d.thermal} — Battery: ${d.battery_pct}%`,
      `Runtime: ${r.name} ${r.version} (${r.backend}, ${r.threads} threads)`,
      `Agents: ${agents}`,
      `Snapshot collected: ${formatStamp(snapshot.collected_at)}`,
    ].join('\n')
  }

  /** Dotted numeric version compare (YY.M.D). True when a < b. */
  function versionOlderThan(a: string, b: string): boolean {
    const pa = a.split('.').map((n) => Number(n))
    const pb = b.split('.').map((n) => Number(n))
    if (
      pa.length !== 3 ||
      pb.length !== 3 ||
      pa.some((n) => !Number.isFinite(n)) ||
      pb.some((n) => !Number.isFinite(n))
    ) {
      return false
    }
    for (let i = 0; i < 3; i++) {
      if (pa[i] !== pb[i]) return pa[i] < pb[i]
    }
    return false
  }

  function setStatus(text: string, tone: 'ok' | 'warn' | 'muted'): void {
    statusEl.textContent = text
    statusEl.className =
      tone === 'ok'
        ? 'text-[1.15rem] text-ok'
        : tone === 'warn'
          ? 'text-[1.15rem] text-warn'
          : 'text-[1.15rem] text-body'
  }

  function setSource(text: string): void {
    sourceEl.textContent = text
  }

  /** Use the API's retry_after when present; otherwise keep it generic. */
  function rateLimitMessage(
    data: { retry_after?: unknown } | null | undefined,
    what: string,
  ): string {
    const wait = Number(data?.retry_after)
    return Number.isFinite(wait) && wait > 0
      ? `Too many ${what} requests — retry in ${wait}s.`
      : `Too many ${what} requests — wait a minute, then retry.`
  }

  function setBadge(text: string, tone: keyof typeof badgeTone): void {
    badgeEl.textContent = text
    badgeEl.className = `shrink-0 rounded-full border px-[0.6rem] py-[0.15rem] text-[0.72rem] font-bold tracking-[0.08em] ${badgeTone[tone]}`
  }

  function setField(node: HTMLElement, value: string): void {
    node.textContent = value
  }

  let chatHistory: Array<{ role: 'user' | 'assistant'; content: string }> = []
  let chatThinkingEl: HTMLElement | null = null
  let chatTickTimer: ReturnType<typeof setInterval> | null = null
  let chatStage = ''
  let chatStartedAt = 0

  /** NEVER-FAIL TIMER pattern (support.ts): the wait is VISIBLE — the
   *  current stage plus a per-second elapsed count, and the thinking
   *  bubble's ticker. */
  function renderChatWaiting(): void {
    const elapsed = Math.max(0, Math.floor((Date.now() - chatStartedAt) / 1000))
    setChatStatus(
      `${chatStage || 'Waiting for the model on the phone…'} · ${elapsed}s`,
      'muted',
    )
    if (chatThinkingEl) {
      const tick = chatThinkingEl.querySelector('[data-tick]')
      if (tick) tick.textContent = `${elapsed}s`
    }
  }

  function stopChatWaiting(): void {
    if (chatTickTimer) {
      clearInterval(chatTickTimer)
      chatTickTimer = null
    }
    if (chatThinkingEl) {
      chatThinkingEl.remove()
      chatThinkingEl = null
    }
    chatStage = ''
  }

  function appendThinking(): void {
    const bubble = document.createElement('div')
    bubble.className = 'support-thinking max-w-[85%] self-start'
    const label = document.createElement('span')
    label.textContent = 'Rootz Agent is thinking… '
    const tick = document.createElement('span')
    tick.setAttribute('data-tick', '')
    tick.textContent = '0s'
    bubble.appendChild(label)
    bubble.appendChild(tick)
    chatLog.appendChild(bubble)
    chatLog.scrollTop = chatLog.scrollHeight
    chatThinkingEl = bubble
  }

  function setChatStatus(text: string, tone: 'ok' | 'warn' | 'muted'): void {
    chatStatus.textContent = text
    chatStatus.className =
      tone === 'ok'
        ? 'text-[1.05rem] text-ok'
        : tone === 'warn'
          ? 'text-[1.05rem] text-warn'
          : 'text-[1.05rem] text-body'
  }

  function setRelayTestStatus(
    text: string,
    tone: 'ok' | 'warn' | 'muted',
  ): void {
    relayTestStatus.textContent = text
    relayTestStatus.className =
      tone === 'ok'
        ? 'text-[1.05rem] text-ok'
        : tone === 'warn'
          ? 'text-[1.05rem] text-warn'
          : 'text-[1.05rem] text-body'
  }

  /** Light markdown for model replies: **bold**, '- ' bullets, '#' headings —
   *  built as DOM nodes (no innerHTML). The raw markdown stays in
   *  chatHistory, so Copy Chat copies the original text. */
  function appendMarkdown(container: HTMLElement, text: string): void {
    const lines = text.replace(/\r\n/g, '\n').split('\n')
    lines.forEach((line, i) => {
      if (i > 0) container.appendChild(document.createTextNode('\n'))
      let rest = line
      let heading = false
      if (/^#{1,6}\s+/.test(rest)) {
        rest = rest.replace(/^#{1,6}\s+/, '')
        heading = true
      } else if (/^\s*[-*]\s+/.test(rest)) {
        rest = rest.replace(/^\s*[-*]\s+/, '')
        container.appendChild(document.createTextNode('• '))
      }
      if (heading) {
        const strong = document.createElement('strong')
        strong.textContent = rest
        container.appendChild(strong)
        return
      }
      const parts = rest.split(/\*\*(.+?)\*\*/g)
      parts.forEach((part, idx) => {
        if (!part) return
        if (idx % 2 === 1) {
          const strong = document.createElement('strong')
          strong.textContent = part
          container.appendChild(strong)
        } else {
          container.appendChild(document.createTextNode(part))
        }
      })
    })
  }

  function appendChat(
    role: 'user' | 'assistant' | 'system',
    text: string,
    detail?: string,
  ): void {
    const bubble = document.createElement('div')
    bubble.className =
      role === 'user'
        ? 'max-w-[85%] self-end whitespace-pre-wrap break-words rounded-[0.65rem] border border-accent/40 bg-accent/12 px-[0.8rem] py-[0.55rem] text-[0.95rem] text-body'
        : role === 'assistant'
          ? 'max-w-[85%] self-start whitespace-pre-wrap break-words rounded-[0.65rem] border border-line bg-raise px-[0.8rem] py-[0.55rem] text-[0.95rem] text-body'
          : 'max-w-[85%] self-start whitespace-pre-wrap break-words rounded-[0.65rem] border border-warn/45 bg-warn/12 px-[0.8rem] py-[0.55rem] text-[0.9rem] text-warn-ink'
    if (role === 'assistant') {
      appendMarkdown(bubble, text)
    } else {
      bubble.textContent = text
    }
    if (detail) {
      const details = document.createElement('details')
      details.className = 'mt-2'
      const summary = document.createElement('summary')
      summary.className = 'cursor-pointer text-[0.8rem]'
      summary.textContent = 'Details'
      const pre = document.createElement('pre')
      pre.className =
        'mt-1 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[0.8rem]'
      pre.textContent = detail
      details.appendChild(summary)
      details.appendChild(pre)
      bubble.appendChild(details)
    }
    chatLog.appendChild(bubble)
    chatLog.scrollTop = chatLog.scrollHeight
  }

  function chatStoreKey(deviceId: string): string {
    return `${CHAT_STORE_PREFIX}${deviceId.trim().toLowerCase()}`
  }

  /** Persist the conversation in THIS browser only (per device). */
  function saveChat(): void {
    const device = deviceSelect.value.trim().toLowerCase()
    if (!/^[0-9a-f]{64}$/.test(device)) return
    try {
      localStorage.setItem(
        chatStoreKey(device),
        JSON.stringify(chatHistory.slice(-CHAT_STORE_MAX)),
      )
    } catch {
      /* storage full or disabled — the chat still works in memory */
    }
  }

  /** Restore a device's saved conversation (refresh-proof). */
  function restoreChat(deviceId: string): void {
    stopChatWaiting()
    chatHistory = []
    chatLog.replaceChildren()
    const id = deviceId.trim().toLowerCase()
    if (!/^[0-9a-f]{64}$/.test(id)) return
    let parsed: unknown
    try {
      const raw = localStorage.getItem(chatStoreKey(id))
      if (!raw) return
      parsed = JSON.parse(raw)
    } catch {
      return
    }
    if (!Array.isArray(parsed)) return
    for (const item of parsed.slice(-CHAT_STORE_MAX)) {
      if (typeof item !== 'object' || item === null) continue
      const entry = item as { role?: unknown; content?: unknown }
      if (
        (entry.role !== 'user' && entry.role !== 'assistant') ||
        typeof entry.content !== 'string' ||
        !entry.content
      ) {
        continue
      }
      chatHistory.push({ role: entry.role, content: entry.content })
      appendChat(entry.role, entry.content)
    }
  }

  // The toast (rewards.ts pattern): unmissable feedback after the copy
  // click — one reused element, auto-dismiss after 2.5 s.
  const TOAST_MS = 2500
  let toastEl: HTMLElement | null = null
  let toastTimer: ReturnType<typeof setTimeout> | undefined

  function showToast(text: string): void {
    if (toastEl === null) {
      toastEl = document.createElement('p')
      toastEl.className = 'toast'
      toastEl.setAttribute('role', 'status')
      toastEl.setAttribute('aria-live', 'polite')
      document.body.appendChild(toastEl)
    }
    toastEl.textContent = text
    toastEl.classList.remove('toast-open')
    const raf =
      window.requestAnimationFrame?.bind(window) ??
      ((cb: () => void) => setTimeout(cb, 16))
    raf(() => toastEl?.classList.add('toast-open'))
    if (toastTimer !== undefined) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toastEl?.classList.remove('toast-open'), TOAST_MS)
  }

  function chatTranscript(): string {
    return chatHistory
      .map((m) => `${m.role === 'user' ? 'You' : 'Rootz Agent'}: ${m.content}`)
      .join('\n\n')
  }

  function resetChat(): void {
    stopChatWaiting()
    chatHistory = []
    chatLog.replaceChildren()
    const device = deviceSelect.value.trim().toLowerCase()
    if (/^[0-9a-f]{64}$/.test(device)) {
      try {
        localStorage.removeItem(chatStoreKey(device))
      } catch {
        /* storage disabled */
      }
    }
    setChatStatus(
      'Chat cleared. Load a device above, then send a message.',
      'muted',
    )
  }

  function storedDigits(): string {
    return (
      localStorage.getItem(ACCOUNT_STORE) ?? localStorage.getItem(LS_ACCOUNT) ?? ''
    ).replace(/[^0-9]/g, '')
  }

  function chatTarget(): { account: string; device: string } | null {
    const digits = storedDigits()
    const device = deviceSelect.value.trim().toLowerCase()
    if (digits.length !== 16) {
      setChatStatus('Enter your 16-digit account number above first.', 'warn')
      return null
    }
    if (!/^[0-9a-f]{64}$/.test(device)) {
      setChatStatus('Load and pick a device above first.', 'warn')
      return null
    }
    return { account: formatAccountNumber(digits), device }
  }

  function relayErrorMessage(result: RelayResult): string {
    if (
      result.error === 'wireless_adb_not_ready' ||
      /wireless adb not ready/i.test(result.stderr)
    ) {
      return 'Wireless debugging is not ready on the phone — follow the steps below.'
    }
    if (result.error === 'approval_timeout') {
      return 'No one approved this browser on the phone within 60 s — approve the prompt on the phone (Rootz app), or on a rooted device run rootzd clients approve <id> in a root shell, then retry.'
    }
    if (result.error === 'challenge_failed') {
      return 'The browser’s connect challenge was rejected — retry the relay check.'
    }
    if (result.error === 'timeout') {
      return 'The device did not answer in time. Wake the phone, check Wireless debugging, and retry.'
    }
    if (result.error === 'handshake') {
      return 'The relay handshake failed — the selected device id did not match. Refresh the device list and retry.'
    }
    if (result.error === 'relay_closed' || result.error === 'relay_error') {
      return 'The relay connection failed. Open Rootz on the phone and check that the relay card reads “relay: up”.'
    }
    if (/not found|No such file|inaccessible/i.test(result.stderr)) {
      return 'The Rootz app on the phone does not support model chat yet — update the app from /downloads.'
    }
    return 'The relay command failed — check the phone and retry.'
  }

  /** Raw device output rides the Details disclosure, never the main line. */
  function relayErrorDetail(result: RelayResult): string {
    return result.stderr.trim()
  }

  function showRelaySetup(message: string): void {
    setChatStatus(message, 'warn')
    setRelayTestStatus(message, 'warn')
    relaySetup.open = true
    relaySetup.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  async function sendChat(): Promise<void> {
    const target = chatTarget()
    if (!target) return
    if (daemonGate) {
      setChatStatus(daemonGate, 'warn')
      return
    }
    const text = chatInput.value.trim()
    if (!text) return
    chatInput.value = ''
    appendChat('user', text)
    chatHistory.push({ role: 'user', content: text })
    saveChat()
    const history = chatHistory.slice(-8)
    const evidence = currentSnapshot ? evidenceText(currentSnapshot) : ''
    const messages = evidence
      ? [{ role: 'user' as const, content: evidence }, ...history]
      : history
    chatSend.disabled = true
    chatInput.disabled = true
    chatStartedAt = Date.now()
    chatStage = 'Connecting through the relay…'
    appendThinking()
    renderChatWaiting()
    chatTickTimer = setInterval(renderChatWaiting, 1000)
    const command = `__harness_model__${JSON.stringify({
      messages,
      temperature: 0.6,
      n_predict: 256,
    })}`
    const result = await runRelayCommand({
      account: target.account,
      device: target.device,
      command,
      timeoutMs: 180_000,
      onStatus: (status) => {
        chatStage = status
        renderChatWaiting()
      },
    })
    stopChatWaiting()
    if (result.ok) {
      const reply = result.stdout.trim()
      if (reply) {
        appendChat('assistant', reply)
        chatHistory.push({ role: 'assistant', content: reply })
        saveChat()
        setChatStatus('Reply received.', 'ok')
      } else {
        appendChat('system', 'The model returned an empty reply.')
        setChatStatus('Empty reply — try a shorter prompt.', 'warn')
      }
    } else {
      const message = relayErrorMessage(result)
      appendChat('system', message, relayErrorDetail(result))
      setChatStatus(message, 'warn')
      if (
        result.error === 'wireless_adb_not_ready' ||
        /wireless adb not ready/i.test(result.stderr)
      ) {
        showRelaySetup(message)
      }
    }
    chatSend.disabled = false
    chatInput.disabled = false
    chatInput.focus()
  }

  async function testRelay(): Promise<void> {
    const target = chatTarget()
    if (!target) return
    if (daemonGate) {
      setRelayTestStatus(daemonGate, 'warn')
      return
    }
    relayTestBtn.disabled = true
    relayTestDetail.classList.add('hidden')
    setRelayTestStatus('Testing the relay…', 'muted')
    const result = await runRelayCommand({
      account: target.account,
      device: target.device,
      command: `id; printf '\\n__ROOTZ_WEB_DONE__%s\\n' "$?"`,
      doneMarker: '__ROOTZ_WEB_DONE__',
      timeoutMs: 30_000,
      onStatus: (status) => setRelayTestStatus(status, 'muted'),
    })
    if (result.ok) {
      const who = `${result.name ?? 'device'} · ${result.tier} · v${result.version}`
      const sample = result.stdout.trim().slice(0, 120)
      setRelayTestStatus(
        `Relay ready — ${who}.${sample ? ` ${sample}` : ''}`,
        'ok',
      )
    } else {
      const message = relayErrorMessage(result)
      setRelayTestStatus(message, 'warn')
      const detail = relayErrorDetail(result)
      if (detail) {
        relayTestDetailText.textContent = detail
        relayTestDetail.classList.remove('hidden')
      }
      if (
        result.error === 'wireless_adb_not_ready' ||
        /wireless adb not ready/i.test(result.stderr)
      ) {
        showRelaySetup(message)
      }
    }
    relayTestBtn.disabled = false
  }

  function renderAgents(snapshot: HarnessSnapshot): void {
    agentList.replaceChildren()
    for (const agent of snapshot.agents) {
      const fragment = agentTemplate.content.cloneNode(true) as DocumentFragment
      const card = fragment.querySelector('article')
      if (!card) continue
      const set = (field: string, value: string): void => {
        const node = card.querySelector(`[data-field="${field}"]`)
        if (node) node.textContent = value
      }
      set('name', agent.name)
      set('runtime', `${agent.runtime} · ${agent.id}`)
      set('model', agent.model)
      set('quant', agent.quantization)
      set('params', `${agent.parameters_b.toFixed(2)}B`)
      set('context', formatContext(agent.context))
      set('weights', formatGiB(agent.model_gib))
      set(
        'resident',
        agent.resident_gib > 0 ? formatGiB(agent.resident_gib) : 'not resident',
      )
      set('endpoint', agent.endpoint ?? '—')
      set('heartbeat', formatStamp(agent.last_heartbeat))
      const status = card.querySelector('[data-field="status"]')
      if (status) {
        status.textContent = statusLabel(agent.status)
        status.className = `shrink-0 rounded-full border px-[0.6rem] py-[0.15rem] text-[0.72rem] font-bold tracking-[0.08em] ${statusTone[agent.status]}`
      }
      const capabilities = card.querySelector('[data-field="capabilities"]')
      if (capabilities) {
        for (const capability of agent.capabilities) {
          const chip = document.createElement('span')
          chip.className =
            'rounded-[2rem] border border-line bg-inset px-[0.7rem] py-[0.2rem] font-mono text-[0.8rem] text-dim'
          chip.textContent = capability
          capabilities.appendChild(chip)
        }
      }
      agentList.appendChild(fragment)
    }
  }

  function renderSnapshot(snapshot: HarnessSnapshot, source: 'sample' | 'device'): void {
    const budget = memoryBudget(snapshot)
    const running = snapshot.agents.filter((agent) => agent.status === 'running').length

    setField(fields.deviceName, snapshot.device.name)
    setField(
      fields.deviceModel,
      `${snapshot.device.model} · ${snapshot.device.android}`,
    )
    setField(fields.deviceTotalRam, formatGiB(snapshot.device.total_ram_gib))
    setField(fields.deviceFreeRam, formatGiB(snapshot.device.free_ram_gib))
    setField(fields.deviceThermal, snapshot.device.thermal)
    setField(fields.deviceBattery, `${snapshot.device.battery_pct}%`)
    setField(
      fields.runtimeName,
      `${snapshot.runtime.name} ${snapshot.runtime.version}`,
    )
    setField(
      fields.runtimeBackend,
      `${snapshot.runtime.backend} · ${snapshot.runtime.threads} threads`,
    )
    setField(fields.collectedAt, formatStamp(snapshot.collected_at))
    setField(fields.lastSync, formatStamp(snapshot.device.last_sync))

    setField(fields.statAgents, String(snapshot.agents.length))
    setField(fields.statRunning, String(running))
    setField(fields.statFree, formatGiB(snapshot.device.free_ram_gib))

    setField(fields.budgetUsed, formatGiB(budget.residentGiB))
    setField(fields.budgetFree, formatGiB(budget.freeGiB))
    setField(fields.budgetPct, `${budget.usedPct}%`)
    setField(fields.budgetHeadroom, formatGiB(budget.headroomGiB))
    fields.budgetFill.style.setProperty('--bar-w', `${budget.usedPct}%`)

    daemonGate = null
    currentSnapshot = source === 'device' ? snapshot : null
    const daemon = snapshot.daemon
    setField(
      fields.daemonVersion,
      daemon ? `${daemon.name} ${daemon.version}` : '—',
    )
    if (
      source === 'device' &&
      daemon &&
      daemon.name === 'rootzd' &&
      versionOlderThan(daemon.version, '26.12.22')
    ) {
      daemonGate = `rootzd v${daemon.version} is older than v26.12.22 and cannot approve browsers — update rootzd (rootzd-preview), then retry.`
    }
    if (source === 'sample') {
      setBadge('SAMPLE', 'sample')
      noteEl.textContent =
        'Labeled sample snapshot — not a read from your device. The device picker above uses the real paired-device list; the registry switches to a real snapshot when the device app writes one.'
    } else {
      setBadge('LIVE SNAPSHOT', 'device')
      noteEl.textContent = `Read-only snapshot collected ${formatStamp(snapshot.collected_at)}. No prompts, completions, or model weights are included.`
    }

    renderAgents(snapshot)
  }

  function renderEmpty(): void {
    daemonGate = null
    currentSnapshot = null
    setField(fields.daemonVersion, '—')
    setField(fields.deviceName, 'Not synced yet')
    setField(fields.deviceModel, 'Pair a phone in the Rootz app, then sync above.')
    setField(fields.deviceTotalRam, '—')
    setField(fields.deviceFreeRam, '—')
    setField(fields.deviceThermal, '—')
    setField(fields.deviceBattery, '—')
    setField(fields.runtimeName, '—')
    setField(fields.runtimeBackend, '—')
    setField(fields.collectedAt, '—')
    setField(fields.lastSync, '—')
    setField(fields.statAgents, '—')
    setField(fields.statRunning, '—')
    setField(fields.statFree, '—')
    setField(fields.budgetUsed, '—')
    setField(fields.budgetFree, '—')
    setField(fields.budgetPct, '—')
    setField(fields.budgetHeadroom, '—')
    fields.budgetFill.style.setProperty('--bar-w', '0%')
    setBadge('NOT SYNCED', 'none')
    noteEl.textContent =
      'No snapshot yet. Sync a paired device above — the labeled sample loads only when you press “Load sample snapshot”.'
    agentList.replaceChildren()
    const empty = document.createElement('div')
    empty.className = 'panel'
    const line = document.createElement('p')
    line.className = 'm-0 text-body text-[1rem]'
    line.textContent =
      'No agents reported yet. The registry fills in from the phone’s next snapshot.'
    empty.appendChild(line)
    agentList.appendChild(empty)
  }

  type SetupState =
    | 'no-account'
    | 'no-device'
    | 'no-snapshot'
    | 'synced'
    | 'plan-required'
    | 'account-missing'
    | 'error'

  /** P1: one primary action per setup state — never a button pile. */
  function setSetupAction(state: SetupState): void {
    setupAction.replaceChildren()
    const link = (href: string, label: string): void => {
      const a = document.createElement('a')
      a.className = 'btn btn-primary'
      a.href = href
      a.textContent = label
      setupAction.appendChild(a)
    }
    if (state === 'no-account' || state === 'account-missing') {
      link('/account', 'Get your 16-digit account')
      return
    }
    if (state === 'no-device') {
      link('#setup-guide', 'Set up the phone')
      return
    }
    if (state === 'plan-required') {
      link('/pricing', 'See Rootz plans')
      return
    }
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'btn btn-primary'
    button.textContent = state === 'synced' ? 'Refresh snapshot' : 'Retry sync'
    button.addEventListener('click', () => {
      void syncAgents()
    })
    setupAction.appendChild(button)
  }

  function setDeviceOptions(
    devices: Array<{ device_id?: string; device_name?: string }>,
  ): void {
    deviceSelect.replaceChildren()
    const seen = new Set<string>()
    for (const device of devices) {
      const id = String(device.device_id ?? '').toLowerCase()
      if (!/^[0-9a-f]{64}$/.test(id) || seen.has(id)) continue
      seen.add(id)
      const option = document.createElement('option')
      option.value = id
      option.textContent = `${device.device_name || 'Rootz device'} — ${id.slice(0, 8)}…`
      deviceSelect.appendChild(option)
    }
    if (!deviceSelect.options.length) {
      const option = document.createElement('option')
      option.value = ''
      option.textContent = 'No devices paired to this account yet'
      deviceSelect.appendChild(option)
      return
    }
    const stored = localStorage.getItem(LS_DEVICE) ?? ''
    deviceSelect.value = seen.has(stored) ? stored : deviceSelect.options[0].value
    // Refresh-proof: bring back this device's saved conversation.
    restoreChat(deviceSelect.value)
  }

  async function loadDevices(): Promise<void> {
    const account = storedDigits()
    if (account.length !== 16) {
      setStatus(
        'Create an account (or look yours up) on the account page — rootmyandroid.com/account — then return here.',
        'warn',
      )
      setSetupAction('no-account')
      return
    }
    loadBtn.disabled = true
    loadingAccount = account
    setStatus('Loading devices…', 'muted')
    try {
      const res = await listRelayDevices(account)
      const devices = res.ok ? (res.data?.devices ?? []) : []
      if (res.ok) {
        setDeviceOptions(devices)
        loadedAccount = account
        setStatus(
          devices.length
            ? `Loaded ${devices.length} device${devices.length === 1 ? '' : 's'} — syncing the selected device.`
            : 'No devices paired to this account yet — pair one in the Rootz app.',
          devices.length ? 'ok' : 'warn',
        )
        if (devices.length) {
          // Owner order 2026-11-27: the page syncs the selected device
          // automatically; the Sync agents button stays as a manual retry.
          void syncAgents()
        } else {
          setSetupAction('no-device')
        }
      } else if (res.status === 404) {
        loadedAccount = ''
        setDeviceOptions([])
        setStatus('Account not found — check the 16-digit number.', 'warn')
        setSetupAction('account-missing')
      } else if (res.status === 429) {
        loadedAccount = ''
        setStatus('Too many device-list requests — wait a minute, then retry.', 'warn')
        setSetupAction('error')
      } else {
        loadedAccount = ''
        setStatus('Could not load devices. Retry in a moment.', 'warn')
        setSetupAction('error')
      }
    } catch {
      loadedAccount = ''
      setStatus('Network error. Is the API reachable?', 'warn')
      setSetupAction('error')
    } finally {
      loadingAccount = ''
      loadBtn.disabled = false
    }
  }

  async function syncAgents(): Promise<void> {
    const account = storedDigits()
    const deviceId = deviceSelect.value.trim().toLowerCase()
    if (account.length !== 16) {
      setStatus('Enter your 16-digit account number first.', 'warn')
      setSetupAction('no-account')
      return
    }
    if (!/^[0-9a-f]{64}$/.test(deviceId)) {
      setStatus('Pick a device from the list first.', 'warn')
      setSetupAction('no-device')
      return
    }
    syncBtn.disabled = true
    planRequiredEl.classList.add('hidden')
    setStatus('Reading the latest harness snapshot…', 'muted')
    try {
      // Option B first: the dedicated harness route. Until it ships the API
      // answers 404, and the page falls back to the same snapshot through the
      // existing audit pipeline (Option A).
      const harness = await listHarnessAgents(account, deviceId)
      if (harness.ok) {
        const route = readHarnessRouteResponse(harness.data)
        if (route) {
          const { snapshot, receivedAt } = route
          const when = receivedAt ?? snapshot.collected_at
          localStorage.setItem(LS_DEVICE, deviceId)
          renderSnapshot(snapshot, 'device')
          setStatus(daemonGate ?? 'Snapshot synced.', daemonGate ? 'warn' : 'ok')
          setSource(
            `Synced · updated ${formatStamp(when)} (${formatAge(when)})`,
          )
          setSetupAction('synced')
          return
        }
        setStatus(
          'No snapshot in the reply — checking the saved snapshot…',
          'muted',
        )
      } else if (harness.status === 404) {
        // The API keeps the two 404 codes distinct: account_not_found is the
        // account error, not a reason to try the audit fallback.
        if (isAccountNotFound(harness.data)) {
          setStatus('Account not found — check the 16-digit number.', 'warn')
          setSetupAction('account-missing')
          return
        }
        setStatus(
          'No snapshot yet — checking the saved snapshot…',
          'muted',
        )
      } else if (harness.status === 402) {
        // r.102 FINAL: the harness routes are Rootz LITE/PRO-gated. The 402
        // plan_required answer is its own state — the sample/audit fallback
        // is 404-only (the 402/404 distinction is load-bearing per the api
        // route contract), and the visitor gets a /pricing CTA.
        setStatus(
          'This account needs an active Rootz LITE or Rootz PRO term to use the Harness.',
          'warn',
        )
        planRequiredEl.classList.remove('hidden')
        setSetupAction('plan-required')
        return
      } else if (harness.status === 429) {
        setStatus(rateLimitMessage(harness.data, 'harness'), 'warn')
        setSetupAction('error')
        return
      } else {
        setStatus('Could not read the snapshot. Retry in a moment.', 'warn')
        setSetupAction('error')
        return
      }

      // Option A fallback: the existing `harness-agents` audit snapshot.
      const res = await listDeviceAudits(account, AUDIT_TYPE)
      if (!res.ok) {
        if (res.status === 404) {
          setStatus('Account not found — check the 16-digit number.', 'warn')
          setSetupAction('account-missing')
        } else if (res.status === 429) {
          setStatus(rateLimitMessage(res.data, 'snapshot'), 'warn')
          setSetupAction('error')
        } else {
          setStatus('Could not read the snapshot. Retry in a moment.', 'warn')
          setSetupAction('error')
        }
        return
      }
      const row = (res.data?.audits ?? []).find(
        (audit: { device_id?: string }) => audit.device_id === deviceId,
      )
      const snapshot = parseHarnessSnapshot(row?.snapshot)
      if (!snapshot) {
        renderEmpty()
        setBadge('NOT SYNCED', 'none')
        noteEl.textContent =
          'No harness snapshot for this device yet — the phone writes one on its next heartbeat. The labeled sample loads only from the “Load sample snapshot” button.'
        setStatus(
          'No harness snapshot for this device yet — the phone writes one on its next heartbeat.',
          'warn',
        )
        setSource('No prompts, completions, or model weights are read by this page.')
        setSetupAction('no-snapshot')
        return
      }
      localStorage.setItem(LS_DEVICE, deviceId)
      renderSnapshot(snapshot, 'device')
      setStatus(daemonGate ?? 'Snapshot synced.', daemonGate ? 'warn' : 'ok')
      setSource(
        `Synced · updated ${formatStamp(snapshot.collected_at)} (${formatAge(snapshot.collected_at)})`,
      )
      setSetupAction('synced')
    } catch {
      setStatus('Network error while reading the snapshot.', 'warn')
      setSetupAction('error')
    } finally {
      syncBtn.disabled = false
    }
  }

  function loadSample(): void {
    renderSnapshot(HARNESS_SAMPLE, 'sample')
    setStatus('Sample snapshot loaded — not read from your device.', 'muted')
    setSource('Sample data · no account request was made')
  }

  const storedAccount =
    localStorage.getItem(ACCOUNT_STORE) ?? localStorage.getItem(LS_ACCOUNT) ?? ''
  accountInput.value = formatAccountNumber(storedAccount)
  renderEmpty()
  if (storedAccount.replace(/[^0-9]/g, '').length === 16) {
    void loadDevices()
  } else {
    setDeviceOptions([])
    setStatus(
      'Create an account (or look yours up) on the account page — rootmyandroid.com/account — then return here.',
      'warn',
    )
    setSetupAction('no-account')
  }

  loadBtn.addEventListener('click', () => {
    void loadDevices()
  })

  syncBtn.addEventListener('click', () => {
    void syncAgents()
  })

  chatForm.addEventListener('submit', (event) => {
    event.preventDefault()
    void sendChat()
  })

  chatCopy.addEventListener('click', () => {
    const text = chatTranscript()
    if (!text) {
      showToast('Nothing to copy yet.')
      return
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
        showToast('Chat copied.')
      })
      .catch(() => {
        showToast('Clipboard unavailable — select the chat text to copy.')
      })
  })

  chatClear.addEventListener('click', resetChat)

  relayTestBtn.addEventListener('click', () => {
    void testRelay()
  })

  deviceSelect.addEventListener('change', () => {
    restoreChat(deviceSelect.value)
    if (chatHistory.length) {
      setChatStatus(
        `Restored ${chatHistory.length} saved message${chatHistory.length === 1 ? '' : 's'}.`,
        'muted',
      )
    } else {
      setChatStatus('Device changed — no saved conversation for this device.', 'muted')
    }
    // Owner order 2026-11-27: switching devices re-reads that device's
    // latest harness snapshot without a second click.
    void syncAgents()
  })

  demoBtn.addEventListener('click', loadSample)
})
