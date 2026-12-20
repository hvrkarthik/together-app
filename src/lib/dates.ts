import { tNow } from '@/cms';

const startOfDay = (ts: number) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const isSameDay = (a: number, b: number) => startOfDay(a) === startOfDay(b);
export const isToday = (ts: number) => isSameDay(ts, Date.now());
export const startOfToday = () => startOfDay(Date.now());
export const startOfMonth = (ts = Date.now()) => {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
};

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export function formatMonth(ts: number): string {
  return new Date(ts).toLocaleDateString([], { month: 'long', year: 'numeric' });
}

/** "Today, 4:30 PM" / "Tomorrow, ..." / "12 Mar, ..." (labels come from the CMS). */
export function formatWhen(ts: number): string {
  const day = startOfDay(ts);
  const today = startOfToday();
  const diff = Math.round((day - today) / 86_400_000);
  const label = diff === 0 ? tNow('dates.today') : diff === 1 ? tNow('dates.tomorrow') : diff === -1 ? tNow('dates.yesterday') : formatShortDate(ts);
  return `${label}, ${formatTime(ts)}`;
}

/** Relative stamp for activity feeds. */
export function formatAgo(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.round(diff / 60_000);
  if (min < 1) return tNow('dates.justNow');
  if (min < 60) return tNow('dates.minutesAgo', { n: min });
  const hr = Math.round(min / 60);
  if (hr < 24) return tNow('dates.hoursAgo', { n: hr });
  const days = Math.round(hr / 24);
  if (days < 7) return tNow('dates.daysAgo', { n: days });
  return formatShortDate(ts);
}

export function greetingKey(hour = new Date().getHours()): 'morning' | 'afternoon' | 'evening' {
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}
