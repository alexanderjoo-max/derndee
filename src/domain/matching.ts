import type { Campaign, DateStr, Shift, Walker } from './types';
import { bookable, slotFor } from './supply';
import { daysBetween } from './time';

export interface Candidate {
  walker: Walker;
  areaId: string;
  dates: DateStr[];
  reliability: number;
  /** Days since the last job, capped at 30. Never worked counts as 30, so new walkers get a fair turn. */
  rested: number;
  score: number;
}

/** Starts everyone near 0.8 so one bad day does not sink a new walker. Declined offers are never counted. */
export const reliability = (w: Pick<Walker, 'completed' | 'dropped'>) => (w.completed + 4) / (w.completed + w.dropped + 5);

/** A ranked list for the admin, who makes the final choice. */
export function rankWalkers(c: Campaign, walkers: Walker[], shifts: Shift[], today: DateStr): Candidate[] {
  const out: Candidate[] = [];
  for (const w of walkers) {
    if (!bookable(w) || !w.products.includes(c.product.id) || (c.english && !w.english)) continue;
    const busy = shifts.filter((s) => s.walkerId === w.id && s.status !== 'cancelled');
    // One walker works one area per campaign, so stock and scans stay easy to follow.
    let best: { areaId: string; dates: DateStr[] } | null = null;
    for (const areaId of c.areaIds) {
      const dates = c.dates.filter((d) => slotFor(w, [areaId], d, c.from, c.to, busy));
      if (dates.length && (!best || dates.length > best.dates.length)) best = { areaId, dates };
    }
    if (!best) continue;
    const rel = reliability(w);
    const rested = w.lastJobOn ? Math.min(30, Math.max(0, daysBetween(w.lastJobOn, today))) : 30;
    const score = Math.round(100 * (0.5 * (best.dates.length / c.dates.length) + 0.25 * rel + 0.25 * (rested / 30)));
    out.push({ walker: w, ...best, reliability: rel, rested, score });
  }
  return out.sort((a, b) => b.score - a.score || a.walker.id.localeCompare(b.walker.id));
}
