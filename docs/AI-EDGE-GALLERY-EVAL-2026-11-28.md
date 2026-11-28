# Google AI Edge Gallery — evaluation for our on-device lane (2026-11-28)

Owner ask: "review https://github.com/google-ai-edge/gallery — complete
summary of what it does and its value towards our work; is there ANY
value whatsoever to us implementing any of its features?"

Sources: repo README + DEVELOPMENT.md + Function_Calling_Guide.md +
model_allowlist.json + mcp/README.md + skills/README.md +
ConversationSession.kt (all fetched 2026-11-28), repo metadata via the
GitHub API (Apache-2.0, 25.5k stars, Kotlin, last push 2026-11-27).

## What it is

Google's official showcase app for **on-device generative AI** — a
consumer "gallery" (Android 12+, iOS 17+, macOS) demonstrating Google's
AI Edge stack. It is a polished demo/reference product, NOT a
production SDK: the README itself labels it an "experimental Beta
release", and building it locally requires configuring your own
HuggingFace OAuth developer application (third-party account
dependency — instantly disqualifying for our no-account model).

Runtime stack: **MediaPipe GenAI (LLM Inference API) on LiteRT** (the
TFLite successor), with per-model `"accelerators": "cpu,gpu"` config.
The model allowlist (model_allowlist.json) is four MediaPipe-converted
checkpoints — Gemma-3n E2B/E4B int4, Gemma3-1B q4, Qwen2.5-1.5B q8 —
all `.task` files with per-model memory estimates (e.g. E2B int4:
3.1 GB download, 5.9 GB peak RAM). Model-family conversion support is
specific; arbitrary GGUFs are not drop-in.

Feature set: AI chat with on-device ASR/TTS · XR Language Teacher
(multimodal, camera) · Instant Media Search / Video Moment Finder
(EmbeddingGemma 2) · Ask Image (multimodal VLM) · Audio Scribe (ASR) ·
Prompt Lab (parameter playground) · Mobile Actions / Tiny Garden
(function calling via a FunctionGemma 270m finetune, `@Tool`/
`@ToolParam` annotated Kotlin tools) · model manager with HuggingFace
downloads + a benchmark tab (prefill TPS + decode TPS per
ConversationSession.kt) · **Agent Skills** (SKILL.md folders — the same
convention pi uses in this workspace — incl. a JS skill runtime and
URL/community skill loading) · **experimental MCP client** (StreamableHTTP
servers reached via a publicly-routable URL; supergateway adapter for
stdio servers) with per-invocation permission prompts and toggleable
"always allow" rules for model-initiated tool calls.

## Honest assessment vs our lane

Our stack: llama.cpp (CPU) headless in rootzd, Qwen3-4B Q4_K_M
(2.33 GiB, ~2 t/s decode measured), on-demand start, E2E relay only,
CommandGuard + the just-shipped interactive device-holder approval.
Where Gallery overlaps conceptually, it CONFIRMS our design rather than
beats it:

- **Their tool-permission model** (per-invocation prompts + always-allow
  toggles for model-initiated actions) is the same security reasoning we
  shipped the same week in CommandGuard's approval flow — independent
  validation, nothing to adopt.
- **Their MCP integration requires a publicly routable HTTPS server**
  reachable from the phone — the opposite of our posture (no server in
  the lane, E2E relay, Mullvad-style accounts). Not for us.
- **Benchmark methodology** (prefill/decode TPS): we already measure
  on-device t/s with bench-phase/bench-soak (thermal-capped, published
  numbers). Nothing new to take.
- **Model manager / HF OAuth download UX**: deliberately irrelevant —
  our lane is headless and accountless.
- **FunctionGemma 270m router**: a tiny specialized function model is
  a cute trick, but it narrows what the agent can express; our
  loop-guards-shell-line architecture is strictly more general for a
  terminal product. No.
- **ASR/TTS, camera, media search**: fine demo features; not our
  product surface, never owner-ordered. Recorded as ideas only.

## Is there ANY value in implementing its features?

**Direct adoption: no.** Nothing in Gallery outperforms what we run,
and its two structural dependencies (HuggingFace OAuth, public MCP
URLs) violate our product rules outright.

**Two ideas worth keeping on the shelf (not owner-ordered — do NOT
build unruled):**

1. **The MediaPipe LLM Inference API GPU path** (LiteRT, cpu,gpu
   accelerators) is the one technology in Gallery that could change our
   performance envelope — but only for SMALL models (their own
   allowlist tops out at 1.5B/2B-class; a 4B GGUF is not drop-in).
   If quick-turn latency ever matters more than 4B reasoning depth
   (e.g. a cheap first-pass classifier before the big model), this is
   the path to evaluate — with a benchmark on redfin first, never on
   faith.
2. **Prefill/decode split in the /harness snapshot**: cheap,
   informative, mirrors their benchmark tab's two-metric shape. A
   candidate for the next heartbeat revision if the owner wants it.

License: Apache-2.0 — reference-friendly, no copyleft contamination.
