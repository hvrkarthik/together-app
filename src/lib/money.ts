/** All amounts are integers in minor units (paise / cents) to avoid float drift. */
export const CURRENCIES = [
  { code: 'INR', symbol: '₹', locale: 'en-IN' },
  { code: 'USD', symbol: '$', locale: 'en-US' },
  { code: 'EUR', symbol: '€', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', locale: 'en-GB' },
  { code: 'AED', symbol: 'د.إ', locale: 'en-AE' },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]['code'];

export function toMinor(input: string | number): number {
  const n = typeof input === 'number' ? input : parseFloat(input.replace(/,/g, ''));
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function fromMinor(minor: number): number {
  return minor / 100;
}

export function formatMoney(minor: number, code: CurrencyCode = 'INR', opts: { compact?: boolean } = {}): string {
  const cur = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
  const value = fromMinor(minor);
  const hasFraction = minor % 100 !== 0;
  let digits: string;
  try {
    digits = new Intl.NumberFormat(cur.locale, {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
      notation: opts.compact ? 'compact' : 'standard',
    }).format(Math.abs(value));
  } catch {
    digits = Math.abs(value).toFixed(hasFraction ? 2 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  return `${value < 0 ? '-' : ''}${cur.symbol}${digits}`;
}
