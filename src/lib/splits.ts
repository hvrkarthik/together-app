/**
 * Expense-splitting maths. Pure functions, fully unit tested.
 * Amounts are integers in minor units.
 */
export type SplitMode = 'equal' | 'exact' | 'percent';

export interface Split {
  mode: SplitMode;
  /**
   * equal   -> memberId: 1 for participants (value ignored besides presence)
   * exact   -> memberId: amount in minor units
   * percent -> memberId: percentage (0-100, may be fractional)
   */
  shares: Record<string, number>;
}

export interface ExpenseLike {
  amount: number;
  paidBy: string | null;
  split: Split | null;
}

export interface SettlementLike {
  from: string;
  to: string;
  amount: number;
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

/** Distribute `total` by integer weights; remainder goes to the largest fractional parts. */
function allocate(total: number, weights: Record<string, number>): Record<string, number> {
  const ids = Object.keys(weights);
  const sum = ids.reduce((a, id) => a + weights[id], 0);
  const out: Record<string, number> = {};
  if (ids.length === 0 || sum <= 0) return out;
  let used = 0;
  const fracs: { id: string; frac: number }[] = [];
  for (const id of ids) {
    const exact = (total * weights[id]) / sum;
    const floor = Math.floor(exact);
    out[id] = floor;
    used += floor;
    fracs.push({ id, frac: exact - floor });
  }
  fracs.sort((a, b) => b.frac - a.frac || a.id.localeCompare(b.id));
  let rest = total - used;
  for (let i = 0; rest > 0; i = (i + 1) % fracs.length, rest--) out[fracs[i].id] += 1;
  return out;
}

/** What each participant owes for one expense. */
export function computeShares(amount: number, split: Split): Record<string, number> {
  const ids = Object.keys(split.shares);
  if (ids.length === 0) return {};
  switch (split.mode) {
    case 'equal':
      return allocate(amount, Object.fromEntries(ids.map((id) => [id, 1])));
    case 'percent':
      return allocate(amount, split.shares);
    case 'exact':
      return { ...split.shares };
  }
}

/** Check that a split is valid for the amount; returns the remaining difference (0 = valid). */
export function splitRemainder(amount: number, split: Split): number {
  if (split.mode === 'equal') return Object.keys(split.shares).length > 0 ? 0 : amount;
  if (split.mode === 'percent') {
    const pct = Object.values(split.shares).reduce((a, b) => a + b, 0);
    return Math.round((100 - pct) * 100) / 100;
  }
  const sum = Object.values(split.shares).reduce((a, b) => a + b, 0);
  return amount - sum;
}

/** Net balance per member: positive = is owed money, negative = owes money. */
export function computeBalances(
  memberIds: string[],
  expenses: ExpenseLike[],
  settlements: SettlementLike[] = [],
): Record<string, number> {
  const net: Record<string, number> = Object.fromEntries(memberIds.map((id) => [id, 0]));
  const add = (id: string, v: number) => {
    net[id] = (net[id] ?? 0) + v;
  };
  for (const e of expenses) {
    if (!e.paidBy || !e.split) continue;
    const shares = computeShares(e.amount, e.split);
    add(e.paidBy, e.amount);
    for (const [id, v] of Object.entries(shares)) add(id, -v);
  }
  for (const s of settlements) {
    add(s.from, s.amount); // payer reduces what they owe
    add(s.to, -s.amount);
  }
  return net;
}

/** Fewest-transfers settlement plan from net balances (greedy match of largest creditor/debtor). */
export function simplifyDebts(net: Record<string, number>): Transfer[] {
  const creditors = Object.entries(net)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, v }))
    .sort((a, b) => b.v - a.v);
  const debtors = Object.entries(net)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, v: -v }))
    .sort((a, b) => b.v - a.v);
  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < creditors.length && j < debtors.length) {
    const pay = Math.min(creditors[i].v, debtors[j].v);
    if (pay > 0) out.push({ from: debtors[j].id, to: creditors[i].id, amount: pay });
    creditors[i].v -= pay;
    debtors[j].v -= pay;
    if (creditors[i].v === 0) i++;
    if (debtors[j].v === 0) j++;
  }
  return out;
}
