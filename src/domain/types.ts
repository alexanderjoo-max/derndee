export type Lang = 'th' | 'en';
/** 0 = Sunday … 6 = Saturday, same as JavaScript. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const PLACE_TYPES = ['market', 'office', 'transit', 'restaurants', 'residential', 'university', 'tourist'] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];
/** Integer satang. 100 satang = 1 THB. Never a float. */
export type Satang = number;
/** Minutes after midnight, Asia/Bangkok. */
export type Minutes = number;
/** YYYY-MM-DD, Asia/Bangkok. */
export type DateStr = string;
export type Bilingual = Record<Lang, string>;

export interface Area {
  id: string;
  name: Bilingual;
  district: Bilingual;
  districtId: string;
  center: [number, number];
  places: PlaceType[];
}

export interface Availability { areaId: string; weekday: Weekday; start: Minutes; end: Minutes }
export interface Consent { version: string; at: string; by: 'self' | 'agent'; agentName?: string }

export interface Walker {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  paused: boolean;
  name: string;
  /** Speaks basic English. Every walker is assumed to speak Thai. */
  english: boolean;
  availability: Availability[];
  products: string[];
  maxKg: number;
  /** Private to admin. */
  mobility?: string;
  /** Only the last four digits are ever kept without a secure backend. */
  phoneLast4?: string;
  promptpayLast4?: string;
  signInWith: 'line' | 'phone' | 'agent';
  association?: string;
  photoId?: string;
  consent: Consent;
  completed: number;
  dropped: number;
  lastJobOn?: DateStr;
  createdAt: string;
  demo?: boolean;
}

export interface Product {
  id: string;
  name: Bilingual;
  note: Bilingual;
  icon: string;
  unit: 'piece' | 'day' | 'response';
  grams: number;
  price: Satang;
  /** Percent of the hand-out fee that goes to the walker. Printing and making are left out. */
  walkerShare: number;
  /** What the business pays for printing or making, and what it costs us. */
  makePrice: Satang;
  makeCost: Satang;
  makePer: 'piece' | 'walker';
  unitsPerShift: number;
  minUnits: number;
  photoProof: 'optional' | 'required';
  enabled: boolean;
  recommended?: boolean;
}

export const CAMPAIGN_STATES = ['draft', 'submitted', 'approved', 'awaiting_payment', 'paid', 'matching', 'scheduled', 'live', 'completed', 'rejected', 'cancelled'] as const;
export type CampaignState = (typeof CAMPAIGN_STATES)[number];

export interface Quote {
  walkers: number; days: number; shifts: number; units: number;
  pricePerUnit: Satang; distribution: Satang; making: Satang; total: Satang;
  walkerPayTotal: Satang; makeCostTotal: Satang; margin: Satang;
  payPerShift: Satang;
  belowMinimum: boolean;
}

export interface Campaign {
  id: string;
  state: CampaignState;
  history: { state: CampaignState; at: string }[];
  businessName: string;
  contact: string;
  category: string;
  areaIds: string[];
  weekdays: Weekday[];
  from: Minutes; to: Minutes;
  startOn: DateStr;
  dates: DateStr[];
  walkers: number;
  english: boolean;
  /** Snapshot. Later price edits never touch it. */
  product: Product;
  quote: Quote;
  bonusPerRedemption: Satang;
  artworkId?: string;
  needsDesign: boolean;
  headline: string;
  offer: string;
  url?: string;
  pickup?: string;
  rejectReason?: string;
  runAgainOf?: string;
  createdAt: string;
  demo?: boolean;
}

export interface Assignment {
  id: string; campaignId: string; walkerId: string; areaId: string;
  status: 'offered' | 'accepted' | 'declined' | 'dropped';
  pay: Satang;
  offeredAt: string; answeredAt?: string;
  code: string;
}
export interface GeoPoint { lat: number; lng: number; accuracy?: number }
export interface CheckIn { at: string; point?: GeoPoint; photoId?: string }
export interface Shift {
  id: string; campaignId: string; assignmentId: string; walkerId: string; areaId: string;
  date: DateStr; start: Minutes; end: Minutes;
  status: 'planned' | 'started' | 'finished' | 'cancelled';
  checkIn?: CheckIn; checkOut?: CheckIn;
  leftover?: number;
  proof: 'none' | 'to_check' | 'accepted' | 'query';
}
export interface StockMovement { id: string; campaignId: string; kind: 'printed' | 'delivered' | 'given' | 'returned'; qty: number; walkerId?: string; at: string }
export interface Scan { id: string; code: string; campaignId: string; walkerId: string; at: string; deviceId: string; bot: boolean; point?: GeoPoint }
export interface Coupon { id: string; code: string; campaignId: string; walkerId: string; deviceId: string; issuedAt: string; redeemedAt?: string }
export interface Payment { id: string; campaignId: string; amount: Satang; method: 'promptpay' | 'bank'; slipId?: string; status: 'waiting' | 'slip_sent' | 'confirmed' | 'refused'; at: string }
export interface Payout { id: string; walkerId: string; campaignId: string; shiftId: string; base: Satang; bonus: Satang; status: 'pending' | 'approved' | 'paid'; at: string; paidAt?: string }
export interface AreaRequest { id: string; areaIds: string[]; weekdays: Weekday[]; from: Minutes; to: Minutes; productId: string; budget?: Satang; contact: string; at: string; demo?: boolean }
export interface AuditEntry { id: string; at: string; actor: string; action: string; target: string; detail?: string }

export interface Settings {
  blockedCategories: string[];
  minWalkersShown: number;
  retentionDays: number;
  promptpayId: string;
  bankDetails: string;
}

export interface State {
  version: number;
  walkers: Walker[];
  products: Product[];
  campaigns: Campaign[];
  assignments: Assignment[];
  shifts: Shift[];
  stock: StockMovement[];
  scans: Scan[];
  coupons: Coupon[];
  payments: Payment[];
  payouts: Payout[];
  requests: AreaRequest[];
  audit: AuditEntry[];
  settings: Settings;
}
