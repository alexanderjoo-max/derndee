/**
 * Sample data for the demo build only. `store.ts` imports this behind a build-time check, so the live build does not contain it.
 * Everything here is invented by a seeded generator. None of it describes a real person or business.
 */
import type { Area, State, Walker, Weekday } from '../domain/types';
import { addDays, bangkokDate } from '../domain/time';
import * as act from './actions';
import { rankWalkers } from '../domain/matching';

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const HOURS: [number, number][] = [[360, 660], [420, 780], [600, 900], [660, 1020], [840, 1140], [960, 1260], [480, 1020]];

export function demoWalkers(areas: Area[], count = 600, seed = 7): Walker[] {
  const r = rng(seed), pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  // Busier places draw more walkers, which leaves realistic thin spots at the edges of the city.
  const weighted = areas.flatMap((a) => Array(1 + a.places.length ** 2).fill(a) as Area[]);
  return Array.from({ length: count }, (_, i) => {
    const home = pick(weighted);
    const near = areas.filter((a) => a.id !== home.id && Math.hypot(a.center[0] - home.center[0], a.center[1] - home.center[1]) < 0.035);
    const mine = [home, ...Array.from({ length: Math.floor(r() * 3) }, () => (near.length ? pick(near) : home))];
    const off = Math.floor(r() * 7), everyDay = r() < 0.3;
    const hours = pick(HOURS);
    const availability = [...new Map(mine.map((a) => [a.id, a])).values()].flatMap((a) =>
      ([0, 1, 2, 3, 4, 5, 6] as Weekday[]).filter((d) => everyDay || d !== off).map((weekday) => ({ areaId: a.id, weekday, start: hours[0], end: hours[1] })));
    const products = ['coupon', 'flyer', ...(r() < 0.5 ? ['sample'] : []), ...(r() < 0.6 ? ['wearable'] : []), ...(r() < 0.45 ? ['survey'] : [])];
    return {
      id: `demo_${i + 1}`, demo: true, status: i % 211 === 5 ? 'pending' : 'approved', paused: r() < 0.03, name: `Sample walker ${i + 1}`, english: r() < 0.25,
      availability, products, maxKg: pick([1, 2, 3, 5]), signInWith: 'line', phoneLast4: '0000', promptpayLast4: '0000',
      consent: { version: 'demo', at: '2026-01-01T00:00:00.000Z', by: 'self' }, completed: Math.floor(r() * 12), dropped: r() < 0.15 ? 1 : 0, createdAt: '2026-01-01T00:00:00.000Z',
    } satisfies Walker;
  });
}

/** One finished sample campaign, made with the same rules the app uses, so the reports have something to show. */
export function demoCampaign(s: State, areas: Area[], now = new Date()) {
  const r = rng(11);
  const at = (days: number, hour: number) => new Date(Date.parse(addDays(bangkokDate(now), days) + 'T00:00:00Z') + (hour - 7) * 3600_000);
  const busiest = [...areas].sort((a, b) => b.places.length - a.places.length || a.id.localeCompare(b.id)).slice(0, 3);
  const made = at(-20, 10);
  const c = act.submitCampaign(s, {
    businessName: 'Sample noodle shop (demo)', contact: 'sample@example.com', category: 'food', areaIds: busiest.map((a) => a.id), weekdays: [], from: 660, to: 840,
    startOn: addDays(bangkokDate(made), 5), days: 3, walkers: 4, english: false, productId: 'coupon', headline: 'ก๋วยเตี๋ยวชามที่สองครึ่งราคา', offer: 'แสดงการ์ดนี้ที่ร้าน', url: '', needsDesign: true,
  }, made);
  c.demo = true;
  act.reviewCampaign(s, c.id, true, { bonus: 200 }, at(-19, 9));
  act.sendSlip(s, c.id, '', 'promptpay', at(-19, 12)); act.reviewPayment(s, c.id, true, at(-19, 15));
  act.setPickup(s, c.id, 'Sample pickup point (demo)');
  act.moveStock(s, c.id, 'printed', 2400, undefined, at(-17, 9)); act.moveStock(s, c.id, 'delivered', 2400, undefined, at(-16, 9));
  for (const k of rankWalkers(c, s.walkers, s.shifts, bangkokDate(made))) {
    if (act.coverage(s, c).every((d) => d.held >= d.need)) break;
    if (k.dates.length < c.dates.length) continue;
    const a = act.offerJob(s, c.id, k.walker.id, k.areaId, at(-17, 10));
    act.answerJob(s, a.id, true, at(-17, 11));
  }
  for (const date of c.dates) for (const x of s.shifts.filter((y) => y.campaignId === c.id && y.date === date)) {
    const [lng, lat] = areas.find((a) => a.id === x.areaId)!.center;
    const spot = () => ({ point: { lat: lat + (r() - 0.5) * 0.006, lng: lng + (r() - 0.5) * 0.006 } });
    const d = Date.parse(date + 'T00:00:00Z') - 7 * 3600_000;
    act.moveStock(s, c.id, 'given', 200, x.walkerId, new Date(d + 630 * 60_000));
    act.startShift(s, x.id, spot(), new Date(d + x.start * 60_000));
    act.finishShift(s, x.id, spot(), Math.floor(r() * 25), new Date(d + x.end * 60_000));
    act.reviewProof(s, x.id, true, new Date(d + 1200 * 60_000));
    simulateScans(s, s.assignments.find((a) => a.id === x.assignmentId)!.code, 6 + Math.floor(r() * 12), new Date(d + x.start * 60_000), r);
  }
}

/** Pretend customers. Labelled as simulated wherever it can be triggered. */
export function simulateScans(s: State, code: string, n: number, from: Date, r: () => number = Math.random) {
  for (let i = 0; i < n; i++) {
    const t = new Date(from.getTime() + r() * 170 * 60_000);
    const { coupon } = act.recordScan(s, code, { id: `sim_${code}_${Math.floor(r() * 1e9)}`, ua: 'Mozilla/5.0 (Linux; Android 13)' }, t);
    if (coupon && r() < 0.3) act.redeem(s, coupon.code, new Date(t.getTime() + 3600_000));
  }
}

/** Shifts and area requests that make the admin queues useful in a demo. */
export function demoRequests(s: State, areas: Area[]) {
  const quiet = [...areas].sort((a, b) => a.places.length - b.places.length || a.id.localeCompare(b.id)).slice(0, 4);
  quiet.forEach((a, i) => { act.requestArea(s, { areaIds: quiet.slice(0, i + 1).map((x) => x.id), weekdays: [1, 2, 3, 4, 5], from: 660, to: 840, productId: 'coupon', contact: 'sample@example.com', demo: true }); void a; });
}
