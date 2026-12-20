import { computeBalances, computeShares, simplifyDebts, splitRemainder } from '../src/lib/splits';
import { formatMoney, toMinor } from '../src/lib/money';

describe('computeShares', () => {
  it('splits ₹2,400 equally between four people', () => {
    const shares = computeShares(240000, { mode: 'equal', shares: { a: 1, b: 1, c: 1, d: 1 } });
    expect(Object.values(shares)).toEqual([60000, 60000, 60000, 60000]);
  });

  it('never loses a paisa on uneven splits', () => {
    const shares = computeShares(10000, { mode: 'equal', shares: { a: 1, b: 1, c: 1 } });
    expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBe(10000);
    expect(Math.max(...Object.values(shares)) - Math.min(...Object.values(shares))).toBeLessThanOrEqual(1);
  });

  it('splits by percentage and keeps the total', () => {
    const shares = computeShares(33333, { mode: 'percent', shares: { a: 50, b: 30, c: 20 } });
    expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBe(33333);
    expect(shares.a).toBeGreaterThan(shares.b);
  });

  it('uses exact amounts as given', () => {
    expect(computeShares(1000, { mode: 'exact', shares: { a: 700, b: 300 } })).toEqual({ a: 700, b: 300 });
  });
});

describe('splitRemainder', () => {
  it('reports what is still unassigned', () => {
    expect(splitRemainder(1000, { mode: 'exact', shares: { a: 600, b: 300 } })).toBe(100);
    expect(splitRemainder(1000, { mode: 'percent', shares: { a: 60, b: 40 } })).toBe(0);
    expect(splitRemainder(1000, { mode: 'percent', shares: { a: 60 } })).toBe(40);
  });
});

describe('balances and settlements', () => {
  const split = (ids: string[]) => ({ mode: 'equal' as const, shares: Object.fromEntries(ids.map((i) => [i, 1])) });

  it('credits the payer and debits participants', () => {
    const net = computeBalances(['a', 'b', 'c', 'd'], [{ amount: 240000, paidBy: 'a', split: split(['a', 'b', 'c', 'd']) }]);
    expect(net).toEqual({ a: 180000, b: -60000, c: -60000, d: -60000 });
  });

  it('nets out to zero overall', () => {
    const net = computeBalances(
      ['a', 'b', 'c'],
      [
        { amount: 9000, paidBy: 'a', split: split(['a', 'b', 'c']) },
        { amount: 4500, paidBy: 'b', split: split(['a', 'b']) },
      ],
    );
    expect(Object.values(net).reduce((x, y) => x + y, 0)).toBe(0);
  });

  it('applies recorded settlements', () => {
    const exp = [{ amount: 10000, paidBy: 'a', split: split(['a', 'b']) }];
    const before = computeBalances(['a', 'b'], exp);
    expect(before).toEqual({ a: 5000, b: -5000 });
    const after = computeBalances(['a', 'b'], exp, [{ from: 'b', to: 'a', amount: 5000 }]);
    expect(after).toEqual({ a: 0, b: 0 });
  });

  it('simplifies to the fewest transfers', () => {
    const transfers = simplifyDebts({ a: 3000, b: -1000, c: -2000 });
    expect(transfers).toHaveLength(2);
    expect(transfers.reduce((s, t) => s + t.amount, 0)).toBe(3000);
    expect(transfers.every((t) => t.to === 'a')).toBe(true);
  });

  it('chains debts without extra payments', () => {
    // a owes b 10, b owes c 10  ->  a pays c 10
    const net = computeBalances(
      ['a', 'b', 'c'],
      [
        { amount: 1000, paidBy: 'b', split: { mode: 'exact', shares: { a: 1000 } } },
        { amount: 1000, paidBy: 'c', split: { mode: 'exact', shares: { b: 1000 } } },
      ],
    );
    expect(simplifyDebts(net)).toEqual([{ from: 'a', to: 'c', amount: 1000 }]);
  });
});

describe('money helpers', () => {
  it('converts to minor units without float drift', () => {
    expect(toMinor('19.99')).toBe(1999);
    expect(toMinor('1,234.50')).toBe(123450);
    expect(toMinor('abc')).toBe(0);
  });
  it('formats rupees', () => {
    expect(formatMoney(240000, 'INR')).toBe('₹2,400');
    expect(formatMoney(24000000, 'INR')).toBe('₹2,40,000');
    expect(formatMoney(12550, 'INR')).toBe('₹125.50');
    expect(formatMoney(-500, 'USD')).toBe('-$5');
  });
});
