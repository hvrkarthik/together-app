import { computeShares } from './splits';
import type { Expense, Member } from '@/store/types';

/** What an expense actually cost *me* (personal expense = full amount, group = my share). */
export function myCost(e: Expense, members: Member[]): number {
  if (!e.spaceId || !e.split) return e.amount;
  const me = members.find((m) => m.spaceId === e.spaceId && m.isMe);
  if (!me) return 0;
  return computeShares(e.amount, e.split)[me.id] ?? 0;
}

export function monthKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}`;
}

export function totalsByCategory(list: { category: string; cost: number }[]): { category: string; total: number }[] {
  const map = new Map<string, number>();
  for (const x of list) map.set(x.category, (map.get(x.category) ?? 0) + x.cost);
  return [...map.entries()].map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
}

/** Last `n` months (oldest first) with total cost each. */
export function lastMonths(list: { spentAt: number; cost: number }[], n = 6, ref = Date.now()) {
  const out: { key: string; ts: number; total: number }[] = [];
  const base = new Date(ref);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    out.push({ key: monthKey(d.getTime()), ts: d.getTime(), total: 0 });
  }
  for (const x of list) {
    const slot = out.find((o) => o.key === monthKey(x.spentAt));
    if (slot) slot.total += x.cost;
  }
  return out;
}
