# HANDOFF — MONOREPO TEAM — The Resident Gurus are NEVER "AI" (estate-wide copy law)

**From:** the api lane (2026-12-29) · **To:** the monorepo team (web + android lanes)
**Owner order (2026-12-29, verbatim):** *"Resident Gurus should NEVER be referred to
as 'AI'"* — replacement directive for the canonical string: **"AI Guru" →
"Resident Guru"**. This is product-voice law, estate-wide, in EVERY language —
AI · IA (es) · ИИ (ru) · KI (de) · الذكاء الاصطناعي (ar) · AI 智能体 (zh) ·
AI/에이전트 (ko).

**Why now:** the owner caught the string `Sage is an AI Guru — it explains and
guides; it never runs device commands.` live in the web widget. The api lane
audited the estate: the string is hardcoded on BOTH apps, replicated across
all locales, plus three more copy classes with the same violation. The api
half is already fixed at the source (see §4) — the client strings below are
the remaining surface.

---

## §1 — THE LAW

The Resident Gurus — **Sage, The Elder, Hazel** — are personas, never "AI",
never "AI agents", never "AI assistants", never "AI Gurus", in no locale.
Where copy needs a noun, the product name IS the noun: **Resident Guru**.
The GURU ⚡ energy language, the peg form (`1.00 GURU = $1.00 USD`, never
parenthesized, explicit USD), and the do-not-translate glossary are all
unchanged — this law only removes the word "AI" (and its translations) from
Guru-referring copy.

**OUT OF SCOPE — leave untouched:** everything Rootz/harness — the
"Android AI Harness" positioning, `concierge_harness_*` android keys, the
on-device-models catalog (`models.astro`), the `agents.astro` SEO page,
"open-model, on-device AI" language. Rootz IS an AI product; its 2026-11-07
AI-positioning handoff stands. This law is about the Gurus only.

## §2 — WEB inventory (exact sites)

| # | Site | Current | Replacement |
|---|------|---------|-------------|
| 1 | `apps/web/src/scripts/support.ts:944` — the first-Sage-turn transparency note | `'Sage is an AI Guru — it explains and guides; it never runs device commands.'` | `'Sage is a Resident Guru — it explains and guides; it never runs device commands.'` (the owner's verbatim replacement) |
| 2 | `apps/web/src/scripts/support.ts:664` — the Guru-lane sign-in card | `'AI Gurus answer here — every turn bills your GURU energy. Sign in with your account number at /account, then pick a Guru.'` | `'Resident Gurus answer here — every turn bills your GURU energy. …'` |
| 3 | `apps/web/src/scripts/support.test.ts:660` | pins string #1 verbatim | update with the string |
| 4 | `apps/web/src/i18n/<locale>/home.ts` `gurusP1` — ALL 7 locales | "real AI assistants" / `asistentes de IA reales` / `настоящие ИИ-ассистенты` / `echte KI-Assistenten` / `مساعدو ذكاء اصطناعي حقيقيون` / `실제 AI 어시스턴트` / `真正的 AI 助手` | suggested en: `…our Resident Gurus — real experts on Android rooting that answer your questions right in the chat, step by step…` (final copy is your lane's call within the law) |
| 5 | `apps/web/src/i18n/<locale>/guru.ts` — ALL 7 locales, 3 strings | `:20` "powers Root My Android AI agents" · `:24` "GURU buys AI agent turns only" · `:63` "Back to the AI agents" | suggested: "powers the Root My Android Resident Gurus" · "GURU buys Resident Guru turns only" · "Back to the Resident Gurus" |
| 6 | `apps/web/src/pages/resident-gurus.astro:65` — tier table row | `'Standard remote AI session'` | your call within the law (e.g. `'Standard remote session'`) |

## §3 — ANDROID inventory (all 8 locale files, keys are stable)

| # | Key (apps/android/i18n/*.ts) | Current (en) | Replacement |
|---|------------------------------|--------------|-------------|
| 1 | `acc_guru_spent` (~:248 en; per-locale offsets) | `'AI agent turns — Sage & The Elder\n1.00 GURU = $1.00 USD'` | `'Resident Guru turns — Sage & The Elder\n1.00 GURU = $1.00 USD'` — **the peg line stays byte-identical** |
| 2 | `concierge_signin_note` | `'AI Gurus answer here — every turn bills your GURU energy. Sign in with your account number, then pick a Guru.'` | `'Resident Gurus answer here — …'` |
| 3 | `concierge_unavailable` | `'The AI agents are unavailable right now.'` | `'The Resident Gurus are unavailable right now.'` |
| 4 | `concierge_transparency` | `'Sage is an AI Guru — it explains and guides; it never runs device commands.'` | `'Sage is a Resident Guru — it explains and guides; it never runs device commands.'` |

Localized forms to catch per locale: zh `:218` `AI 智能体回合` · `:803` `AI Guru 在这里回答` · `:806` `AI 助手目前不可用` · `:858` `Sage 是 AI Guru` — ko `:217/:802/:805/:857` — es `:244` `Turnos de agentes de IA` · `:847` `agentes de IA` · `:900` `Guru de IA` — ru `:218` `Ходы ИИ-агентов` · `:806` `ИИ-агенты` · `:859` `ИИ-Гуру` — de `:235` `KI-Agenten-Runden` · `:840` `KI-Agenten` · `:893` `KI-Guru` — ar `:247` `وكلاء الذكاء الاصطناعي` · `:850` · `:903` `Guru ذكاء اصطناعي`.

**Test pins that move with the strings:** `apps/android/__tests__/i18n.test.ts:93`
pins `acc_guru_spent` verbatim (plus any per-locale parity pins on that key);
the web `support.test.ts:660` pin (§2 #3). The dictionaries are typed
`typeof en` — value-only edits, no key changes, so the parity law is safe.

Code comments referencing "the AI note"/"the AI" at `apps/android/concierge.ts:197`
and `apps/android/apps.ts:1517` are internal-only — cleanup is your call, never
visitor-facing.

## §4 — The api half (already fixed — so the models stop saying it too)

The Gurus' **system prompts** self-described as "running on rootmyandroid's
own private AI system" (`agents.js`, Sage + Hazel) — which is why the models
called themselves "AI Guru" in their own words even where no static string
existed. Both openings are now one-word deletions ("…own private system.");
The Elder's prompt was already clean. This rides the api lane's current P0
wave (the provider-outage resilience build). The api's SERVER-side copy
(Gurus-tab nudge, failure copy, choices catalog, KB carriage) has been
swept — zero AI-on-Gurus strings.

**One adjacent surface NOT in your repo:** the admin lane's KB entries
(`guru_knowledge` rows #45–47 + the core) may carry "AI" — their read of
their data, routed separately by the owner.

## §5 — What this is NOT

- Not a rename: the personas, the tab names, the GURU unit, the pricing, and
  the wire contract are all unchanged. Copy-only law.
- Not a model-identity change: the anti-extraction rules (models/providers
  never named) stand — this law ADDS "never call them AI" to the same
  fence.
- Your gates run normally: a `support.ts`/`i18n` change is code and gates
  web/android builds as usual. This doc's own push is docs-only and
  CI-silent per your workflow ignore lists (verified before delivery).
