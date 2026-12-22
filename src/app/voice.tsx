import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { persistFile } from '@/lib/files';
import { useData } from '@/store/data';
import { colors, shadow, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

const fmt = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function Voice() {
  const t = useT();
  const router = useRouter();
  const { noteId } = useLocalSearchParams<{ noteId?: string }>();
  const { createNote, addAttachment } = useData();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [uri, setUri] = useState<string | null>(null);
  const player = useAudioPlayer(uri ?? undefined);
  const playing = useAudioPlayerStatus(player).playing;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (state.isRecording) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
    pulse.setValue(0);
  }, [state.isRecording, pulse]);

  async function start() {
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t('voice.permission.title'), t('voice.permission.body'));
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    haptic.light();
  }

  async function stop() {
    await recorder.stop();
    haptic.success();
    setUri(recorder.uri);
    await setAudioModeAsync({ allowsRecording: false });
  }

  async function save() {
    if (!uri) return;
    const stored = persistFile(uri, 'voice.m4a');
    const name = t('voice.noteName', { date: new Date().toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) });
    let target = noteId;
    if (!target) target = await createNote({ kind: 'note', title: name, color: 'rose' });
    await addAttachment(target, 'audio', stored, name);
    router.back();
    if (!noteId) router.push(`/note/${target}`);
  }

  const ring = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] });

  return (
    <Screen scroll={false} contentStyle={{ flex: 1 }}>
      <Header title={t('voice.title')} back backLabel={t('common.back')} />
      <View style={styles.center}>
        <Text variant="display" style={{ fontVariant: ['tabular-nums'] }}>{fmt(state.durationMillis ?? 0)}</Text>
        <Text variant="body" tone="muted">{state.isRecording ? t('voice.recording') : uri ? t('voice.recorded') : t('voice.idle')}</Text>

        <View style={styles.micWrap}>
          <Animated.View style={[styles.ring, { transform: [{ scale: ring }], opacity: ringOpacity }]} />
          <Pressable
            accessibilityLabel={state.isRecording ? t('voice.stop') : t('voice.start')}
            onPress={state.isRecording ? stop : start}
            style={[styles.mic, state.isRecording && { backgroundColor: colors.danger }]}
          >
            <Icon name={state.isRecording ? 'Square' : 'Mic'} size={34} color={state.isRecording ? '#fff' : colors.ink} />
          </Pressable>
        </View>

        {uri && !state.isRecording ? (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label={playing ? t('common.pause') : t('common.play')} icon={playing ? 'Pause' : 'Play'} variant="secondary" onPress={() => (playing ? player.pause() : (player.seekTo(0), player.play()))} />
            <Button label={t('voice.discard')} icon="Trash2" variant="danger" onPress={() => setUri(null)} />
          </View>
        ) : null}
      </View>
      {uri && !state.isRecording ? <Button label={t('voice.save')} full onPress={save} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  micWrap: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center', marginVertical: space.xl },
  ring: { position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: colors.danger },
  mic: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', borderWidth: 8, borderColor: colors.brandSoft, ...shadow.card },
});
