<!-- docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md -->

# HANDOFF — relay DO eviction drops the approved key-client set (tunnel.js)

**To:** relay workstream (`rootmyandroid-relay`)
**From:** web/rootzd lane (`rootmyandroid`)
**Date:** 2026-12-31
**Status:** live failure reproduced on the Pixel 5 `/harness` model chat; web-side keepalive workaround shipped in `apps/web/src/lib/harness-relay.ts`.

---

## 1. Symptom

`/harness` model chat (key-mode secure-sync connect, `/harness` + `/terminal` share `dialKeyMode`):

1. Browser dials `wss://relay.rootmyandroid.com/connect?device=<id>` (no account param) → `client_auth` → the relay node sends `approve_request` to the daemon → the device holder approves (`rootzd clients approve <id>`) → `client_authed` → the E2E session opens.
2. `session_info` arrives (`Connected — Pixel 5 · root · v27.1.1`), the client sends `__harness_model__{...}`.
3. rootzd starts `llama-server` on demand and the model generates the reply (measured: llama-server log `task 42 … stop processing: n_tokens = 87`, the reply text exists on the phone).
4. **The client receives nothing** — no `stdout`, no `exit`. The socket is later closed with code **1006** (edge idle timeout).

Reproduced with a key-mode E2E probe (same protocol as the browser):

```
probe: client_authed — bridge open
probe: hello sent
probe: welcome verified — E2E session key established ✓
probe: stdin sent ($ __harness_model__{...})
probe: session_info — name=Pixel 5 tier=root version=v27.1.1
probe: FAIL — socket closed mid-session (code 1006)
```

With a 5 s client keepalive inner frame the SAME probe completes:

```
probe: exit (code 0)
{"ok":true,"code":0,"stdout":"Your device has 4 GB of RAM total. ... 2.8 GB of RAM is available ..."}
```

## 2. Root cause (in `rootmyandroid-relay/src/tunnel.js`)

The Durable Object's approved key-client set is an **in-memory `Set`**:

- `this.keyClients = new Set()` — `src/tunnel.js:63`
- The hibernation note (header, `src/tunnel.js:15-20`) states: "acceptWebSocket() sockets survive DO eviction at the edge, but instance fields do NOT. Everything the instance needs is rebuilt on wake from per-socket attachments … What survives: the daemon association, its telemetry rowId, pending sockets' deviceId."
- `restoreHibernatedState()` (`src/tunnel.js:590-650`) rebuilds only the **daemon** (`getWebSockets('daemon')` + attachment); it never rebuilds `keyClients` — and the approval is never written to the client socket's attachment (`acceptWebSocket` writes `{deviceId, keyClient: true}` only, `src/tunnel.js:135`; `handleApproveResult` adds to `keyClients` in memory only, `src/tunnel.js:424-427`).

During the ~40-70 s model wait (cold `llama-server` load + prompt eval + generation, no frames on the client leg) the DO is evicted; on wake:

- **daemon → client** (`src/tunnel.js:193-196`): `for (const client of this.state.getWebSockets('client-key')) { if (this.keyClients.has(client)) sendOrClose(client, message) }` — `keyClients` is empty after eviction → the daemon's `stdout` / `exit` frames are **silently dropped**.
- **client → daemon** (`src/tunnel.js:198-203`): `if (this.keyClients.has(ws)) … else handleClientAuth(ws, message)` — an approved client's next frame is treated as a first-message `client_auth` → `4401 auth_required` → close.

The daemon side is healthy: rootzd's outbound loop sent the frames over its tunnel; the relay instance dropped them.

## 3. Proposed fix (relay node, ~3 edits)

1. **Persist the approval in the socket attachment** — in `handleApproveResult` (approved branch, `src/tunnel.js:424-427`), before/after `this.keyClients.add(pending.ws)`:
   ```js
   pending.ws.serializeAttachment({ ...(this.readAttachment(pending.ws) || {}), keyClient: true, keyApproved: true })
   ```
2. **Restore the approved set on wake** — in `restoreHibernatedState()` (`src/tunnel.js:590`), after the daemon restore:
   ```js
   for (const ws of this.state.getWebSockets('client-key')) {
     const meta = this.readAttachment(ws)
     if (meta && meta.keyApproved) this.keyClients.add(ws)
   }
   ```
3. **Trust the attachment in the forward paths** — `src/tunnel.js:195` and `:199`:
   ```js
   const approved = (ws) => this.keyClients.has(ws) || !!(this.readAttachment(ws) || {}).keyApproved
   ```
   use `approved(client)` in the daemon → client loop and `approved(ws)` in the client-key branch (so a waking event restores before the gate even if the DO instance had not run restore yet).

Same pattern applies to `pendingKeyClients` + its 60 s timer (`src/tunnel.js:65`): an eviction during a PENDING ceremony loses the pending entry (a later `approve_result` finds nothing). Persisting `{keyPending: true}` in the attachment and restoring pending entries on wake closes that window too.

## 4. Workaround already shipped (web side, `rootmyandroid`)

`apps/web/src/lib/harness-relay.ts` sends a sealed inner `{"type":"keepalive"}` frame every 5 s after the command is sent (cleared on finish). Both daemons ignore unknown inner types (rootzd `proto::parse_inner` → `None` → ignored; Rootz app `E2eSession.parseInnerDaemon` → `Inner.Other`), and the client frame keeps the DO from evicting. Verified end-to-end with the probe above (full reply received, exit 0).

The relay fix above is still the correct fix (the keepalive is a guard, not a substitute: any >10 s gap without client frames — e.g. a slow shell command on `/terminal` — still loses the bridge on eviction).

## 5. Evidence

- `rootmyandroid-relay/src/tunnel.js:63` (`keyClients` Set), `:135` (accept attachment), `:193-203` (forward gates), `:424-427` (approve adds in-memory only), `:590-650` (`restoreHibernatedState` daemon-only).
- Phone: `/data/local/tmp/llama/llama-server-rootzd.log` — the completion finished (`task 42`, `n_tokens = 87`).
- Probe transcript (client_authed → session_info → 1006, and the keepalive run → exit 0 + reply).
- `/harness` browser symptom: `Connected — Pixel 5 · root · v27.1.1`, no reply.
