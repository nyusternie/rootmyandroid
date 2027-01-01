/**
 * apps/android/screens/VoiceSheet.tsx — the Concierge voice-input bottom
 * sheet (owner order 2027-01-01: "long-press the Concierge should open a
 * voice input BOTTOM SHEET"). House console bottom-sheet chrome (same
 * Modal/slide/dim discipline as ConfirmSheet). The sheet starts the
 * system speech recognizer (voice.ts → VoiceModule) and hands the heard
 * text to the Concierge composer.
 *
 * @format
 */

import React, { useState } from 'react';
import { Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useM3 } from '../shared';
import { listenOnce, voiceAvailable } from '../voice';
import { t } from '../i18n';

export function VoiceSheet({
  visible,
  onClose,
  onText,
}: {
  visible: boolean;
  onClose: () => void;
  onText: (text: string) => void;
}) {
  const m3 = useM3();
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState('');
  const [note, setNote] = useState('');
  const [noteWarn, setNoteWarn] = useState(false);

  const reset = () => {
    setBusy(false);
    setHeard('');
    setNote('');
    setNoteWarn(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const listen = async () => {
    if (busy) return;
    setBusy(true);
    setNote(t('voice_listening'));
    setNoteWarn(false);
    try {
      const ok = await voiceAvailable();
      if (!ok) {
        setNoteWarn(true);
        setNote(t('voice_unavailable'));
        return;
      }
      const text = await listenOnce(t('voice_title'));
      if (text) {
        setHeard(text);
        setNote('');
      } else {
        setNoteWarn(true);
        setNote(t('voice_empty'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={close} accessibilityLabel={t('confirm_a11y_dismiss')} />
        <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <Text className="mb-2 font-display text-titleLarge uppercase text-consoleInk">
            {t('voice_title')}
          </Text>
          <Text className="mb-3 text-bodySmall text-consoleDim">{t('voice_hint')}</Text>
          <TouchableOpacity
            className={`min-h-[48px] items-center justify-center rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2.5 ${busy ? 'opacity-50' : ''}`}
            disabled={busy}
            onPress={() => void listen()}
            accessibilityLabel={t('voice_start')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
              {busy ? t('voice_listening') : heard ? t('voice_again') : t('voice_start')}
            </Text>
          </TouchableOpacity>
          {note ? (
            <Text className={`mt-2 text-bodySmall ${noteWarn ? 'text-pDanger' : 'text-pDim'}`}>
              {note}
            </Text>
          ) : null}
          {heard ? (
            <>
              <Text className="mb-1 mt-3 text-labelLarge font-medium text-consoleInk">
                {t('voice_result_label')}
              </Text>
              <TextInput
                className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 text-bodyMedium text-consoleInk"
                multiline
                value={heard}
                onChangeText={setHeard}
                placeholderTextColor={m3.onSurfaceVariant}
                accessibilityLabel={t('voice_result_label')}
              />
              <TouchableOpacity
                className="min-h-[48px] items-center justify-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4 py-2.5"
                onPress={() => {
                  const text = heard.trim();
                  reset();
                  if (text) onText(text);
                }}
                accessibilityLabel={t('voice_send')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                  {t('voice_send')}
                </Text>
              </TouchableOpacity>
            </>
          ) : null}
          <TouchableOpacity
            className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
            onPress={close}
            accessibilityLabel={t('voice_cancel')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
              {t('voice_cancel')}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
