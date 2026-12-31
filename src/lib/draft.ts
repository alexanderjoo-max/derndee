import type { PlaceType, Weekday } from '../domain/types';
/** The plan a business is building. Kept in this browser so a reload or language switch loses nothing. */
export interface Draft {
  step: number; areas: string[]; weekdays: Weekday[]; from: number; to: number; places: PlaceType[]; english: boolean; productId: string | null;
  walkers: number; days: number; startOn: string; headline: string; offer: string; url: string; artworkId?: string; needsDesign: boolean;
  businessName: string; contact: string; category: string; runAgainOf?: string;
}
const KEY = 'derndee-draft-v1';
export const blankDraft = (): Draft => ({ step: 0, areas: [], weekdays: [], from: 360, to: 1260, places: [], english: false, productId: null, walkers: 5, days: 3, startOn: '', headline: '', offer: '', url: '', needsDesign: false, businessName: '', contact: '', category: '' });
export const loadDraft = (): Draft => { try { return { ...blankDraft(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return blankDraft(); } };
export const saveDraft = (d: Draft) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* full or private mode: keep going in memory */ } };
