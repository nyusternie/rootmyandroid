/**
 * apps/android/voice.ts — the Concierge voice-input bridge (owner order
 * 2027-01-01: "long-press the Concierge should open a voice input BOTTOM
 * SHEET"). Wraps the native VoiceModule: the system speech recognizer
 * (RecognizerIntent.ACTION_RECOGNIZE_SPEECH) captures the microphone and
 * returns the first transcript — no audio touches our code.
 *
 * @format
 */

import { NativeModules } from 'react-native';

export interface VoiceModuleShape {
  listen(prompt: string): Promise<string | null>;
  isAvailable(): Promise<boolean>;
}

export function VoiceModule(): VoiceModuleShape | undefined {
  return NativeModules.VoiceModule as VoiceModuleShape | undefined;
}

/** True when a speech recognizer is installed on this device. */
export async function voiceAvailable(): Promise<boolean> {
  const mod = VoiceModule();
  if (!mod) return false;
  try {
    return (await mod.isAvailable()) === true;
  } catch {
    return false;
  }
}

/** Open the system recognizer once; the transcript or null (cancel /
 *  nothing heard). */
export async function listenOnce(prompt = ''): Promise<string | null> {
  const mod = VoiceModule();
  if (!mod) return null;
  try {
    const text = await mod.listen(prompt);
    if (typeof text !== 'string') return null;
    const trimmed = text.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}
