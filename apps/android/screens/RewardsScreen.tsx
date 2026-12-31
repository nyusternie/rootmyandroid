/**
 * apps/android/screens/RewardsScreen.tsx — the Rewards screen (owner
 * orders 2026-12-31, web+app handoff
 * docs/HANDOFF-2026-12-31-webapp-badges-rewards-surfaces.md): the
 * 14-badge grid with star pips, the objective ladder from the catalog,
 * greyed cards until unlocked, the unlock animation + the "+1 GURU"
 * toast, and the Follow badge's gate states (lock note + share-referral
 * action + the handle-paste verification).
 *
 * Data: POST /v1/badges { account_number } (api handoff
 * docs/HANDOFF-2026-12-31-api-badges-d1.md §5) — the catalog owns
 * names/ladders/max_stars, the progress is server-derived. Non-conforming
 * or failed reads render the honest pending/failed lines, never mock
 * progress. The Follow verification posts to
 * /v1/badges/follow/verify { account_number, handle } — server-side and
 * feature-flagged (503 = the honest "coming soon" note).
 *
 * Badge art: the HYBRID badge PNGs load REMOTELY from
 * media.rootmyandroid.com (badges.ts badgeArtUrl, one fixed 96px slot);
 * any load error swaps once to the locally bundled badge-missing.png
 * (media handoff HANDOFF-2026-12-31-BADGE-ART-HYBRID-REMOTE.md). The
 * grid cards carry ONLY the stars (centered ABOVE the art) + the art —
 * every detail lives in the badge's bottom sheet (owner order
 * 2026-12-31: tap a badge → the M3 bottom sheet with the full UI/UX —
 * name, stars, unlocked note, the objective ladder, and any
 * badge-specific requirements; the Follow badge's verification form is
 * its extra block). Beacons ride the consent-gated telemetry (onBeacon):
 * badge_view on open, follow_verify_attempt on Verify, follow_verify_pass
 * on success.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Image,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  API_BASE,
  AuditModule,
  GhostButton,
  Panel,
  Row,
  useM3,
} from '../shared';
import {
  badgeArtUrl,
  mergeBadges,
  mergeCelebrated,
  newlyUnlocked,
  parseBadges,
  parseCelebrated,
  type BadgeView,
} from '../badges';
import {
  formatGuruBalance,
  parseReferralFields,
  parseReferralHistory,
  type ReferralHistoryRow,
} from '../apps';
import { t } from '../i18n';
import patternDark from '../assets/pattern-dark.png';
import patternLight from '../assets/pattern-light.png';
import badgeMissing from '../assets/badge-missing.png';

/** The persisted celebration list (badge ids whose "+1 GURU" moment
 *  already fired on this device — AuditModule prefs, UI state only). */
export const PREF_BADGES_CELEBRATED = 'badges_celebrated';

const TOAST_MS = 2500;

/** The r.79 milestone slate's localized labels (the web /rewards map's
 *  twin); unknown keys render VERBATIM — honest, never guessed. */
function milestoneLabel(key: string): string {
  switch (key) {
    case 'scan':
      return t('rewards_m_scan');
    case 'monthly':
      return t('rewards_m_monthly');
    case 'guardian_pro':
      return t('rewards_m_guardian_pro');
    case 'rootz_pro':
      return t('rewards_m_rootz_pro');
    case 'rootz_lite':
      return t('rewards_m_rootz_lite');
    default:
      return key;
  }
}

const styles = StyleSheet.create({
  /** The greyed art state (the programmatic twin of the web's grayscale
   *  filter — media handoff §4: one asset, the grey is UI). RN 0.88
   *  supports the filter style on Image (ImageStyle extends ViewStyle). */
  lockedArt: { filter: 'grayscale(1) opacity(0.45)' },
  /** The fixed 96×96 badge art slot (media handoff §4: the owner
   *  rejected the old 49 dp slot; the hybrid PNG is self-contained). */
  badgeArt: { width: 96, height: 96 },
  dim: { opacity: 0.5 },
  fullscreen: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  scroll: { paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 24 },
});

/** One badge card: ONLY the stars (centered ABOVE the art) + the art
 *  (the fixed 96px HYBRID badge PNG, missing-badge fallback on any load
 *  error). Every detail lives in the badge's bottom sheet — tapping the
 *  card opens it (owner order 2026-12-31: remove ALL details from the
 *  grid cards, keep the stars above the image, and the full UI/UX per
 *  badge lives in the sheet). */
function BadgeCard({
  badge,
  unlocked,
  stars,
  pop,
  pulse,
  onPress,
}: {
  badge: BadgeView;
  unlocked: boolean;
  stars: number;
  pop: boolean;
  pulse: Animated.Value;
  onPress: () => void;
}) {
  const [artFailed, setArtFailed] = useState(false);
  useEffect(() => {
    setArtFailed(false);
  }, [badge.id]);
  return (
    <Animated.View
      className={`mb-3 w-[48%] border p-3 ${unlocked ? 'border-cyberYellow bg-surfaceContainerLow' : 'border-consoleLine bg-surfaceContainerLow'}`}
      style={pop ? { transform: [{ scale: pulse }] } : null}
    >
      <TouchableOpacity
        className="items-center"
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={badge.name}
      >
        <View className="mb-2 flex-row justify-center">
          {Array.from({ length: badge.maxStars }, (_, i) => (
            <Text
              key={i}
              className={`font-mono text-[14px] ${i < stars ? 'text-cyberYellow' : 'text-consoleFaint'}`}
              accessibilityLabel={t('badges_stars_label', { n: stars, max: badge.maxStars })}
            >
              {i < stars ? '★' : '☆'}
            </Text>
          ))}
        </View>
        <Image
          source={artFailed ? badgeMissing : { uri: badgeArtUrl(badge.id) }}
          onError={() => setArtFailed(true)}
          style={[styles.badgeArt, unlocked ? null : styles.lockedArt]}
          accessibilityLabel={badge.name}
        />
      </TouchableOpacity>
    </Animated.View>
  );
}

/** The badge detail bottom sheet (owner order 2026-12-31): the M3 modal
 *  bottom sheet (same chrome as ConfirmSheet / HelpSheet) carrying the
 *  badge's FULL UI/UX — the FULL-COLOR badge art top-right (owner order
 *  2026-12-31: never the locked grey filter in the sheet), name, stars +
 *  label, the unlocked note, the objective ladder from the catalog
 *  (done / next / todo), and any badge-specific requirement block
 *  (`extra` — the Follow badge's verification form today; future badges
 *  slot their own UI in here). */
function BadgeSheet({
  badge,
  unlocked,
  stars,
  onClose,
  extra,
}: {
  badge: BadgeView;
  unlocked: boolean;
  stars: number;
  onClose: () => void;
  extra?: React.ReactNode;
}) {
  const [artFailed, setArtFailed] = useState(false);
  useEffect(() => {
    setArtFailed(false);
  }, [badge.id]);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onClose} accessibilityLabel={t('confirm_a11y_dismiss')} />
        <SafeAreaView className="max-h-[85%] rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View className="flex-row items-start gap-3">
              <View className="flex-1">
                <Text className="font-display text-titleLarge uppercase text-consoleInk">{badge.name}</Text>
                <View className="mt-2 flex-row items-center">
                  {Array.from({ length: badge.maxStars }, (_, i) => (
                    <Text
                      key={i}
                      className={`font-mono text-[16px] ${i < stars ? 'text-cyberYellow' : 'text-consoleFaint'}`}
                      accessibilityLabel={t('badges_stars_label', { n: stars, max: badge.maxStars })}
                    >
                      {i < stars ? '★' : '☆'}
                    </Text>
                  ))}
                  <Text className="ml-2 text-bodySmall text-consoleDim">
                    {t('badges_stars_label', { n: stars, max: badge.maxStars })}
                  </Text>
                </View>
                {unlocked ? (
                  <Text className="mt-1 font-mono text-labelSmall font-bold uppercase text-cyberYellow">
                    {t('badges_unlocked')}
                  </Text>
                ) : null}
              </View>
              <Image
                source={artFailed ? badgeMissing : { uri: badgeArtUrl(badge.id) }}
                onError={() => setArtFailed(true)}
                style={styles.badgeArt}
                accessibilityLabel={badge.name}
              />
            </View>
            <View className="mt-3">
              {badge.ladder.map((step, i) => {
                const state = i < stars ? 'done' : i === stars ? 'next' : 'todo';
                const mark = state === 'done' ? '✓' : state === 'next' ? '▸' : '·';
                const tone =
                  state === 'done'
                    ? 'text-consoleBody'
                    : state === 'next'
                      ? 'font-semibold text-cyberYellow'
                      : 'text-consoleDim';
                return (
                  <View key={i} className="flex-row">
                    <Text className={`w-4 text-bodySmall ${tone}`}>{mark}</Text>
                    <Text className={`flex-1 text-bodySmall ${tone}`}>{step}</Text>
                  </View>
                );
              })}
            </View>
            {extra}
          </ScrollView>
          <TouchableOpacity
            className="mt-4 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
            onPress={onClose}
            accessibilityLabel={t('badges_sheet_close')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('badges_sheet_close')}</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function RewardsScreen({
  accountNumber,
  referralCode,
  onClose,
  onBeacon,
}: {
  accountNumber: string;
  referralCode: string | null;
  onClose: () => void;
  onBeacon: (name: string, detail?: string) => void;
}) {
  const m3 = useM3();
  const scheme = useColorScheme();
  const [badges, setBadges] = useState<BadgeView[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [popIds, setPopIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [followVerified, setFollowVerified] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [handle, setHandle] = useState('');
  const [followOutcome, setFollowOutcome] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  // The referral tracking (the web /rewards page's own sections — owner
  // order 2026-12-31: the SAME SCREEN on web and mobile): the invite
  // summary off the account wire + the per-friend history off
  // GET /v1/referrals/{n} (the honest pending line while it 404s).
  const [invite, setInvite] = useState<{ code: string; earned: string } | null>(null);
  const [history, setHistory] = useState<ReferralHistoryRow[] | null>(null);
  const [historyState, setHistoryState] = useState<'loading' | 'pending' | 'empty' | 'rows'>('loading');
  // The badge detail bottom sheet's open badge id (null = closed).
  const [openBadgeId, setOpenBadgeId] = useState<string | null>(null);

  const celebratedRef = useRef<string[]>([]);
  const busyRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulse = useRef(new Animated.Value(1)).current;

  // The "+1 GURU" unlock moment: once per badge per device — the card
  // pops (Animated scale) and the toast shows for TOAST_MS.
  const celebrate = useCallback(
    (ids: string[]) => {
      const fresh = ids.filter((id) => !celebratedRef.current.includes(id));
      if (fresh.length === 0) return;
      celebratedRef.current = mergeCelebrated(celebratedRef.current, fresh);
      void AuditModule?.setPref?.(PREF_BADGES_CELEBRATED, JSON.stringify(celebratedRef.current));
      setPopIds(fresh);
      setToast('+1 GURU');
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        setPopIds([]);
      }, TOAST_MS);
      pulse.setValue(1);
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.05, duration: 220, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 320, useNativeDriver: true }),
      ]).start();
    },
    [pulse],
  );

  const load = useCallback(() => {
    if (busyRef.current || !/^\d{16}$/.test(accountNumber)) return;
    busyRef.current = true;
    setBusy(true);
    setFailed(false);
    fetch(`${API_BASE}/badges`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account_number: accountNumber }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        const wire = parseBadges(body);
        if (wire === null) {
          setFailed(true);
          return;
        }
        const views = mergeBadges(wire);
        setBadges(views);
        const fresh = newlyUnlocked(views, celebratedRef.current);
        if (fresh.length > 0) celebrate(fresh.map((b) => b.id));
      })
      .catch(() => setFailed(true))
      .finally(() => {
        busyRef.current = false;
        setBusy(false);
      });
  }, [accountNumber, celebrate]);

  const loadReferral = useCallback(() => {
    if (!/^\d{16}$/.test(accountNumber)) return;
    fetch(`${API_BASE}/accounts/${accountNumber}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        const fields = parseReferralFields(body);
        if (fields !== null) setInvite(fields);
      })
      .catch(() => {
        // offline: the invite card stays hidden (the Account modal's own
        // InvitePanel posture — never a placeholder code)
      });
    fetch(`${API_BASE}/referrals/${accountNumber}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        const rows = parseReferralHistory(body);
        if (rows === null) {
          // 404 while the route is not live yet (or any non-200): the
          // honest pending line — never mock rows.
          setHistoryState('pending');
          return;
        }
        setHistory(rows);
        setHistoryState(rows.length === 0 ? 'empty' : 'rows');
      })
      .catch(() => setHistoryState('pending'));
  }, [accountNumber]);

  // Load on open; the foreground AppState refetch heals a failed one-shot
  // (the account-chip / GURU History pattern).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await AuditModule?.getPref?.(PREF_BADGES_CELEBRATED);
        if (alive) celebratedRef.current = parseCelebrated(raw);
      } catch {
        // prefs unavailable — the celebration list stays empty (the
        // toast simply re-fires next visit; nothing else depends on it).
      }
      if (alive) {
        load();
        loadReferral();
      }
    })();
    onBeacon('badge_view');
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        load();
        loadReferral();
      }
    });
    return () => {
      alive = false;
      sub.remove();
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountNumber]);

  const shareReferral = () => {
    const code = invite?.code ?? referralCode;
    if (code === null) return;
    const link = `https://rootmyandroid.com/r/${code}`;
    Share.share({ message: t('invite_share_msg', { code, link }) }).catch(() => {});
  };

  const verifyFollow = async () => {
    if (followBusy || !/^\d{16}$/.test(accountNumber)) return;
    const raw = handle.trim().replace(/^@+/, '');
    if (raw === '') {
      setFollowOutcome({ text: t('badges_follow_err_invalid'), tone: 'err' });
      return;
    }
    setFollowBusy(true);
    setFollowOutcome(null);
    onBeacon('follow_verify_attempt', 'follow');
    try {
      const res = await fetch(`${API_BASE}/badges/follow/verify`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ account_number: accountNumber, handle: raw }),
      });
      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (res.ok && body !== null && (body.ok === true || body.verified === true)) {
        setFollowVerified(true);
        onBeacon('follow_verify_pass', 'follow');
        celebrate(['follow']);
        setFollowOutcome({ text: t('badges_follow_verified'), tone: 'ok' });
        load();
      } else if (
        res.status === 503 ||
        res.status === 404 ||
        body?.error === 'feature_disabled' ||
        body?.error === 'disabled' ||
        body?.error === 'follow_verification_disabled' ||
        body?.error === 'follow_verification_not_ready'
      ) {
        // The API's feature flag is off (the cost-probe gate): honest note.
        setFollowOutcome({ text: t('badges_follow_coming_soon'), tone: 'err' });
      } else {
        const code = typeof body?.error === 'string' ? body.error : '';
        if (code === 'no_referral_post') {
          setFollowOutcome({ text: t('badges_follow_err_no_post'), tone: 'err' });
        } else if (code === 'not_following') {
          setFollowOutcome({ text: t('badges_follow_err_not_following'), tone: 'err' });
        } else if (code === 'invalid_handle') {
          setFollowOutcome({ text: t('badges_follow_err_invalid'), tone: 'err' });
        } else {
          setFollowOutcome({ text: t('badges_follow_err_generic'), tone: 'err' });
        }
      }
    } catch {
      setFollowOutcome({ text: t('badges_follow_err_generic'), tone: 'err' });
    } finally {
      setFollowBusy(false);
    }
  };

  const followSlot = (
    <View className="mt-2 border-t border-consoleLine pt-2">
      <Text className="text-bodySmall text-consoleDim">{t('badges_follow_locked')}</Text>
      {referralCode !== null ? (
        <TouchableOpacity
          className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2"
          onPress={shareReferral}
          accessibilityLabel={t('badges_follow_share')}
        >
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
            {t('badges_follow_share')}
          </Text>
        </TouchableOpacity>
      ) : (
        <Text className="mt-2 text-bodySmall text-consoleDim">{t('badges_follow_need_code')}</Text>
      )}
      <Text className="mt-3 text-bodySmall text-consoleDim">{t('badges_follow_handle_label')}</Text>
      <TextInput
        className="mt-1 border border-consoleLine bg-consoleInset px-3 py-2 font-mono text-bodyMedium text-consoleInk"
        value={handle}
        onChangeText={setHandle}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={t('badges_follow_placeholder')}
        placeholderTextColor={m3.onSurfaceVariant}
        accessibilityLabel={t('badges_follow_handle_label')}
      />
      <TouchableOpacity
        className="mt-2 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2"
        onPress={verifyFollow}
        disabled={followBusy}
        style={followBusy ? styles.dim : null}
        accessibilityState={{ disabled: followBusy }}
        accessibilityLabel={t('badges_follow_verify')}
      >
        <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
          {t('badges_follow_verify')}
        </Text>
      </TouchableOpacity>
      {followOutcome !== null ? (
        <Text
          className={`mt-2 text-bodySmall ${followOutcome.tone === 'ok' ? 'text-pOk' : 'text-pWarn'}`}
        >
          {followOutcome.text}
        </Text>
      ) : null}
    </View>
  );

  const openBadge = badges?.find((b) => b.id === openBadgeId) ?? null;
  const openUnlocked = openBadge !== null ? openBadge.unlocked || (openBadge.id === 'follow' && followVerified) : false;
  const openStars =
    openBadge !== null && openUnlocked && openBadge.id === 'follow' && followVerified
      ? openBadge.maxStars
      : openBadge?.stars ?? 0;

  return (
    <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
      {/* flat base + pattern (NO body gradient — owner order); the same
          modal chrome as the Account / GURU History modal: the console
          header band + the neon bottom hairline. */}
      <Image
        source={scheme === 'dark' ? patternDark : patternLight}
        style={styles.fullscreen}
        resizeMode="repeat"
      />
      <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
        <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('badges_title')}</Text>
        <TouchableOpacity className="px-3 py-2" onPress={onClose} accessibilityLabel={t('statement_a11y_close')}>
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('account_done')}</Text>
        </TouchableOpacity>
        <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
          <View className="flex-1 bg-cyberYellow" />
          <View className="flex-1 bg-cyberCyan" />
          <View className="flex-1 bg-primary" />
        </View>
      </View>
      <ScrollView className="flex-1" contentContainerStyle={styles.scroll}>
        {/* The referral tracking — the web /rewards page's own sections
            (owner order 2026-12-31: the SAME SCREEN on web and mobile):
            the invite summary, the per-friend history, how it works. */}
        {invite !== null ? (
          <Panel title={t('invite_panel')}>
            <Row label={t('invite_code')} value={invite.code} />
            <Row
              label={t('invite_earned')}
              value={t('invite_earned_units', { earned: invite.earned })}
            />
            <View className="mt-2">
              <GhostButton label={t('invite_share')} onPress={shareReferral} />
            </View>
          </Panel>
        ) : null}
        <Text className="mb-2 font-display text-titleSmall uppercase text-consoleInk">
          {t('badges_row_label')}
        </Text>
        <Text className="mb-4 text-bodyMedium text-pBody">{t('badges_intro')}</Text>
        {failed && badges === null ? (
          <>
            <Text className="text-bodyMedium text-consoleDim">{t('badges_load_failed')}</Text>
            <TouchableOpacity
              className="mt-3 items-center rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2"
              style={busy ? styles.dim : null}
              disabled={busy}
              onPress={load}
              accessibilityLabel={t('badges_retry')}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
                {t('badges_retry')}
              </Text>
            </TouchableOpacity>
          </>
        ) : badges === null ? (
          <Text className="text-bodyMedium text-consoleDim">{busy ? '…' : '—'}</Text>
        ) : (
          <View className="flex-row flex-wrap justify-between">
            {badges.map((b) => {
              const unlocked = b.unlocked || (b.id === 'follow' && followVerified);
              const stars = unlocked && b.id === 'follow' && followVerified ? b.maxStars : b.stars;
              return (
                <BadgeCard
                  key={b.id}
                  badge={b}
                  unlocked={unlocked}
                  stars={stars}
                  pop={popIds.includes(b.id)}
                  pulse={pulse}
                  onPress={() => setOpenBadgeId(b.id)}
                />
              );
            })}
          </View>
        )}
        <Panel title={t('rewards_history_title')}>
          <Text className="mb-2 text-bodySmall text-consoleDim">{t('rewards_history_note')}</Text>
          {historyState === 'rows' && history !== null ? (
            history.map((row, i) => (
              <View key={i} className="mt-2 border border-consoleLine bg-consoleInset p-2">
                <Text className="text-bodySmall text-consoleDim">
                  {row.maskedAccount} · {t('rewards_history_bound')} {row.boundAt}
                </Text>
                {row.milestones.length === 0 ? (
                  <Text className="mt-1 text-bodySmall text-consoleDim">—</Text>
                ) : (
                  row.milestones.map((m, j) => {
                    const label = milestoneLabel(m.key);
                    if (m.at === null) {
                      return (
                        <View key={j} className="mt-1 flex-row">
                          <View className="w-4" />
                          <Text className="flex-1 text-bodySmall text-consoleDim">{label} — —</Text>
                        </View>
                      );
                    }
                    if (m.creditedMicro === null) {
                      return (
                        <View key={j} className="mt-1 flex-row">
                          <Text className="w-4 text-bodySmall text-consoleDim">✓</Text>
                          <Text className="flex-1 text-bodySmall text-consoleDim">
                            {label} — {t('rewards_history_credit_pending')} ({m.at})
                          </Text>
                        </View>
                      );
                    }
                    return (
                      <View key={j} className="mt-1 flex-row">
                        <Text className="w-4 text-bodySmall text-consoleBody">✓</Text>
                        <Text className="flex-1 text-bodySmall text-consoleBody">
                          {label} — {formatGuruBalance(m.creditedMicro)} GURU ({m.at})
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>
            ))
          ) : historyState === 'empty' ? (
            <Text className="text-bodyMedium text-consoleDim">{t('rewards_history_empty')}</Text>
          ) : historyState === 'pending' ? (
            <Text className="text-bodyMedium text-consoleDim">{t('rewards_history_pending')}</Text>
          ) : (
            <Text className="text-bodyMedium text-consoleDim">…</Text>
          )}
        </Panel>
        <Panel title={t('rewards_how_title')}>
          <View className="flex-row">
            <Text className="w-4 text-bodySmall text-consoleDim">•</Text>
            <Text className="flex-1 text-bodySmall text-consoleDim">{t('rewards_how_1')}</Text>
          </View>
          <View className="mt-1 flex-row">
            <Text className="w-4 text-bodySmall text-consoleDim">•</Text>
            <Text className="flex-1 text-bodySmall text-consoleDim">{t('rewards_how_2')}</Text>
          </View>
          <View className="mt-1 flex-row">
            <Text className="w-4 text-bodySmall text-consoleDim">•</Text>
            <Text className="flex-1 text-bodySmall text-consoleDim">{t('rewards_how_3')}</Text>
          </View>
        </Panel>
      </ScrollView>
      {toast !== null ? (
        <View className="rounded-full border border-cyberYellow bg-consoleInset px-4 py-2" style={styles.toast}>
          <Text className="text-center font-displayBold text-titleMedium uppercase text-cyberYellow">
            {toast}
          </Text>
        </View>
      ) : null}
      {openBadge !== null ? (
        <BadgeSheet
          badge={openBadge}
          unlocked={openUnlocked}
          stars={openStars}
          onClose={() => setOpenBadgeId(null)}
          extra={openBadge.id === 'follow' && !openUnlocked ? followSlot : undefined}
        />
      ) : null}
    </SafeAreaView>
  );
}

