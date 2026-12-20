import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { useCmsList, useT } from '@/cms';
import { NoteCard } from '@/features/cards';
import { ShareSpaceSheet } from '@/features/ShareSpaceSheet';
import { formatShortDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { computeBalances, computeShares, simplifyDebts } from '@/lib/splits';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors, radius, space } from '@/theme/tokens';
import { Button, IconButton } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Icon } from '@/ui/Icon';
import { Avatar, Badge, Card, EmptyState, Field, IconTile, Row, SectionHeader } from '@/ui/Primitives';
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

      <View style={styles.hero}>
        <IconTile name={sp.icon} color={sp.color} size={60} />
        <View style={{ flex: 1 }}>
          <Text variant="display" numberOfLines={2}>{sp.name}</Text>
          <Text variant="body" tone="muted">{t('spaces.memberCount', { count: members.length })}</Text>
        </View>
      </View>

      <View style={styles.segment}>
        {(['notes', 'expenses', 'people'] as Tab[]).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segItem, tab === k && { backgroundColor: colors.surface }]}>
            <Text variant="smallStrong" tone={tab === k ? 'ink' : 'muted'}>{t(`spaces.tabs.${k}`)}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'notes' ? (
        notes.length === 0 ? (
          <EmptyState icon="NotebookPen" title={t('spaces.notes.emptyTitle')} body={t('spaces.notes.emptyBody')} />
        ) : (
          <View style={{ gap: space.md }}>
            {notes.map((n) => <NoteCard key={n.id} note={n} onPress={() => router.push(`/note/${n.id}`)} />)}
          </View>
        )
      ) : null}

      {tab === 'expenses' ? (
        <>
          <Card style={{ gap: space.md }}>
            <View style={styles.totalRow}>
              <View>
                <Text variant="small" tone="muted">{t('spaces.expenses.total')}</Text>
                <Text variant="title">{formatMoney(total, currency)}</Text>
              </View>
              {me ? (
                <Badge
                  tone={(balances[me.id] ?? 0) >= 0 ? 'success' : 'warning'}
                  label={(balances[me.id] ?? 0) === 0 ? t('spaces.expenses.settledUp') : (balances[me.id] ?? 0) > 0 ? t('spaces.expenses.youAreOwed', { amount: formatMoney(balances[me.id], currency) }) : t('spaces.expenses.youOwe', { amount: formatMoney(-balances[me.id], currency) })}
                />
              ) : null}
            </View>
            {transfers.length > 0 ? (
              <View style={{ gap: space.sm }}>
                {transfers.map((tr) => (
                  <View key={`${tr.from}${tr.to}`} style={styles.transfer}>
                    <Avatar name={nameOf(tr.from)} size={30} />
                    <Icon name="ArrowRight" size={16} color={colors.inkFaint} />
                    <Avatar name={nameOf(tr.to)} size={30} />
                    <View style={{ flex: 1 }}>
                      <Text variant="smallStrong" numberOfLines={1}>{t('spaces.expenses.pays', { from: nameOf(tr.from), to: nameOf(tr.to) })}</Text>
                      <Text variant="small" tone="muted">{formatMoney(tr.amount, currency)}</Text>
                    </View>
                    <Button label={t('spaces.settle.cta')} small variant="soft" onPress={() => settle(tr.from, tr.to, tr.amount)} />
                  </View>
                ))}
              </View>
            ) : expenses.length > 0 ? (
              <View style={styles.allSettled}>
                <Icon name="CircleCheck" size={18} color={colors.success} />
                <Text variant="smallStrong" tone="success">{t('spaces.expenses.allSettled')}</Text>
              </View>
            ) : null}
          </Card>

          {expenses.length === 0 ? (
            <EmptyState icon="ReceiptText" title={t('spaces.expenses.emptyTitle')} body={t('spaces.expenses.emptyBody')} />
          ) : (
            <>
              <SectionHeader title={t('spaces.expenses.history')} />
              <Card style={{ padding: 0 }}>
                {expenses.map((e, i) => {
                  const myShare = me && e.split ? computeShares(e.amount, e.split)[me.id] ?? 0 : 0;
                  return (
                    <Row
                      key={e.id}
                      icon={categories.find((c) => c.key === e.category)?.icon ?? 'Receipt'}
                      color="amber"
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
              </Card>
            </>
          )}
        </>
      ) : null}

      {tab === 'people' ? (
        <>
          <Card style={{ padding: 0 }}>
            {members.map((m, i) => (
              <Row
                key={m.id}
                title={m.name + (m.isMe ? ` (${t('spaces.you')})` : '')}
                subtitle={
                  (balances[m.id] ?? 0) === 0
                    ? t('spaces.expenses.settledUp')
                    : (balances[m.id] ?? 0) > 0
                      ? t('spaces.expenses.isOwed', { amount: formatMoney(balances[m.id], currency) })
                      : t('spaces.expenses.owes', { amount: formatMoney(-balances[m.id], currency) })
                }
                trailing={<Avatar name={m.name} size={36} />}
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
          </Card>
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
        <View style={{ backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' }}>
          <Row icon="Share2" color="blue" title={t('share.title')} onPress={() => { setMore(false); setTimeout(() => setShare(true), 250); }} />
          <Row icon="Trash2" danger title={t('spaces.delete.cta')} onPress={confirmDelete} last />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.xl },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 3, marginBottom: space.lg },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 36, borderRadius: radius.sm + 1 },
  footer: { flexDirection: 'row', gap: space.sm, padding: space.xl, paddingTop: space.md, backgroundColor: colors.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  transfer: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.bg, borderRadius: radius.md, padding: space.sm + 2 },
  allSettled: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
