/**
 * apps/android/screens/PersonaPicker.tsx — the Concierge persona row
 * (owner order 2026-12-31: "under Concierge, 'Local AI Harness' should be
 * a Persona like the others — in our case, we are using 'Qwen' — and it
 * should be easy to switch between Personas"): the Resident Gurus (Sage,
 * The Elder, Hazel — signed-in cloud lane) + the Local AI Harness persona
 * Qwen (everyone — on-device, free, no account). One row, one tap to
 * switch; the same component renders in the cloud lane and in the local
 * lane (screens/LocalHarnessChat.tsx).
 *
 * @format
 */

import React, { useState } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { useM3 } from '../shared';
import { t } from '../i18n';

export type Persona = 'sage' | 'elder' | 'hazel' | 'qwen';

/** The persona avatars (the media repo's persona set — GURU_AVATARS in
 *  support.ts; the monogram tile is the on-error fallback, exactly like
 *  the web's <img onerror> removal). The Cyberpunk 2077 cyborg makeover
 *  (owner orders 2027-01-01) lives under /img/personas/; Qwen's avatar is
 *  the official Qwen3 logo tile under /img/agency/ (the branded-logo
 *  namespace — never hotlink the Aliyun URL; the Q monogram stays as the
 *  on-error fallback). Qwen points at qwen-icon.webp — a NEW filename for
 *  the icon-only tile (owner order 2027-01-01: "WHY IS IT STILL SHOWING
 *  THE ICON WITH THE WORDS??" — the old qwen.webp URL was first deployed
 *  as the full logo with words and is immutable-cached on devices). */
export const GURU_AVATARS: Record<'sage' | 'elder' | 'hazel' | 'qwen', { uri: string; mono: string }> = {
  sage: { uri: 'https://media.rootmyandroid.com/img/personas/sage.webp', mono: 'S' },
  elder: { uri: 'https://media.rootmyandroid.com/img/personas/the-elder.webp', mono: 'E' },
  hazel: { uri: 'https://media.rootmyandroid.com/img/personas/hazel.webp', mono: 'H' },
  qwen: { uri: 'https://media.rootmyandroid.com/img/agency/qwen-icon.webp', mono: 'Q' },
};

export function personaName(p: Persona): string {
  if (p === 'sage') return 'Sage';
  if (p === 'elder') return 'The Elder';
  if (p === 'hazel') return 'Hazel';
  return t('concierge_local_model'); // Qwen
}

export function personaTag(p: Persona): string {
  // Owner order 2027-01-01: BOTH Sage and The Elder display GURU-BILLED
  // to the end-user ("I NEED BOTH SAGE AND THE ELDER TO DISPLAY
  // GURU-BILLED ... I DON'T CARE ABOUT THE (INTERNAL) IDENTIFIER, BUT
  // THEY MUST BE CONSISTENT TO THE END-USER") — the same tag key for
  // both; the internal concierge_guru_premium key stays unused.
  if (p === 'sage') return t('concierge_guru_standard');
  if (p === 'elder') return t('concierge_guru_standard');
  if (p === 'hazel') return t('concierge_guru_free');
  return t('concierge_guru_local');
}

export function personaA11y(p: Persona): string {
  if (p === 'sage') return t('concierge_pick_sage_a11y');
  if (p === 'elder') return t('concierge_pick_elder_a11y');
  if (p === 'hazel') return t('concierge_pick_hazel_a11y');
  return t('concierge_pick_qwen_a11y');
}

export function PersonaAvatar({
  persona,
  size,
  m3,
}: {
  persona: Persona;
  size: number;
  m3: ReturnType<typeof useM3>;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    const mono = GURU_AVATARS[persona].mono;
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
          {mono}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: GURU_AVATARS[persona].uri }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      onError={() => setFailed(true)}
    />
  );
}

/** The persona cards row. Signed-in: Sage / The Elder / Hazel (AUTOMATED
 *  collapses The Elder — r.85) + Qwen. Unsigned (or guru-unsupported):
 *  Qwen alone — the local lane needs no account. */
export function PersonaPicker({
  active,
  onPick,
  signedIn,
  guruSupported,
  automated,
  disabled,
  gurusLocked,
}: {
  active: Persona | null;
  onPick: (p: Persona) => void;
  signedIn: boolean;
  guruSupported: boolean;
  automated: boolean;
  disabled?: boolean;
  /** Owner order 2027-01-01: the GURU-billed personas (Sage, The Elder)
   *  grey out when the account has NO GURU energy and NO active plan.
   *  The cards stay pressable — the caller opens the bottom sheet. */
  gurusLocked?: boolean;
}) {
  const m3 = useM3();
  // Owner order 2027-01-01: "i want to order the Concierge avatars:
  // Hazel, Qwen, Sage" — Hazel leads, Qwen (the on-device persona) sits
  // in the middle, Sage follows; The Elder (signed-in, non-automated —
  // r.85) keeps its place right after Sage. Unsigned: Qwen alone.
  const gurusOn = signedIn && guruSupported;
  const personas: Persona[] = [
    ...(gurusOn ? (['hazel'] as const) : []),
    'qwen',
    ...(gurusOn ? (['sage'] as const) : []),
    ...(gurusOn && !automated ? (['elder'] as const) : []),
  ];
  return (
    <View className="mb-2 flex-row gap-2">
      {personas.map(p => {
        // Owner order 2027-01-01: Sage and The Elder grey out when the
        // account has NO GURU energy and NO active plan (only when the
        // lock is on — every other state renders the normal card).
        const locked = !!gurusLocked && (p === 'sage' || p === 'elder');
        return (
          <TouchableOpacity
            key={p}
            className="flex-1 items-center rounded-m3xs border px-2 py-3"
            style={{
              borderColor: locked ? m3.outlineVariant : active === p ? m3.warn : m3.tertiary,
              borderWidth: active === p && !locked ? 2 : 1,
              backgroundColor:
                locked || active === p ? m3.surfaceContainerHighest : m3.surfaceContainerHigh,
              opacity: locked ? 0.55 : 1,
            }}
            disabled={disabled}
            onPress={() => onPick(p)}
            accessibilityLabel={personaA11y(p)}
          >
            <PersonaAvatar persona={p} size={40} m3={m3} />
            <Text className={`mt-1 text-labelLarge font-medium ${locked ? 'text-outline' : 'text-consoleInk'}`}>{personaName(p)}</Text>
            {/* Owner order 2027-01-01: the persona tags read FREE SUPPORT /
                ON-DEVICE / GURU-BILLED — uppercase + a smaller size. */}
            <Text className={`text-center text-[10px] uppercase leading-[13px] ${locked ? 'text-outline' : 'text-consoleDim'}`}>{personaTag(p)}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
