import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { SpaceTile, useNetBalance } from '@/features/cards';
import { formatAgo, formatWhen, greetingKey, startOfToday } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors, paletteFor, space } from '@/theme/tokens';
import { CountUp } from '@/ui/CountUp';
import { Icon } from '@/ui/Icon';
import { Avatar, Card, Checkbox, Divider, EmptyState, IconTile, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

const QUICK = [
  { key: 'scan', icon: 'ScanLine', color: 'blue', route: '/scan' },
  { key: 'voice', icon: 'Mic', color: 'rose', route: '/voice' },
  { key: 'expense', icon: 'ReceiptText', color: 'green', route: '/expense/new' },
  { key: 'list', icon: 'ListChecks', color: 'amber', route: 'new-list' },
] as const;

export default function Home() {
  const t = useT();
  const router = useRouter();
  const { notes, items, expenses, spaces, createNote, updateItem } = useData();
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

  const activity = useMemo(() => {
    const entries = [
      ...notes.map((n) => ({ id: `n${n.id}`, ts: n.updatedAt, icon: n.kind === 'list' ? 'ListChecks' : 'StickyNote', color: n.color as string, title: n.title || t(n.kind === 'list' ? 'notes.untitledList' : 'notes.untitled'), sub: t(n.kind === 'list' ? 'home.activity.list' : 'home.activity.note'), href: `/note/${n.id}` })),
      ...expenses.map((e) => ({ id: `e${e.id}`, ts: e.updatedAt, icon: 'ReceiptText', color: 'green', title: e.title, sub: t('home.activity.expense', { amount: formatMoney(e.amount, currency) }), href: e.spaceId ? `/space/${e.spaceId}` : '/expenses' })),
    ];
    return entries.sort((a, b) => b.ts - a.ts).slice(0, 4);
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
          <Text variant="display" numberOfLines={2}>
            {hello}
          </Text>
          <Text variant="small" tone="faint" style={{ marginTop: 3 }}>
            {dateLine}
          </Text>
        </View>
        <Tap onPress={() => router.push('/settings')} accessibilityLabel={t('settings.title')} pressedScale={0.9}>
          <Avatar name={myName || t('home.friend')} size={42} color="slate" />
        </Tap>
      </View>

      <Balance
        hasSpaces={spaces.length > 0}
        openTasks={openTasks.length}
        dueToday={reminders.length}
        onPress={() => router.push(spaces.length > 0 ? '/spaces' : '/space/new')}
      />

      <Card style={styles.quickCard}>
        <View style={styles.quick}>
          {QUICK.map((q) => (
            <Tap key={q.key} onPress={() => quick(q.route)} pressedScale={0.93} style={styles.quickItem}>
              <IconTile name={q.icon} color={q.color} size={46} />
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {t(`home.quick.${q.key}`)}
              </Text>
            </Tap>
          ))}
        </View>
      </Card>

      {spaces.length > 0 ? (
        <>
          <SectionHeader title={t('home.spaces.title')} action={t('common.seeAll')} onAction={() => router.push('/spaces')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.xl, paddingVertical: 4 }}>
            {spaces.map((s) => (
              <SpaceTile key={s.id} space={s} onPress={() => router.push(`/space/${s.id}`)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      {isEmpty ? (
        <EmptyState icon="Sparkles" title={t('home.empty.title')} body={t('home.empty.body')} />
      ) : (
        <>
          {reminders.length > 0 || openTasks.length > 0 ? (
            <>
              <SectionHeader
                title={t(reminders.length > 0 ? 'home.reminders.title' : 'home.tasks.title')}
                action={t('common.seeAll')}
                onAction={() => router.push('/notes')}
              />
              <Card style={styles.listCard}>
                {reminders.slice(0, 3).map((n, i, arr) => {
                  const late = (n.reminderAt ?? 0) < Date.now();
                  return (
                    <View key={n.id}>
                      <Tap onPress={() => router.push(`/note/${n.id}`)} pressedScale={0.99} style={styles.line}>
                        <IconTile name="Bell" color={late ? 'rose' : 'amber'} size={40} />
                        <View style={{ flex: 1 }}>
                          <Text variant="heading" numberOfLines={1}>
                            {n.title || t('notes.untitled')}
                          </Text>
                          <Text variant="small" tone={late ? 'danger' : 'muted'} style={{ marginTop: 1 }}>
                            {formatWhen(n.reminderAt ?? 0)}
                          </Text>
                        </View>
                        <Icon name="ChevronRight" size={17} color={colors.inkFaint} strokeWidth={2} />
                      </Tap>
                      {i < arr.length - 1 || openTasks.length > 0 ? <Divider /> : null}
                    </View>
                  );
                })}
                {openTasks.slice(0, 4).map((it, i, arr) => {
                  const list = notes.find((n) => n.id === it.noteId);
                  return (
                    <View key={it.id}>
                      <View style={styles.line}>
                        <View style={styles.checkSlot}>
                          <Checkbox checked={false} onChange={() => updateItem(it.id, { done: true })} />
                        </View>
                        <Tap style={{ flex: 1 }} silent pressedScale={0.99} onPress={() => router.push(`/note/${it.noteId}`)}>
                          <Text variant="heading" numberOfLines={1}>
                            {it.text}
                          </Text>
                          <View style={styles.listTag}>
                            <View style={[styles.dot, { backgroundColor: paletteFor(list?.color).solid }]} />
                            <Text variant="small" tone="muted" numberOfLines={1}>
                              {list?.title || t('notes.untitledList')}
                            </Text>
                          </View>
                        </Tap>
                      </View>
                      {i < arr.length - 1 ? <Divider /> : null}
                    </View>
                  );
                })}
              </Card>
            </>
          ) : null}

          {activity.length > 0 ? (
            <>
              <SectionHeader title={t('home.activity.title')} />
              <Card style={styles.listCard}>
                {activity.map((a, i) => (
                  <View key={a.id}>
                    <Tap onPress={() => router.push(a.href as never)} pressedScale={0.99} style={styles.line}>
                      <IconTile name={a.icon} color={a.color ?? 'slate'} size={40} />
                      <View style={{ flex: 1 }}>
                        <Text variant="heading" numberOfLines={1}>
                          {a.title}
                        </Text>
                        <Text variant="small" tone="muted" numberOfLines={1} style={{ marginTop: 1 }}>
                          {a.sub}
                        </Text>
                      </View>
                      <Text variant="caption" tone="faint">
                        {formatAgo(a.ts)}
                      </Text>
                    </Tap>
                    {i < activity.length - 1 ? <Divider /> : null}
                  </View>
                ))}
              </Card>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** Your money position across every space, set like a statement line. */
function Balance({ hasSpaces, openTasks, dueToday, onPress }: { hasSpaces: boolean; openTasks: number; dueToday: number; onPress: () => void }) {
  const t = useT();
  const currency = useSettings((s) => s.currency);
  const net = useNetBalance();
  const label = net === 0 ? t('home.hero.even') : net > 0 ? t('home.stats.owed') : t('home.stats.owe');
  const tone = net > 0 ? colors.success : net < 0 ? colors.danger : colors.ink;

  return (
    <Card style={styles.balance}>
      <View style={styles.balanceHead}>
        <Text variant="smallStrong" tone="muted">
          {hasSpaces ? label : t('home.hero.sub')}
        </Text>
        {hasSpaces && net !== 0 ? <View style={[styles.statusDot, { backgroundColor: tone }]} /> : null}
      </View>
      <CountUp value={Math.abs(net)} format={(n) => formatMoney(n, currency)} style={{ marginTop: 6, color: tone }} />
      <View style={{ marginTop: space.lg, marginHorizontal: -space.lg }}>
        <Divider />
      </View>
      <Tap onPress={onPress} pressedScale={0.99} accessibilityRole="button" style={styles.balanceFoot}>
        <Text variant="small" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
          {t('home.hero.tasks', { n: openTasks })} · {t('home.hero.due', { n: dueToday })}
        </Text>
        <Text variant="smallStrong">{hasSpaces ? t('home.hero.cta') : t('home.hero.start')}</Text>
        <Icon name="ChevronRight" size={16} color={colors.ink} strokeWidth={2} />
      </Tap>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingTop: space.sm, paddingBottom: space.lg },
  balance: { paddingBottom: 0 },
  balanceHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  balanceFoot: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 13 },
  quickCard: { marginTop: space.md, paddingVertical: space.lg, paddingHorizontal: space.sm },
  quick: { flexDirection: 'row' },
  quickItem: { flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  listCard: { padding: 0, paddingHorizontal: space.lg },
  strip: { marginHorizontal: -space.xl, flexGrow: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 13 },
  checkSlot: { width: 40, alignItems: 'center' },
  listTag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
});
