import type { Area, Walker, Weekday } from '../../src/domain/types';
import { emptyState, submitCampaign, type CampaignInput } from '../../src/data/actions';

export const NOW = new Date('2027-01-04T03:00:00Z'); // Monday 10:00 in Bangkok
export const area = (id: string): Area => ({ id, name: { th: id, en: id }, district: { th: 'd', en: 'd' }, districtId: 'd', center: [100.5, 13.75], places: ['market'] });
export const walker = (id: string, over: Partial<Walker> & { areas?: string[]; days?: Weekday[]; hours?: [number, number] } = {}): Walker => {
  const { areas = ['A'], days = [0, 1, 2, 3, 4, 5, 6], hours = [600, 900], ...rest } = over;
  return {
    id, status: 'approved', paused: false, name: `Name ${id}`, english: false, products: ['coupon', 'flyer'], maxKg: 3, signInWith: 'line', phoneLast4: '1234', promptpayLast4: '5678',
    availability: areas.flatMap((areaId) => days.map((weekday) => ({ areaId, weekday, start: hours[0], end: hours[1] }))),
    consent: { version: 'x', at: '', by: 'self' }, completed: 0, dropped: 0, createdAt: '', ...rest,
  };
};
export const input = (over: Partial<CampaignInput> = {}): CampaignInput => ({
  businessName: 'Shop', contact: 'shop@example.com', category: 'food', areaIds: ['A'], weekdays: [], from: 660, to: 840, startOn: '2027-01-08', days: 2, walkers: 3,
  english: false, productId: 'coupon', headline: 'Hi', offer: '10% off', url: '', needsDesign: true, ...over,
});
export function setup(n = 5) {
  const s = emptyState();
  s.walkers = Array.from({ length: n }, (_, i) => walker(`w${i + 1}`));
  return s;
}
export const booked = (n = 5, over: Partial<CampaignInput> = {}) => { const s = setup(n); return { s, c: submitCampaign(s, input(over), NOW) }; };
