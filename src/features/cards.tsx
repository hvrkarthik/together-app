import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { formatAgo, formatWhen } from '@/lib/dates';
import { useData } from '@/store/data';
import type { Note, Space } from '@/store/types';
import { colors, paletteFor, radius, shadow, space } from '@/theme/tokens';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Avatar } from '@/ui/Primitives';
import { Text } from '@/ui/Text';

export function NoteCard({ note, onPress }: { note: Note; onPress: () => void }) {
  const t = useT();
  const items = useData((s) => s.items);
  const spaces = useData((s) => s.spaces);
  const p = paletteFor(note.color);
  const own = items.filter((i) => i.noteId === note.id);
  const done = own.filter((i) => i.done).length;
  const spaceName = note.spaceId ? spaces.find((s) => s.id === note.spaceId)?.name : null;
  const preview = note.locked
    ? t('notes.lockedPreview')
    : note.kind === 'list'
      ? own.slice(0, 3).map((i) => `${i.done ? '✓' : '○'} ${i.text}`).join('\n')
      : note.body;

  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.card, shadow.card, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <View style={[styles.stripe, { backgroundColor: p.fg }]} />
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Icon name={note.kind === 'list' ? 'ListChecks' : 'StickyNote'} size={16} color={p.fg} />
          <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
            {note.title || (note.kind === 'list' ? t('notes.untitledList') : t('notes.untitled'))}
          </Text>
          {note.pinned ? <Icon name="Pin" size={14} color={colors.inkFaint} /> : null}
          {note.locked ? <Icon name="Lock" size={14} color={colors.inkFaint} /> : null}
        </View>
        {preview ? (
          <Text variant="small" tone="muted" numberOfLines={3} style={{ marginTop: 6 }}>
            {preview}
          </Text>
        ) : null}
        <View style={styles.meta}>
          {note.kind === 'list' && own.length > 0 ? (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${(done / own.length) * 100}%`, backgroundColor: p.fg }]} />
              </View>
              <Text variant="caption" tone="muted" style={styles.noTransform}>
                {t('notes.progress', { done, total: own.length })}
              </Text>
            </View>
          ) : null}
          {spaceName ? (
            <View style={styles.chip}>
              <Text variant="caption" tone="muted" style={styles.noTransform} numberOfLines={1}>
                {spaceName}
              </Text>
            </View>
          ) : null}
          {note.reminderAt ? (
            <View style={styles.inline}>
              <Icon name="Bell" size={12} color={note.reminderAt < Date.now() ? colors.danger : colors.accent} />
              <Text variant="caption" tone={note.reminderAt < Date.now() ? 'danger' : 'accent'} style={styles.noTransform}>
                {formatWhen(note.reminderAt)}
              </Text>
            </View>
          ) : (
            <Text variant="caption" tone="faint" style={styles.noTransform}>
              {formatAgo(note.updatedAt)}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export function SpaceCard({ space: sp, onPress }: { space: Space; onPress: () => void }) {
  const t = useT();
  const p = paletteFor(sp.color);
  const members = useData((s) => s.members).filter((m) => m.spaceId === sp.id);
  const notes = useData((s) => s.notes).filter((n) => n.spaceId === sp.id);
  const expenses = useData((s) => s.expenses).filter((e) => e.spaceId === sp.id);
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.spaceCard, shadow.card, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <View style={[styles.spaceTile, { backgroundColor: p.bg }]}>
        <Icon name={sp.icon} size={22} color={p.fg} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="heading" numberOfLines={1}>
          {sp.name}
        </Text>
        <Text variant="small" tone="muted">
          {t('spaces.counts', { notes: notes.length, expenses: expenses.length })}
        </Text>
      </View>
      <View style={styles.stack}>
        {members.slice(0, 3).map((m, i) => (
          <View key={m.id} style={[styles.stackItem, { marginLeft: i === 0 ? 0 : -10 }]}>
            <Avatar name={m.name} size={26} />
          </View>
        ))}
        {members.length > 3 ? (
          <View style={[styles.more, { marginLeft: -10 }]}>
            <Text variant="caption" tone="muted" style={styles.noTransform}>
              +{members.length - 3}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  stripe: { width: 4 },
  cardBody: { flex: 1, padding: space.lg, gap: 2 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressTrack: { width: 44, height: 4, borderRadius: 2, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },
  chip: { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, maxWidth: 120 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  noTransform: { textTransform: 'none', letterSpacing: 0 },
  spaceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.lg,
  },
  spaceTile: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: { borderWidth: 2, borderColor: colors.surface, borderRadius: 16 },
  more: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
});
