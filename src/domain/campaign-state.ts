import type { Campaign, CampaignState } from './types';

const NEXT: Record<CampaignState, CampaignState[]> = {
  draft: ['submitted', 'cancelled'],
  submitted: ['approved', 'rejected', 'cancelled'],
  approved: ['awaiting_payment', 'cancelled'],
  awaiting_payment: ['paid', 'cancelled'],
  paid: ['matching', 'cancelled'],
  matching: ['scheduled', 'cancelled'],
  scheduled: ['live', 'matching', 'cancelled'],
  live: ['completed', 'cancelled'],
  completed: [], rejected: [], cancelled: [],
};

export const canMove = (from: CampaignState, to: CampaignState) => NEXT[from].includes(to);

export function move(c: Campaign, to: CampaignState, at: string) {
  if (!canMove(c.state, to)) throw new Error(`Campaign cannot go from ${c.state} to ${to}`);
  c.state = to;
  c.history.push({ state: to, at });
}
