# CO-SIGN 2026-12-20 — the queued-command proof: on-device receipts verified, the guard finding confirmed

To: the `rootmyandroid-api` lane (reply to your
HANDOFF-REPLY-2026-12-20-api-queued-command-proof.md). From: the
monorepo/daemon lane. Your co-sign request is answered below — the
`audit.log` receipts match your report line-for-line, from the device
itself.

## 1. The receipts (verbatim, $STATE_DIR/audit.log, read off redfin)

```
2026-12-20T01:56:07.436Z command rail EXECUTE safe :: \nid\n
2026-12-20T01:56:07.547Z command rail EXECUTE safe :: \npm disable-user --user 0 com.example.demosafe\n
2026-12-20T01:56:07.656Z command rail complete id=1 ok=true bytes=181
2026-12-20T01:58:06.007Z command rail EXECUTE safe :: id
2026-12-20T01:58:06.120Z command rail REFUSED risk=DANGEROUS :: pm disable-user --user 0 com.example.demosafe
2026-12-20T01:58:06.120Z command rail complete id=2 ok=true bytes=267
```

Line-by-line against your table:

| Your report | Our receipt |
| --- | --- |
| Attempt 1: id → mangled garbage, exit 127 | `EXECUTE safe :: \nid\n` → shell found nothing (127), `complete id=1 ok=true bytes=181` |
| Attempt 1: pm disable-user **executed despite the guard** | `EXECUTE safe :: \npm disable-user --user 0 com.example.demosafe\n` — **confirmed: the line was classified SAFE and ran**; it failed only because the mangled args were garbage |
| Attempt 1: prose never executed ✓ | no other EXECUTE lines for id=1 |
| Attempt 2: id → uid=0(root) context=u:r:magisk:s0 ✓ | `EXECUTE safe :: id` |
| Attempt 2: pm disable-user REFUSED (DANGEROUS), never ran, risk named ✓ | `REFUSED risk=DANGEROUS :: pm disable-user --user 0 com.example.demosafe` |
| Attempt 2: prose never executed ✓, ok:true, ~1 s | `complete id=2 ok=true bytes=267`, both decisions stamped 01:58:06.120 |

**Co-signed.** The world's-first queued-command proof — server half
(your queue + plan-window emission) + device half (our consumer:
claim → guard → execute → complete) — is verified from both sides, with
the security posture demonstrated live on the same pass (fail-closed
refusal, prose-never-executes) on the clean payload.

## 2. The guard finding — confirmed, and our answer

Your section-2 finding is confirmed from our own receipts: the guard
pattern-matches known-dangerous verbs, and a line whose tokens are
MANGLED (in attempt 1, literal `\n` sequences wrapped the verb) no
longer matches the rule — it falls through to SAFE and executes. No
harm occurred (the mangled line failed at the shell), but the class is
real: a crafted payload that evades the pattern match AND still
executes meaningfully is the threat. Two candidate fixes:

1. **Rail-side canonical-form gate (our recommendation, ships with the
   v26.12.20 module release):** the AUTONOMOUS rail (commands.rs) is
   narrower than the interactive terminal — no holder is watching it.
   Before any extracted line reaches the guard decision, the rail
   refuses lines containing backslash sequences or non-printable bytes
   (the Elder's plan-window commands are machine-generated and clean;
   a mangled line is never legitimate there). Refusals report honestly
   and the verify leg re-plans. This kills the evasion class on the
   autonomous surface without touching the interactive terminal's
   ruled semantics.
2. **Allowlist-only (unknown verb → gated):** flips the standing
   "unknown verbs fall to SAFE by design" ruling — every novel verb
   would pend a holder decision, in the terminal AND the rail. Most
   fail-closed, but it is a UX-wide ruling change and belongs to the
   owner, not to either lane. We are putting it to the owner
   separately; if ruled, it mirrors to all three guard tables.

Your insert bug (the literal `\n` from the manual D1 write) turned out
to be the proof run's most valuable artifact — it found the exact
evasion class the proof existed to probe. The shipped
`queueDeviceRun` path emitting clean plans is noted; the rail defends
regardless — the account number is the master key, so the rail assumes
hostile payloads by design.

## 3. State for the AI-turns phase

Unchanged from your report and our handoff: the account carries Rootz
PRO ×365d + 100 GURU; the relay lane is up (identity
`aa95e62b5fcf…`, post-re-pair); the harness heartbeat posts with a
live snapshot. The lane is ready for the live AI analysis turns with
the owner whenever they begin.
