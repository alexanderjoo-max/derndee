import { describe, expect, it } from 'vitest';
import { quote, parseBaht } from '../../src/domain/pricing';
import { PRODUCTS } from '../../src/data/products';
import { CAMPAIGN_STATES } from '../../src/domain/types';
import { canMove, move } from '../../src/domain/campaign-state';
import { publicSupply, selectionSupply, fitsWindow } from '../../src/domain/supply';
import { rankWalkers, reliability } from '../../src/domain/matching';
import { bangkokDate, campaignDates, weekdayOf } from '../../src/domain/time';
import { fraudFlags, isBot, scanTotals } from '../../src/domain/scans';
import { isThaiMobile, safeUrl, isContact } from '../../src/domain/validate';
import { crc16, promptpayPayload } from '../../src/domain/payments';
import { toCsv } from '../../src/domain/csv';
import { distanceKm } from '../../src/domain/geo';
import type { Scan } from '../../src/domain/types';
import { area, booked, NOW, walker } from './fixtures';

const any = { weekdays: [], from: 660, to: 840, places: [], english: false, productId: null };

describe('quote', () => {
  it('uses the owner’s card prices: 300 THB in, 255 THB (85%) to the walker, per walker per day', () => {
    const q = quote(PRODUCTS[0], 1, 1);
    expect([q.units, q.distribution, q.payPerShift]).toEqual([200, 30000, 25500]);
  });
  it('adds up, and margin is what is left after pay and printing', () => {
    const q = quote(PRODUCTS[0], 4, 3);
    expect(q).toMatchObject({ shifts: 12, units: 2400, distribution: 360000, making: 192000, total: 552000, walkerPayTotal: 306000, margin: 54000 });
  });
  it('gives walkers 85% of the hand-out fee on every product, and none of the printing', () => PRODUCTS.forEach((p) => { const q = quote(p, 3, 3); expect(q.walkerPayTotal * 100).toBe(q.distribution * 85); }));
  it('rounds part of a satang up, in the walker’s favour', () => expect(quote({ ...PRODUCTS[0], unitsPerShift: 1 }, 1, 1)).toMatchObject({ payPerShift: 128, walkerPayTotal: 128, margin: 22 }));
  it('charges worn items once per walker, not once per day', () => expect(quote(PRODUCTS.find((p) => p.id === 'wearable')!, 3, 5).making).toBe(45000));
  it('refuses fractions of a satang', () => expect(() => quote({ ...PRODUCTS[0], price: 1.5 }, 1, 1)).toThrow());
  it('reads baht without rounding errors', () => expect(['1.50', '0.29', '1,200', '1.005', '-1', 'x'].map(parseBaht)).toEqual([150, 29, 120000, null, null, null]));
  it('every seeded product pays the walker less than the business is charged', () => PRODUCTS.forEach((p) => expect(quote(p, 3, 3).margin).toBeGreaterThan(0)));
});

describe('campaign states', () => {
  it('follows the brief’s path and nothing skips a step', () => {
    const path = ['draft', 'submitted', 'approved', 'awaiting_payment', 'paid', 'matching', 'scheduled', 'live', 'completed'] as const;
    for (let i = 0; i < path.length; i++) for (let j = 0; j < path.length; j++) {
      const back = path[i] === 'scheduled' && path[j] === 'matching';
      expect(canMove(path[i], path[j])).toBe(j === i + 1 || back);
    }
  });
  it('cannot leave a finished state', () => (['completed', 'rejected', 'cancelled'] as const).forEach((f) => CAMPAIGN_STATES.forEach((t) => expect(canMove(f, t)).toBe(false))));
  it('throws on a bad move and leaves the campaign alone', () => {
    const { c } = booked();
    expect(() => move(c, 'paid', '')).toThrow();
    expect(c.state).toBe('submitted');
  });
});

describe('supply and privacy', () => {
  const areas = [area('A'), area('B'), area('C')];
  it('never gives a number for fewer than 3 walkers, and does not tell 0 from 2', () => {
    const ws = [walker('1', { areas: ['A', 'B'] }), walker('2', { areas: ['A', 'B'] }), walker('3')];
    expect(publicSupply(ws, areas, any)).toEqual({ A: { kind: 'count', n: 3 }, B: { kind: 'limited' }, C: { kind: 'limited' } });
  });
  it('public supply holds no names, ids or phone digits', () => {
    const text = JSON.stringify(publicSupply([1, 2, 3, 4].map((i) => walker(`secret${i}`)), areas, any));
    expect(text).not.toMatch(/secret|Name|1234|5678/);
  });
  it('leaves thin areas out of the total, so adding one cannot reveal who is there', () => {
    const ws = [walker('1'), walker('2'), walker('3'), walker('4', { areas: ['B'] })];
    const one = selectionSupply(ws, [], ['A'], any, ['2027-01-08']), two = selectionSupply(ws, [], ['A', 'B'], any, ['2027-01-08']);
    expect(two.count).toEqual(one.count);
    expect(two.limited).toEqual(['B']);
  });
  it('counts a walker once across areas', () => {
    const ws = [1, 2, 3].map((i) => walker(String(i), { areas: ['A', 'B'] }));
    expect(selectionSupply(ws, [], ['A', 'B'], any, ['2027-01-08']).count).toEqual({ kind: 'count', n: 3 });
  });
  it('filters by day, time, language, product, approval and pause', () => {
    const base = [1, 2, 3].map((i) => walker(String(i)));
    const n = (f: object, extra: object = {}) => publicSupply([...base, walker('x', extra)], areas, { ...any, ...f }).A;
    expect(n({}, {})).toEqual({ kind: 'count', n: 4 });
    expect(n({}, { status: 'pending' })).toEqual({ kind: 'count', n: 3 });
    expect(n({}, { paused: true })).toEqual({ kind: 'count', n: 3 });
    expect(n({ weekdays: [1] }, { days: [2] })).toEqual({ kind: 'count', n: 3 });
    expect(n({ from: 1020, to: 1260 })).toEqual({ kind: 'limited' });
    expect(n({ english: true }, { english: true })).toEqual({ kind: 'limited' });
    expect(n({ productId: 'sample' })).toEqual({ kind: 'limited' });
  });
  it('needs an hour in the window, or all of a shorter window', () => {
    expect(fitsWindow({ start: 780, end: 900 }, 660, 840)).toBe(true);
    expect(fitsWindow({ start: 781, end: 900 }, 660, 840)).toBe(false);
    expect(fitsWindow({ start: 600, end: 700 }, 660, 690)).toBe(true);
  });
  it('caps walkers at the quietest date', () => {
    const ws = [...[1, 2, 3].map((i) => walker(String(i))), walker('4', { days: [5] })];
    expect(selectionSupply(ws, [], ['A'], any, ['2027-01-08']).maxWalkers).toBe(4);
    expect(selectionSupply(ws, [], ['A'], any, ['2027-01-08', '2027-01-09']).maxWalkers).toBe(3);
  });
});

describe('matching', () => {
  it('puts rested, reliable walkers first and gives new walkers a fair start', () => {
    const { s, c } = booked();
    s.walkers[0].lastJobOn = '2027-01-03'; s.walkers[1].dropped = 5;
    const order = rankWalkers(c, s.walkers, [], '2027-01-04').map((x) => x.walker.id);
    expect(order.slice(0, 3)).toEqual(['w3', 'w4', 'w5']);
    expect(reliability({ completed: 0, dropped: 0 })).toBe(0.8);
  });
  it('leaves out anyone already busy at that time', () => {
    const { s, c } = booked();
    const busy = c.dates.map((date, i) => ({ id: `${i}`, campaignId: 'z', assignmentId: 'z', walkerId: 'w1', areaId: 'A', date, start: 600, end: 900, status: 'planned' as const, proof: 'none' as const }));
    expect(rankWalkers(c, s.walkers, busy, '2027-01-04').map((x) => x.walker.id)).not.toContain('w1');
  });
});

describe('Bangkok time', () => {
  it('rolls over at midnight in Bangkok, not UTC', () => expect([bangkokDate(new Date('2027-01-01T16:59:00Z')), bangkokDate(new Date('2027-01-01T17:00:00Z'))]).toEqual(['2027-01-01', '2027-01-02']));
  it('picks only the chosen weekdays', () => {
    const d = campaignDates('2027-01-04', [1, 3], 3);
    expect(d).toEqual(['2027-01-04', '2027-01-06', '2027-01-11']);
    expect(d.map(weekdayOf)).toEqual([1, 3, 1]);
  });
});

describe('scans', () => {
  const scan = (o: Partial<Scan>): Scan => ({ id: '', code: 'K', campaignId: 'c', walkerId: 'w', at: NOW.toISOString(), deviceId: 'd', bot: false, ...o });
  it('keeps total, unique and bots apart', () => expect(scanTotals([scan({}), scan({}), scan({ deviceId: 'e' }), scan({ deviceId: 'f', bot: true })])).toEqual({ total: 3, unique: 2, bots: 1 }));
  it('knows link previews from people', () => {
    expect(['facebookexternalhit/1.1', 'Googlebot/2.1', 'curl/8', ''].every(isBot)).toBe(true);
    expect(isBot('Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36')).toBe(false);
  });
  it('flags spikes, repeat devices and far scans, and stays quiet otherwise', () => {
    const many = (n: number, gap: number, same = false) => Array.from({ length: n }, (_, i) => scan({ deviceId: same ? 'd' : `d${i}`, at: new Date(NOW.getTime() + i * gap).toISOString() }));
    expect(fraudFlags(many(19, 1000), {})).toEqual([]);
    expect(fraudFlags(many(20, 1000), {})[0]).toMatchObject({ kind: 'spike', n: 20 });
    expect(fraudFlags(many(20, 120_000), {})).toEqual([]);
    expect(fraudFlags(many(5, 3600_000, true), {})[0]).toMatchObject({ kind: 'repeat', n: 5 });
    expect(fraudFlags([scan({ point: { lat: 14.2, lng: 100.5 } })], { K: [100.5, 13.75] })[0].kind).toBe('far');
  });
});

describe('inputs and exports', () => {
  it('takes Thai mobiles and refuses 13-digit ID numbers', () => expect(['081 234 5678', '+66812345678', '1234567890123', '021234567'].map(isThaiMobile)).toEqual([true, true, false, false]));
  it('only allows web links', () => {
    expect(safeUrl('shop.co.th')).toBe('https://shop.co.th/');
    expect(['javascript:alert(1)', 'data:text/html,x', 'https://user@evil.com', 'x'].map(safeUrl)).toEqual([null, null, null, null]);
  });
  it('accepts email, phone or LINE ID as a contact', () => expect(['a@b.co', '0812345678', '@myshop', 'a b'].map(isContact)).toEqual([true, true, true, false]));
  it('builds a valid PromptPay code', () => {
    expect(crc16('123456789')).toBe('29B1'); // published check value for CRC-16/CCITT-FALSE
    const p = promptpayPayload('0812345678', 55200)!;
    expect(p).toContain('01130066812345678'); expect(p).toContain('5406552.00'); expect(crc16(p.slice(0, -4))).toBe(p.slice(-4));
    expect(promptpayPayload('123', 1)).toBeNull();
  });
  it('defuses spreadsheet formulas', () => expect(toCsv([['=1+1', 'a"b', 5]])).toBe('\ufeff"\'=1+1","a""b","5"'));
  it('measures distance to an area', () => {
    const g = { type: 'Polygon' as const, coordinates: [[[100, 13], [101, 13], [101, 14], [100, 14], [100, 13]]] };
    expect(distanceKm(g, [100.5, 13.5])).toBe(0);
    expect(distanceKm(g, [100.5, 14.1])).toBeCloseTo(11.13, 1);
  });
});
