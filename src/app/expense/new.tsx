import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useCmsList, useT } from '@/cms';
import { formatMoney, fromMinor, toMinor, CURRENCIES } from '@/lib/money';
import { computeShares, splitRemainder, Split, SplitMode } from '@/lib/splits';
import { useData } from '@/store/data';
import { useDraft } from '@/store/draft';
import { useSettings } from '@/store/settings';
import { colors, fonts, radius, shadow, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Icon } from '@/ui/Icon';
import { Avatar, Checkbox, Chip, Field } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

interface Category { key: string; icon: string; label: string }

const MODES: SplitMode[] = ['equal', 'exact', 'percent'];

export default function ExpenseForm() {
  const t = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; spaceId?: string; amount?: string; title?: string }>();
  const { spaces, members, expenses, addExpense, updateExpense, deleteExpense } = useData();
  const currency = useSettings((s) => s.currency);
  const categories = useCmsList<Category>('expenses.categoryList');
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '₹';

  const editing = params.id ? expenses.find((e) => e.id === params.id) : undefined;

  const [spaceId, setSpaceId] = useState<string | null>(editing ? editing.spaceId : params.spaceId ?? null);
  const [amountText, setAmountText] = useState(editing ? String(fromMinor(editing.amount)) : params.amount ?? '');
  const [title, setTitle] = useState(editing?.title ?? params.title ?? '');
  const [category, setCategory] = useState(editing?.category ?? 'food');
  const sMembers = useMemo(() => members.filter((m) => m.spaceId === spaceId), [members, spaceId]);
  const me = sMembers.find((m) => m.isMe);
  const [paidBy, setPaidBy] = useState<string | null>(editing?.paidBy ?? null);
  const [mode, setMode] = useState<SplitMode>(editing?.split?.mode ?? 'equal');
  const [shares, setShares] = useState<Record<string, string>>(() => {
    if (!editing?.split) return {};
    return Object.fromEntries(
      Object.entries(editing.split.shares).map(([k, v]) => [k, editing.split!.mode === 'exact' ? String(fromMinor(v)) : String(v)]),
    );
  });
  const [included, setIncluded] = useState<Record<string, boolean>>(() =>
    editing?.split ? Object.fromEntries(Object.keys(editing.split.shares).map((k) => [k, true])) : {},
  );

  // Pick up a bill scanned in the scanner.
  useFocusEffect(
    React.useCallback(() => {
      const d = useDraft.getState().expense;
      if (d) {
        if (d.amount) setAmountText(d.amount);
        if (d.title) setTitle(d.title);
        useDraft.getState().setExpense(null);
      }
    }, []),
  );

  const amount = toMinor(amountText);
  const payer = paidBy ?? me?.id ?? sMembers[0]?.id ?? null;
  const isIncluded = (id: string) => (id in included ? included[id] : true);

  const split: Split | null = useMemo(() => {
    if (!spaceId) return null;
    const ids = sMembers.filter((m) => isIncluded(m.id)).map((m) => m.id);
    if (mode === 'equal') return { mode, shares: Object.fromEntries(ids.map((id) => [id, 1])) };
    return {
      mode,
      shares: Object.fromEntries(
        ids.map((id) => {
          const raw = parseFloat(shares[id] ?? '');
          const n = Number.isFinite(raw) ? raw : 0;
          return [id, mode === 'exact' ? toMinor(n) : n];
        }),
      ),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spaceId, sMembers, mode, shares, included]);

  const remainder = split ? splitRemainder(amount, split) : 0;
  const preview = split && amount > 0 ? computeShares(amount, split) : {};
  const valid = amount > 0 && title.trim().length > 0 && (!spaceId || (split && Object.keys(split.shares).length > 0 && (mode === 'equal' || remainder === 0)));

  async function save() {
    const base = {
      spaceId,
      title: title.trim(),
      amount,
      category,
      paidBy: spaceId ? payer : null,
      split: spaceId ? split : null,
      spentAt: editing?.spentAt ?? Date.now(),
    };
    if (editing) await updateExpense(editing.id, base);
    else await addExpense(base);
    router.back();
  }

  function remove() {
    if (!editing) return;
    Alert.alert(t('expenses.delete.title'), t('expenses.delete.body'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => { await deleteExpense(editing.id); router.back(); } },
    ]);
  }

  return (
    <Screen
      keyboard
      footer={
        <View style={styles.footer}>
          <Button label={editing ? t('common.save') : t('expenses.add')} full disabled={!valid} onPress={save} />
        </View>
      }
    >
      <Header
        title={editing ? t('expenses.edit') : t('expenses.new')}
        back
        backLabel={t('common.back')}
        right={editing ? <Button label={t('common.delete')} variant="ghost" small onPress={remove} /> : undefined}
      />

      <View style={styles.amountWrap}>
        <Text variant="caption" tone="muted">{t('expenses.amount')}</Text>
        <View style={styles.amountRow}>
          <Text style={styles.symbol}>{symbol}</Text>
          <TextInput
            value={amountText}
            onChangeText={(v) => setAmountText(v.replace(/[^0-9.]/g, ''))}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.borderStrong}
            style={[styles.amountInput, { width: Math.max(64, (amountText.length || 1) * 31 + 12) }]}
            autoFocus={!editing}
            accessibilityLabel={t('expenses.amount')}
          />
        </View>
      </View>

      <View style={{ gap: space.xl }}>
        <Field label={t('expenses.what')} value={title} onChangeText={setTitle} placeholder={t('expenses.whatPlaceholder')} autoCapitalize="sentences" />

        <View style={{ gap: 8 }}>
          <Text variant="smallStrong" tone="muted">{t('expenses.category')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ marginHorizontal: -space.xl }}>
            <View style={{ width: space.xl - space.sm }} />
            {categories.map((c) => (
              <Chip key={c.key} label={c.label} icon={c.icon} selected={category === c.key} onPress={() => setCategory(c.key)} />
            ))}
            <View style={{ width: space.xl - space.sm }} />
          </ScrollView>
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="smallStrong" tone="muted">{t('expenses.where')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ marginHorizontal: -space.xl }}>
            <View style={{ width: space.xl - space.sm }} />
            <Chip label={t('expenses.personal')} icon="User" selected={!spaceId} onPress={() => { setSpaceId(null); setPaidBy(null); }} />
            {spaces.map((s) => (
              <Chip key={s.id} label={s.name} icon={s.icon} selected={spaceId === s.id} onPress={() => { setSpaceId(s.id); setPaidBy(null); setIncluded({}); setShares({}); }} />
            ))}
            <View style={{ width: space.xl - space.sm }} />
          </ScrollView>
        </View>

        {spaceId ? (
          <>
            <View style={{ gap: 8 }}>
              <Text variant="smallStrong" tone="muted">{t('expenses.paidBy')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {sMembers.map((m) => (
                  <Chip key={m.id} label={m.isMe ? t('spaces.you') : m.name} selected={payer === m.id} onPress={() => setPaidBy(m.id)} />
                ))}
              </View>
            </View>

            <View style={{ gap: space.md }}>
              <Text variant="smallStrong" tone="muted">{t('expenses.splitBetween')}</Text>
              <View style={styles.segment}>
                {MODES.map((m) => (
                  <Pressable key={m} onPress={() => setMode(m)} style={[styles.segItem, mode === m && { backgroundColor: colors.surface }]}>
                    <Text variant="smallStrong" tone={mode === m ? 'ink' : 'muted'}>{t(`expenses.modes.${m}`)}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.splitCard}>
                {sMembers.map((m, i) => (
                  <View key={m.id} style={[styles.splitRow, i > 0 && styles.divider]}>
                    <Checkbox checked={isIncluded(m.id)} onChange={(v) => setIncluded((x) => ({ ...x, [m.id]: v }))} />
                    <Avatar name={m.name} size={30} />
                    <Text variant="body" style={{ flex: 1 }} numberOfLines={1}>{m.isMe ? t('spaces.you') : m.name}</Text>
                    {mode !== 'equal' && isIncluded(m.id) ? (
                      <View style={styles.shareInputWrap}>
                        {mode === 'exact' ? <Text variant="small" tone="muted">{symbol}</Text> : null}
                        <TextInput
                          value={shares[m.id] ?? ''}
                          onChangeText={(v) => setShares((x) => ({ ...x, [m.id]: v.replace(/[^0-9.]/g, '') }))}
                          keyboardType="decimal-pad"
                          placeholder="0"
                          placeholderTextColor={colors.inkFaint}
                          style={styles.shareInput}
                          accessibilityLabel={m.name}
                        />
                        {mode === 'percent' ? <Text variant="small" tone="muted">%</Text> : null}
                      </View>
                    ) : (
                      <Text variant="bodyStrong" tone={isIncluded(m.id) ? 'ink' : 'faint'}>
                        {isIncluded(m.id) && amount > 0 ? formatMoney(preview[m.id] ?? 0, currency) : '—'}
                      </Text>
                    )}
                  </View>
                ))}
              </View>

              {mode !== 'equal' && amount > 0 ? (
                <View style={styles.hint}>
                  <Icon name={remainder === 0 ? 'CircleCheck' : 'CircleAlert'} size={16} color={remainder === 0 ? colors.success : colors.warning} />
                  <Text variant="small" tone={remainder === 0 ? 'success' : 'warning'}>
                    {remainder === 0
                      ? t('expenses.splitOk')
                      : mode === 'percent'
                        ? t('expenses.percentLeft', { value: remainder })
                        : t('expenses.amountLeft', { amount: formatMoney(Math.abs(remainder), currency) })}
                  </Text>
                </View>
              ) : null}
            </View>
          </>
        ) : null}

        {!editing ? (
          <Button label={t('expenses.scanBill')} icon="ScanText" variant="soft" onPress={() => router.push({ pathname: '/scan', params: { mode: 'bill' } })} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { padding: space.xl, paddingTop: space.md, backgroundColor: colors.bg },
  amountWrap: { alignItems: 'center', paddingVertical: space.xl, gap: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  symbol: { fontFamily: fonts.light, fontSize: 32, color: colors.inkFaint },
  amountInput: { fontFamily: fonts.light, fontSize: 56, color: colors.ink, textAlign: 'center', padding: 0 },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 36, borderRadius: radius.pill },
  splitCard: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, ...shadow.card },
  splitRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingHorizontal: space.lg },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  shareInputWrap: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, paddingHorizontal: 10, height: 38, width: 112 },
  shareInput: { width: 64, fontFamily: fonts.mono, fontSize: 15, color: colors.ink, textAlign: 'right', padding: 0 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
