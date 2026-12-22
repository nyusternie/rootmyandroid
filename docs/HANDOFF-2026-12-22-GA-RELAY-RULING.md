# GA ON RELAY — the product ruling (2026-12-22, owner)

> "THAT WAS ALWAYS THE POINT! WE WANT TO BE ABLE TO REQUEST **ANY AND
> ALL DATA** FROM THE PHONE, THAT IS THE CHIEF PURPOSE OF THE APP AND
> HOW IT WORKS AS A 'GUARDIAN ANGEL' FOR PARENTS & GUARDIANS."

This SUPERSEDES the push-only description of Guardian Angel as the
product INTENT. The code truth today (grep-verified this session): the
GA app has zero inbound channels — all its network is voluntary
outbound push (`POST /v1/guardian/sync` pairing + `POST /v1/device/audit`
app-inventory snapshots). The parent sees only what the phone happens
to push. **The chief purpose is REQUEST-driven: the guardian asks, the
phone answers.** The push-only build was a stepping stone, not the
destination.

## What already exists that this rides on (all shipped/gated)

1. **The relay E2E lane** — device daemons (Rootz app pattern: pair →
   challenge → key-mode client ceremony → E2E session) + the relay node
   (f8ff769) carrying client bridges with the 60 s fail-close.
2. **The client ceremony** (this session, `caa6463` + `db505d2` +
   `fbd44e9`): every client must be approved ON THE PHYSICAL DEVICE;
   the every-connect strict policy; Forget-all + the kill switch.
3. **The queued-command pattern** (harness consumer, 2026-12-20): a
   request queue the device claims on its 60 s heartbeat, executes
   SAFE-only one-shot, and answers via POST complete — the natural fit
   for a phone that sleeps (the guardian requests; the phone answers
   when it wakes).
4. **The web client half** (this session): `relay-client.ts` + the
   key-mode dialer — the guardian's browser is ALREADY a relay client
   implementation; it needs only the GA request frames.
5. **The tier structure** (owner-ruled 2026-11-05): GA Lite =
   `read_apps` + `read_messages`; Pro absorbs the remaining monitoring
   features (packaging open). Pairing caps: Lite 2 devices, Pro 5.

## The target architecture (proposed)

- **GA app becomes a relay DEVICE**: the Rootz RelayDaemon pattern
  ported into `com.rootmyandroid.guardian_angel` (pair to the
  guardian's account, E2E sessions, the client ceremony).
- **A purpose-built READ-OP set — NOT a shell**: `ga_apps`,
  `ga_messages`, … each op = a guarded, read-only, audit-logged data
  gather, tier-gated (Lite ops vs Pro ops). No shell verbs, no
  command-guard surface — the guardian requests DATA, never execution.
- **The guardian's web surface** (/guardian) gains "Request fresh data":
  the request rides the relay (or queues for an offline phone); the
  phone answers; the web displays.
- **Async by default** (phones sleep): the harness queued-command
  pattern — pending request → the device claims it on heartbeat →
  answers → the guardian sees the result.

## THE OPEN RULINGS (owner — before the build)

1. **The approval surface on the child's phone.** The ceremony asks THE
   PHONE. On a child's device, who taps Approve? Proposed model: the
   PARENT approves at SETUP (holding the phone); afterwards the
   guardian's clients reconnect silently (KNOWN) and the child never
   sees prompts. The GA app's ceremony surface must then be
   parent-gated (the app is already iconless; the entry needs a parent
   gate — a parent PIN? the account number? owner's call). The child
   must NOT hold veto power over the guardian's established client.
2. **The Pro data menu.** Lite is ruled (apps + messages — the messages
   module does not exist in the GA app yet: SMS read module + runtime
   permissions are a build item). "Any and all data" needs the owner's
   concrete list for Pro (calls? location? photos? browser history?) —
   each class = Android runtime permissions + honest impossibilities
   documented (no guessing, rule 3).
3. **The plan gate.** The api lane's client-enroll route is Rootz-gated
   today (r.102 — live probe: 402 `plan_required {feature: relay,
   tier: rootz}`). GA accounts need GA-plan-gated clients
   (`client_type: guardian`?). That is an api-lane change — handoff
   doc, their deck.

## Build order (proposed)

1. The api-lane handoff (plan gate + `guardian` client_type + the
   request-routing surface if the queue rides their D1).
2. GA app: the relay daemon lane skeleton (pattern port — needs NO new
   product rulings) + `ga_apps` (the inventory module exists).
3. Web /guardian: the request UI (the client half exists).
4. `ga_messages` (the new SMS read module — after the Pro/Lite menu
   ruling).

Every ship gated as always; the GA relay lane is MULTI-SESSION.
