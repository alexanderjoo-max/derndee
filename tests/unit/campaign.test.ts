import { describe, expect, it } from 'vitest';
import * as act from '../../src/data/actions';
import { campaignReport, demandByArea } from '../../src/domain/report';
import { booked, input, NOW, setup, walker } from './fixtures';

const ok = (s: ReturnType<typeof setup>, cid: string, bonus = 0) => { act.reviewCampaign(s, cid, true, { bonus }, NOW); act.sendSlip(s, cid, 'slip', 'promptpay', NOW); act.reviewPayment(s, cid, true, NOW); };
const phone = (id: string) => ({ id, ua: 'Mozilla/5.0 (Linux; Android 13)' });

describe('one full campaign, booking to payout', () => {
  it('runs end to end', () => {
    const { s, c } = booked(4);
    ok(s, c.id, 500);
    expect(c.state).toBe('matching');
    const jobs = ['w1', 'w2', 'w3'].map((w) => act.offerJob(s, c.id, w, 'A', NOW));
    expect(jobs[0].pay).toBe(51000);
    jobs.forEach((j) => act.answerJob(s, j.id, true, NOW));
    expect(c.state).toBe('scheduled');
    const { coupon } = act.recordScan(s, jobs[0].code, phone('p1'), NOW);
    s.shifts.forEach((x) => { act.startShift(s, x.id, {}, NOW); act.finishShift(s, x.id, {}, 10, NOW); });
    expect(c.state).toBe('completed');
    act.redeem(s, coupon!.code.toLowerCase(), NOW);
    s.shifts.forEach((x) => act.reviewProof(s, x.id, true, NOW));
    act.markPaid(s, s.payouts.map((p) => p.id), NOW);
    expect(s.payouts.reduce((n, p) => n + p.base, 0)).toBe(c.quote.walkerPayTotal);
    expect(s.payouts.reduce((n, p) => n + p.bonus, 0)).toBe(500);
    expect(campaignReport(s, c.id)).toMatchObject({ handedOut: 1140, unique: 1, redeemed: 1, shiftsDone: 6, costPerRedemption: c.quote.total });
  });
});

describe('booking rules', () => {
  it('moves products saved with the old pay to the current share', () => {
    const { walkerShare: _, ...old } = setup().products[0];
    const [p] = act.upgradeProducts([{ ...old, price: 200, walkerPay: 75 } as any]);
    expect(p).toMatchObject({ price: 200, walkerShare: 85 }); expect(p).not.toHaveProperty('walkerPay');
  });
  it('refuses a walker share over 100%', () => { const s = setup(); expect(() => act.saveProduct(s, { ...s.products[0], walkerShare: 101 }, NOW)).toThrow('amount'); });
  it('keeps old prices when a product changes', () => {
    const { s, c } = booked();
    act.saveProduct(s, { ...s.products[0], price: 999 }, NOW);
    expect([c.product.price, c.quote.pricePerUnit]).toEqual([150, 150]);
  });
  it.each([
    ['blocked', { category: 'gambling' }], ['supply', { walkers: 6 }], ['startOn', { startOn: '2027-01-06' }], ['url', { url: 'javascript:alert(1)' }],
    ['product', { productId: 'tray' }], ['minimum', { walkers: 1, days: 1 }], ['artwork', { needsDesign: false }], ['contact', { contact: '?' }],
  ])('refuses: %s', (code, over) => expect(() => act.submitCampaign(setup(), input(over), NOW)).toThrow(code));
  it('does not ask for payment before approval, or confirm without a slip', () => {
    const { s, c } = booked();
    expect(() => act.sendSlip(s, c.id, 'x', 'bank', NOW)).toThrow();
    expect(s.payments).toHaveLength(0);
    act.reviewCampaign(s, c.id, true, {}, NOW);
    expect(() => act.reviewPayment(s, c.id, true, NOW)).toThrow('slip');
  });
  it('lets a refused slip be sent again', () => {
    const { s, c } = booked();
    act.reviewCampaign(s, c.id, true, {}, NOW); act.sendSlip(s, c.id, 'x', 'bank', NOW); act.reviewPayment(s, c.id, false, NOW);
    expect(c.state).toBe('awaiting_payment');
    act.sendSlip(s, c.id, 'y', 'bank', NOW); act.reviewPayment(s, c.id, true, NOW);
    expect(c.state).toBe('matching');
  });
});

describe('double-booking', () => {
  it('blocks a second job at the same time, even while the first is only an offer', () => {
    const { s, c } = booked();
    const d = act.submitCampaign(s, input(), NOW);
    ok(s, c.id); ok(s, d.id);
    act.offerJob(s, c.id, 'w1', 'A', NOW);
    expect(() => act.offerJob(s, d.id, 'w1', 'A', NOW)).toThrow('doubleBooked');
    expect(() => act.offerJob(s, c.id, 'w1', 'A', NOW)).toThrow('alreadyOffered');
  });
  it('allows back-to-back shifts and frees time after a no', () => {
    const { s, c } = booked();
    const later = act.submitCampaign(s, input({ from: 840, to: 900 }), NOW);
    ok(s, c.id); ok(s, later.id);
    const a = act.offerJob(s, c.id, 'w1', 'A', NOW);
    expect(() => act.offerJob(s, later.id, 'w1', 'A', NOW)).not.toThrow();
    act.answerJob(s, a.id, false, NOW);
    expect(() => act.offerJob(s, c.id, 'w1', 'A', NOW)).not.toThrow();
  });
});

describe('fair to walkers', () => {
  it('saying no never counts against anyone', () => {
    const { s, c } = booked(); ok(s, c.id);
    const before = structuredClone(s.walkers[0]);
    act.answerJob(s, act.offerJob(s, c.id, 'w1', 'A', NOW).id, false, NOW);
    expect(s.walkers[0]).toEqual(before);
  });
  it('pays the full base with no scans and every card left over', () => {
    const { s, c } = booked(3); ok(s, c.id);
    act.answerJob(s, act.offerJob(s, c.id, 'w1', 'A', NOW).id, true, NOW);
    ['w2', 'w3'].forEach((w) => act.answerJob(s, act.offerJob(s, c.id, w, 'A', NOW).id, true, NOW));
    act.startShift(s, s.shifts[0].id, {}, NOW); act.finishShift(s, s.shifts[0].id, {}, 200, NOW);
    expect(s.payouts[0].base).toBe(25500);
  });
  it('replaces someone who drops out and goes back to matching', () => {
    const { s, c } = booked(4); ok(s, c.id);
    const jobs = ['w1', 'w2', 'w3'].map((w) => act.offerJob(s, c.id, w, 'A', NOW)); jobs.forEach((j) => act.answerJob(s, j.id, true, NOW));
    act.dropOut(s, jobs[0].id, NOW);
    expect([c.state, s.walkers[0].dropped]).toEqual(['matching', 1]);
    act.answerJob(s, act.offerJob(s, c.id, 'w4', 'A', NOW).id, true, NOW);
    expect(c.state).toBe('scheduled');
  });
  it('still records a bonus when the coupon is used after payday', () => {
    const { s, c } = booked(3); ok(s, c.id, 500);
    const jobs = ['w1', 'w2', 'w3'].map((w) => act.offerJob(s, c.id, w, 'A', NOW)); jobs.forEach((j) => act.answerJob(s, j.id, true, NOW));
    const k = act.recordScan(s, jobs[0].code, phone('p'), NOW).coupon!;
    s.shifts.forEach((x) => { act.startShift(s, x.id, {}, NOW); act.finishShift(s, x.id, {}, 0, NOW); act.reviewProof(s, x.id, true, NOW); });
    act.markPaid(s, s.payouts.map((p) => p.id), NOW);
    act.redeem(s, k.code, NOW);
    expect(s.payouts.at(-1)).toMatchObject({ walkerId: 'w1', base: 0, bonus: 500, status: 'approved' });
  });
});

describe('scan attribution and coupons', () => {
  const run = () => { const { s, c } = booked(); ok(s, c.id); return { s, c, a: act.offerJob(s, c.id, 'w1', 'A', NOW), b: act.offerJob(s, c.id, 'w2', 'A', NOW) }; };
  it('credits the walker whose code was scanned', () => {
    const { s, a, b } = run();
    act.recordScan(s, a.code, phone('p1'), NOW); act.recordScan(s, b.code, phone('p2'), NOW);
    expect(s.scans.map((x) => x.walkerId)).toEqual(['w1', 'w2']);
  });
  it('gives one coupon per phone, and none to bots', () => {
    const { s, a, b } = run();
    const one = act.recordScan(s, a.code, phone('p1'), NOW).coupon, two = act.recordScan(s, b.code, phone('p1'), NOW).coupon;
    expect(two).toBe(one); expect(one!.walkerId).toBe('w1');
    expect(act.recordScan(s, a.code, { id: 'z', ua: 'Googlebot' }, NOW).coupon).toBeUndefined();
  });
  it('a coupon works once', () => {
    const { s, a } = run(); const k = act.recordScan(s, a.code, phone('p1'), NOW).coupon!;
    act.redeem(s, k.code, NOW);
    expect(() => act.redeem(s, k.code, NOW)).toThrow('usedCoupon');
    expect(() => act.redeem(s, 'NOPE', NOW)).toThrow('badCoupon');
  });
});

describe('stock, privacy and demand', () => {
  it('cannot hand out more than was delivered', () => {
    const { s, c } = booked();
    expect(() => act.moveStock(s, c.id, 'given', 1)).toThrow('stock');
    act.moveStock(s, c.id, 'printed', 100); act.moveStock(s, c.id, 'delivered', 80); act.moveStock(s, c.id, 'given', 50, 'w1'); act.moveStock(s, c.id, 'returned', 5, 'w1');
    expect(act.stockOf(s, c.id).atPickup).toBe(35);
  });
  it('walker sign-up needs consent and age, and waits for approval', () => {
    const s = setup(0);
    const i = { name: 'A', english: false, availability: walker('x').availability, products: ['coupon'], maxKg: 2, signInWith: 'line' as const, over20: true, consent: true };
    expect(() => act.registerWalker(s, { ...i, consent: false })).toThrow('consent');
    expect(() => act.registerWalker(s, { ...i, over20: false })).toThrow('over20');
    expect(() => act.registerWalker(s, { ...i, signInWith: 'agent' })).toThrow('agentName');
    expect(act.registerWalker(s, i)).toMatchObject({ status: 'pending', consent: { version: act.CONSENT_VERSION, by: 'self' } });
  });
  it('deleting a walker removes the person and their location points', () => {
    const { s, c } = booked(3); ok(s, c.id);
    const a = act.offerJob(s, c.id, 'w1', 'A', NOW); act.answerJob(s, a.id, true, NOW);
    act.startShift(s, s.shifts[0].id, { point: { lat: 1, lng: 1 } }, NOW);
    expect(() => act.deleteWalker(s, 'w1')).toThrow('jobRunning');
    act.finishShift(s, s.shifts[0].id, { point: { lat: 1, lng: 1 } }, 0, NOW);
    expect(() => act.deleteWalker(s, 'w1')).toThrow('unpaid');
    act.reviewProof(s, s.shifts[0].id, true); act.markPaid(s, [s.payouts[0].id]); act.deleteWalker(s, 'w1');
    expect(s.walkers.some((w) => w.id === 'w1')).toBe(false);
    expect(JSON.stringify(s.shifts)).not.toContain('"point"');
  });
  it('drops location and photos after the retention period', () => {
    const { s, c } = booked(3); ok(s, c.id);
    act.answerJob(s, act.offerJob(s, c.id, 'w1', 'A', NOW).id, true, NOW);
    act.startShift(s, s.shifts[0].id, { point: { lat: 1, lng: 1 }, photoId: 'ph' }, NOW);
    expect(act.applyRetention(s, new Date(NOW.getTime() + 89 * 864e5))).toEqual([]);
    expect(act.applyRetention(s, new Date(NOW.getTime() + 91 * 864e5))).toEqual(['ph']);
    expect(s.shifts[0].checkIn!.point).toBeUndefined();
  });
  it('ranks areas by unmet demand', () => {
    const s = setup(3), r = (areaIds: string[]) => act.requestArea(s, { areaIds, weekdays: [], from: 0, to: 60, productId: 'coupon', contact: 'a@b.co' });
    r(['B']); r(['A', 'B']);
    expect(demandByArea(s.requests, s.walkers)).toEqual([{ areaId: 'B', wanted: 2, walkers: 0 }, { areaId: 'A', wanted: 1, walkers: 3 }]);
  });
});
