import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { useCmsList, useT } from '@/cms';
import { NoteCard } from '@/features/cards';
import { ShareSpaceSheet } from '@/features/ShareSpaceSheet';
import { formatShortDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { computeBalances, computeShares, simplifyDebts } from '@/lib/splits';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors, paletteFor, radius, space } from '@/theme/tokens';
import { CardArt } from '@/ui/Art';
import { Tap } from '@/ui/Tap';
import { Button, IconButton } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Icon } from '@/ui/Icon';
import { Avatar, Badge, EmptyState, Field, IconTile, Row, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';

type Tab = 'notes' | 'expenses' | 'people';

export default function SpaceDetail() {
  const t = useT();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const currency = useSettings((s) => s.currency);
  const categories = useCmsList<{ key: string; icon: string }>('expenses.categoryList');
  const [tab, setTab] = useState<Tab>('notes');
  const [share, setShare] = useState(false);
  const [more, setMore] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');

  const sp = data.spaces.find((s) => s.id === id);
  const members = data.members.filter((m) => m.spaceId === id);
  const notes = data.notes.filter((n) => n.spaceId === id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  const expenses = data.expenses.filter((e) => e.spaceId === id);
  const settlements = data.settlements.filter((s) => s.spaceId === id);
  const me = members.find((m) => m.isMe);
  const nameOf = (mid: string | null) => (mid ? members.find((m) => m.id === mid)?.name ?? '?' : '?');

  const balances = useMemo(
    () => computeBalances(members.map((m) => m.id), expenses, settlements),
    [members, expenses, settlements],
  );
  const transfers = useMemo(() => simplifyDebts(balances), [balances]);
  const total = expenses.reduce((a, e) => a + e.amount, 0);

  if (!sp) {
    return (
      <Screen>
        <Header back backLabel={t('common.back')} />
        <EmptyState icon="SearchX" title={t('spaces.notFound')} body="" />
      </Screen>
    );
  }
  async function addNote(kind: 'note' | 'list') {
    const nid = await data.createNote({ kind, spaceId: sp!.id, color: sp!.color });
    router.push(`/note/${nid}`);
  }

  function settle(from: string, to: string, amount: number) {
    Alert.alert(t('spaces.settle.title'), t('spaces.settle.body', { from: nameOf(from), to: nameOf(to), amount: formatMoney(amount, currency) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('spaces.settle.confirm'), onPress: () => data.addSettlement({ spaceId: sp!.id, from, to, amount }) },
    ]);
  }

  function confirmDelete() {
    setMore(false);
    Alert.alert(t('spaces.delete.title'), t('spaces.delete.body', { name: sp!.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => { await data.deleteSpace(sp!.id); router.back(); } },
    ]);
  }

  return (
    <Screen
      footer={
        tab === 'people' ? null : (
          <View style={styles.footer}>
            {tab === 'notes' ? (
              <>
                <Button label={t('spaces.addNote')} icon="Plus" style={{ flex: 1 }} onPress={() => addNote('note')} />
                <Button label={t('spaces.addList')} icon="ListChecks" variant="secondary" style={{ flex: 1 }} onPress={() => addNote('list')} />
              </>
            ) : (
              <Button label={t('spaces.addExpense')} icon="Plus" full onPress={() => router.push({ pathname: '/expense/new', params: { spaceId: sp.id } })} />
            )}
          </View>
        )
      }
    >
      <Header
        back
        backLabel={t('common.back')}
        right={
          <>
            <IconButton icon="Share2" label={t('share.title')} onPress={() => setShare(true)} />
            <IconButton icon="Ellipsis" label={t('common.more')} onPress={() => setMore(true)} />
          </>
        }
      />

      <View style={[styles.hero, { backgroundColor: paletteFor(sp.color).solid }]}>
        <View style={styles.heroArt} pointerEvents="none">
          <CardArt color={paletteFor(sp.color).onSolid} size={260} />
        </View>
        <IconTile name={sp.icon} color="slate" size={48} />
        <View style={{ marginTop: space.xl }}>
          <Text variant="display" numberOfLines={2} style={{ color: paletteFor(sp.color).onSolid }}>{sp.name}</Text>
          <View style={styles.heroMeta}>
            <View style={styles.stack}>
              {members.slice(0, 5).map((m, k) => (
                <View key={m.id} style={{ marginLeft: k === 0 ? 0 : -10 }}>
                  <Avatar name={m.name} size={28} color="slate" ring={paletteFor(sp.color).solid} />
                </View>
              ))}
            </View>
            <Text variant="smallStrong" style={{ color: paletteFor(sp.color).onSolid, opacity: 0.85 }}>{t('spaces.memberCount', { count: members.length })}</Text>
          </View>
        </View>
      </View>

      <View style={styles.tabs}>
        {(['notes', 'expenses', 'people'] as Tab[]).map((k) => (
          <Tap key={k} onPress={() => setTab(k)} pressedScale={0.95} style={styles.tabItem}>
            <Text variant="heading" tone={tab === k ? 'ink' : 'faint'}>{t(`spaces.tabs.${k}`)}</Text>
            <View style={[styles.tabBar, tab === k && { backgroundColor: colors.brand }]} />
          </Tap>
        ))}
      </View>
      {tab === 'notes' ? (
        notes.length === 0 ? (
          <EmptyState icon="NotebookPen" title={t('spaces.notes.emptyTitle')} body={t('spaces.notes.emptyBody')} />
        ) : (
          <View>
            {notes.map((n) => <NoteCard key={n.id} note={n} onPress={() => router.push(`/note/${n.id}`)} />)}
          </View>
        )
      ) : null}

      {tab === 'expenses' ? (
        <>
          <View style={styles.summary}>
            <Text variant="small" tone="muted">{t('spaces.expenses.total')}</Text>
            <Text variant="hero" style={{ fontSize: 44, lineHeight: 48 }}>{formatMoney(total, currency)}</Text>
            {me ? (
              <View style={{ marginTop: space.sm }}>
                <Badge
                  tone={(balances[me.id] ?? 0) === 0 ? 'muted' : (balances[me.id] ?? 0) > 0 ? 'success' : 'warning'}
                  label={(balances[me.id] ?? 0) === 0 ? t('spaces.expenses.settledUp') : (balances[me.id] ?? 0) > 0 ? t('spaces.expenses.youAreOwed', { amount: formatMoney(balances[me.id], currency) }) : t('spaces.expenses.youOwe', { amount: formatMoney(-balances[me.id], currency) })}
                />
              </View>
            ) : null}
          </View>
          {transfers.length > 0 ? (
            <View style={styles.transfers}>
              {transfers.map((tr) => (
                <View key={`${tr.from}${tr.to}`} style={styles.transfer}>
                  <View style={styles.pair}>
                    <Avatar name={nameOf(tr.from)} size={36} ring={colors.surfaceAlt} />
                    <View style={{ marginLeft: -10 }}><Avatar name={nameOf(tr.to)} size={36} ring={colors.surfaceAlt} /></View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong" numberOfLines={1}>{t('spaces.expenses.pays', { from: nameOf(tr.from), to: nameOf(tr.to) })}</Text>
                    <Text variant="small" tone="muted">{formatMoney(tr.amount, currency)}</Text>
                  </View>
                  <Button label={t('spaces.settle.cta')} small variant="secondary" onPress={() => settle(tr.from, tr.to, tr.amount)} />
                </View>
              ))}
            </View>
          ) : expenses.length > 0 ? (
            <View style={styles.allSettled}>
              <Icon name="CircleCheck" size={20} color={colors.success} />
              <Text variant="bodyStrong" tone="success">{t('spaces.expenses.allSettled')}</Text>
            </View>
          ) : null}

          {expenses.length === 0 ? (
            <EmptyState icon="ReceiptText" title={t('spaces.expenses.emptyTitle')} body={t('spaces.expenses.emptyBody')} />
          ) : (
            <>
              <SectionHeader title={t('spaces.expenses.history')} />
              <View>
                {expenses.map((e, i) => {
                  const myShare = me && e.split ? computeShares(e.amount, e.split)[me.id] ?? 0 : 0;
                  return (
                    <Row
                      key={e.id}
                      icon={categories.find((c) => c.key === e.category)?.icon ?? 'Receipt'}
                      color="amber"
                      flat
                      title={e.title}
                      subtitle={t('spaces.expenses.paidBy', { name: nameOf(e.paidBy), date: formatShortDate(e.spentAt) })}
                      last={i === expenses.length - 1}
                      onPress={() => router.push({ pathname: '/expense/new', params: { id: e.id } })}
                      trailing={
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text variant="bodyStrong">{formatMoney(e.amount, currency)}</Text>
                          {me && e.split ? <Text variant="small" tone="muted">{t('spaces.expenses.yourShare', { amount: formatMoney(myShare, currency) })}</Text> : null}
                        </View>
                      }
                    />
                  );
                })}
              </View>
            </>
          )}
        </>
      ) : null}

      {tab === 'people' ? (
        <>
          <View>
            {members.map((m, i) => (
              <Row
                key={m.id}
                flat
                title={m.name + (m.isMe ? ` (${t('spaces.you')})` : '')}
                subtitle={
                  (balances[m.id] ?? 0) === 0
                    ? t('spaces.expenses.settledUp')
                    : (balances[m.id] ?? 0) > 0
                      ? t('spaces.expenses.isOwed', { amount: formatMoney(balances[m.id], currency) })
                      : t('spaces.expenses.owes', { amount: formatMoney(-balances[m.id], currency) })
                }
                trailing={<Avatar name={m.name} size={40} />}
                last={i === members.length - 1}
                onPress={() => {
                  if (m.isMe) return;
                  Alert.alert(m.name, undefined, [
                    { text: t('spaces.people.thisIsMe'), onPress: () => data.claimMember(sp.id, m.id) },
                    { text: t('spaces.people.remove'), style: 'destructive', onPress: () => data.removeMember(m.id) },
                    { text: t('common.cancel'), style: 'cancel' },
                  ]);
                }}
              />
            ))}
          </View>
          <View style={{ marginTop: space.lg, gap: space.sm }}>
            {adding ? (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Field autoFocus value={newName} onChangeText={setNewName} placeholder={t('spaces.form.addPerson')} autoCapitalize="words" />
                </View>
                <Button
                  label={t('common.add')}
                  onPress={async () => {
                    if (newName.trim()) await data.addMember(sp.id, newName.trim());
                    setNewName('');
                    setAdding(false);
                  }}
                />
              </View>
            ) : (
              <Button label={t('spaces.people.add')} icon="UserPlus" variant="secondary" onPress={() => setAdding(true)} />
            )}
            <Button label={t('spaces.people.invite')} icon="QrCode" variant="soft" onPress={() => setShare(true)} />
          </View>
        </>
      ) : null}

      <ShareSpaceSheet spaceId={sp.id} visible={share} onClose={() => setShare(false)} />
      <Sheet visible={more} onClose={() => setMore(false)}>
        <View>
          <Row flat solid icon="Share2" color="blue" title={t('share.title')} onPress={() => { setMore(false); setTimeout(() => setShare(true), 250); }} />
          <Row flat solid icon="Trash2" danger title={t('spaces.delete.cta')} onPress={confirmDelete} last />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: 22, overflow: 'hidden', marginBottom: space.xl, minHeight: 190, justifyContent: 'space-between' },
  heroArt: { position: 'absolute', right: -70, top: -60 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md },
  stack: { flexDirection: 'row', alignItems: 'center' },
  tabs: { flexDirection: 'row', gap: space.xl, marginBottom: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  tabItem: { paddingTop: 6, gap: 10 },
  tabBar: { height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  footer: { flexDirection: 'row', gap: space.sm, padding: space.xl, paddingTop: space.md, backgroundColor: colors.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  summary: { gap: 2, marginBottom: space.lg },
  transfers: { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, padding: space.sm },
  transfer: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  pair: { flexDirection: 'row', alignItems: 'center' },
  allSettled: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.successSoft, borderRadius: radius.md, padding: space.md },
});
