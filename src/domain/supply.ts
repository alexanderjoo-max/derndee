import type { Area, Availability, Campaign, DateStr, Minutes, PlaceType, Shift, Walker, Weekday } from './types';
import { weekdayOf } from './time';

export interface Filters {
  weekdays: Weekday[];
  from: Minutes; to: Minutes;
  places: PlaceType[];
  english: boolean;
  productId: string | null;
}

/** A walker has to be there for at least an hour of the chosen window, or all of it when it is shorter. */
export const MIN_OVERLAP = 60;
/** Below this, a public count is never shown as a number. */
export const PRIVACY_MIN = 3;

export type PublicCount = { kind: 'limited' } | { kind: 'count'; n: number };
export const toPublic = (n: number): PublicCount => (n < PRIVACY_MIN ? { kind: 'limited' } : { kind: 'count', n });

export const fitsWindow = (a: Pick<Availability, 'start' | 'end'>, from: Minutes, to: Minutes) =>
  Math.min(a.end, to) - Math.max(a.start, from) >= Math.min(MIN_OVERLAP, to - from);

export const bookable = (w: Walker) => w.status === 'approved' && !w.paused;

const suits = (w: Walker, f: Pick<Filters, 'english' | 'productId'>) =>
  bookable(w) && (!f.english || w.english) && (!f.productId || w.products.includes(f.productId));

/** Internal. Walker ids per area. Never send this to a business. */
export function walkersByArea(walkers: Walker[], f: Filters): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const w of walkers) {
    if (!suits(w, f)) continue;
    for (const a of w.availability) {
      if (f.weekdays.length && !f.weekdays.includes(a.weekday)) continue;
      if (!fitsWindow(a, f.from, f.to)) continue;
      let set = out.get(a.areaId);
      if (!set) out.set(a.areaId, (set = new Set()));
      set.add(w.id);
    }
  }
  return out;
}

export const areaMatches = (a: Area, places: PlaceType[]) => !places.length || places.some((p) => a.places.includes(p));

/** What the public map may know: a count or "limited" for each area. */
export function publicSupply(walkers: Walker[], areas: Area[], f: Filters): Record<string, PublicCount> {
  const found = walkersByArea(walkers, f);
  return Object.fromEntries(areas.map((a) => [a.id, toPublic(found.get(a.id)?.size ?? 0)]));
}

export const overlaps = (a: { date: DateStr; start: Minutes; end: Minutes }, b: { date: DateStr; start: Minutes; end: Minutes }) =>
  a.date === b.date && a.start < b.end && b.start < a.end;

export interface Selection {
  count: PublicCount;
  /** Chosen areas with too few walkers. They are left out of the count so it cannot be used to work out who is there. */
  limited: string[];
  /** Most walkers who are free on every chosen date. 0 when too few to book. */
  maxWalkers: number;
}

export function selectionSupply(walkers: Walker[], shifts: Shift[], areaIds: string[], f: Filters, dates: DateStr[]): Selection {
  const byArea = walkersByArea(walkers, f);
  const open = areaIds.filter((id) => (byArea.get(id)?.size ?? 0) >= PRIVACY_MIN);
  const limited = areaIds.filter((id) => !open.includes(id));
  const ids = new Set(open.flatMap((id) => [...byArea.get(id)!]));
  const pool = walkers.filter((w) => ids.has(w.id));
  const busy = new Map<string, Shift[]>();
  for (const s of shifts) if (s.status !== 'cancelled') busy.set(s.walkerId, [...(busy.get(s.walkerId) ?? []), s]);
  const max = dates.length
    ? Math.min(...dates.map((d) => pool.filter((w) => slotFor(w, open, d, f.from, f.to, busy.get(w.id))).length))
    : 0;
  return { count: toPublic(ids.size), limited, maxWalkers: max < PRIVACY_MIN ? 0 : max };
}

/** The best free slot for a walker on a date, or null. */
export function slotFor(w: Walker, areaIds: string[], date: DateStr, from: Minutes, to: Minutes, busy: Shift[] = []) {
  const day = weekdayOf(date);
  let best: { areaId: string; start: Minutes; end: Minutes } | null = null;
  for (const a of w.availability) {
    if (a.weekday !== day || !areaIds.includes(a.areaId) || !fitsWindow(a, from, to)) continue;
    const s = { areaId: a.areaId, date, start: Math.max(a.start, from), end: Math.min(a.end, to) };
    if (busy.some((b) => overlaps(b, s))) continue;
    if (!best || s.end - s.start > best.end - best.start) best = s;
  }
  return best;
}

export const filtersOf = (c: Campaign): Filters => ({ weekdays: c.weekdays, from: c.from, to: c.to, places: [], english: c.english, productId: c.product.id });
