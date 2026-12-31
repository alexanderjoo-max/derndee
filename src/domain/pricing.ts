import type { Product, Quote, Satang } from './types';

const whole = (n: number, name: string) => {
  if (!Number.isInteger(n) || n < 0) throw new Error(`${name} must be a whole number, got ${n}`);
  return n;
};

export function quote(p: Product, walkers: number, days: number): Quote {
  whole(walkers, 'walkers'); whole(days, 'days');
  [p.price, p.walkerShare, p.makePrice, p.makeCost, p.unitsPerShift].forEach((n) => whole(n, 'product amount'));
  if (p.walkerShare > 100) throw new Error('walkerShare is a percent');
  const shifts = walkers * days;
  const units = shifts * p.unitsPerShift;
  const made = p.makePer === 'walker' ? walkers : units;
  const distribution = units * p.price;
  const making = made * p.makePrice;
  // Worked out per shift, not per piece: 85% of 1.50 baht is not a whole satang. Any part of a satang goes to the walker.
  const payPerShift = Math.ceil((p.unitsPerShift * p.price * p.walkerShare) / 100);
  const walkerPayTotal = shifts * payPerShift;
  const makeCostTotal = made * p.makeCost;
  const total = distribution + making;
  return {
    walkers, days, shifts, units, pricePerUnit: p.price, distribution, making, total,
    walkerPayTotal, makeCostTotal, margin: total - walkerPayTotal - makeCostTotal,
    payPerShift,
    belowMinimum: units < p.minUnits,
  };
}

/** Input like "1.50" becomes 150. Returns null when it is not a valid amount. */
export function parseBaht(text: string): Satang | null {
  const m = /^\s*(\d{1,9})(?:\.(\d{1,2}))?\s*$/.exec(text.replace(/,/g, ''));
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null;
}
export const bahtInput = (s: Satang) => `${Math.floor(s / 100)}.${String(s % 100).padStart(2, '0')}`;
