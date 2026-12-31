import type { AreaRequest, Assignment, Campaign, CheckIn, Coupon, Payment, Payout, Product, Scan, Shift, State, Walker, Weekday } from '../domain/types';
import { move } from '../domain/campaign-state';
import { quote } from '../domain/pricing';
import { addDays, bangkokDate, campaignDates } from '../domain/time';
import { filtersOf, selectionSupply, slotFor, overlaps } from '../domain/supply';
import { cleanCode, isContact, randomCode, safeUrl } from '../domain/validate';
import { isBot } from '../domain/scans';
import { BLOCKED_BY_DEFAULT, PRODUCTS, WALKER_SHARE } from './products';

/** A rule the person can do something about. `code` is a key under `errors` in the locale files. */
export class RuleError extends Error { constructor(public code: string) { super(code); } }
function need(ok: unknown, code: string): asserts ok { if (!ok) throw new RuleError(code); }
const id = (p: string) => `${p}_${randomCode(10)}`;
const iso = (now: Date) => now.toISOString();

export const emptyState = (): State => ({
  version: 1, walkers: [], products: structuredClone(PRODUCTS), campaigns: [], assignments: [], shifts: [], stock: [], scans: [],
  coupons: [], payments: [], payouts: [], requests: [], audit: [],
  settings: { blockedCategories: [...BLOCKED_BY_DEFAULT], minWalkersShown: 3, retentionDays: 90, promptpayId: '', bankDetails: '' },
});

/** Products saved before pay became a share of the fee held an amount per piece. They move to the current share; booked campaigns keep their agreed pay. */
export const upgradeProducts = (list: Product[]): Product[] => list.map((p) => {
  if (Number.isInteger(p.walkerShare)) return p;
  const { walkerPay: _, ...rest } = p as Product & { walkerPay?: number };
  return { ...rest, walkerShare: WALKER_SHARE };
});

export const campaignOf = (s: State, cid: string): Campaign => { const c = s.campaigns.find((x) => x.id === cid); need(c, 'notFound'); return c; };
const log = (s: State, now: Date, action: string, target: string, detail?: string, actor = 'admin') =>
  void s.audit.push({ id: id('log'), at: iso(now), actor, action, target, detail });

// ---- Walkers ----
export type WalkerInput = Pick<Walker, 'name' | 'english' | 'availability' | 'products' | 'maxKg' | 'mobility' | 'phoneLast4' | 'promptpayLast4' | 'signInWith' | 'association' | 'photoId'> & { over20: boolean; consent: boolean; agentName?: string };
export const CONSENT_VERSION = '2026-12-draft';

export function registerWalker(s: State, i: WalkerInput, now = new Date()): Walker {
  need(i.name.trim(), 'name'); need(i.over20, 'over20'); need(i.consent, 'consent');
  need(i.availability.length, 'areas'); need(i.availability.every((a) => a.end > a.start), 'hours'); need(i.products.length, 'products');
  if (i.signInWith === 'agent') need(i.agentName?.trim(), 'agentName');
  const w: Walker = {
    id: id('w'), status: 'pending', paused: false, name: i.name.trim().slice(0, 60), english: i.english, availability: i.availability,
    products: i.products, maxKg: i.maxKg, mobility: i.mobility?.trim().slice(0, 300) || undefined, phoneLast4: i.phoneLast4, promptpayLast4: i.promptpayLast4,
    signInWith: i.signInWith, association: i.association?.trim() || undefined, photoId: i.photoId,
    consent: { version: CONSENT_VERSION, at: iso(now), by: i.signInWith === 'agent' ? 'agent' : 'self', agentName: i.agentName?.trim() || undefined },
    completed: 0, dropped: 0, createdAt: iso(now),
  };
  s.walkers.push(w);
  log(s, now, 'walker.registered', w.id, i.agentName, i.agentName ? 'agent' : 'walker');
  return w;
}
const walkerOf = (s: State, wid: string) => { const w = s.walkers.find((x) => x.id === wid); need(w, 'notFound'); return w; };
export function reviewWalker(s: State, wid: string, ok: boolean, now = new Date()) {
  walkerOf(s, wid).status = ok ? 'approved' : 'rejected';
  log(s, now, ok ? 'walker.approved' : 'walker.rejected', wid);
}
export function setPaused(s: State, wid: string, paused: boolean) { walkerOf(s, wid).paused = paused; }
export function viewPersonalData(s: State, wid: string, now = new Date()) { walkerOf(s, wid); log(s, now, 'walker.personal_data_viewed', wid); }

/** Removes the person but keeps anonymous job and money records. */
export function deleteWalker(s: State, wid: string, now = new Date()) {
  walkerOf(s, wid);
  need(!s.shifts.some((x) => x.walkerId === wid && x.status === 'started'), 'jobRunning');
  need(!s.payouts.some((p) => p.walkerId === wid && p.status !== 'paid'), 'unpaid');
  for (const a of s.assignments) if (a.walkerId === wid && (a.status === 'accepted' || a.status === 'offered')) dropOut(s, a.id, now, false);
  s.walkers = s.walkers.filter((w) => w.id !== wid);
  for (const x of s.shifts) if (x.walkerId === wid) { if (x.checkIn) x.checkIn = { at: x.checkIn.at }; if (x.checkOut) x.checkOut = { at: x.checkOut.at }; }
  log(s, now, 'walker.deleted', wid, undefined, 'walker');
}

// ---- Area requests ----
export function requestArea(s: State, i: Omit<AreaRequest, 'id' | 'at'>, now = new Date()): AreaRequest {
  need(i.areaIds.length, 'areas'); need(isContact(i.contact), 'contact');
  const r = { ...i, contact: i.contact.trim(), id: id('req'), at: iso(now) };
  s.requests.push(r);
  return r;
}

// ---- Campaigns ----
export interface CampaignInput {
  businessName: string; contact: string; category: string; areaIds: string[]; weekdays: Weekday[]; from: number; to: number;
  startOn: string; days: number; walkers: number; english: boolean; productId: string; headline: string; offer: string; url: string;
  artworkId?: string; needsDesign: boolean; runAgainOf?: string;
}
export const LEAD_DAYS = 3;
export const earliestStart = (now = new Date()) => addDays(bangkokDate(now), LEAD_DAYS);

export function submitCampaign(s: State, i: CampaignInput, now = new Date()): Campaign {
  const product = s.products.find((p) => p.id === i.productId && p.enabled);
  need(product, 'product'); need(i.areaIds.length, 'areas'); need(i.to > i.from, 'hours');
  need(i.businessName.trim(), 'businessName'); need(isContact(i.contact), 'contact'); need(i.headline.trim(), 'headline');
  need(i.category, 'category'); need(!s.settings.blockedCategories.includes(i.category), 'blocked');
  need(i.startOn >= earliestStart(now), 'startOn');
  need(!i.url.trim() || safeUrl(i.url), 'url');
  need(i.artworkId || i.needsDesign, 'artwork');
  const dates = campaignDates(i.startOn, i.weekdays, i.days);
  const c: Campaign = {
    id: id('c'), state: 'draft', history: [{ state: 'draft', at: iso(now) }], businessName: i.businessName.trim().slice(0, 80), contact: i.contact.trim(),
    category: i.category, areaIds: i.areaIds, weekdays: i.weekdays, from: i.from, to: i.to, startOn: i.startOn, dates, walkers: i.walkers, english: i.english,
    product: structuredClone(product), quote: quote(product, i.walkers, dates.length), bonusPerRedemption: 0, artworkId: i.artworkId, needsDesign: i.needsDesign,
    headline: i.headline.trim().slice(0, 80), offer: i.offer.trim().slice(0, 140), url: safeUrl(i.url) ?? undefined, runAgainOf: i.runAgainOf, createdAt: iso(now),
  };
  need(i.walkers >= 1 && i.walkers <= selectionSupply(s.walkers, s.shifts, i.areaIds, filtersOf(c), dates).maxWalkers, 'supply');
  need(!c.quote.belowMinimum, 'minimum');
  move(c, 'submitted', iso(now));
  s.campaigns.push(c);
  return c;
}

export function reviewCampaign(s: State, cid: string, ok: boolean, opts: { reason?: string; bonus?: number } = {}, now = new Date()) {
  const c = campaignOf(s, cid);
  if (ok) {
    need(!s.settings.blockedCategories.includes(c.category), 'blocked');
    c.bonusPerRedemption = opts.bonus ?? 0;
    move(c, 'approved', iso(now)); move(c, 'awaiting_payment', iso(now));
    s.payments.push({ id: id('pay'), campaignId: cid, amount: c.quote.total, method: 'promptpay', status: 'waiting', at: iso(now) });
  } else { need(opts.reason?.trim(), 'reason'); c.rejectReason = opts.reason!.trim(); move(c, 'rejected', iso(now)); }
  log(s, now, ok ? 'campaign.approved' : 'campaign.rejected', cid, opts.reason);
}

const openPayment = (s: State, cid: string): Payment => { const p = s.payments.find((x) => x.campaignId === cid && x.status !== 'confirmed'); need(p, 'notFound'); return p; };
export function sendSlip(s: State, cid: string, slipId: string, method: Payment['method'], now = new Date()) {
  need(campaignOf(s, cid).state === 'awaiting_payment', 'state');
  Object.assign(openPayment(s, cid), { slipId, method, status: 'slip_sent', at: iso(now) });
}
export function reviewPayment(s: State, cid: string, ok: boolean, now = new Date()) {
  const p = openPayment(s, cid);
  need(p.status === 'slip_sent', 'slip');
  p.status = ok ? 'confirmed' : 'refused'; p.at = iso(now);
  if (ok) { const c = campaignOf(s, cid); move(c, 'paid', iso(now)); move(c, 'matching', iso(now)); }
  log(s, now, ok ? 'payment.confirmed' : 'payment.refused', cid, String(p.amount));
}
export function cancelCampaign(s: State, cid: string, now = new Date()) {
  move(campaignOf(s, cid), 'cancelled', iso(now));
  for (const x of s.shifts) if (x.campaignId === cid && x.status === 'planned') x.status = 'cancelled';
  for (const a of s.assignments) if (a.campaignId === cid && a.status === 'offered') a.status = 'declined';
  log(s, now, 'campaign.cancelled', cid);
}

// ---- Matching and jobs ----
export const shiftsOf = (s: State, aid: string) => s.shifts.filter((x) => x.assignmentId === aid && x.status !== 'cancelled');
const holding = (a: Assignment) => a.status === 'offered' || a.status === 'accepted';
export function coverage(s: State, c: Campaign) {
  const live = new Map(s.assignments.filter((a) => a.campaignId === c.id && holding(a)).map((a) => [a.id, a.status]));
  return c.dates.map((date) => {
    const on = s.shifts.filter((x) => x.campaignId === c.id && x.date === date && x.status !== 'cancelled' && live.has(x.assignmentId));
    return { date, need: c.walkers, held: on.length, accepted: on.filter((x) => live.get(x.assignmentId) === 'accepted').length };
  });
}

/** Offers a job and holds the walker's time, so nobody can be booked twice while deciding. */
export function offerJob(s: State, cid: string, wid: string, areaId: string, now = new Date()): Assignment {
  const c = campaignOf(s, cid), w = walkerOf(s, wid);
  need(['matching', 'scheduled', 'live'].includes(c.state), 'state');
  need(w.status === 'approved' && !w.paused, 'walkerUnavailable'); need(w.products.includes(c.product.id), 'walkerUnavailable'); need(c.areaIds.includes(areaId), 'areas');
  need(!s.assignments.some((a) => a.campaignId === cid && a.walkerId === wid && holding(a)), 'alreadyOffered');
  const busy = s.shifts.filter((x) => x.walkerId === wid && x.status !== 'cancelled');
  const today = bangkokDate(now);
  const gaps = coverage(s, c).filter((d) => d.held < d.need && d.date >= today).map((d) => d.date);
  const slots = gaps.map((date) => ({ date, slot: slotFor(w, [areaId], date, c.from, c.to, busy) })).filter((x) => x.slot);
  need(slots.length, 'doubleBooked');
  const a: Assignment = { id: id('job'), campaignId: cid, walkerId: wid, areaId, status: 'offered', pay: slots.length * c.quote.payPerShift, offeredAt: iso(now), code: randomCode(7) };
  s.assignments.push(a);
  for (const { date, slot } of slots) addShift(s, { id: id('s'), campaignId: cid, assignmentId: a.id, walkerId: wid, areaId, date, start: slot!.start, end: slot!.end, status: 'planned', proof: 'none' });
  log(s, now, 'job.offered', a.id, wid);
  return a;
}
/** The single place a shift is created, so the overlap rule cannot be skipped. */
export function addShift(s: State, x: Shift) {
  need(!s.shifts.some((y) => y.walkerId === x.walkerId && y.status !== 'cancelled' && overlaps(y, x)), 'doubleBooked');
  s.shifts.push(x);
}
const jobOf = (s: State, aid: string) => { const a = s.assignments.find((x) => x.id === aid); need(a, 'notFound'); return a; };
const freeShifts = (s: State, aid: string) => { for (const x of s.shifts) if (x.assignmentId === aid && x.status === 'planned') x.status = 'cancelled'; };

export function answerJob(s: State, aid: string, yes: boolean, now = new Date()) {
  const a = jobOf(s, aid); need(a.status === 'offered', 'state');
  a.status = yes ? 'accepted' : 'declined'; a.answeredAt = iso(now);
  // Saying no costs nothing: no count, no score, no note on the walker.
  if (!yes) return freeShifts(s, aid);
  const c = campaignOf(s, a.campaignId);
  if (c.state === 'matching' && coverage(s, c).every((d) => d.accepted >= d.need)) move(c, 'scheduled', iso(now));
}
export function dropOut(s: State, aid: string, now = new Date(), count = true) {
  const a = jobOf(s, aid); need(holding(a), 'state');
  if (count && a.status === 'accepted') { const w = s.walkers.find((x) => x.id === a.walkerId); if (w) w.dropped++; }
  a.status = 'dropped'; freeShifts(s, aid);
  const c = campaignOf(s, a.campaignId);
  if (c.state === 'scheduled') move(c, 'matching', iso(now));
  log(s, now, 'job.dropped', aid, a.walkerId);
}
export function setPickup(s: State, cid: string, pickup: string) { campaignOf(s, cid).pickup = pickup.trim().slice(0, 160); }

export function startShift(s: State, sid: string, proof: Omit<CheckIn, 'at'>, now = new Date()) {
  const x = s.shifts.find((y) => y.id === sid); need(x, 'notFound');
  need(x.status === 'planned' && jobOf(s, x.assignmentId).status === 'accepted', 'state');
  const c = campaignOf(s, x.campaignId);
  need(['scheduled', 'live', 'matching'].includes(c.state), 'state');
  x.status = 'started'; x.checkIn = { ...proof, at: iso(now) };
  if (c.state === 'scheduled') move(c, 'live', iso(now));
}
export function finishShift(s: State, sid: string, proof: Omit<CheckIn, 'at'>, leftover: number, now = new Date()) {
  const x = s.shifts.find((y) => y.id === sid); need(x, 'notFound'); need(x.status === 'started', 'state');
  const c = campaignOf(s, x.campaignId);
  need(Number.isInteger(leftover) && leftover >= 0 && leftover <= c.product.unitsPerShift, 'leftover');
  x.status = 'finished'; x.checkOut = { ...proof, at: iso(now) }; x.leftover = leftover; x.proof = 'to_check';
  const w = s.walkers.find((y) => y.id === x.walkerId); if (w) { w.completed++; w.lastJobOn = x.date; }
  // The base is owed for finishing the shift. Leftovers and scans never reduce it.
  s.payouts.push({ id: id('po'), walkerId: x.walkerId, campaignId: c.id, shiftId: x.id, base: c.quote.payPerShift, bonus: 0, status: 'pending', at: iso(now) });
  if (c.state === 'live' && s.shifts.filter((y) => y.campaignId === c.id && y.status !== 'cancelled').every((y) => y.status === 'finished')
    && coverage(s, c).every((d) => d.accepted >= d.need)) move(c, 'completed', iso(now));
}
export function completeCampaign(s: State, cid: string, now = new Date()) { move(campaignOf(s, cid), 'completed', iso(now)); log(s, now, 'campaign.completed', cid); }

export function reviewProof(s: State, sid: string, ok: boolean, now = new Date()) {
  const x = s.shifts.find((y) => y.id === sid); need(x, 'notFound'); need(x.status === 'finished', 'state');
  x.proof = ok ? 'accepted' : 'query';
  const p = s.payouts.find((y) => y.shiftId === sid);
  if (ok && p?.status === 'pending') p.status = 'approved';
  log(s, now, ok ? 'proof.accepted' : 'proof.queried', sid);
}

// ---- Stock ----
export function moveStock(s: State, cid: string, kind: 'printed' | 'delivered' | 'given' | 'returned', qty: number, walkerId?: string, now = new Date()) {
  need(Number.isInteger(qty) && qty > 0, 'quantity'); campaignOf(s, cid);
  const b = stockOf(s, cid);
  if (kind === 'delivered') need(qty <= b.printed - b.delivered, 'stock');
  if (kind === 'given') need(qty <= b.atPickup, 'stock');
  if (kind === 'returned') need(qty <= b.given - b.returned, 'stock');
  s.stock.push({ id: id('st'), campaignId: cid, kind, qty, walkerId, at: iso(now) });
}
export function stockOf(s: State, cid: string) {
  const sum = (k: string) => s.stock.filter((m) => m.campaignId === cid && m.kind === k).reduce((n, m) => n + m.qty, 0);
  const printed = sum('printed'), delivered = sum('delivered'), given = sum('given'), returned = sum('returned');
  return { printed, delivered, given, returned, atPickup: delivered - given + returned };
}

// ---- Scans, coupons, redemption ----
export function recordScan(s: State, code: string, device: { id: string; ua: string; point?: Scan['point'] }, now = new Date()) {
  const a = s.assignments.find((x) => x.code === cleanCode(code)); need(a, 'badCode');
  const c = campaignOf(s, a.campaignId);
  need(!['cancelled', 'rejected'].includes(c.state), 'badCode');
  const bot = isBot(device.ua);
  s.scans.push({ id: id('sc'), code: a.code, campaignId: c.id, walkerId: a.walkerId, at: iso(now), deviceId: device.id, bot, point: device.point });
  let coupon = s.coupons.find((k) => k.campaignId === c.id && k.deviceId === device.id);
  if (!bot && !coupon && !c.url) {
    // The first walker someone scans gets the credit for that person's coupon.
    coupon = { id: id('cp'), code: randomCode(8), campaignId: c.id, walkerId: a.walkerId, deviceId: device.id, issuedAt: iso(now) };
    s.coupons.push(coupon);
  }
  return { campaign: c, coupon, url: c.url };
}
export const findCoupon = (s: State, code: string): Coupon => { const k = s.coupons.find((x) => x.code === cleanCode(code)); need(k, 'badCoupon'); return k; };
export function redeem(s: State, code: string, now = new Date()): Coupon {
  const k = findCoupon(s, code); need(!k.redeemedAt, 'usedCoupon');
  k.redeemedAt = iso(now);
  const c = campaignOf(s, k.campaignId);
  const p = s.payouts.find((x) => x.campaignId === c.id && x.walkerId === k.walkerId && x.status !== 'paid');
  if (p) p.bonus += c.bonusPerRedemption;
  // Coupons often come back after the shift is paid, so late bonuses get their own payout.
  else if (c.bonusPerRedemption) s.payouts.push({ id: id('po'), walkerId: k.walkerId, campaignId: c.id, shiftId: '', base: 0, bonus: c.bonusPerRedemption, status: 'approved', at: iso(now) });
  return k;
}

// ---- Payouts and settings ----
export function markPaid(s: State, ids: string[], now = new Date()): Payout[] {
  const list = s.payouts.filter((p) => ids.includes(p.id)); need(list.length, 'notFound'); need(list.every((p) => p.status === 'approved'), 'state');
  for (const p of list) { p.status = 'paid'; p.paidAt = iso(now); log(s, now, 'payout.paid', p.id, String(p.base + p.bonus)); }
  return list;
}
export function saveProduct(s: State, p: Product, now = new Date()) {
  const amounts = [p.price, p.walkerShare, p.makePrice, p.makeCost, p.unitsPerShift, p.minUnits];
  need(amounts.every((n) => Number.isInteger(n) && n >= 0) && p.unitsPerShift > 0 && p.walkerShare <= 100, 'amount'); need(p.name.th.trim() && p.name.en.trim(), 'name');
  const at = s.products.findIndex((x) => x.id === p.id); need(at >= 0, 'notFound');
  s.products[at] = p; log(s, now, 'product.changed', p.id, `${p.price}/${p.walkerShare}%`);
}
export function saveSettings(s: State, patch: Partial<State['settings']>, now = new Date()) { Object.assign(s.settings, patch); log(s, now, 'settings.changed', Object.keys(patch).join(',')); }

/** Drops location points and photo links once they are past the retention period. Returns photo ids to delete. */
export function applyRetention(s: State, now = new Date()): string[] {
  const cut = now.getTime() - s.settings.retentionDays * 86400_000, photos: string[] = [];
  for (const x of s.shifts) for (const k of ['checkIn', 'checkOut'] as const) {
    const c = x[k];
    if (c && Date.parse(c.at) < cut && (c.point || c.photoId)) { if (c.photoId) photos.push(c.photoId); x[k] = { at: c.at }; }
  }
  for (const c of s.scans) if (c.point && Date.parse(c.at) < cut) delete c.point;
  return photos;
}
