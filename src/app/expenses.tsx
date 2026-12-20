import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCmsList, useT } from '@/cms';
import { formatMonth, formatShortDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { lastMonths, monthKey, myCost, totalsByCategory } from '@/lib/report';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors, palette, radius, space } from '@/theme/tokens';
import { Button, IconButton } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Card, EmptyState, Row, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

interface Category { key: string; icon: string; label: string }

export default function ExpensesReport() {
  const t = useT();
  const router = useRouter();
  const { expenses, members } = useData();
  const currency = useSettings((s) => s.currency);
  const categories = useCmsList<Category>('expenses.categoryList');
  const [offset, setOffset] = useState(0); // months back from now

  const ref = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() - offset, 15).getTime();
  }, [offset]);

  const costs = useMemo(() => expenses.map((e) => ({ e, cost: myCost(e, members) })), [expenses, members]);
  const monthItems = costs.filter((c) => monthKey(c.e.spentAt) === monthKey(ref));
  const total = monthItems.reduce((a, c) => a + c.cost, 0);
  const byCat = totalsByCategory(monthItems.map((c) => ({ category: c.e.category, cost: c.cost })));
  const months = lastMonths(costs.map((c) => ({ spentAt: c.e.spentAt, cost: c.cost })), 6, ref);
  const maxMonth = Math.max(1, ...months.map((m) => m.total));
  const label = (key: string) => categories.find((c) => c.key === key)?.label ?? key;

  return (
    <Screen footer={<View style={styles.footer}><Button label={t('expenses.add')} icon="Plus" full onPress={() => router.push('/expense/new')} /></View>}>
      <Header title={t('expenses.report.title')} back backLabel={t('common.back')} />

      <View style={styles.monthNav}>
        <IconButton icon="ChevronLeft" label={t('expenses.report.prev')} onPress={() => setOffset((o) => o + 1)} />
        <Text variant="heading">{formatMonth(ref)}</Text>
        <IconButton icon="ChevronRight" label={t('expenses.report.next')} onPress={() => setOffset((o) => Math.max(0, o - 1))} />
      </View>

      <Card style={{ gap: space.lg }}>
        <View>
          <Text variant="small" tone="muted">{t('expenses.report.spent')}</Text>
          <Text variant="display">{formatMoney(total, currency)}</Text>
        </View>
        <View style={styles.bars}>
          {months.map((m) => (
            <View key={m.key} style={styles.barCol}>
              <View style={styles.barTrack}>
                <View style={[styles.bar, { height: `${Math.max(4, (m.total / maxMonth) * 100)}%`, backgroundColor: m.key === monthKey(ref) ? colors.primary : colors.borderStrong }]} />
              </View>
              <Text variant="caption" tone={m.key === monthKey(ref) ? 'ink' : 'faint'} style={{ textTransform: 'none', letterSpacing: 0 }}>
                {new Date(m.ts).toLocaleDateString([], { month: 'short' })}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {byCat.length > 0 ? (
        <>
          <SectionHeader title={t('expenses.report.byCategory')} />
          <Card style={{ gap: space.md }}>
            {byCat.map((c, i) => (
              <View key={c.category} style={{ gap: 6 }}>
                <View style={styles.catRow}>
                  <Text variant="bodyStrong">{label(c.category)}</Text>
                  <Text variant="bodyStrong">{formatMoney(c.total, currency)}</Text>
                </View>
                <View style={styles.catTrack}>
                  <View style={[styles.catFill, { width: `${(c.total / (byCat[0].total || 1)) * 100}%`, backgroundColor: palette[i % palette.length].fg }]} />
                </View>
              </View>
            ))}
          </Card>

          <SectionHeader title={t('expenses.report.transactions')} />
          <Card style={{ padding: 0 }}>
            {monthItems.map(({ e, cost }, i) => (
              <Row
                key={e.id}
                icon={categories.find((c) => c.key === e.category)?.icon ?? 'Receipt'}
                color="amber"
                title={e.title}
                subtitle={formatShortDate(e.spentAt)}
                last={i === monthItems.length - 1}
                onPress={() => router.push({ pathname: '/expense/new', params: { id: e.id } })}
                trailing={<Text variant="bodyStrong">{formatMoney(cost, currency)}</Text>}
              />
            ))}
          </Card>
        </>
      ) : (
        <EmptyState icon="ChartNoAxesColumn" title={t('expenses.report.emptyTitle')} body={t('expenses.report.emptyBody')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { padding: space.xl, paddingTop: space.md, backgroundColor: colors.bg },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, height: 110 },
  barCol: { flex: 1, alignItems: 'center', gap: 6, height: '100%' },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '62%', borderRadius: 6 },
  catRow: { flexDirection: 'row', justifyContent: 'space-between' },
  catTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  catFill: { height: 6, borderRadius: 3 },
});
