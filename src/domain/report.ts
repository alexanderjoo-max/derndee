import type { AreaRequest, State, Walker } from './types';
import { scanTotals } from './scans';

export function campaignReport(s: State, campaignId: string) {
  const c = s.campaigns.find((x) => x.id === campaignId)!;
  const done = s.shifts.filter((x) => x.campaignId === campaignId && x.status === 'finished');
  const scans = scanTotals(s.scans.filter((x) => x.campaignId === campaignId));
  const coupons = s.coupons.filter((x) => x.campaignId === campaignId);
  const redeemed = coupons.filter((x) => x.redeemedAt).length;
  const per = (n: number) => (n ? Math.round(c.quote.total / n) : null);
  return {
    shiftsDone: done.length, shiftsPlanned: c.quote.shifts,
    handedOut: done.reduce((n, x) => n + c.product.unitsPerShift - (x.leftover ?? 0), 0),
    ...scans, coupons: coupons.length, redeemed,
    costPerScan: per(scans.unique), costPerRedemption: per(redeemed),
    bonusOwed: s.payouts.filter((p) => p.campaignId === campaignId).reduce((n, p) => n + p.bonus, 0),
  };
}

/** Where businesses want walkers and there are not enough. */
export function demandByArea(requests: AreaRequest[], walkers: Walker[]) {
  const supply = new Map<string, number>(), demand = new Map<string, number>();
  for (const w of walkers) if (w.status === 'approved' && !w.paused) for (const a of new Set(w.availability.map((x) => x.areaId))) supply.set(a, (supply.get(a) ?? 0) + 1);
  for (const r of requests) for (const a of r.areaIds) demand.set(a, (demand.get(a) ?? 0) + 1);
  return [...demand].map(([areaId, wanted]) => ({ areaId, wanted, walkers: supply.get(areaId) ?? 0 })).sort((a, b) => b.wanted - a.wanted || a.walkers - b.walkers);
}
