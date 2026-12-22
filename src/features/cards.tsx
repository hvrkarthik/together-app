import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { formatAgo, formatWhen } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { computeBalances } from '@/lib/splits';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import type { Note, Space } from '@/store/types';
import { colors, fonts, paletteFor, radius, shadow, space } from '@/theme/tokens';
import { ProgressRing } from '@/ui/Art';
import { Icon } from '@/ui/Icon';
import { Avatar, Card, Divider, IconTile } from '@/ui/Primitives';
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

/** One row of the notes list. Sits inside a card, so it draws its own divider. */
export function NoteCard({ note, onPress, last }: { note: Note; onPress: () => void; last?: boolean }) {
  const t = useT();
  const items = useData((s) => s.items);
  const spaces = useData((s) => s.spaces);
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
    <View>
      <Tap onPress={onPress} pressedScale={0.99} style={styles.row}>
        <IconTile name={note.locked ? 'Lock' : note.kind === 'list' ? 'ListChecks' : 'StickyNote'} color={note.color} size={40} />
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
              {note.title || (note.kind === 'list' ? t('notes.untitledList') : t('notes.untitled'))}
            </Text>
            {note.pinned ? <Icon name="Pin" size={13} color={colors.inkFaint} /> : null}
          </View>
          {preview ? (
            <Text variant="small" tone="muted" numberOfLines={1} style={{ marginTop: 1 }}>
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
      {last ? null : <View style={styles.rowDivider} />}
    </View>
  );
}

/** Full-width card: the main way a space is shown. */
export function SpaceCard({ space: sp, onPress }: { space: Space; onPress: () => void }) {
  const t = useT();
  const currency = useSettings((s) => s.currency);
  const p = paletteFor(sp.color);
  const members = useData((s) => s.members).filter((m) => m.spaceId === sp.id);
  const notes = useData((s) => s.notes).filter((n) => n.spaceId === sp.id);
  const expenses = useData((s) => s.expenses).filter((e) => e.spaceId === sp.id);
  const balance = useMyBalance(sp.id);
  const label =
    expenses.length === 0
      ? t('spaces.counts', { notes: notes.length, expenses: expenses.length })
      : balance === 0
        ? t('spaces.expenses.settledUp')
        : balance > 0
          ? t('spaces.expenses.youAreOwed', { amount: formatMoney(balance, currency) })
          : t('spaces.expenses.youOwe', { amount: formatMoney(-balance, currency) });

  return (
    <Card onPress={onPress} style={styles.spaceCard}>
      <View style={styles.spaceTop}>
        <IconTile name={sp.icon} color={sp.color} solid size={48} />
        <View style={{ flex: 1 }}>
          <Text variant="title" numberOfLines={1}>
            {sp.name}
          </Text>
          <Text variant="small" tone="muted" numberOfLines={1} style={{ marginTop: 1 }}>
            {t('spaces.counts', { notes: notes.length, expenses: expenses.length })}
          </Text>
        </View>
        <Icon name="ChevronRight" size={18} color={colors.inkFaint} strokeWidth={2} />
      </View>
      <View style={{ marginHorizontal: -space.lg, marginVertical: space.md }}>
        <Divider />
      </View>
      <View style={styles.spaceFoot}>
        <View style={styles.stack}>
          {members.slice(0, 4).map((m, i) => (
            <View key={m.id} style={{ marginLeft: i === 0 ? 0 : -9 }}>
              <Avatar name={m.name} size={26} ring={colors.surface} />
            </View>
          ))}
          {members.length > 4 ? (
            <Text variant="caption" tone="faint" style={{ marginLeft: 6 }}>
              +{members.length - 4}
            </Text>
          ) : null}
        </View>
        <Text
          variant="smallStrong"
          numberOfLines={1}
          style={{ color: expenses.length === 0 ? colors.inkFaint : balance > 0 ? colors.success : balance < 0 ? colors.danger : p.fg }}
        >
          {label}
        </Text>
      </View>
    </Card>
  );
}

/** Compact card for the horizontal strip on Home. */
export function SpaceTile({ space: sp, onPress }: { space: Space; onPress: () => void }) {
  const t = useT();
  const currency = useSettings((s) => s.currency);
  const members = useData((s) => s.members).filter((m) => m.spaceId === sp.id);
  const balance = useMyBalance(sp.id);
  return (
    <Tap onPress={onPress} pressedScale={0.96} style={styles.tileCard}>
      <IconTile name={sp.icon} color={sp.color} size={40} />
      <View>
        <Text variant="heading" numberOfLines={1}>
          {sp.name}
        </Text>
        <Text variant="caption" tone="faint" numberOfLines={1} style={{ marginTop: 1 }}>
          {balance === 0 ? t('spaces.memberCount', { count: members.length }) : formatMoney(Math.abs(balance), currency)}
        </Text>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 13 },
  rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 40 + space.md },
  body: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 3 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ring: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  ringText: { position: 'absolute', fontFamily: fonts.mono, fontSize: 9, color: colors.ink },
  spaceCard: { padding: space.lg },
  spaceTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  spaceFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  stack: { flexDirection: 'row', alignItems: 'center' },
  tileCard: {
    width: 150,
    borderRadius: radius.lg,
    padding: 14,
    gap: 14,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
});
