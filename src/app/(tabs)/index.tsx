import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { formatAgo, formatWhen, greetingKey, startOfToday } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { computeBalances } from '@/lib/splits';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors, paletteFor, radius, shadow, space } from '@/theme/tokens';
import { IconButton } from '@/ui/Button';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Card, Checkbox, EmptyState, IconTile, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

const QUICK = [
  { key: 'scan', icon: 'ScanLine', color: 'blue', route: '/scan' },
  { key: 'voice', icon: 'Mic', color: 'rose', route: '/voice' },
  { key: 'expense', icon: 'ReceiptText', color: 'amber', route: '/expense/new' },
  { key: 'list', icon: 'ListChecks', color: 'green', route: 'new-list' },
] as const;

export default function Home() {
  const t = useT();
  const router = useRouter();
  const { notes, items, expenses, spaces, members, settlements, createNote, updateItem } = useData();
  const { myName, currency } = useSettings();

  const today = startOfToday();
  const endOfToday = today + 86_400_000;

  const reminders = useMemo(
    () => notes.filter((n) => n.reminderAt && n.reminderAt < endOfToday).sort((a, b) => (a.reminderAt ?? 0) - (b.reminderAt ?? 0)),
    [notes, endOfToday],
  );

  const openTasks = useMemo(() => {
    const listIds = new Set(notes.filter((n) => n.kind === 'list').map((n) => n.id));
    const order = new Map(notes.map((n, i) => [n.id, i]));
    return items
      .filter((i) => !i.done && listIds.has(i.noteId))
      .sort((a, b) => (order.get(a.noteId) ?? 0) - (order.get(b.noteId) ?? 0) || a.position - b.position);
  }, [items, notes]);

  const net = useMemo(() => {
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

  const activity = useMemo(() => {
    const entries = [
      ...notes.map((n) => ({ id: `n${n.id}`, ts: n.updatedAt, icon: n.kind === 'list' ? 'ListChecks' : 'StickyNote', color: n.color, title: n.title || t(n.kind === 'list' ? 'notes.untitledList' : 'notes.untitled'), sub: t(n.kind === 'list' ? 'home.activity.list' : 'home.activity.note'), href: `/note/${n.id}` })),
      ...expenses.map((e) => ({ id: `e${e.id}`, ts: e.updatedAt, icon: 'ReceiptText', color: 'amber', title: e.title, sub: t('home.activity.expense', { amount: formatMoney(e.amount, currency) }), href: e.spaceId ? `/space/${e.spaceId}` : '/expenses' })),
    ];
    return entries.sort((a, b) => b.ts - a.ts).slice(0, 5);
  }, [notes, expenses, currency, t]);

  const hello = t(`home.greeting.${greetingKey()}`, { name: myName || t('home.friend') });
  const dateLine = new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  const isEmpty = notes.length === 0 && expenses.length === 0 && spaces.length === 0;

  async function quick(route: string) {
    if (route === 'new-list') {
      const id = await createNote({ kind: 'list', color: 'green' });
      router.push(`/note/${id}`);
    } else router.push(route as never);
  }

  return (
    <Screen contentStyle={{ paddingTop: space.sm }}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text variant="small" tone="muted" upper style={{ letterSpacing: 0.8 }}>
            {dateLine}
          </Text>
          <Text variant="display" style={{ marginTop: 2 }}>
            {hello}
          </Text>
        </View>
        <IconButton icon="Settings" label={t('settings.title')} filled onPress={() => router.push('/settings')} />
      </View>

      <View style={styles.stats}>
        <Stat label={t('home.stats.tasks')} value={String(openTasks.length)} icon="ListTodo" color="blue" onPress={() => router.push('/notes')} />
        <Stat label={t('home.stats.reminders')} value={String(reminders.length)} icon="Bell" color="rose" />
        <Stat
          label={net >= 0 ? t('home.stats.owed') : t('home.stats.owe')}
          value={formatMoney(Math.abs(net), currency, { compact: true })}
          icon="Wallet"
          color={net >= 0 ? 'green' : 'amber'}
          onPress={() => router.push('/spaces')}
        />
      </View>

      <SectionHeader title={t('home.quick.title')} />
      <View style={styles.quick}>
        {QUICK.map((q) => (
          <Pressable
            key={q.key}
            onPress={() => {
              haptic.tap();
              quick(q.route);
            }}
            style={({ pressed }) => [styles.quickItem, pressed && { opacity: 0.7 }]}
          >
            <IconTile name={q.icon} color={q.color} size={52} />
            <Text variant="smallStrong" center numberOfLines={1}>
              {t(`home.quick.${q.key}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      {isEmpty ? (
        <EmptyState icon="Sparkles" title={t('home.empty.title')} body={t('home.empty.body')} />
      ) : (
        <>
          {reminders.length > 0 ? (
            <>
              <SectionHeader title={t('home.reminders.title')} />
              <Card style={{ padding: 0 }}>
                {reminders.slice(0, 4).map((n, i) => (
                  <Pressable
                    key={n.id}
                    onPress={() => router.push(`/note/${n.id}`)}
                    style={[styles.reminder, i > 0 && styles.divider]}
                  >
                    <IconTile name="Bell" color={(n.reminderAt ?? 0) < Date.now() ? 'rose' : 'amber'} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStrong" numberOfLines={1}>
                        {n.title || t('notes.untitled')}
                      </Text>
                      <Text variant="small" tone={(n.reminderAt ?? 0) < Date.now() ? 'danger' : 'muted'}>
                        {formatWhen(n.reminderAt ?? 0)}
                      </Text>
                    </View>
                    <Icon name="ChevronRight" size={18} color={colors.inkFaint} />
                  </Pressable>
                ))}
              </Card>
            </>
          ) : null}

          {openTasks.length > 0 ? (
            <>
              <SectionHeader title={t('home.tasks.title')} action={t('common.seeAll')} onAction={() => router.push('/notes')} />
              <Card style={{ padding: 0 }}>
                {openTasks.slice(0, 5).map((it, i) => {
                  const list = notes.find((n) => n.id === it.noteId);
                  return (
                    <View key={it.id} style={[styles.task, i > 0 && styles.divider]}>
                      <Checkbox checked={false} color={paletteFor(list?.color).fg} onChange={() => updateItem(it.id, { done: true })} />
                      <Pressable style={{ flex: 1 }} onPress={() => router.push(`/note/${it.noteId}`)}>
                        <Text variant="body" numberOfLines={1}>
                          {it.text}
                        </Text>
                        <Text variant="small" tone="faint" numberOfLines={1}>
                          {list?.title || t('notes.untitledList')}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </Card>
            </>
          ) : null}

          {activity.length > 0 ? (
            <>
              <SectionHeader title={t('home.activity.title')} />
              <Card style={{ padding: 0 }}>
                {activity.map((a, i) => (
                  <Pressable key={a.id} onPress={() => router.push(a.href as never)} style={[styles.reminder, i > 0 && styles.divider]}>
                    <IconTile name={a.icon} color={a.color} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStrong" numberOfLines={1}>
                        {a.title}
                      </Text>
                      <Text variant="small" tone="muted" numberOfLines={1}>
                        {a.sub}
                      </Text>
                    </View>
                    <Text variant="small" tone="faint">
                      {formatAgo(a.ts)}
                    </Text>
                  </Pressable>
                ))}
              </Card>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function Stat({ label, value, icon, color, onPress }: { label: string; value: string; icon: string; color: string; onPress?: () => void }) {
  const p = paletteFor(color);
  return (
    <Pressable
      disabled={!onPress}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={[styles.stat, shadow.card]}
    >
      <View style={[styles.statIcon, { backgroundColor: p.bg }]}>
        <Icon name={icon} size={16} color={p.fg} />
      </View>
      <Text variant="title" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="small" tone="muted" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingTop: space.sm, paddingBottom: space.lg },
  stats: { flexDirection: 'row', gap: space.md },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.md,
    gap: 2,
  },
  statIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  quick: { flexDirection: 'row', justifyContent: 'space-between' },
  quickItem: { alignItems: 'center', gap: 8, width: '23%' },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingHorizontal: space.lg },
  task: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingHorizontal: space.lg },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
