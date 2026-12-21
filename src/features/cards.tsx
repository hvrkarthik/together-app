import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { formatAgo, formatWhen } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { computeBalances } from '@/lib/splits';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import type { Note, Space } from '@/store/types';
import { colors, fonts, paletteFor, radius, space } from '@/theme/tokens';
import { CardArt, ProgressRing } from '@/ui/Art';
import { Icon } from '@/ui/Icon';
import { Avatar } from '@/ui/Primitives';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

/** Net balance of the signed-in member in one space (positive: owed to you). */
export function useMyBalance(spaceId: string): number {
  const members = useData((s) => s.members);
  const expenses = useData((s) => s.expenses);
  const settlements = useData((s) => s.settlements);
  return useMemo(() => {
    const ms = members.filter((m) => m.spaceId === spaceId);
    const me = ms.find((m) => m.isMe);
    if (!me) return 0;
    const bal = computeBalances(
      ms.map((m) => m.id),
      expenses.filter((e) => e.spaceId === spaceId),
      settlements.filter((x) => x.spaceId === spaceId),
    );
    return bal[me.id] ?? 0;
  }, [members, expenses, settlements, spaceId]);
}

/** Net balance of the signed-in member across every space. */
export function useNetBalance(): number {
  const spaces = useData((s) => s.spaces);
  const members = useData((s) => s.members);
  const expenses = useData((s) => s.expenses);
  const settlements = useData((s) => s.settlements);
  return useMemo(() => {
    let total = 0;
    for (const sp of spaces) {
      const ms = members.filter((m) => m.spaceId === sp.id);
      const me = ms.find((m) => m.isMe);
      if (!me) continue;
      const bal = computeBalances(
        ms.map((m) => m.id),
        expenses.filter((e) => e.spaceId === sp.id),
        settlements.filter((x) => x.spaceId === sp.id),
      );
      total += bal[me.id] ?? 0;
    }
    return total;
  }, [spaces, members, expenses, settlements]);
}

/** Flat list row for a note or checklist. */
export function NoteCard({ note, onPress }: { note: Note; onPress: () => void }) {
  const t = useT();
  const items = useData((s) => s.items);
  const spaces = useData((s) => s.spaces);
  const p = paletteFor(note.color);
  const own = items.filter((i) => i.noteId === note.id);
  const done = own.filter((i) => i.done).length;
  const spaceName = note.spaceId ? spaces.find((s) => s.id === note.spaceId)?.name : null;
  const overdue = !!note.reminderAt && note.reminderAt < Date.now();
  const preview = note.locked
    ? t('notes.lockedPreview')
    : note.kind === 'list'
      ? own.filter((i) => !i.done).slice(0, 3).map((i) => i.text).join(', ')
      : note.body.replace(/\s+/g, ' ');

  return (
    <Tap onPress={onPress} pressedScale={0.985} style={styles.row}>
      <View style={[styles.mark, { backgroundColor: p.solid }]}>
        <Icon name={note.locked ? 'Lock' : note.kind === 'list' ? 'ListChecks' : 'StickyNote'} size={19} color={p.onSolid} strokeWidth={2.2} />
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
            {note.title || (note.kind === 'list' ? t('notes.untitledList') : t('notes.untitled'))}
          </Text>
          {note.pinned ? <Icon name="Pin" size={13} color={colors.inkFaint} /> : null}
        </View>
        {preview ? (
          <Text variant="small" tone="muted" numberOfLines={1}>
            {preview}
          </Text>
        ) : null}
        <View style={styles.meta}>
          {spaceName ? (
            <Text variant="caption" tone="muted" numberOfLines={1} style={{ maxWidth: 120 }}>
              {spaceName}
            </Text>
          ) : null}
          {note.reminderAt ? (
            <View style={styles.inline}>
              <Icon name="Bell" size={12} color={overdue ? colors.danger : colors.accent} />
              <Text variant="caption" tone={overdue ? 'danger' : 'accent'}>
                {formatWhen(note.reminderAt)}
              </Text>
            </View>
          ) : (
            <Text variant="caption" tone="faint">
              {formatAgo(note.updatedAt)}
            </Text>
          )}
        </View>
      </View>
      {note.kind === 'list' && own.length > 0 ? (
        <View style={styles.ring} accessibilityLabel={t('notes.progress', { done, total: own.length })}>
          <ProgressRing progress={done / own.length} size={34} color={done === own.length ? colors.success : colors.ink} />
          <Text style={styles.ringText}>
            {done}/{own.length}
          </Text>
        </View>
      ) : null}
    </Tap>
  );
}

/** Full-width colour card: the main way a space is shown. */
export function SpaceCard({ space: sp, onPress }: { space: Space; onPress: () => void }) {
  const t = useT();
  const currency = useSettings((s) => s.currency);
  const p = paletteFor(sp.color);
  const members = useData((s) => s.members).filter((m) => m.spaceId === sp.id);
  const notes = useData((s) => s.notes).filter((n) => n.spaceId === sp.id);
  const expenses = useData((s) => s.expenses).filter((e) => e.spaceId === sp.id);
  const balance = useMyBalance(sp.id);
  const ink = p.onSolid;
  const label =
    expenses.length === 0
      ? null
      : balance === 0
        ? t('spaces.expenses.settledUp')
        : balance > 0
          ? t('spaces.expenses.youAreOwed', { amount: formatMoney(balance, currency) })
          : t('spaces.expenses.youOwe', { amount: formatMoney(-balance, currency) });

  return (
    <Tap onPress={onPress} pressedScale={0.97} style={[styles.spaceCard, { backgroundColor: p.solid }]}>
      <View style={styles.cardArt} pointerEvents="none">
        <CardArt color={ink} size={240} />
      </View>
      <View style={styles.cardTop}>
        <View style={[styles.spaceIcon, { backgroundColor: ink === '#FFFFFF' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)' }]}>
          <Icon name={sp.icon} size={22} color={ink} strokeWidth={2.2} />
        </View>
        <View style={styles.stack}>
          {members.slice(0, 4).map((m, i) => (
            <View key={m.id} style={{ marginLeft: i === 0 ? 0 : -10 }}>
              <Avatar name={m.name} size={30} color="slate" ring={p.solid} />
            </View>
          ))}
        </View>
      </View>
      <View>
        <Text variant="title" numberOfLines={1} style={{ color: ink, fontSize: 27, lineHeight: 31 }}>
          {sp.name}
        </Text>
        <Text variant="small" style={{ color: ink, opacity: 0.78, marginTop: 2 }}>
          {t('spaces.counts', { notes: notes.length, expenses: expenses.length })}
        </Text>
        {label ? (
          <View style={[styles.pill, { backgroundColor: ink === '#FFFFFF' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)' }]}>
            <Text variant="smallStrong" style={{ color: ink }}>
              {label}
            </Text>
          </View>
        ) : null}
      </View>
    </Tap>
  );
}

/** Compact colour card for horizontal strips. */
export function SpaceTile({ space: sp, onPress }: { space: Space; onPress: () => void }) {
  const t = useT();
  const p = paletteFor(sp.color);
  const members = useData((s) => s.members).filter((m) => m.spaceId === sp.id);
  return (
    <Tap onPress={onPress} pressedScale={0.96} style={[styles.tileCard, { backgroundColor: p.solid }]}>
      <View style={styles.tileArt} pointerEvents="none">
        <CardArt color={p.onSolid} size={150} />
      </View>
      <Icon name={sp.icon} size={22} color={p.onSolid} strokeWidth={2.2} />
      <View>
        <Text variant="heading" numberOfLines={1} style={{ color: p.onSolid, fontFamily: fonts.bodyMedium, fontSize: 17 }}>
          {sp.name}
        </Text>
        <Text variant="caption" style={{ color: p.onSolid, opacity: 0.78 }}>
          {t('spaces.memberCount', { count: members.length })}
        </Text>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  mark: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 3 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ring: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  ringText: { position: 'absolute', fontFamily: fonts.bodySemi, fontSize: 9.5, color: colors.ink },
  spaceCard: { borderRadius: radius.xl, padding: 20, height: 172, justifyContent: 'space-between', overflow: 'hidden' },
  cardArt: { position: 'absolute', right: -50, top: -40 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spaceIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  stack: { flexDirection: 'row', alignItems: 'center' },
  pill: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 12, height: 28, borderRadius: radius.pill, justifyContent: 'center' },
  tileCard: { width: 148, height: 124, borderRadius: radius.lg, padding: 14, justifyContent: 'space-between', overflow: 'hidden' },
  tileArt: { position: 'absolute', right: -40, top: -30 },
});
