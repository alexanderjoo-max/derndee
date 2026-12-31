import type { DateStr, Minutes, Weekday } from './types';

/** Thailand has no daylight saving, so Bangkok is always UTC+7. */
export const bangkokDate = (d: Date = new Date()): DateStr => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
export const addDays = (d: DateStr, n: number): DateStr => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400_000).toISOString().slice(0, 10);
export const weekdayOf = (d: DateStr): Weekday => new Date(d + 'T00:00:00Z').getUTCDay() as Weekday;
export const daysBetween = (a: DateStr, b: DateStr) => Math.round((Date.parse(b) - Date.parse(a)) / 86400_000);

/** The first `count` dates on or after `start` that fall on the chosen weekdays. No weekdays means every day. */
export function campaignDates(start: DateStr, weekdays: Weekday[], count: number): DateStr[] {
  const out: DateStr[] = [];
  for (let i = 0; out.length < count && i < 7 * (count + 1); i++) {
    const d = addDays(start, i);
    if (!weekdays.length || weekdays.includes(weekdayOf(d))) out.push(d);
  }
  return out;
}

export const hhmm = (m: Minutes) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const parseHhmm = (s: string): Minutes => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };

export const TIME_SLOTS = {
  morning: [360, 660], lunch: [660, 840], afternoon: [840, 1020], evening: [1020, 1260],
} as const satisfies Record<string, readonly [Minutes, Minutes]>;
export type TimeSlot = keyof typeof TIME_SLOTS;
export const DAY_START = 360;
export const DAY_END = 1260;
