import { Image } from 'expo-image';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { shareFileUri } from '@/lib/sharing';
import type { Attachment } from '@/store/types';
import { colors, radius, space } from '@/theme/tokens';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Text } from '@/ui/Text';

export function AudioChip({ att, onRemove }: { att: Attachment; onRemove: () => void }) {
  const t = useT();
  const player = useAudioPlayer(att.uri);
  const status = useAudioPlayerStatus(player);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return (
    <View style={styles.audio}>
      <Pressable
        accessibilityLabel={status.playing ? t('common.pause') : t('common.play')}
        onPress={() => {
          haptic.tap();
          if (status.playing) player.pause();
          else {
            if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.1)) player.seekTo(0);
            player.play();
          }
        }}
        style={styles.play}
      >
        <Icon name={status.playing ? 'Pause' : 'Play'} size={18} color={colors.ink} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {att.name || t('attachments.voiceNote')}
        </Text>
        <Text variant="small" tone="muted">
          {fmt(status.currentTime)} / {fmt(status.duration || 0)}
        </Text>
      </View>
      <Pressable hitSlop={10} onPress={onRemove} accessibilityLabel={t('common.remove')}>
        <Icon name="X" size={18} color={colors.inkFaint} />
      </Pressable>
    </View>
  );
}

export function ImageThumb({ att, onRemove }: { att: Attachment; onRemove: () => void }) {
  const t = useT();
  return (
    <View style={styles.thumbWrap}>
      <Image source={{ uri: att.uri }} style={styles.thumb} contentFit="cover" transition={150} />
      <Pressable hitSlop={8} onPress={onRemove} style={styles.thumbRemove} accessibilityLabel={t('common.remove')}>
        <Icon name="X" size={14} color="#fff" />
      </Pressable>
    </View>
  );
}

export function FileChip({ att, onRemove }: { att: Attachment; onRemove: () => void }) {
  const t = useT();
  return (
    <Pressable style={styles.file} onPress={() => shareFileUri(att.uri, att.name)}>
      <Icon name="FileText" size={20} color={colors.primary} />
      <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
        {att.name}
      </Text>
      <Pressable hitSlop={10} onPress={onRemove} accessibilityLabel={t('common.remove')}>
        <Icon name="X" size={18} color={colors.inkFaint} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  audio: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  play: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  thumbWrap: { width: 96, height: 96 },
  thumb: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  thumbRemove: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(23,26,33,0.7)', alignItems: 'center', justifyContent: 'center' },
  file: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
