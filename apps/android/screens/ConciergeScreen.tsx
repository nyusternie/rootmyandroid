/**
 * apps/android/screens/ConciergeScreen.tsx — the Concierge tab (owner order
 * 2026-12-28): the web right-side panel's chat client, ported 1:1 into the
 * app's 4th dock tab. Same thread wire, same flows, same copy (localized
 * ×7): anonymous support conversations (the 64-hex bearer is the identity —
 * it is NOT the account number), the free Hazel auto-responder on the
 * unsigned composer lane, pick-then-ask Sage/The Elder/Hazel turns that
 * bill the signed-in account's GURU energy (the never-charging quote wire
 * is the balance/r.85-mode source; every turn bills — BE-1), server-owned
 * choice buttons (nav → the Scan tab in-app or the website guidance sheet,
 * reply, guru hand-off), the email nudge + A1 verify, the A0
 * save-code/resume cards, the multi-conversation registry, failed-turn
 * retry, per-turn receipts.
 *
 * PLATFORM ADAPTATIONS (each ruled in chat 2026-12-28; everything else 1:1
 * with apps/web/src/scripts/support.ts):
 *   • ONE composer surface — the app has no tab row inside the chat: the
 *     signed-in lane is the web's TAB-1 semantics (picked → ask; unpicked
 *     → posts with agent_lane: true + the picker guard — the 2026-12-26
 *     dead-air fix), the unsigned lane keeps the web composer's
 *     agentLane-undefined posts (Hazel answers free).
 *   • POLL ONLY WHILE OPEN (owner ruling): the 4s poll chain runs while
 *     this screen is MOUNTED (the tab is active) and the app is
 *     foregrounded; no closed heartbeat, no unread badge. A Pushy push
 *     lane may extend this later.
 *   • NAV CHOICES (owner-confirmed mapping): '/scan' opens the app's own
 *     Scan tab; every other route renders the website guidance sheet —
 *     rich guidance to visit rootmyandroid.com in a browser, the URL as
 *     selectable text. NO direct links (the v1 web-only payments law —
 *     no tappable payment links in-app, ever; /pay gets the same
 *     rich-media guidance).
 *   • The resume 'Copy code' affordance is Share (the system sheet — the
 *     Android-native copy path, zero new dependencies) + selectable text.
 *
 * House laws obeyed: bottom sheets for every STOP/LOOK/ACT surface (never
 * Alert.alert), async buttons disable AND dim, beacons ride the App sink
 * (web-parity event names), all copy through the typed dictionary, every
 * touchable carries an accessibilityLabel (gate-10).
 *
 * @format
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  FlatList,
  Image,
  Linking,
  Modal,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ConciergeChoice,
  ConciergeMessage,
  ConciergeRow,
  ConciergeSession,
  PendingGuru,
  ThreadMeta,
  authorOf,
  buildRows,
  createConversation,
  deriveThreadTitle,
  emailValid,
  exchangeResumeToken,
  getMessages,
  guruErrorOf,
  guruQuote,
  guruTurn,
  gurusLockedOf,
  conciergeTextMetrics,
  type ConciergeTextSize,
  navTargetOf,
  nudgeDue,
  parseResumeCode,
  parseResumeToken,
  parseThreads,
  parseVerifyCode,
  postGuruToolResult,
  postMessage,
  quoteInfoOf,
  recoveryInputValid,
  removeThread,
  resumeCodeFrom,
  resumedThreadTitle,
  rowHasChoices,
  sendErrorOf,
  serializeThreads,
  setEmail,
  threadAgo,
  unwrap,
  upsertThread,
  verifyEmail,
  CONSENT_PREVIEW_CHARS,
  MAX_BODY_CHARS,
  POLL_OPEN_MS,
} from '../concierge';
import { t } from '../i18n';
import { runAgentTool } from '../agent-tools';
import { AuditModule, ConfirmSheet, PREF_PENDING_ORDER, planCatalog, useM3 } from '../shared';
import { apiPlanIdOf, serializePendingOrder, startPaypalCheckout } from '../funnel';
import { SendIcon } from '../icons';
import { LocalHarnessChat } from './LocalHarnessChat';
import { GURU_AVATARS, PersonaPicker, type Persona } from './PersonaPicker';
import {
  ensurePushyToken,
  setConciergeVisible,
  setSupportPushScreenHandler,
  takePendingSupportClick,
} from '../pushy';
import {
  accountPushRegPending,
  parseAccountPushReg,
  parsePushRegs,
  pushRegsAfter,
  pushRegsPending,
  registerAccountPushDevice,
  registerSupportPushDevice,
  serializeAccountPushReg,
  serializePushRegs,
} from '../support-push';

// App-private prefs (the same AuditModule store the account number uses).
// The stored value is the per-conversation bearer — NEVER the account
// credential (the web's rma-support / rma-support-threads pair).
const PREF_CONCIERGE_SESSION = 'concierge_session';
const PREF_CONCIERGE_THREADS = 'concierge_threads';
const PREF_CONCIERGE_LANE = 'concierge_lane';
// The Pushy registration bookkeeping (owner order 2026-12-30): the Pushy
// token of record + the conversation ids that already POSTed — see
// support-push.ts (pure) + pushy.ts (the native bridge).
const PREF_CONCIERGE_PUSH_REGS = 'concierge_push_regs';
// The account-scoped push registration (pending-order close, 2027-01-01):
// the account number + Pushy token of record that POSTed to
// /account/push-device (the 60-minute pending-order nudge resolves
// tokens by account_number).
const PREF_ACCOUNT_PUSH_REG = 'account_push_reg';

const SITE_BASE = 'https://rootmyandroid.com';
const RATE_NOTE_MS = 15000; // the calm rate note self-dismisses (web send())
const PENDING_SLOW_S = 90; // the thinking row's long-wait hint (§3.1)

/** HH:MM for a unix-seconds timestamp (web: toLocaleTimeString 2-digit —
 *  the same Intl call, with a deterministic fallback if Intl is absent). */
function hhmm(ts: number): string {
  const d = new Date(ts * 1000);
  try {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }
}

function guruNameOf(g: 'sage' | 'elder' | 'hazel'): string {
  return g === 'sage' ? 'Sage' : g === 'elder' ? 'The Elder' : 'Hazel';
}

function askLabelFor(p: 'sage' | 'elder' | 'hazel'): string {
  return p === 'sage'
    ? t('concierge_ask_sage')
    : p === 'elder'
      ? t('concierge_ask_elder')
      : t('concierge_ask_hazel');
}

function parseSessionJson(raw: string | null | undefined): ConciergeSession | null {
  try {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.id === 'string' && typeof parsed?.token === 'string') {
      return parsed as ConciergeSession;
    }
    return null;
  } catch {
    return null;
  }
}

type Pick = 'sage' | 'elder' | 'hazel';

// ---- module-scope presentational atoms (stateless, m3 passed in) -------

function GuruAvatar({
  author,
  size,
  failed,
  onFail,
  m3,
}: {
  author: 'sage' | 'elder' | 'hazel';
  size: number;
  failed: boolean;
  onFail: () => void;
  m3: ReturnType<typeof useM3>;
}) {
  if (failed) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: m3.secondaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: m3.onSecondaryContainer, fontWeight: 'bold', fontSize: size * 0.4 }}>
          {GURU_AVATARS[author].mono}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: GURU_AVATARS[author].uri }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      onError={onFail}
    />
  );
}

/** Avatar + name + tier tag above a persona bubble (web guruHead). */
function MsgHead({
  author,
  failed,
  onFail,
  m3,
}: {
  author: 'sage' | 'elder' | 'hazel';
  failed: boolean;
  onFail: () => void;
  m3: ReturnType<typeof useM3>;
}) {
  return (
    <View className="mb-1 flex-row items-center gap-2">
      <GuruAvatar author={author} size={26} failed={failed} onFail={onFail} m3={m3} />
      <Text className="text-labelLarge font-medium text-consoleInk">{guruNameOf(author)}</Text>
      <Text className="rounded-m3xs border border-cyberCyan px-2 py-0.5 font-mono text-labelSmall font-bold uppercase text-cyberCyan">
        {author === 'sage' || author === 'elder'
          ? t('concierge_guru_standard')
          : t('concierge_guru_free')}
      </Text>
    </View>
  );
}

/** The server-owned choice buttons under a terminal row (web
 *  renderChoices — rendered VERBATIM, never client-composed). Reply/guru
 *  rows are ONE-SHOT: the row disables as the message leaves (web parity);
 *  nav rows stay re-tappable (web navigates away instead). */
function ChoiceRow({
  msg,
  spentFor,
  onChoice,
}: {
  msg: ConciergeMessage;
  spentFor: Set<string>;
  onChoice: (msg: ConciergeMessage, choice: ConciergeChoice) => void;
}) {
  if (!rowHasChoices(msg)) return null;
  return (
    <View className="mt-1.5 flex-row flex-wrap gap-2">
      {(msg.choices ?? []).map(choice => {
        const key = `${msg.id}:${choice.label}`;
        const spent = spentFor.has(key);
        return (
          <TouchableOpacity
            key={key}
            className={`flex-row items-center rounded-m3xs border px-3.5 py-2 ${spent ? 'border-consoleLine bg-consoleInset' : 'border-cyberCyan bg-cyberCyan'}`}
            style={{ opacity: spent ? 0.5 : 1 }}
            disabled={spent || (choice.kind !== 'nav' && choice.kind !== 'guru' && choice.kind !== 'reply' && choice.kind !== 'checkout')}
            onPress={() => onChoice(msg, choice)}
            accessibilityLabel={choice.label}
          >
            <Text className={`font-displayBold text-labelLarge uppercase ${spent ? 'text-consoleFaint' : 'text-consolePage'}`}>
              {choice.label}
            </Text>
            {!spent ? (
              <Text className="ml-1.5 font-displayBold text-labelLarge text-consolePage">›</Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** One message row (web renderMessage): bubble by author, head on persona
 *  rows, system rows center without avatars; failed turns carry the
 *  apology + retry; completed turns carry the receipt; every row ends in
 *  its HH:MM stamp. */
function MessageRow({
  row,
  spentFor,
  onChoice,
  onRetry,
  avatarFailed,
  onAvatarFail,
  m3,
  tickTs,
  bodyStyle,
}: {
  row: ConciergeRow;
  spentFor: Set<string>;
  onChoice: (msg: ConciergeMessage, choice: ConciergeChoice) => void;
  onRetry: (author: 'sage' | 'elder' | 'hazel') => void;
  avatarFailed: Record<string, boolean>;
  onAvatarFail: (author: 'sage' | 'elder' | 'hazel') => void;
  m3: ReturnType<typeof useM3>;
  tickTs: number;
  /** The conversation text metrics (owner order 2027-01-01: a little
   *  larger by default + adjustable from Account settings). */
  bodyStyle: { fontSize: number; lineHeight: number };
}) {
  if (row.kind === 'transparency') {
    return (
      <SystemText>{t('concierge_transparency')}</SystemText>
    );
  }
  if (row.kind === 'savecode') {
    return (
      <View className="my-1 items-center px-6">
        <Text className="text-center text-bodySmall text-pDim">{t('concierge_save_code')}</Text>
      </View>
    );
  }
  if (row.kind === 'localnote') {
    return <SystemText>{row.text}</SystemText>;
  }
  if (row.kind === 'pending') {
    const waitedS = Math.max(0, tickTs - (row.pg.submitted_ts || 0));
    const hint = waitedS >= PENDING_SLOW_S ? t('concierge_thinking_slow') : '';
    return (
      <View className="mb-2 max-w-[85%] self-start px-1">
        <MsgHead author={row.pg.guru} failed={false} onFail={() => {}} m3={m3} />
        <View className="rounded-m3xs border border-consoleLine bg-surfaceContainerHigh px-4 py-2.5">
          <Text className="text-bodyMedium text-consoleDim">
            {t('concierge_thinking', { name: row.pg.name })} {Math.floor(waitedS)}s{hint}
          </Text>
        </View>
      </View>
    );
  }

  const msg = row.msg;
  const author = authorOf(msg);
  const failed =
    (author === 'sage' || author === 'elder' || author === 'hazel') && msg.guru?.status === 'failed';
  const receipt =
    (author === 'sage' || author === 'elder') &&
    msg.guru?.status === 'complete' &&
    msg.guru.chargeUsd;

  if (author === 'system' || author === 'visitor' || author === 'team') {
    if (author === 'system') {
      // The api's dead-air nudge rows (v2 §2) — distinct system styling,
      // no avatar, no agent-name attribution; the pick buttons ride its
      // choices (shape-gated, not sender-gated).
      return (
        <View className="my-1 px-4">
          <SystemText>{msg.body}</SystemText>
          <View className="items-start">
            <ChoiceRow msg={msg} spentFor={spentFor} onChoice={onChoice} />
          </View>
          <RowTime ts={msg.ts} />
        </View>
      );
    }
    const mine = author === 'visitor';
    return (
      <View className={`my-1 max-w-[85%] px-1 ${mine ? 'self-end' : 'self-start'}`}>
        <View
          className="rounded-m3xs border border-consoleLine px-4 py-2.5"
          style={{ backgroundColor: mine ? m3.primaryContainer : m3.surfaceContainerHigh }}
        >
          <Text
            selectable
            style={{ color: mine ? m3.onPrimaryContainer : m3.onSurface, ...bodyStyle }}
            className="text-bodyMedium"
          >
            {msg.body}
          </Text>
        </View>
        <RowTime ts={msg.ts} />
      </View>
    );
  }

  // persona rows (sage | elder | hazel)
  return (
    <View className="my-1 max-w-[85%] self-start px-1">
      <MsgHead
        author={author}
        failed={!!avatarFailed[author]}
        onFail={() => onAvatarFail(author)}
        m3={m3}
      />
      <View className="rounded-m3xs border border-consoleLine bg-surfaceContainerHigh px-4 py-2.5">
        <Text selectable className="text-bodyMedium text-consoleInk" style={bodyStyle}>
          {msg.body}
        </Text>
      </View>
      <ChoiceRow msg={msg} spentFor={spentFor} onChoice={onChoice} />
      {failed ? (
        <>
          <Text className="mt-1 text-bodySmall text-pDim">
            {author === 'sage'
              ? t('concierge_failed_sage')
              : author === 'hazel'
                ? t('concierge_failed_hazel')
                : t('concierge_failed_elder')}
          </Text>
          <TouchableOpacity
            className="mt-1 self-start rounded-m3xs border border-cyberCyan bg-cyberCyan px-3 py-1.5"
            onPress={() => onRetry(author)}
            accessibilityLabel={
              author === 'sage'
                ? t('concierge_retry_sage')
                : author === 'hazel'
                  ? t('concierge_retry_hazel')
                  : t('concierge_retry_elder')
            }
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {author === 'sage'
                ? t('concierge_retry_sage')
                : author === 'hazel'
                  ? t('concierge_retry_hazel')
                  : t('concierge_retry_elder')}
            </Text>
          </TouchableOpacity>
        </>
      ) : null}
      {receipt ? (
        <Text className="mt-1 text-labelSmall text-pFaint">
          {t('concierge_receipt', { amount: msg.guru?.chargeUsd ?? '' })}
        </Text>
      ) : null}
      <RowTime ts={msg.ts} />
    </View>
  );
}

function SystemText({ children }: { children: React.ReactNode }) {
  return (
    <Text className="my-1 px-6 text-center text-bodySmall text-pDim">{children}</Text>
  );
}

function RowTime({ ts }: { ts: number }) {
  return <Text className="mt-0.5 px-1 text-labelSmall text-pFaint">{hhmm(ts)}</Text>;
}

// ---- the screen -----------------------------------------------------------

export function ConciergeScreen({
  accountNumber,
  openTab,
  onOpenHarness,
  onBeacon,
  openPricing,
  funnelEnabled,
  rootzPro,
  guruBalance,
  hasActivePlan,
  textSize,
  onOpenGuruTopUp,
  voiceDraft,
  onVoiceDraftConsumed,
}: {
  accountNumber: string;
  /** In-app routing for nav choices + the sign-in card: 'scan' opens the
   *  Scan tab, 'account' opens the account modal (App.tsx openTab). */
  openTab: (tab: 'scan' | 'account') => void;
  /** Navigate to the Agent Harness screen (Apps → Agent Harness) —
   *  the Concierge OPTIONS sheet's SET UP WIRELESS ADB destination. */
  onOpenHarness?: () => void;
  onBeacon: (name: string, detail?: string) => void;
  /** Opens the in-app Pricing screen (the scan-report funnel — non-Play
   *  installs only; the nav-choice routing table uses funnelEnabled). */
  openPricing: () => void;
  funnelEnabled: boolean;
  /** Rootz PRO active on this account — gates the Bring Your Own AI
   *  Provider lane (owner order 2027-01-01: a Rootz PRO feature). */
  rootzPro: boolean;
  /** The account's GURU balance off the App account-state fetch (null =
   *  no account / fetch pending or failed). Feeds the persona lock. */
  guruBalance: string | null;
  /** Any active plan on the account (null = not fetched / no account) —
   *  the persona lock's second half (owner order 2027-01-01). */
  hasActivePlan: boolean | null;
  /** The Concierge conversation text size (owner order 2027-01-01: a
   *  little larger by default + adjustable from Account settings). */
  textSize: ConciergeTextSize;
  /** Opens the in-app GURU Energy top-up screen (owner order 2027-01-01:
   *  crypto only — mobile users never leave the app to purchase GURU). */
  onOpenGuruTopUp: () => void;
  /** The voice-input transcript from the Concierge long-press sheet
   *  (owner order 2027-01-01: "long-press the Concierge should open a
   *  voice input BOTTOM SHEET") — lands in the composer, ready to send. */
  voiceDraft?: string | null;
  onVoiceDraftConsumed?: () => void;
}) {
  const m3 = useM3();
  const signedIn = useMemo(() => /^\d{16}$/.test(accountNumber), [accountNumber]);

  // The voice-input transcript lands in the composer (the long-press
  // Concierge sheet — owner order 2027-01-01).
  useEffect(() => {
    if (voiceDraft) {
      setInput(voiceDraft);
      if (onVoiceDraftConsumed) onVoiceDraftConsumed();
    }
  }, [voiceDraft, onVoiceDraftConsumed]);

  // ---- persisted state ---------------------------------------------------
  const [session, setSession] = useState<ConciergeSession | null>(null);
  const [threads, setThreads] = useState<ThreadMeta[]>([]);
  // render state (the non-incremental poll resets everything per-thread)
  const [messages, setMessages] = useState<ConciergeMessage[]>([]);
  const [status, setStatus] = useState<'open' | 'closed'>('open');
  const [pendingGuru, setPendingGuru] = useState<PendingGuru | null>(null);
  // AGENT TOOLS (Phase c, 2027-01-01): the last device tool call this
  // screen executed for the app-executor bridge — one run per call id
  // (the poll repeats while the turn waits on the device's answer).
  const toolCallDoneRef = useRef<string | null>(null);
  const [saveCodeFor, setSaveCodeFor] = useState<string | null>(null); // A0 creation-moment card
  const [localNote, setLocalNote] = useState<string | null>(null); // email-confirmed row
  const [pollTick, setPollTick] = useState(0); // time-derived re-render cadence (the nudge/slow-hint driver)
  const [tickTs, setTickTs] = useState(() => Date.now() / 1000); // §3.1: drives the pending row's visible per-second wait count
  // per-thread flags (refs — they ride the setMessages/pollTick renders)
  const lastMessageIdRef = useRef(0);
  const lastVisitorTsRef = useRef(0);
  const lastGuruTsRef = useRef(0);
  const hasTeamMessageRef = useRef(false);
  const lastBalanceMsgIdRef = useRef(0);
  const agentTabCreatedRef = useRef(false);

  // composer + picker
  const [input, setInput] = useState('');
  const [localMode, setLocalMode] = useState(false); // the Local AI Harness lane (owner order 2026-12-31)
  // The lane persists across tab switches + restarts (owner report
  // 2027-01-01: "my Qwen response is gone now, after switching tabs") —
  // a tab switch unmounts the Concierge, so the lane rides a pref.
  const setLane = useCallback((local: boolean) => {
    setLocalMode(local);
    void AuditModule?.setPref?.(PREF_CONCIERGE_LANE, local ? 'local' : 'cloud');
  }, []);
  const [agentPicked, setAgentPicked] = useState<Pick | null>(null); // sticky across switches/new chats (web fix 2026-12-23)
  const [hintVisible, setHintVisible] = useState(false);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState('');
  const [guruSupported, setGuruSupported] = useState(true); // a 404 from any guru endpoint degrades the picker (pre-BE-1)
  const [agentMode, setAgentMode] = useState<{ id: string; mode: 'automated' | 'assisted' } | null>(null);
  const agentProbedForRef = useRef<string | null>(null);
  const [balanceUsd, setBalanceUsd] = useState<string | null>(null);
  const [balanceZero, setBalanceZero] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState<Record<string, boolean>>({});
  const spentChoicesRef = useRef<Set<string>>(new Set()); // one-shot reply/guru rows

  // notes (the web send()/create() error classes)
  const [note, setNote] = useState<null | 'rate' | 'down' | 'stale'>(null);
  const [sendError, setSendError] = useState('');
  const rateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // email nudge + A1 verify
  const [nudgeShownOnce, setNudgeShownOnce] = useState(false);
  const [nudgeInput, setNudgeInput] = useState('');
  const [nudgeError, setNudgeError] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyEmailFor, setVerifyEmailFor] = useState('');
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const pendingVerifyEmailRef = useRef<string | null>(null);

  // A0 recovery + resume
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [resumeBusy, setResumeBusy] = useState(false);

  // long-payload consent (§3 step 5 — the unsigned composer lane)
  const [consentBody, setConsentBody] = useState<string | null>(null);
  // The GURU-locked persona bottom sheet (owner order 2027-01-01: the
  // greyed-out Sage / The Elder trigger a sheet with a CTA — only when
  // disabled).
  const [guruLockedSheet, setGuruLockedSheet] = useState(false);

  // sheets
  const [webSheet, setWebSheet] = useState<string | null>(null); // the site path a nav choice pointed at
  const [threadsSheetOpen, setThreadsSheetOpen] = useState(false);
  // The OPTIONS sheet (owner order 2027-01-01: the A0 "Reopen this chat
  // anywhere [copy code]" row and the plan/status verbiage move off the
  // screen into a bottom sheet behind an OPTIONS button next to Send).
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [batteryExempt, setBatteryExempt] = useState<boolean | null>(null);

  // async guards
  const sendingRef = useRef(false);
  const sessionRef = useRef<ConciergeSession | null>(null);
  sessionRef.current = session;
  const appStateRef = useRef('active');
  const threadsRef = useRef<ThreadMeta[]>([]);
  threadsRef.current = threads;

  // ---- prefs plumbing ------------------------------------------------------

  const saveSessionPref = useCallback((s: ConciergeSession | null) => {
    try {
      void AuditModule?.setPref?.(PREF_CONCIERGE_SESSION, s ? JSON.stringify(s) : '');
    } catch {
      // storage unavailable — the conversation still works in-session
    }
  }, []);

  const saveThreadsPref = useCallback((next: ThreadMeta[]) => {
    setThreads(next);
    try {
      void AuditModule?.setPref?.(PREF_CONCIERGE_THREADS, serializeThreads(next));
    } catch {
      // storage unavailable — the registry stays in memory for this session
    }
  }, []);

  const registryUpsert = useCallback(
    (id: string, token: string, title: string) => {
      saveThreadsPref(
        upsertThread(threadsRef.current, { id, token, title, lastTs: Math.floor(Date.now() / 1000) }),
      );
    },
    [saveThreadsPref],
  );

  // Boot: load the stored session + registry (web: loadSession/loadThreads
  // at init; a stored session polls its full history immediately).
  // §3.1 never-fail timer (owner order 2026-12-28): while a Guru turn
  // runs, a 1s tick re-renders the pending row so the visitor SEES how long
  // they're already waiting (the 90s slow-hint rides the same row; the
  // api-side hard cap + provider fallback are the api lane's half).
  useEffect(() => {
    if (!pendingGuru) return;
    const id = setInterval(() => setTickTs(Date.now() / 1000), 1000);
    return () => clearInterval(id);
  }, [pendingGuru]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await AuditModule?.getPref?.(PREF_CONCIERGE_SESSION);
        const parsed = parseSessionJson(raw);
        if (!alive) return;
        if (parsed) {
          sessionRef.current = parsed;
          setSession(parsed);
        }
      } catch {
        // unreadable storage — start fresh (the greeting state)
      }
      try {
        const rawThreads = await AuditModule?.getPref?.(PREF_CONCIERGE_THREADS);
        if (!alive) return;
        setThreads(parseThreads(rawThreads));
      } catch {
        // unreadable — empty registry
      }
      try {
        const lane = await AuditModule?.getPref?.(PREF_CONCIERGE_LANE);
        if (!alive) return;
        if (lane === 'local') setLocalMode(true);
      } catch {
        // unreadable — the cloud lane (default)
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- the Pushy push lane (owner order 2026-12-30) -----------------------
  // The Concierge is the only surface where this device's Pushy token
  // ever registers (per conversation — the api's A2 admin-reply hook
  // alerts this device when the HUMAN team replies with the app closed).
  // ensurePushyToken is lazy, so users who never open the Concierge never
  // touch Pushy; GURU turns never push — the open-only 4s poll above
  // stays the in-app surface.
  useEffect(() => {
    setConciergeVisible(true);
    return () => setConciergeVisible(false);
  }, []);

  // Register this device on every conversation we hold: idempotent upsert
  // server-side; the regs pref tracks what already POSTed so a mount is
  // O(new). A Pushy token change (fresh install, rotation) re-registers
  // every thread. Best-effort — a failed POST is simply not recorded and
  // the next mount retries.
  useEffect(() => {
    if (threads.length === 0) return;
    let alive = true;
    (async () => {
      const pushyToken = await ensurePushyToken();
      if (!alive || !pushyToken) return;
      // Dedupe the registry + the live session (the session always rides
      // the registry after create/resume; the union covers a restored
      // session against a lost registry pref).
      const targets: { id: string; token: string }[] = [];
      for (const meta of threadsRef.current) {
        if (!targets.some(x => x.id === meta.id)) targets.push({ id: meta.id, token: meta.token });
      }
      const live = sessionRef.current;
      if (live && !targets.some(x => x.id === live.id)) {
        targets.push({ id: live.id, token: live.token });
      }
      let raw: string | null = null;
      try {
        raw = (await AuditModule?.getPref?.(PREF_CONCIERGE_PUSH_REGS)) ?? null;
      } catch {
        // unreadable — a null regs record re-registers everything (idempotent)
      }
      let regs = parsePushRegs(raw);
      const pendingIds = new Set(pushRegsPending(regs, pushyToken, targets.map(x => x.id)));
      if (pendingIds.size === 0) return;
      for (const target of targets) {
        if (!pendingIds.has(target.id)) continue;
        const res = await registerSupportPushDevice({
          conversationId: target.id,
          token: target.token,
          deviceToken: pushyToken,
        });
        if (!alive) return;
        if (res.ok) {
          regs = pushRegsAfter(regs, pushyToken, target.id);
          onBeacon('support_push_reg');
          try {
            await AuditModule?.setPref?.(PREF_CONCIERGE_PUSH_REGS, serializePushRegs(regs));
          } catch {
            // storage unavailable — the next mount re-POSTs (idempotent)
          }
        }
        // !res.ok: network death or a stale bearer (401) — the poll's
        // stale path drops dead threads; nothing to record here.
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threads]);

  // Account-scoped push registration (pending-order close, 2027-01-01):
  // the 60-minute pending-order nudge resolves tokens by account_number
  // (the pending accounts have no conversation carrying the number). Runs
  // alongside the conversation sweep; the pref records the (account,
  // token) pair so a mount is O(1) — a token change or account switch
  // re-POSTs. Best-effort; a failed POST is simply not recorded.
  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    (async () => {
      const pushyToken = await ensurePushyToken();
      if (!alive || !pushyToken) return;
      let raw: string | null = null;
      try {
        raw = (await AuditModule?.getPref?.(PREF_ACCOUNT_PUSH_REG)) ?? null;
      } catch {
        // unreadable — a null record re-registers (idempotent)
      }
      if (!accountPushRegPending(parseAccountPushReg(raw), accountNumber, pushyToken)) return;
      const res = await registerAccountPushDevice({ accountNumber, deviceToken: pushyToken });
      if (!alive || !res.ok) return;
      try {
        await AuditModule?.setPref?.(
          PREF_ACCOUNT_PUSH_REG,
          serializeAccountPushReg({ accountNumber, token: pushyToken }),
        );
      } catch {
        // storage unavailable — the next mount re-POSTs (idempotent)
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountNumber, signedIn]);

  // Battery-optimization exemption (doze degradation fix, 2027-01-01):
  // Pushy's documented keepalive — re-checked whenever the OPTIONS sheet
  // opens; the system dialog's answer is re-read on the next open.
  useEffect(() => {
    if (!optionsOpen) return;
    let alive = true;
    (async () => {
      try {
        const v = await AuditModule?.isIgnoringBatteryOptimizations?.();
        if (alive) setBatteryExempt(!!v);
      } catch {
        // native method absent — the row stays hidden (null)
      }
    })();
    return () => {
      alive = false;
    };
  }, [optionsOpen]);

  const requestBatteryExemption = async () => {
    try {
      await AuditModule?.requestIgnoreBatteryOptimizations?.();
    } catch {
      // the system dialog is the whole surface — never throw on the tap
    }
  };

  // ---- the quote wire (balance + r.85 mode; never charges) ---------------

  const probeQuote = useCallback(
    async (s: ConciergeSession) => {
      if (!signedIn) return;
      try {
        const q = await unwrap(
          guruQuote({ conversationId: s.id, token: s.token, guru: 'sage', accountNumber }),
        );
        const info = quoteInfoOf(q);
        if (info.mode) setAgentMode({ id: s.id, mode: info.mode });
        setBalanceZero(info.balanceZero);
        if (info.balanceUsd !== null) setBalanceUsd(info.balanceUsd);
      } catch {
        // silent — the display keeps its last known value
      }
    },
    [accountNumber, signedIn],
  );

  // ---- poll (web poll(); OPEN-ONLY per the owner ruling) ------------------

  const stopRateNote = useCallback(() => {
    setNote(n => (n === 'rate' ? null : n));
  }, []);

  const poll = useCallback(
    async (after?: number) => {
      const s = sessionRef.current;
      if (!s) return;
      const incremental = after !== undefined;
      try {
        const data = await unwrap(
          getMessages({ conversationId: s.id, token: s.token, after: incremental ? after : undefined }),
        );
        const st = data?.conversation?.status;
        if (st === 'open' || st === 'closed') setStatus(st);
        if (!incremental) {
          // Full history render — reset every per-thread render state (the
          // web's non-incremental branch owns the reset).
          lastMessageIdRef.current = 0;
          lastVisitorTsRef.current = 0;
          lastGuruTsRef.current = 0;
          hasTeamMessageRef.current = false;
          setMessages([]);
          setLocalNote(null);
          setPendingGuru(null);
        }
        const incoming: ConciergeMessage[] = Array.isArray(data?.messages) ? data.messages : [];
        const fresh: ConciergeMessage[] = [];
        for (const msg of incoming) {
          if (msg && typeof msg.id === 'number' && msg.id > lastMessageIdRef.current) {
            lastMessageIdRef.current = msg.id;
            fresh.push(msg);
            const a = authorOf(msg);
            if (a === 'team') hasTeamMessageRef.current = true;
            if ((a === 'sage' || a === 'elder') && msg.ts > lastGuruTsRef.current) {
              lastGuruTsRef.current = msg.ts;
            }
            if (a === 'visitor' && msg.ts > lastVisitorTsRef.current) {
              lastVisitorTsRef.current = msg.ts;
            }
            // A completed turn changed the balance — refresh silently, once
            // per turn (owner order 2026-12-22).
            if (
              (a === 'sage' || a === 'elder') &&
              msg.guru?.status === 'complete' &&
              msg.id > lastBalanceMsgIdRef.current
            ) {
              lastBalanceMsgIdRef.current = msg.id;
              void probeQuote(s);
            }
          }
        }
        if (fresh.length > 0 || !incremental) {
          setMessages(prev => [...prev, ...fresh]);
        }
        setPendingGuru(data?.pending_guru ?? null);
        // AGENT TOOLS (Phase c, 2027-01-01): the pending turn parked a
        // device tool call — run it through the app's own agent-tools
        // registry and POST the result back (the app-executor bridge).
        // One run per call id; a failed POST re-arms the retry.
        const toolCall = data?.pending_guru?.tool_call;
        if (toolCall && toolCall.id && toolCall.id !== toolCallDoneRef.current) {
          toolCallDoneRef.current = toolCall.id;
          void (async () => {
            let result: string;
            try {
              result = await runAgentTool(String(toolCall.name ?? ''), (toolCall.args ?? {}) as Record<string, unknown>);
            } catch (err) {
              result = `error: ${(err as { message?: string })?.message || String(err)}`;
            }
            try {
              await postGuruToolResult({
                conversationId: s.id,
                token: s.token,
                callId: toolCall.id,
                result: String(result ?? ''),
              });
            } catch {
              // the bridge window may have closed — let the next poll retry
              toolCallDoneRef.current = null;
            }
          })();
        }
        if (fresh.some(m2 => authorOf(m2) === 'team')) {
          setNudgeShownOnce(false); // team is here — the nudge is moot
        }
        setPollTick(x => x + 1);
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === '401' || code === '404') {
          // Stale/unknown bearer (e.g. the DB was reset) — drop it, offer a
          // fresh start (web poll() catch).
          saveThreadsPref(removeThread(threadsRef.current, sessionRef.current?.id ?? ''));
          saveSessionPref(null);
          sessionRef.current = null;
          setSession(null);
          setNote('stale');
          setNudgeShownOnce(false);
          setVerifyOpen(false);
        }
        // anything else: transient — the next scheduled poll retries
      }
    },
    [probeQuote, saveSessionPref, saveThreadsPref],
  );

  // r.85: probe the conversation's agent mode ONCE per conversation (web
  // resolveAgentMode) — the picker collapses to Sage in AUTOMATED before
  // any selection is offered.
  useEffect(() => {
    if (!session || !signedIn) return;
    if (agentMode && agentMode.id === session.id) return;
    if (agentProbedForRef.current === session.id) return;
    agentProbedForRef.current = session.id;
    let cancelled = false;
    (async () => {
      setAgentBusy(true);
      try {
        await probeQuote(session);
      } finally {
        if (!cancelled) setAgentBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, signedIn, agentMode, probeQuote]);

  // The poll chain — ONLY while the tab is open (this screen is mounted)
  // AND the app is foregrounded (owner ruling 2026-12-28; the web's
  // closed-panel heartbeat + unread badge are deliberately absent).
  useEffect(() => {
    if (!sessionRef.current) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (!alive) return;
      timer = setTimeout(async () => {
        if (!alive) return;
        if (appStateRef.current === 'active') {
          await poll(lastMessageIdRef.current || undefined);
        }
        schedule();
      }, POLL_OPEN_MS);
    };
    schedule();
    const sub = AppState.addEventListener('change', s => {
      appStateRef.current = s;
    });
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, poll]);

  // Full history render on session set/switch (web: poll() on resume +
  // switchThread's poll().then(schedulePoll)).
  useEffect(() => {
    if (!sessionRef.current) return;
    void poll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  // ---- wire error mapping ---------------------------------------------------

  const handleWireSendError = useCallback(
    (err: unknown) => {
      const kind = sendErrorOf(err);
      if (kind === 'down') setNote('down');
      else if (kind === 'rate') {
        setNote('rate');
        if (rateTimerRef.current) clearTimeout(rateTimerRef.current);
        rateTimerRef.current = setTimeout(stopRateNote, RATE_NOTE_MS);
      } else if (kind === 'closed') {
        setStatus('closed');
        void poll(lastMessageIdRef.current || undefined);
      } else if (kind === 'stale') {
        saveSessionPref(null);
        sessionRef.current = null;
        setSession(null);
        setNote('stale');
      } else {
        setSendError((err as Error)?.message || t('concierge_send_failed'));
      }
    },
    [poll, saveSessionPref, stopRateNote],
  );

  // A fresh thread joins the registry + the A0 card rides AFTER the
  // creation poll (web: threadUpsert + showSaveCodeCard ordering).
  const adoptFreshThread = useCallback(
    (conv: ConciergeSession, body: string) => {
      sessionRef.current = conv;
      setSession(conv);
      saveSessionPref(conv);
      registryUpsert(conv.id, conv.token, deriveThreadTitle(body, t('concierge_thread_title_fresh')));
      agentTabCreatedRef.current = true;
      setNote(null); // the fresh thread is live — expiry notes die
    },
    [registryUpsert, saveSessionPref],
  );

  /** The picked send (web askAgent): fresh threads carry the question as
   *  the creation message (agentLane: true — Hazel/the nudge stays off the
   *  agent lane), then the turn fires; existing threads post the question
   *  right before the turn (§2.1: one thread is the memory). */
  const askAgent = useCallback(
    async (agent: Pick, bodyOverride?: string) => {
      if (agentBusy || !signedIn) return;
      const body = (bodyOverride ?? input).trim();
      if (!sessionRef.current && !body) return;
      setAgentBusy(true);
      setAgentError('');
      // The fresh-thread fact for THIS turn — captured locally so no
      // render/switch reset of agentTabCreatedRef can race the catch (the
      // 402 note regression, CI 51228604386).
      let createdFreshThread = false;
      try {
        let conv = sessionRef.current;
        if (!conv) {
          const data = await unwrap(createConversation({ mode: 'realtime', body, agentLane: true }));
          conv = { id: String(data.conversation_id), token: String(data.token) };
          adoptFreshThread(conv, body);
          createdFreshThread = true;
          setInput('');
          onBeacon('support_start', 'realtime');
          await poll(); // renders the question in the thread
          setSaveCodeFor(conv.id); // A0: the bearer surfaces exactly once, at creation
        } else if (body) {
          await unwrap(postMessage({ conversationId: conv.id, token: conv.token, body, agentLane: true }));
          setInput('');
        }
        await unwrap(
          guruTurn({ conversationId: conv.id, token: conv.token, guru: agent, accountNumber }),
        );
        onBeacon('support_guru_ask', agent);
        await poll(lastMessageIdRef.current || undefined); // picks up pending_guru
      } catch (err) {
        handleGuruError(err);
        // A fresh-thread question already went to the team — the turn dying
        // (network, capability loss, insufficient balance) must still say so.
        if (agentTabCreatedRef.current || createdFreshThread) {
          setAgentError(prev => prev || t('concierge_went_to_team'));
        }
      } finally {
        setAgentBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accountNumber, adoptFreshThread, agentBusy, input, onBeacon, poll, signedIn],
  );

  /** The signed-in unpicked send (web sendAgentUnpicked, the 2026-12-26
   *  dead-air fix): the question posts (agent_lane: true — the api's
   *  system nudge answers server-side with the Sage/Elder pick buttons)
   *  and the picker guard fires. NEVER a silent no-op, NEVER a turn
   *  without a pick. */
  const sendAgentUnpicked = useCallback(
    async (bodyOverride?: string) => {
      if (agentBusy) return;
      const body = (bodyOverride ?? input).trim();
      if (!body) return;
      setAgentBusy(true);
      setHintVisible(true);
      setAgentError('');
      let createdFreshThread = false;
      let freshConv: ConciergeSession | null = null;
      try {
        if (!sessionRef.current) {
          const data = await unwrap(createConversation({ mode: 'realtime', body, agentLane: true }));
          freshConv = { id: String(data.conversation_id), token: String(data.token) };
          adoptFreshThread(freshConv, body);
          createdFreshThread = true;
          setInput('');
          onBeacon('support_start', 'realtime');
        } else {
          await unwrap(
            postMessage({
              conversationId: sessionRef.current.id,
              token: sessionRef.current.token,
              body,
              agentLane: true,
            }),
          );
          setInput('');
        }
        await poll(lastMessageIdRef.current || undefined);
        if (freshConv) setSaveCodeFor(freshConv.id);
      } catch (err) {
        const kind = sendErrorOf(err);
        if (kind === 'down') setNote('down');
        else if (kind === 'rate') {
          setNote('rate');
          if (rateTimerRef.current) clearTimeout(rateTimerRef.current);
          rateTimerRef.current = setTimeout(stopRateNote, RATE_NOTE_MS);
        } else {
          setAgentError((err as Error)?.message || t('concierge_send_failed'));
        }
        if (createdFreshThread) setAgentError(prev => prev || t('concierge_went_to_team'));
      } finally {
        setAgentBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adoptFreshThread, agentBusy, input, onBeacon, poll, stopRateNote],
  );

  /** The unsigned composer lane (web send()): agentLane stays undefined —
   *  the free Hazel auto-respond fires server-side. Long payloads gate on
   *  the consent sheet first (§3 step 5). */
  const sendFree = useCallback(
    async (bodyOverride?: string, consentGiven?: boolean) => {
      const body = (bodyOverride ?? input).trim();
      if (!body || sendingRef.current || status === 'closed') return;
      if (!consentGiven && body.length > CONSENT_PREVIEW_CHARS) {
        setConsentBody(body);
        return;
      }
      setConsentBody(null);
      sendingRef.current = true;
      setSendError('');
      let freshConv: ConciergeSession | null = null;
      try {
        if (!sessionRef.current) {
          const data = await unwrap(createConversation({ mode: 'realtime', body }));
          freshConv = { id: String(data.conversation_id), token: String(data.token) };
          adoptFreshThread(freshConv, body);
          setInput('');
          onBeacon('support_start', 'realtime');
          await poll();
          setSaveCodeFor(freshConv.id);
        } else {
          await unwrap(
            postMessage({ conversationId: sessionRef.current.id, token: sessionRef.current.token, body }),
          );
          setInput('');
          await poll(lastMessageIdRef.current || undefined);
        }
      } catch (err) {
        handleWireSendError(err);
      } finally {
        sendingRef.current = false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adoptFreshThread, handleWireSendError, input, onBeacon, poll, status],
  );

  /** The guru error mapping (web handleGuruError) — the insufficient shape
   *  keeps the wire's USD strings EXACT (interpolated verbatim, §4.1-F2);
   *  raw server details render verbatim on the generic path. */
  const handleGuruError = useCallback((err: unknown) => {
    const e = guruErrorOf(err);
    if (e.kind === 'account') setAgentError(t('concierge_err_account'));
    else if (e.kind === 'insufficient') {
      setAgentError(t('concierge_err_insufficient', { required: e.requiredUsd, balance: e.balanceUsd }));
    } else if (e.kind === 'capability') {
      // A 404 from any Guru endpoint = the backend predates BE-1 — degrade.
      setGuruSupported(false);
    } else if (e.kind === 'pending') setAgentError(t('concierge_err_pending'));
    else if (e.kind === 'closed') setAgentError(t('concierge_err_closed'));
    else setAgentError((err as Error)?.message || t('concierge_err_generic'));
  }, []);

  // Seeds a guided conversation down the active lane (the chip taps): the
  // question lands in the composer AND posts immediately — the web's
  // guided-install seeding semantics, chip-shaped. Hazel answers free on
  // the unsigned lane; the picked Guru (or the guard) owns the signed one.
  const seedConversation = (question: string) => {
    setInput(question);
    if (signedIn) {
      if (agentPicked) void askAgent(agentPicked, question);
      else void sendAgentUnpicked(question);
    } else {
      void sendFree(question);
    }
  };

  // The send dispatch: one composer, lane by sign-in + pick (the guarded
  // unpicked send is legal — the pick is the affordance, never the blocker).
  const sendDisabled =
    status === 'closed' || agentBusy || input.trim() === '' || (!!pendingGuru && signedIn);
  const onSend = () => {
    if (sendDisabled) return;
    if (!signedIn) {
      void sendFree();
      return;
    }
    if (agentPicked) void askAgent(agentPicked);
    else void sendAgentUnpicked();
  };

  // Failed-turn retry (owner ruling 2026-11-08): a re-POST replaces the
  // failed job — no new visitor message, no double charge (§4.1-D).
  const retryGuru = useCallback(
    async (author: 'sage' | 'elder' | 'hazel') => {
      const s = sessionRef.current;
      if (!s || agentBusy) return;
      setAgentBusy(true);
      setSendError('');
      try {
        await unwrap(guruTurn({ conversationId: s.id, token: s.token, guru: author, accountNumber }));
        onBeacon('support_guru_retry', author);
        await poll(lastMessageIdRef.current || undefined);
      } catch (err) {
        handleGuruError(err);
      } finally {
        setAgentBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accountNumber, agentBusy, handleGuruError, onBeacon, poll],
  );

  // ---- picker + choices ------------------------------------------------------

  const selectAgent = useCallback(
    (agent: Pick) => {
      if (agentBusy || pendingGuru) return;
      setAgentPicked(agent);
      setHintVisible(false); // the guard's job is done once a pick lands
    },
    [agentBusy, pendingGuru],
  );

  const onChoice = useCallback(
    (msg: ConciergeMessage, choice: ConciergeChoice) => {
      // Every choice-button tap fires the choice_click beacon (hazel-
      // funneling §4: per-label CTR — renders → clicks → arrivals →
      // attempts → payments; detail = the choice label).
      onBeacon('choice_click', choice.label);
      if (choice.kind === 'nav') {
        // Owner ruling 2026-12-30: non-Play installs route the pricing/
        // upgrade choices to the in-app Pricing screen; /scan → the app's
        // own Scan tab; Play-installed builds keep the website guidance
        // sheet (the plain-text direction stays in code).
        const target = navTargetOf(choice.route, { allowPricing: funnelEnabled });
        if (!target) return;
        if (target.kind === 'scan') openTab('scan');
        else if (target.kind === 'pricing') openPricing();
        else if (target.kind === 'guru') onOpenGuruTopUp();
        else setWebSheet(target.path);
        return;
      }
      // One-shot rows (web disables the row after the first tap).
      spentChoicesRef.current = new Set(spentChoicesRef.current).add(`${msg.id}:${choice.label}`);
      setPollTick(x => x + 1);
      // Checkout kind — the pending-order close (owner ruling 2027-01-01):
      // the in-chat PayPal finish-order button. The click ALWAYS re-runs
      // checkout for a FRESH order (the expiry rule — no stored approve
      // URL). Non-Play installs (funnelEnabled) run the in-app checkout;
      // Play builds keep the website guidance sheet (the v1 web-only
      // payments law — the Pricing screen is non-Play only).
      if (choice.kind === 'checkout') {
        if (typeof choice.plan !== 'string' || !choice.plan) return;
        if (!funnelEnabled) {
          setWebSheet('/pricing');
          return;
        }
        const plan = choice.plan;
        const label = planCatalog().find(p => apiPlanIdOf(p.id) === plan)?.label ?? choice.label;
        void (async () => {
          const outcome = await startPaypalCheckout(accountNumber, plan, label);
          if (!outcome.ok) {
            setSendError(
              outcome.kind === 'unavailable'
                ? t('pricing_err_unavailable')
                : outcome.kind === 'account'
                  ? t('pricing_err_account')
                  : outcome.kind === 'network'
                    ? t('pricing_err_network')
                    : t('pricing_err_start'),
            );
            return;
          }
          try {
            await AuditModule?.setPref?.(
              PREF_PENDING_ORDER,
              serializePendingOrder(outcome.checkout.pending),
            );
          } catch {}
          try {
            await Linking.openURL(outcome.checkout.approveUrl);
          } catch {}
        })();
        return;
      }
      if (choice.kind === 'guru') {
        if (choice.guru !== 'sage' && choice.guru !== 'elder') return;
        onBeacon('support_guru_choice', choice.guru);
        selectAgent(choice.guru); // the pick survives a later sign-in (web parity)
        return;
      }
      // Reply kind — the label sends as the visitor's next message down
      // the active lane (picked Guru → the agent flow; otherwise the lane
      // the sign-in state owns).
      if (signedIn) {
        if (agentPicked) void askAgent(agentPicked, choice.label);
        else void sendAgentUnpicked(choice.label);
      } else {
        void sendFree(choice.label);
      }
    },
    [accountNumber, agentPicked, askAgent, funnelEnabled, onBeacon, onOpenGuruTopUp, openPricing, openTab, selectAgent, sendAgentUnpicked, sendFree, signedIn],
  );

  // ---- email nudge + A1 verify (web saveEmail/confirmEmailCode) ------------

  const nudgeVisible = useMemo(
    () =>
      nudgeDue({
        hasSession: !!session,
        nudgeDone: !!session?.nudgeDone,
        verifyOpen,
        statusOpen: status === 'open',
        lastVisitorTs: lastVisitorTsRef.current,
        lastGuruTs: lastGuruTsRef.current,
        pendingGuru: !!pendingGuru,
        hasTeamMessage: hasTeamMessageRef.current,
        nowS: Date.now() / 1000,
      }),
    // pollTick drives the clock — every poll re-evaluates (the web's 10s
    // slow tick; the 4s poll cadence owns it here).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, verifyOpen, status, pendingGuru, pollTick],
  );
  useEffect(() => {
    if (nudgeVisible) setNudgeShownOnce(true);
  }, [nudgeVisible]);
  const nudgeCardOpen =
    (nudgeShownOnce || nudgeVisible) && !!session && !session.nudgeDone && !verifyOpen && status === 'open';

  const markNudgeDone = useCallback(() => {
    setNudgeShownOnce(false);
    const s = sessionRef.current;
    if (s) {
      const next = { ...s, nudgeDone: true };
      sessionRef.current = next;
      setSession(next);
      saveSessionPref(next);
    }
  }, [saveSessionPref]);

  const showVerifyCard = (email: string) => {
    pendingVerifyEmailRef.current = email;
    setVerifyEmailFor(email);
    setVerifyInput('');
    setVerifyError('');
    setVerifyOpen(true);
  };

  const saveEmail = async () => {
    const email = nudgeInput.trim();
    setNudgeError('');
    if (!emailValid(email)) {
      setNudgeError(t('concierge_email_invalid'));
      return;
    }
    const s = sessionRef.current;
    if (!s || savingEmail) return;
    setSavingEmail(true);
    try {
      // A1: the address attaches server-side and a one-time code is
      // emailed — NOT posted into the thread.
      const data = await unwrap(setEmail({ conversationId: s.id, token: s.token, email }));
      setNudgeInput('');
      onBeacon('support_email');
      if (data?.email_verified === true) {
        // Re-submitting an already-confirmed address — just confirm + retire.
        pendingVerifyEmailRef.current = null;
        setVerifyOpen(false);
        setLocalNote(t('concierge_email_confirmed', { email: String(data.email) }));
        markNudgeDone();
      } else {
        showVerifyCard(String(data.email));
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === '429') {
        // One mint per conversation per hour, server-side — a code is
        // already out there; the verify input can still confirm it.
        setNudgeError(t('concierge_nudge_rate'));
        if (pendingVerifyEmailRef.current) showVerifyCard(pendingVerifyEmailRef.current);
      } else {
        setNudgeError((err as Error)?.message || t('concierge_nudge_save_failed'));
      }
    } finally {
      setSavingEmail(false);
    }
  };

  const confirmEmailCode = async () => {
    const code = parseVerifyCode(verifyInput);
    const s = sessionRef.current;
    setVerifyError('');
    if (!code || !s || verifyBusy) return;
    setVerifyBusy(true);
    try {
      const data = await unwrap(verifyEmail({ conversationId: s.id, token: s.token, code }));
      pendingVerifyEmailRef.current = null;
      onBeacon('support_email_verified');
      setVerifyOpen(false);
      setLocalNote(t('concierge_email_confirmed', { email: String(data?.email ?? verifyEmailFor) }));
      markNudgeDone();
    } catch (err) {
      const e = err as { code?: string; message?: string };
      if (e?.code === '400') {
        // Uniform invalid_code server-side — one neutral message.
        setVerifyError(t('concierge_verify_invalid'));
      } else if (e?.code === '401' || e?.code === '404') {
        setVerifyError(t('concierge_verify_expired'));
      } else {
        setVerifyError(e?.message || t('concierge_verify_failed'));
      }
    } finally {
      setVerifyBusy(false);
    }
  };

  // ---- A0 resume (web resumeWithCode — BOTH code shapes, ruling 2026-12-09)

  const resumeWithCode = async () => {
    const raw = recoveryInput;
    const parsed = parseResumeCode(raw);
    const emailToken = parsed ? null : parseResumeToken(raw);
    setRecoveryError('');
    if (!parsed && !emailToken) {
      setRecoveryError(t('concierge_recovery_bad'));
      return;
    }
    if (sessionRef.current || resumeBusy) return;
    setResumeBusy(true);
    try {
      if (parsed) {
        // Probe the pair BEFORE storing anything — a failed resume leaves
        // the screen exactly as it was; 401 and 404 render identically.
        await unwrap(getMessages({ conversationId: parsed.id, token: parsed.token }));
        const conv: ConciergeSession = { id: parsed.id, token: parsed.token };
        sessionRef.current = conv;
        setSession(conv);
        saveSessionPref(conv);
        registryUpsert(
          parsed.id,
          parsed.token,
          resumedThreadTitle(threadsRef.current, parsed.id, t('concierge_thread_title_resumed')),
        );
      } else if (emailToken) {
        // The reply-email token exchanges server-side (a resume token is
        // not a session bearer); the exchange ROTATES the conversation's
        // bearer — the registry row refreshes with it, keeping its title.
        const data = await unwrap(exchangeResumeToken({ token: emailToken }));
        const conv: ConciergeSession = { id: String(data.conversation_id), token: String(data.token) };
        sessionRef.current = conv;
        setSession(conv);
        saveSessionPref(conv);
        registryUpsert(
          conv.id,
          conv.token,
          resumedThreadTitle(threadsRef.current, conv.id, t('concierge_thread_title_resumed')),
        );
      }
      setRecoveryOpen(false);
      setRecoveryInput('');
      onBeacon('support_resume');
      await poll(); // full history render
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === '401' || code === '404') {
        setRecoveryError(t('concierge_recovery_notfound'));
        onBeacon('support_resume_fail', 'not_found');
      } else {
        setRecoveryError(t('concierge_recovery_offline'));
      }
    } finally {
      setResumeBusy(false);
    }
  };

  const shareCode = () => {
    const s = sessionRef.current;
    if (!s) return;
    onBeacon('support_code_copy');
    try {
      void Share.share({ message: resumeCodeFrom(s.id, s.token) });
    } catch {
      // share unavailable — the selectable code text remains
    }
  };

  // ---- conversation switching (owner ruling 2026-12-22) ---------------------

  const resetThreadSurface = () => {
    lastMessageIdRef.current = 0;
    lastVisitorTsRef.current = 0;
    lastGuruTsRef.current = 0;
    hasTeamMessageRef.current = false;
    agentTabCreatedRef.current = false;
    setMessages([]);
    setLocalNote(null);
    setStatus('open');
    setPendingGuru(null);
    setSaveCodeFor(null);
    setNote(null);
    setSendError('');
    setAgentError('');
    setNudgeShownOnce(false);
    setVerifyOpen(false);
    setRecoveryOpen(false);
    setConsentBody(null);
    setInput('');
  };

  const startNewChat = () => {
    saveSessionPref(null);
    sessionRef.current = null;
    setSession(null);
    resetThreadSurface();
    // Keep the picked Guru (the sticky-choice fix, 2026-12-23): a new
    // conversation inherits the visitor's Guru.
  };

  const switchThread = (id: string) => {
    const meta = threadsRef.current.find(x => x.id === id);
    if (!meta || sessionRef.current?.id === id) return;
    const conv: ConciergeSession = { id: meta.id, token: meta.token };
    sessionRef.current = conv;
    setSession(conv);
    saveSessionPref(conv);
    resetThreadSurface();
    lastBalanceMsgIdRef.current = 0;
    setThreadsSheetOpen(false);
    onBeacon('support_thread_switch');
    // the session?.id effect re-polls the full history
  };

  // A support_reply push tap routes here (the screen's half of the push
  // lane): the live handler covers the mounted case; the drain covers a
  // tap that arrived before this screen mounted (cold start, another
  // tab) — consumed once, only after the registry has loaded. Unknown
  // conversations honestly stay put (the Concierge tab opens; the pushed
  // thread may live on another device).
  useEffect(() => {
    setSupportPushScreenHandler((conversationId: string) => {
      if (threadsRef.current.some(x => x.id === conversationId)) switchThread(conversationId);
    });
    if (threads.length > 0) {
      const pending = takePendingSupportClick();
      if (pending && threadsRef.current.some(x => x.id === pending)) switchThread(pending);
    }
    return () => {
      setSupportPushScreenHandler(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threads]);

  // ---- render ----------------------------------------------------------------

  const automated =
    agentMode !== null && session !== null && agentMode.id === session.id && agentMode.mode === 'automated';

  // The conversation text metrics (owner order 2027-01-01: a little
  // larger by default + adjustable from Account settings).
  const bodyTextStyle = conciergeTextMetrics(textSize);

  // Owner order 2027-01-01: Sage and The Elder grey out when the account
  // has NO GURU energy and NO active plan — tapping one opens the bottom
  // sheet (only when disabled). The pure rule lives in concierge.ts.
  const gurusLocked = gurusLockedOf({
    signedIn,
    guruSupported,
    guruBalance,
    balanceZero,
    hasActivePlan,
  });
  const pickLockedGuru = (p: Persona): boolean => {
    if (!gurusLocked || (p !== 'sage' && p !== 'elder')) return false;
    setGuruLockedSheet(true);
    return true;
  };

  const statusLine = (() => {
    const base = !signedIn
      ? t('concierge_status_anonymous')
      : balanceUsd !== null
        ? t('concierge_status_balance', { balance: balanceUsd })
        : t('concierge_status_signed_in');
    return status === 'closed' ? `${base}${t('concierge_status_closed_suffix')}` : base;
  })();

  const rows = useMemo(
    () =>
      buildRows(messages, {
        saveCodeFor: saveCodeFor && session?.id === saveCodeFor ? saveCodeFor : null,
        localNote,
        pending: pendingGuru,
      }),
    [messages, saveCodeFor, session?.id, localNote, pendingGuru],
  );

  const listRef = useRef<FlatList<ConciergeRow> | null>(null);
  const scrollToEnd = () => {
    requestAnimationFrame(() => {
      try {
        listRef.current?.scrollToEnd?.({ animated: false });
      } catch {
        // not laid out yet — the next render retries
      }
    });
  };

  const agoLabel = (ts: number) => {
    const a = threadAgo(ts, Math.floor(Date.now() / 1000));
    if (a.kind === 'now') return t('concierge_ago_now');
    if (a.kind === 'min') return t('concierge_ago_min', { n: a.n });
    if (a.kind === 'hour') return t('concierge_ago_hour', { n: a.n });
    return t('concierge_ago_day', { n: a.n });
  };

  const dimIf = (disabled: boolean) => (disabled ? { opacity: 0.5 } : null);

  const rowKey = (row: ConciergeRow, index: number): string => {
    if (row.kind === 'msg') return `m${row.msg.id}`;
    if (row.kind === 'transparency') return 'transparency';
    if (row.kind === 'savecode') return 'savecode';
    if (row.kind === 'localnote') return 'localnote';
    return `p${index}`;
  };

  // The GURU-locked persona bottom sheet (owner order 2027-01-01): a
  // message + a CTA (the Plans screen) — rendered in BOTH lanes.
  const guruLockedSheetEl = guruLockedSheet ? (
    <ConfirmSheet
      title={t('concierge_guru_locked_title')}
      message={t('concierge_guru_locked_msg')}
      confirmLabel={t('concierge_guru_locked_cta')}
      onCancel={() => setGuruLockedSheet(false)}
      onConfirm={() => {
        setGuruLockedSheet(false);
        openPricing();
      }}
    />
  ) : null;

  // The Local AI Harness lane (owner order 2026-12-31): the on-device
  // model chat (Qwen) — a full chat surface inside the Concierge tab;
  // the persona row renders in both lanes so switching is one tap.
  if (localMode) {
    return (
      <>
        <LocalHarnessChat
          onOpenHarness={onOpenHarness}
          onPickPersona={(p: Persona) => {
            if (p === 'qwen') return;
            if (pickLockedGuru(p)) return;
            setLane(false);
            selectAgent(p);
            onBeacon('concierge_persona_switch', p);
          }}
          signedIn={signedIn}
          guruSupported={guruSupported}
          automated={automated}
          rootzPro={rootzPro}
          onBeacon={onBeacon}
          gurusLocked={gurusLocked}
          textStyle={bodyTextStyle}
        />
        {guruLockedSheetEl}
      </>
    );
  }

  return (
    <View className="flex-1 pb-3">
      {/* the chat header: the surface name + the status line (web
          syncHeadStatus); the registry pill on the right. */}
      <View className="flex-row items-center justify-between px-1">
        <View className="flex-1">
          <Text className="font-display text-titleLarge uppercase text-pInk">{t('tab_concierge')}</Text>
        </View>
        {threads.length > 0 || session ? (
          <TouchableOpacity
            className="mx-1 h-8 flex-row items-center justify-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-2.5"
            onPress={() => setThreadsSheetOpen(true)}
            accessibilityLabel={t('concierge_a11y_threads')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {t('concierge_threads')}
              {threads.length > 0 ? ` (${threads.length})` : ''}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* the thread — the greeting centers vertically while it is the only
          child (web showGreeting); removed on first message. */}
      {!session && rows.length === 0 ? (
        <View className="flex-1 items-center justify-center px-4">
          <Text className="text-center text-bodyMedium text-pBody">{t('concierge_greeting')}</Text>
          <TouchableOpacity
            className="mt-4 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-4 py-2"
            onPress={() => setRecoveryOpen(true)}
            accessibilityLabel={t('concierge_resume')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_resume')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          className="mt-2 flex-1"
          contentContainerStyle={{ paddingHorizontal: 4, paddingTop: 8, paddingBottom: 8 }}
          data={rows}
          keyExtractor={rowKey}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={scrollToEnd}
          renderItem={({ item }) => (
            <MessageRow
              row={item}
              spentFor={spentChoicesRef.current}
              onChoice={onChoice}
              onRetry={author => void retryGuru(author)}
              avatarFailed={avatarFailed}
              onAvatarFail={author => setAvatarFailed(prev => ({ ...prev, [author]: true }))}
              m3={m3}
              tickTs={tickTs}
              bodyStyle={bodyTextStyle}
            />
          )}
        />
      )}

      {/* ---- the composer stack (web: cards + picker + chips + input) ---- */}

      {/* A0 recovery card (greeting-state entry) */}
      {recoveryOpen ? (
        <View className="mb-2 border border-consoleLine bg-surfaceContainerLow p-4">
          <Text className="text-bodyMedium text-consoleBody">{t('concierge_recovery_text')}</Text>
          <TextInput
            className="mt-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodySmall text-consoleInk"
            placeholder={t('concierge_recovery_ph')}
            placeholderTextColor={m3.onSurfaceVariant}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={200}
            value={recoveryInput}
            onChangeText={setRecoveryInput}
            accessibilityLabel={t('concierge_a11y_recovery_input')}
          />
          {recoveryError ? (
            <Text className="mt-1 text-bodySmall" style={{ color: m3.error }}>
              {recoveryError}
            </Text>
          ) : null}
          <View className="mt-2 flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
              onPress={() => {
                setRecoveryOpen(false);
                setRecoveryError('');
              }}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_recovery_cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
              style={dimIf(resumeBusy || !recoveryInputValid(recoveryInput))}
              disabled={resumeBusy || !recoveryInputValid(recoveryInput)}
              onPress={() => {
                void resumeWithCode();
              }}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                {t('concierge_recovery_resume')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* the one-time email nudge (web nudgeCard) */}
      {nudgeCardOpen ? (
        <View className="mb-2 border border-consoleLine bg-surfaceContainerLow p-4">
          <Text className="text-bodyMedium text-consoleBody">{t('concierge_nudge_text')}</Text>
          <TextInput
            className="mt-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 text-bodyMedium text-consoleInk"
            placeholder={t('concierge_nudge_ph')}
            placeholderTextColor={m3.onSurfaceVariant}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={254}
            value={nudgeInput}
            onChangeText={setNudgeInput}
            accessibilityLabel={t('concierge_a11y_nudge_input')}
          />
          {nudgeError ? (
            <Text className="mt-1 text-bodySmall" style={{ color: m3.error }}>
              {nudgeError}
            </Text>
          ) : null}
          <View className="mt-2 flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
              onPress={markNudgeDone}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_nudge_skip')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
              style={dimIf(savingEmail)}
              disabled={savingEmail}
              onPress={() => {
                void saveEmail();
              }}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                {t('concierge_nudge_save')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* the A1 verify card */}
      {verifyOpen ? (
        <View className="mb-2 border border-consoleLine bg-surfaceContainerLow p-4">
          <Text className="text-bodyMedium text-consoleBody">
            {t('concierge_verify_text', { email: verifyEmailFor })}
          </Text>
          <TextInput
            className="mt-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodySmall text-consoleInk"
            placeholder={t('concierge_verify_ph')}
            placeholderTextColor={m3.onSurfaceVariant}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={100}
            value={verifyInput}
            onChangeText={setVerifyInput}
            accessibilityLabel={t('concierge_a11y_verify_input')}
          />
          {verifyError ? (
            <Text className="mt-1 text-bodySmall" style={{ color: m3.error }}>
              {verifyError}
            </Text>
          ) : null}
          <View className="mt-2 flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
              onPress={() => {
                setVerifyOpen(false);
                markNudgeDone();
              }}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_nudge_skip')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
              style={dimIf(verifyBusy || parseVerifyCode(verifyInput) === null)}
              disabled={verifyBusy || parseVerifyCode(verifyInput) === null}
              onPress={() => {
                void confirmEmailCode();
              }}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                {t('concierge_verify_confirm')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* THE PERSONA PICKER (owner order 2026-12-31: "under Concierge,
          'Local AI Harness' should be a Persona like the others — in our
          case, we are using 'Qwen' — and it should be easy to switch
          between Personas"): the Resident Gurus (signed-in cloud lane,
          AUTOMATED collapses The Elder — r.85) + the Local AI Harness
          persona Qwen (everyone — on-device, free, no account). */}
      <PersonaPicker
        active={agentPicked}
        onPick={p => {
          if (p === 'qwen') {
            onBeacon('concierge_local_harness', 'open');
            setLane(true);
            return;
          }
          if (pickLockedGuru(p)) return;
          selectAgent(p);
        }}
        signedIn={signedIn}
        guruSupported={guruSupported}
        automated={automated}
        gurusLocked={gurusLocked}
        disabled={agentBusy || !!pendingGuru}
      />
      {/* The zero-balance + automated-plan notes moved into the OPTIONS
          sheet (owner order 2027-01-01: "same thing with 'Your plan covers
          agent turns...' — that needs to be MOVED into the bottom sheet, as
          it's not necessary to persist that message FOREVER"). */}
      {signedIn && !guruSupported ? (
        <View className="mb-2 border border-consoleLine bg-surfaceContainerLow p-4">
          <Text className="text-bodyMedium text-consoleBody">{t('concierge_unavailable')}</Text>
        </View>
      ) : null}
      {!signedIn ? (
        <View className="mb-2 border border-consoleLine bg-surfaceContainerLow p-4">
          <Text className="text-bodyMedium text-consoleBody">{t('concierge_signin_note')}</Text>
          <TouchableOpacity
            className="mt-3 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
            onPress={() => openTab('account')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {t('concierge_signin_btn')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* the picker guard (the 2026-12-26 dead-air fix): typing with no pick
          surfaces the hint — the send posts the question regardless. */}
      {signedIn && hintVisible && !agentPicked ? (
        <Text className="mb-2 text-bodySmall text-pDim">{t('concierge_pick_hint')}</Text>
      ) : null}

      {/* The quick-action chips (the scan offer = owner order 2026-12-24;
          the 2026-12-28 review round re-shapes the row): THREE chips on a
          HORIZONTAL SCROLLER — natural widths, comfortable padding, never
          squeezed (owner: "do not try to squeeze them too closely").
          The scan offer jumps to the app's OWN Scan tab (the confirmed
          in-app mapping); the root + AI-harness chips seed a guided
          conversation down the active lane. Visible from TAB OPEN,
          greeting-independent. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mb-2"
        // ScrollView's RN base style carries flexGrow:1 (both
        // orientations — ScrollView.js baseHorizontal/baseVertical), so
        // inside this flex column the scroller claimed ~1/3 of the screen
        // (measured on redfin: the box spanned y1272-1899 = 627px while
        // the chips are 72px tall — the pill-balloon defect, owner report
        // 2026-12-28). Zero the growth: the row wraps its content and
        // the free space returns to the thread/greeting.
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}
      >
        <TouchableOpacity
          className="items-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-4 py-1.5"
          onPress={() => {
            onBeacon('hazel_scan_offer_click', 'app_scan');
            openTab('scan');
          }}
          accessibilityLabel={t('concierge_scan_chip')}
        >
          <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_scan_chip')}</Text>
        </TouchableOpacity>
        {funnelEnabled ? (
          <TouchableOpacity
            className="items-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4 py-1.5"
            onPress={() => {
              onBeacon('concierge_upgrade_offer_click', 'app_pricing');
              openPricing();
            }}
            accessibilityLabel={t('concierge_upgrade_chip')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_upgrade_chip')}</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          className="items-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-4 py-1.5"
          onPress={() => {
            onBeacon('concierge_root_guide', 'chat');
            seedConversation(t('concierge_root_question'));
          }}
          accessibilityLabel={t('concierge_root_chip')}
        >
          <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_root_chip')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="items-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-4 py-1.5"
          onPress={() => {
            onBeacon('concierge_harness_guide', 'chat');
            seedConversation(t('concierge_harness_question'));
          }}
          accessibilityLabel={t('concierge_harness_chip')}
        >
          <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_harness_chip')}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* the composer (one input, lane by sign-in + pick; the send button
          IS the confirmation when a Guru is picked — "Ask Sage") */}
      <View className="flex-row gap-2">
        <TextInput
          className="flex-1 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 text-bodyMedium text-consoleInk"
          placeholder={signedIn ? t('concierge_input_ph') : t('concierge_input_ph_free')}
          placeholderTextColor={m3.onSurfaceVariant}
          multiline
          maxLength={MAX_BODY_CHARS}
          value={input}
          onChangeText={v => {
            setInput(v);
            // the guard's typing arm — never a keystroke scroll-jack
            if (signedIn && !agentPicked && v.trim() !== '') setHintVisible(true);
          }}
          accessibilityLabel={t('concierge_a11y_input')}
        />
        <TouchableOpacity
          className="items-center justify-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-3"
          onPress={() => setOptionsOpen(true)}
          accessibilityLabel={t('concierge_options')}
        >
          <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_options')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="items-center justify-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4"
          style={dimIf(sendDisabled)}
          disabled={sendDisabled}
          onPress={onSend}
          accessibilityLabel={agentPicked ? askLabelFor(agentPicked) : t('concierge_a11y_send')}
        >
          {agentPicked ? (
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {askLabelFor(agentPicked)}
            </Text>
          ) : (
            <SendIcon color={m3.onPrimary} size={20} />
          )}
        </TouchableOpacity>
      </View>

      {/* the notes (web closedNote/rateNote/downNote/staleNote + sendError) */}
      {status === 'closed' ? (
        <Text className="mt-2 text-bodySmall text-pDim">{t('concierge_closed_note')}</Text>
      ) : null}
      {status === 'closed' || note === 'stale' ? (
        <TouchableOpacity
          className="mt-1 self-start"
          onPress={startNewChat}
          accessibilityLabel={t('concierge_new_chat')}
        >
          <Text className="text-bodySmall font-medium text-pAccent">{t('concierge_new_chat')}</Text>
        </TouchableOpacity>
      ) : null}
      {note === 'rate' ? (
        <Text className="mt-2 text-bodySmall text-pDim">{t('concierge_rate_note')}</Text>
      ) : null}
      {note === 'down' ? (
        <Text className="mt-2 text-bodySmall text-pDim">{t('concierge_down_note')}</Text>
      ) : null}
      {sendError ? (
        <Text className="mt-2 text-bodySmall text-pDanger">
          {sendError}
        </Text>
      ) : null}
      {agentError ? (
        <Text className="mt-2 text-bodySmall text-pDanger">
          {agentError}
        </Text>
      ) : null}
      {/* ---- sheets ---- */}

      {/* the long-payload consent sheet (§3 step 5) */}
      {consentBody !== null ? (
        <Modal visible transparent animationType="slide" onRequestClose={() => setConsentBody(null)}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableOpacity
              className="flex-1"
              onPress={() => setConsentBody(null)}
              accessibilityLabel={t('confirm_a11y_dismiss')}
            />
            <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
              <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
              <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('concierge_consent_send')}</Text>
              <Text className="mt-2 text-bodyMedium text-consoleBody">
                {t('concierge_consent_text', { chars: consentBody.length })}
              </Text>
              <Text className="mt-2 text-bodySmall text-consoleDim" selectable>
                {consentBody.length > 1200 ? `${consentBody.slice(0, 1200)}…` : consentBody}
              </Text>
              <View className="mt-4 flex-row gap-3">
                <TouchableOpacity
                  className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                  onPress={() => setConsentBody(null)}
                >
                  <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('confirm_cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
                  onPress={() => {
                    void sendFree(consentBody, true);
                  }}
                >
                  <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                    {t('concierge_consent_send')}
                  </Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </View>
        </Modal>
      ) : null}

      {/* THE OPTIONS SHEET (owner order 2027-01-01: the A0 "Reopen this
          chat anywhere [copy code]" row + the non-essential information
          and verbiage live here — the status line, the automated-plan
          note, the zero-balance note, the top-up line — instead of
          persisting on the chat screen). */}
      {optionsOpen ? (
        <Modal visible transparent animationType="slide" onRequestClose={() => setOptionsOpen(false)}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableOpacity
              className="flex-1"
              onPress={() => setOptionsOpen(false)}
              accessibilityLabel={t('confirm_a11y_dismiss')}
            />
            <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
              <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
              <Text className="mb-3 font-display text-titleLarge uppercase text-consoleInk">{t('concierge_options')}</Text>
              <Text className="mb-3 text-bodySmall text-consoleDim">{statusLine}</Text>
              {session ? (
                <View className="mb-3">
                  <Text className="text-bodySmall text-consoleDim">{t('concierge_code_row')}</Text>
                  <Text className="mt-1 font-mono text-bodySmall text-consoleInk" selectable>
                    {resumeCodeFrom(session.id, session.token)}
                  </Text>
                  <TouchableOpacity
                    className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                    onPress={shareCode}
                    accessibilityLabel={t('concierge_a11y_share_code')}
                  >
                    <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_copy_code')}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {signedIn && guruSupported && balanceZero && !automated ? (
                <Text className="mb-2 text-bodySmall text-consoleDim">{t('concierge_zero_note')}</Text>
              ) : null}
              {signedIn && guruSupported && automated ? (
                <Text className="mb-2 text-bodySmall text-consoleDim">{t('concierge_automated_note')}</Text>
              ) : null}
              {signedIn ? (
                <TouchableOpacity
                  className="mb-2 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
                  onPress={() => {
                    setOptionsOpen(false);
                    onOpenGuruTopUp();
                  }}
                  accessibilityLabel={t('concierge_topup_btn')}
                >
                  <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_topup_btn')}</Text>
                </TouchableOpacity>
              ) : null}
              {batteryExempt === false ? (
                <View className="mb-2">
                  <Text className="mb-2 text-bodySmall text-consoleDim">{t('concierge_battery_note')}</Text>
                  <TouchableOpacity
                    className="items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                    onPress={requestBatteryExemption}
                    accessibilityLabel={t('concierge_battery_btn')}
                  >
                    <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_battery_btn')}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              <TouchableOpacity
                className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                onPress={() => setOptionsOpen(false)}
                accessibilityLabel={t('concierge_web_close')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_web_close')}</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </View>
        </Modal>
      ) : null}

      {/* the website guidance sheet (owner order: rich-media guidance to
          visit the website, NO direct links — the URL is selectable text
          only; payments are web-only in v1) */}
      {webSheet !== null ? (
        <Modal visible transparent animationType="slide" onRequestClose={() => setWebSheet(null)}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableOpacity
              className="flex-1"
              onPress={() => setWebSheet(null)}
              accessibilityLabel={t('concierge_a11y_web_close')}
            />
            <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
              <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
              <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('concierge_web_title')}</Text>
              <Text className="mt-2 text-bodyMedium text-consoleBody">{t('concierge_web_body')}</Text>
              <Text className="mt-3 font-mono text-bodyMedium text-cyberCyan" selectable>
                {`${SITE_BASE}${webSheet}`}
              </Text>
              <TouchableOpacity
                className="mt-5 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                onPress={() => setWebSheet(null)}
                accessibilityLabel={t('concierge_web_close')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_web_close')}</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </View>
        </Modal>
      ) : null}

      {/* the conversation switcher (owner ruling 2026-12-22) */}
      {threadsSheetOpen ? (
        <Modal visible transparent animationType="slide" onRequestClose={() => setThreadsSheetOpen(false)}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableOpacity
              className="flex-1"
              onPress={() => setThreadsSheetOpen(false)}
              accessibilityLabel={t('confirm_a11y_dismiss')}
            />
            <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
              <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
              <Text className="mb-3 font-display text-titleLarge uppercase text-consoleInk">{t('concierge_threads')}</Text>
              <TouchableOpacity
                className="mb-2 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                onPress={startNewChat}
                accessibilityLabel={t('concierge_thread_new')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                  {`＋ ${t('concierge_thread_new')}`}
                </Text>
              </TouchableOpacity>
              <View className="max-h-72">
                {threads.map(meta => (
                  <TouchableOpacity
                    key={meta.id}
                    className="mb-2 flex-row items-center justify-between rounded-m3xs border px-4 py-3"
                    style={{
                      borderColor: session?.id === meta.id ? m3.warn : m3.outlineVariant,
                      backgroundColor: session?.id === meta.id ? m3.surfaceContainerHigh : m3.surfaceContainerLow,
                    }}
                    onPress={() => switchThread(meta.id)}
                    accessibilityLabel={meta.title}
                  >
                    <Text className="flex-1 pr-2 text-bodyMedium font-medium text-consoleInk" numberOfLines={1}>
                      {meta.title}
                    </Text>
                    <Text className="text-labelSmall text-consoleDim">{agoLabel(meta.lastTs)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </SafeAreaView>
          </View>
        </Modal>
      ) : null}
      {/* The GURU-locked persona bottom sheet (owner order 2027-01-01). */}
      {guruLockedSheetEl}
    </View>
  );
}
