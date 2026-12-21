import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { SpaceTile, useNetBalance } from '@/features/cards';
import { formatAgo, formatWhen, greetingKey, startOfToday } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors, paletteFor, radius, space } from '@/theme/tokens';
import { DotGrid, Rings } from '@/ui/Art';
import { Button } from '@/ui/Button';
import { CountUp } from '@/ui/CountUp';
import { Icon } from '@/ui/Icon';
import { Avatar, Checkbox, EmptyState, IconTile, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

const QUICK = [
  { key: 'scan', icon: 'ScanLine', route: '/scan' },
  { key: 'voice', icon: 'Mic', route: '/voice' },
  { key: 'expense', icon: 'ReceiptText', route: '/expense/new' },
  { key: 'list', icon: 'ListChecks', route: 'new-list' },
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
      ...notes.map((n) => ({ id: `n${n.id}`, ts: n.updatedAt, icon: n.kind === 'list' ? 'ListChecks' : 'StickyNote', title: n.title || t(n.kind === 'list' ? 'notes.untitledList' : 'notes.untitled'), sub: t(n.kind === 'list' ? 'home.activity.list' : 'home.activity.note'), href: `/note/${n.id}` })),
      ...expenses.map((e) => ({ id: `e${e.id}`, ts: e.updatedAt, icon: 'ReceiptText', title: e.title, sub: t('home.activity.expense', { amount: formatMoney(e.amount, currency) }), href: e.spaceId ? `/space/${e.spaceId}` : '/expenses' })),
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
          <Text variant="body" tone="muted" style={{ marginTop: 4 }}>
            {dateLine}
          </Text>
        </View>
        <Tap onPress={() => router.push('/settings')} accessibilityLabel={t('settings.title')} pressedScale={0.9}>
          <Avatar name={myName || t('home.friend')} size={44} color="slate" />
        </Tap>
      </View>

      <Hero
        hasSpaces={spaces.length > 0}
        openTasks={openTasks.length}
        dueToday={reminders.length}
        onPress={() => router.push(spaces.length > 0 ? '/spaces' : '/space/new')}
      />

      <View style={styles.quick}>
        {QUICK.map((q) => (
          <Tap key={q.key} onPress={() => quick(q.route)} pressedScale={0.94} style={styles.quickItem}>
            <Icon name={q.icon} size={24} color={colors.ink} strokeWidth={2} />
            <Text variant="smallStrong" numberOfLines={1}>
              {t(`home.quick.${q.key}`)}
            </Text>
          </Tap>
        ))}
      </View>

      {spaces.length > 0 ? (
        <>
          <SectionHeader title={t('home.spaces.title')} action={t('common.seeAll')} onAction={() => router.push('/spaces')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.xl }}>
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
          {reminders.length > 0 ? (
            <>
              <SectionHeader title={t('home.reminders.title')} />
              {reminders.slice(0, 4).map((n) => {
                const late = (n.reminderAt ?? 0) < Date.now();
                return (
                  <Tap key={n.id} onPress={() => router.push(`/note/${n.id}`)} pressedScale={0.985} style={styles.line}>
                    <IconTile name="Bell" color={late ? 'rose' : 'amber'} solid size={44} />
                    <View style={{ flex: 1 }}>
                      <Text variant="heading" numberOfLines={1}>
                        {n.title || t('notes.untitled')}
                      </Text>
                      <Text variant="small" tone={late ? 'danger' : 'muted'}>
                        {formatWhen(n.reminderAt ?? 0)}
                      </Text>
                    </View>
                    <Icon name="ChevronRight" size={18} color={colors.inkFaint} />
                  </Tap>
                );
              })}
            </>
          ) : null}

          {openTasks.length > 0 ? (
            <>
              <SectionHeader title={t('home.tasks.title')} action={t('common.seeAll')} onAction={() => router.push('/notes')} />
              {openTasks.slice(0, 5).map((it) => {
                const list = notes.find((n) => n.id === it.noteId);
                return (
                  <View key={it.id} style={styles.line}>
                    <Checkbox checked={false} onChange={() => updateItem(it.id, { done: true })} />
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
                );
              })}
            </>
          ) : null}

          {activity.length > 0 ? (
            <>
              <SectionHeader title={t('home.activity.title')} />
              {activity.map((a) => (
                <Tap key={a.id} onPress={() => router.push(a.href as never)} pressedScale={0.985} style={styles.line}>
                  <IconTile name={a.icon} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text variant="heading" numberOfLines={1}>
                      {a.title}
                    </Text>
                    <Text variant="small" tone="muted" numberOfLines={1}>
                      {a.sub}
                    </Text>
                  </View>
                  <Text variant="small" tone="faint">
                    {formatAgo(a.ts)}
                  </Text>
                </Tap>
              ))}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** The one dark, tactile moment on Home: your money position across every space. */
function Hero({ hasSpaces, openTasks, dueToday, onPress }: { hasSpaces: boolean; openTasks: number; dueToday: number; onPress: () => void }) {
  const t = useT();
  const currency = useSettings((s) => s.currency);
  const net = useNetBalance();
  const label = net === 0 ? t('home.hero.even') : net > 0 ? t('home.stats.owed') : t('home.stats.owe');

  return (
    <View style={styles.hero}>
      <View style={styles.heroDots} pointerEvents="none">
        <DotGrid width={420} height={320} />
      </View>
      <View style={styles.heroRings} pointerEvents="none">
        <Rings size={230} outline a="#FFFFFF" b="#FFFFFF" />
      </View>
      <Text variant="body" style={{ color: 'rgba(255,255,255,0.7)' }}>
        {hasSpaces ? label : t('home.hero.sub')}
      </Text>
      <CountUp
        value={Math.abs(net)}
        format={(n) => formatMoney(n, currency)}
        tone="inverse"
        style={{ marginTop: 2, marginBottom: space.lg }}
      />
      <View style={styles.pills}>
        <View style={styles.pill}>
          <Text variant="smallStrong" tone="inverse">
            {t('home.hero.tasks', { n: openTasks })}
          </Text>
        </View>
        <View style={styles.pill}>
          <Text variant="smallStrong" tone="inverse">
            {t('home.hero.due', { n: dueToday })}
          </Text>
        </View>
      </View>
      <Button label={hasSpaces ? t('home.hero.cta') : t('home.hero.start')} variant="brand" onPress={onPress} style={{ marginTop: space.xl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingTop: space.sm, paddingBottom: space.xl },
  hero: { backgroundColor: colors.night, borderRadius: radius.xl, padding: 22, overflow: 'hidden' },
  heroDots: { position: 'absolute', left: 0, top: 0 },
  heroRings: { position: 'absolute', right: -60, top: 6, opacity: 0.16 },
  pills: { flexDirection: 'row', gap: space.sm },
  pill: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.pill, paddingHorizontal: 14, height: 32, justifyContent: 'center' },
  quick: { flexDirection: 'row', gap: space.sm, marginTop: space.lg },
  quickItem: { flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, height: 88, alignItems: 'center', justifyContent: 'center', gap: 8 },
  strip: { marginHorizontal: -space.xl, flexGrow: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12 },
  listTag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
