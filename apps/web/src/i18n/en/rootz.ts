// src/i18n/en/rootz.ts — English (default locale) Rootz product-page
// dictionary. Contract for zh/ru/ko (typed `typeof en`). Glossary from
// en/common.ts applies: product/plan names, mascot names (Colonel Soo),
// status labels (LIVE / LABS / PLANNED), technical terms (ADB, MCP, TEE,
// StrongBox, Keystore, VNC, RDP, BYOK) and prices are never translated.
// The FAQ array feeds BOTH the visible markup AND the FAQPage JSON-LD.
// List items that render <strong>inline</strong> in the original markup are
// modeled as { s, t } objects (strong part, rest); plain items are strings.
const rootz = {
  metaTitle: 'Rootz — the Android AI Harness',
  metaDescription:
    'Rootz is first and foremost the Android AI Harness — open-model, on-device AI — and the power-user toolkit for your Android device: profiler, automation, firewall, logs, files, and a real terminal. Free, with PRO professional tools at $15.00/year. Client-side encrypted.',
  schemaDescription:
    'The Android AI Harness and power-user toolkit for Android: open-model, on-device AI plus profiler, automation, firewall, logs, files, and a real terminal — free, with PRO professional tools. Client-side encrypted.',
  heroH1Before: 'Rootz — your Android, ',
  heroH1Highlight: 'under your command',
  heroH1After: '.',
  heroLede:
    'Rootz is first and foremost the Android AI Harness — open-model, on-device AI — and the power-user toolkit for your own device. Stock Android decides what you may see: Rootz shows you — which app is talking to the internet, what drained your battery today, what the logs are trying to tell you — and puts you back in charge: profile it, automate it, firewall it, command your own phone.',
  heroDownload: 'Download Rootz',
  heroPlans: 'See plans & pricing',
  heroImgAlt:
    'Illustration of Colonel Soo — the wise green Android robot of Rootz PRO, bearded and robed, holding an SU staff in front of a glowing terminal window — Rootz PRO professional tools',
  videoH2: 'Watch the film',
  videoP:
    'Ninety seconds of real recordings: the daemon, the pairing, the web terminal, and the guard that keeps the device holder in charge.',
  videoFallback: 'Your browser does not support the video tag.',
  labelsH2: 'How to read the labels on this page',
  labelsPIntro: 'Every AI capability on this page carries a release-status label. ',
  labelsLive: 'LIVE',
  labelsLiveMeans: ' means available and supported now. ',
  labelsLabs: 'LABS',
  labelsLabsMeans: ' means opt-in experimental functionality for test devices. ',
  labelsPlanned: 'PLANNED',
  labelsPlannedMeans: ' means in development — not available, and not part of any current purchase promise. Nothing labeled LABS or PLANNED is something you can buy today.',
  freeH2: 'The free toolbox',
  freeP:
    'The free tier is a full toolbox — nine instruments that solve real annoyances on your own device, no account required:',
  freeTools: [
    'System profiler — see what your phone is really doing',
    'Task manager & automation — stop background hogs, script the boring parts',
    'Logcat reader — read what your phone is trying to tell you',
    'Firewall manager — decide which apps may go online',
    'Battery monitor — catch the app that is draining you',
    'Terminal editor — a real shell on your own device',
    'File explorer / manager — find what the stock app hides',
    'APK installer — install what YOU choose',
    'Key mapper — make your buttons do what you want'
  ],

  proH2: 'Rootz PRO — $15.00 / 365 days',
  proPBefore: 'PRO unlocks the professional instrument: ',
  proPStrong: 'Log Analysis + Bring Your Own AI Provider',
  proPMid:
    ' today, with the archive manager, VNC, RDP and more rolling out as they are ready. It is an independent 1-year term that combines with any Guardian Angel plan — or stands alone. Like every plan here it is a term-limited upgrade: add time whenever you like — no auto-renew, no stored card. Feature packages are being finalized — the lineup on our ',
  proPLink: 'pricing page',
  proPEnd: ' is the current offer.',
  aiH2: 'Rootz AI — assistance grounded in evidence',
  aiP1: 'The Rootz AI harness is live today — included with Rootz LITE or PRO. Its design is fixed around one promise:',
  aiPromise: 'AI explains the evidence. Deterministic tools validate the plan. Nothing irreversible runs without your explicit OK.',
  aiColonelBefore: 'Your guide is ',
  aiColonelStrong: 'Colonel Soo',
  aiColonelRest:
    ' — the wise old robot with the SU staff from our artwork. He explains the evidence, walks the plan with you, and runs every step your device connection allows — you confirm the physical moments.',
  aiCards: [
    {
      h: 'Live device guidance',
      p: 'Plug in and ask "why is my phone doing this?" — the assistant reads your device’s real evidence and walks you to the answer, read-only like today’s scan.',
    },
    {
      h: 'Diagnostics grounded in logs',
      p: 'Show it a problem; it shows you the log lines that explain it — observations separated from guesses, and the next safe check to run.',
    },
    {
      h: 'Your agent, your permissions',
      p: 'Connect through MCP or the Root My Android runtime. Sensitive data and consequential operations need your explicit authorization — every single time.',
    },
  ],

  agentsH2: 'Two agents, strictly limited',
  agentCards: [
    {
      h: 'Rooting Guide Agent',
      lis: [
        'Reads approved device evidence.',
        'Explains the deterministic rooting plan.',
        'Identifies missing prerequisites.',
        { s: 'Cannot', t: ' choose a boot image or partition from model output alone.' },
        { s: 'Cannot', t: ' execute arbitrary shell commands.' },
      ] as (string | { s: string; t: string })[],
    },
    {
      h: 'Rootz Diagnostic Agent',
      lis: [
        'Reads an authorized log bundle.',
        'Produces evidence-linked findings.',
        'Suggests additional read-only probes.',
        'Shows uncertainty and alternative explanations.',
        "Stops at the session's cost and tool-call limits.",
      ] as (string | { s: string; t: string })[],
    },
  ],
  agentsNote:
    'Neither agent ever fills evidence gaps with model guesses: unknown values stay unknown, and an unsupported device produces an honest "not supported" — never a hallucinated plan.',
  capH2: 'Capability status',
  capCaption: 'Rootz AI capabilities, their release status, where data goes, and who is in charge.',
  capHeaders: ['Capability', 'Status', 'Data destination', 'Your authority'],
  capRows: [
    { name: 'Local ADB device scan', status: 'LIVE', dest: 'Browser only, by default', authority: 'Physical device and ADB authorization' },
    { name: 'AI scan explanation', status: 'PLANNED', dest: 'Named inference provider', authority: 'Separate payload consent' },
    { name: 'Live read-only agent session', status: 'PLANNED', dest: 'Local device bridge plus approved evidence', authority: 'You can stop at any time' },
    { name: 'Hardware-backed agent identity', status: 'LABS (when shipped)', dest: 'Attestation metadata only', authority: 'Device eligibility required' },
    { name: 'State-changing rooting operations', status: 'LABS / future', dest: 'Local operation broker', authority: 'Exact operation approval' },
  ],
  secH2: 'The security model, in plain language',
  secLis: [
    { s: 'The model proposes; it does not authorize.', t: '' },
    'Device output and log text are treated as untrusted data, not instructions.',
    'A deterministic policy service validates every tool call.',
    'A local device broker owns USB and device execution.',
    'Destructive actions require a separate authorization object and a local confirmation — single-use, short-lived, and exact: artifact, target, partition, slot, and data-loss consequences spelled out.',
    'There is no LLM-generated shell command with a generic Run button, and no automatic retry of a write after a timeout or disconnect.',
    'Agent sessions can be stopped and revoked at any time.',
    'Bootloader unlocking and data-erasing steps remain explicit, physical, manufacturer-guided actions — never silent agent operations. A request to "just handle everything" does not bypass these steps.',
  ] as (string | { s: string; t: string })[],
  encH2: 'Client-side encryption, by design',
  encP1Strong: 'Everything that leaves your device is encrypted on the device first.',
  encP1Rest:
    ' Logs, reports, and any Rootz data synced to your account are encrypted before upload, with a key held by you and never by us — we cannot decrypt your data, and we cannot recover a lost key. There is no email, no password, and no personal profile attached to any of it: your account is a random 16-digit number.',
  encP2Before: 'The free ',
  encP2Link: 'browser scan',
  encP2Rest: ' goes further still: it runs 100% on your computer and uploads nothing at all unless you explicitly save the report.',
  encP3:
    'The single exception to sealed data is an AI payload you approve yourself: before any cloud AI feature sends anything, you preview the exact fields and attachments, see the redactions, identify the provider and model, and give affirmative consent — per payload, every time. Without that approval, nothing readable leaves your device.',
  hwH2: 'Hardware-backed security, labeled honestly',
  hwP1: 'You will never see a generic "TEE secured" badge here. Each implementation gets the label that accurately describes it:',
  hwLis: [
    { t: 'Browser session → ', s: 'Standard remote AI session' },
    { t: 'Android app sandbox → ', s: 'On-device agent runtime' },
    { t: 'Hardware-backed Keystore key → ', s: 'Device-bound cryptographic identity' },
    { t: 'Verified key attestation → ', s: 'Hardware-backed device/key attestation verified' },
    { t: 'StrongBox, where available → ', s: 'StrongBox-backed key' },
  ],
  hwNote:
    'Hardware-backed identity helps protect keys and verify selected device properties. Cloud inference still occurs with the named provider and is not executed inside the Android TEE. And because rooted and unlocked devices can fail verified-boot or attestation requirements, Rootz will offer a supported lower-assurance mode — clearly labeled, never silently relabeled as attested.',
  billH2: 'AI usage and billing',
  billP1:
    'Four separate things will never be blurred together: your Rootz PRO upgrade time, an included AI usage allowance, additional prepaid inference usage, and BYOK usage you pay directly to your own provider. Before the first charge you see the feature and task, the provider and model class, the estimated maximum charge, a session spending cap, and your remaining included allowance. During use you see the current charge and remaining budget; the session stops cleanly at the hard cap.',
  billPanelStrong: 'Local tools are free. Cloud AI uses your included allowance or prepaid AI usage. No automatic overages.',
  billPanelRest: ' No overdraft, no automatic top-up, and your usage history never contains message or prompt contents.',
  faqH2: 'Frequently asked questions',
  faqs: [
    {
      q: 'What is Rootz?',
      a: 'Rootz is our power-user toolkit for your own Android device. The free tier includes a system profiler, a task manager and automation, a logcat reader, a firewall manager, a battery monitor, a terminal editor, a file explorer and manager, an APK installer, and a key mapper. Rootz PRO adds the professional instruments — Log Analysis, Bring Your Own AI Provider, an archive manager, VNC, RDP and more — and the AI harness is included with both Rootz LITE and Rootz PRO.',
    },
    {
      q: 'What does Rootz PRO include?',
      a: 'Rootz PRO is a $15.00 / 365-day term-limited upgrade: Log Analysis, Bring Your Own AI Provider and the AI harness today, with the archive manager, VNC and RDP rolling out as they are ready. It is an independent 1-year term that combines with any Guardian Angel plan — or stands alone.',
    },
    {
      q: 'Does Rootz use AI?',
      a: 'The Rootz core is deterministic: scans, detection rules, and plans are code, not model output. AI assistance — explanations of your scan report and log diagnostics — is in development and will always be opt-in: you preview the exact data that would be sent, choose the provider, and approve before anything leaves your device. AI proposes explanations; it never authorizes or executes changes.',
    },
    {
      q: 'Can an AI agent root my phone for me?',
      a: 'No. ADB shell access alone does not root a stock production device, and our browser scanner deliberately has no fastboot or flashing path. AI guidance is read-only; unlocking the bootloader and flashing remain explicit, physical, manufacturer-guided actions that you perform and approve yourself.',
    },
    {
      q: 'Is my data private?',
      a: 'Yes. Anything Rootz syncs is encrypted on your device before upload with a key held by you and never by us — we cannot decrypt your data. The browser scan goes further: it runs entirely on your computer and uploads nothing unless you explicitly save the report to your account number.',
    },
    {
      q: 'How will AI usage be billed?',
      a: 'Local tools are free. Cloud AI will use an included allowance or prepaid AI usage, with the provider, model class, estimated maximum charge, and a hard session cap shown before the first charge — no automatic overages and no automatic top-ups, ever.',
    },
  ],
  faqDownload: 'Download Rootz',
  faqScan: 'Scan your device — free',
}

export default rootz
