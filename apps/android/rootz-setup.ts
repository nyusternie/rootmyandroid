// apps/android/rootz-setup.ts
/**
 * apps/android/rootz-setup.ts — the Agent Harness screen's thin bridge
 * to the Rootz app's llama-server setup (owner order 2027-01-01: the
 * Rootz app owns the wireless-ADB stack + the setup; the main app is a
 * client — gauges + triggers only).
 *
 * Native side: RootzSetupModule (Android) — broadcasts
 * com.rootmyandroid.rootz.SETUP_LLAMA / SETUP_STATUS to the Rootz app
 * and listens for com.rootmyandroid.rootz.SETUP_PROGRESS.
 *
 * Pure helpers live here (jest-pinned in __tests__/rootz-setup.test.ts).
 *
 * @format
 */

import { NativeModules } from 'react-native';
import type { I18nKey } from './i18n';

export type RootzSetupProgress = {
  phase: string;
  pct: number;
  detail: string;
  wireless: string;
};

export const RootzSetupModule = NativeModules.RootzSetupModule as
  | {
      startSetup(): Promise<boolean>;
      requestStatus(): Promise<boolean>;
    }
  | undefined;

/** The setup step order — the gauge bars derive their fill from the
 *  current phase (a later phase implies the earlier ones are done). */
export const SETUP_PHASES = [
  'idle',
  'download-binary',
  'extract',
  'download-model',
  'push',
  'done',
] as const;

export function phaseIndex(phase: string): number {
  const i = SETUP_PHASES.indexOf(phase as (typeof SETUP_PHASES)[number]);
  return i >= 0 ? i : 0;
}

/** Gauge fill (0..100) for a phase: done phases = 100, the current phase
 *  = its pct, future phases = 0; error = the current pct kept. */
export function gaugePct(currentPhase: string, currentPct: number, targetPhase: string): number {
  const cur = phaseIndex(currentPhase);
  const target = phaseIndex(targetPhase);
  if (currentPhase === 'error') return 0;
  if (cur > target) return 100;
  if (cur < target) return 0;
  return Math.max(0, Math.min(100, Math.round(currentPct)));
}

/** The i18n key for a setup phase label. */
export function setupPhaseKey(phase: string): I18nKey {
  switch (phase) {
    case 'download-binary':
      return 'setup_phase_download_binary';
    case 'extract':
      return 'setup_phase_extract';
    case 'download-model':
      return 'setup_phase_download_model';
    case 'push':
      return 'setup_phase_push';
    case 'done':
      return 'setup_phase_done';
    case 'error':
      return 'setup_phase_error';
    default:
      return 'setup_phase_idle';
  }
}
