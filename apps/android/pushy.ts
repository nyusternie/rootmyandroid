/**
 * apps/android/pushy.ts — the Pushy.me native bridge for the Concierge
 * push lane (owner order 2026-12-30; the wire + bookkeeping live in the
 * PURE sibling support-push.ts — this file owns every native touch).
 *
 * WIRING LAW (verified against the installed module's own sources,
 * pushy-react-native@1.0.63 — lib/Pushy.js + PushyModule.java):
 *   • Pushy.setNotificationListener MUST be registered at JS ENTRY scope
 *     (index.js → wirePushy()): on Android it wraps the handler into
 *     AppRegistry.registerHeadlessTask('PushyPushReceiver'), so pushes
 *     still deliver while the app is KILLED — the native
 *     PushyNotificationService is a HeadlessJsTaskService that spins the
 *     JS context, evaluates the entry file, and runs the headless task.
 *     Registering inside a component would miss every killed-app push.
 *   • NEVER Pushy.listen() from entry scope: PushyModule.listen() blocks
 *     the JS thread up to 10s waiting for an Activity and then NPEs on
 *     getCurrentActivity().getIntent() when none exists — exactly the
 *     HEADLESS state. listen() is only ever called from mounted-app
 *     contexts (resumePushyAtLaunch / ensurePushyToken), where the
 *     activity exists and the cold-start-from-notification click routes
 *     through it.
 *   • Pushy.notify(title, message, data) posts the system notification
 *     (vibration + default sound + autoCancel; id = message hash). The
 *     notification icon is configured ONCE to our own 'ic_launcher'
 *     mipmap (the Modern Robot bust) — the module's fallback is
 *     android.R.drawable.ic_dialog_info, a generic Android glyph.
 *   • Pushy.register() verifies the notification permission on Android
 *     13+ and THROWS while ungranted (the SDK's permission verification,
 *     default ON) — ensurePushyToken requests POST_NOTIFICATIONS first
 *     (the OS dialog, the QR-scanner consent precedent) and memoizes
 *     SUCCESS only, so a denial retries on the next Concierge mount.
 *
 * JEST: 'pushy-react-native' maps to jest-pushy-stub.js (default:
 * undefined — the lottie stub pattern), so every export below no-ops
 * under test; the platform gate covers non-Android runtimes.
 *
 * @format
 */

import { AppState, PermissionsAndroid, Platform } from 'react-native';
import Pushy from 'pushy-react-native';
import { t, type I18nKey } from './i18n';
import { SupportPushPayload, parseSupportPush, pushPayloadObject } from './support-push';

/** Plan id → the localized plan-label key (the pending-order push body
 *  names the plan from the live catalog — glossary names stay verbatim). */
const PENDING_PLAN_LABEL_KEYS: Record<string, I18nKey> = {
  rootz_lite: 'plan_rootz_lite_label',
  rootz_pro: 'plan_rootz_pro_label',
  guardian_lite: 'plan_guardian_lite_label',
  guardian_pro: 'plan_guardian_pro_label',
};

/** The typed surface this file uses (the real module carries all of
 *  these; optional here so the undefined-stub path type-checks). */
interface PushyLike {
  listen?: () => void;
  isRegistered?: () => Promise<boolean>;
  register?: () => Promise<string>;
  setNotificationListener?: (cb: (data: string | object) => Promise<void> | void) => void;
  setNotificationClickListener?: (cb: (data: string | object) => void) => void;
  notify?: (title: string, message: string, data: string | object) => void;
  setNotificationIcon?: (iconResourceName: string) => void;
}

const pushy: PushyLike | undefined = Pushy as PushyLike | undefined;
const isAndroid = Platform.OS === 'android';

let wired = false;
let pushyTokenPromise: Promise<string | null> | null = null; // memoized SUCCESS only
let conciergeVisible = false; // the ConciergeScreen owns this (mount/unmount)
let navHandler: ((payload: SupportPushPayload) => void) | null = null; // App: the tab switch
let screenHandler: ((conversationId: string) => void) | null = null; // the screen: the thread switch
let pendingOrderNavHandler: (() => void) | null = null; // App: the Plans screen (pending_order tap)
let pendingClickConversationId: string | null = null; // a tap that arrived before the screen mounted

/** Android 13+ runtime notification permission (the OS dialog — the
 *  holder decides; on older platforms there is nothing to ask). */
async function ensureNotificationPermission(): Promise<boolean> {
  if ((Platform.Version as number) < 33) return true;
  try {
    const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    return res === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

/** Pushy.listen() from a mounted-app context only (the NPE law in the
 *  header) — starts/restarts the push socket service and routes a
 *  cold-start notification tap through the click listener. */
function listenFromAppContext(): void {
  try {
    pushy?.listen?.();
  } catch {
    // listen is best-effort — pushes still arrive next launch
  }
}

/** The Pushy device token — requested lazily (only the Concierge lane
 *  calls this: users who never open the Concierge never gain a Pushy
 *  device registration — the privacy posture). On first success also
 *  starts the push listener service so closed-app pushes flow from the
 *  user's first Concierge conversation onward. Never memoizes failures. */
export async function ensurePushyToken(): Promise<string | null> {
  if (!isAndroid || !pushy || typeof pushy.register !== 'function') return null;
  if (pushyTokenPromise) return pushyTokenPromise;
  const attempt = (async () => {
    try {
      const granted = await ensureNotificationPermission();
      if (!granted) return null;
      const token = await pushy.register!();
      if (typeof token === 'string' && token.length > 0) {
        listenFromAppContext();
        return token;
      }
      return null;
    } catch {
      // SDK permission verification, Pushy outage, no network — the next
      // Concierge mount retries.
      return null;
    }
  })();
  pushyTokenPromise = attempt;
  const token = await attempt;
  if (!token) pushyTokenPromise = null; // never cache a failure
  return token;
}

/** App boot (App.tsx mount): a device that already holds a Pushy
 *  registration gets the listener service restarted + the cold-start
 *  notification click routed (PushyModule.listen reads the activity's
 *  launch intent — safe here, the App is mounted inside the activity). */
export async function resumePushyAtLaunch(): Promise<void> {
  if (!isAndroid || !pushy || typeof pushy.isRegistered !== 'function') return;
  try {
    if (await pushy.isRegistered()) listenFromAppContext();
  } catch {
    // Pushy unavailable — the Concierge lane self-heals on next mount
  }
}

/** ENTRY-SCOPE wiring (index.js): registers the notification listener
 *  (the Android headless task — killed-app delivery) + the tap listener.
 *  Idempotent; no-ops on jest/non-Android. */
export function wirePushy(): void {
  if (wired || !isAndroid || !pushy) return;
  wired = true;
  try {
    // The notification small icon: our own bust mipmap — Pushy's fallback
    // is android.R.drawable.ic_dialog_info (a generic Android glyph).
    pushy.setNotificationIcon?.('ic_launcher');
  } catch {
    // icon config is cosmetic — never block the lane
  }
  pushy.setNotificationListener?.(async (data: string | object) => {
    const p = parseSupportPush(data);
    if (!p) return;
    // While the visitor is reading the thread in the open app, the 4s
    // poll already owns the surface — a drawer notification for a
    // message on screen is noise. Every other state (app closed,
    // backgrounded, another tab) posts.
    if (p.isSupportReply && AppState.currentState === 'active' && conciergeVisible) return;
    // A support_reply renders the localized copy; a pending_order renders
    // the localized pending copy with the plan name from the catalog
    // (falling back to the wire's own title/message); anything else (a
    // future api type) renders the wire's own title/message verbatim.
    let title: string;
    let message: string;
    if (p.isSupportReply) {
      title = t('concierge_push_title');
      message = t('concierge_push_body');
    } else if (p.isPendingOrder) {
      title = t('pending_push_title');
      const planKey = p.planId ? PENDING_PLAN_LABEL_KEYS[p.planId] : undefined;
      message = planKey
        ? t('pending_push_body', { plan: t(planKey) })
        : p.message || p.title;
    } else {
      title = p.title || 'Root My Android';
      message = p.message || p.title;
    }
    if (!title || !message) return;
    try {
      // The ORIGINAL wire object rides the notification payload, so the
      // tap re-parses conversation_id / plan_id through parseSupportPush.
      pushy?.notify?.(title, message, pushPayloadObject(data) ?? {});
    } catch {
      // headless posting is best-effort — the next app open still shows
      // the reply through the open-only poll
    }
  });
  pushy.setNotificationClickListener?.((data: string | object) => {
    const p = parseSupportPush(data);
    if (!p) return;
    if (p.isPendingOrder) {
      try {
        pendingOrderNavHandler?.();
      } catch {
        // never let a navigation callback break the tap
      }
      return;
    }
    if (!p.isSupportReply) return;
    if (p.conversationId) pendingClickConversationId = p.conversationId;
    try {
      navHandler?.(p);
    } catch {
      // never let a navigation callback break the tap
    }
    try {
      if (p.conversationId) screenHandler?.(p.conversationId);
    } catch {
      // same
    }
  });
}

// ---- the app-side hooks ----------------------------------------------------

/** App.tsx: the tap handler (opens the Concierge tab). */
export function setSupportPushNavHandler(cb: ((payload: SupportPushPayload) => void) | null): void {
  navHandler = cb;
}

/** App.tsx: the pending_order tap handler (opens the Plans screen). */
export function setPendingOrderNavHandler(cb: (() => void) | null): void {
  pendingOrderNavHandler = cb;
}

/** ConciergeScreen: the tap handler (switches to the pushed thread when
 *  this device holds it). Re-registered per render — cheap. */
export function setSupportPushScreenHandler(cb: ((conversationId: string) => void) | null): void {
  screenHandler = cb;
}

/** A support_reply tap that arrived before the ConciergeScreen mounted
 *  (cold start, another tab) — the screen drains this once on its
 *  registry effect; null thereafter. */
export function takePendingSupportClick(): string | null {
  const id = pendingClickConversationId;
  pendingClickConversationId = null;
  return id;
}

/** The ConciergeScreen reports its mount state — the visibility gate for
 *  in-app notification suppression (see the listener above). */
export function setConciergeVisible(visible: boolean): void {
  conciergeVisible = visible;
}
