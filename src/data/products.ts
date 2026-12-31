import type { Product } from '../domain/types';

/** Walkers get this percent of the hand-out fee, on every product. Printing and making are left out. Set by the owner. */
export const WALKER_SHARE = 85;

/**
 * Starting products. Only the coupon card's price and 200 a day come from the owner.
 * Every other amount is a placeholder to be edited in admin before taking real money.
 */
export const PRODUCTS: Product[] = [
  { id: 'coupon', icon: 'coupon', recommended: true, enabled: true, unit: 'piece', grams: 3,
    name: { th: 'การ์ดคูปอง QR', en: 'Coupon card with QR' },
    note: { th: 'ลูกค้าสแกนรับส่วนลด คุณเห็นผลเป็นตัวเลข', en: 'Customers scan for an offer. You see the results.' },
    price: 150, walkerShare: WALKER_SHARE, makePrice: 80, makeCost: 80, makePer: 'piece', unitsPerShift: 200, minUnits: 600, photoProof: 'optional' },
  { id: 'flyer', icon: 'flyer', enabled: true, unit: 'piece', grams: 5,
    name: { th: 'ใบปลิว', en: 'Flyer' },
    note: { th: 'ขนาด A5 หรือ A6', en: 'A5 or A6' },
    price: 150, walkerShare: WALKER_SHARE, makePrice: 100, makeCost: 100, makePer: 'piece', unitsPerShift: 200, minUnits: 600, photoProof: 'optional' },
  { id: 'sample', icon: 'sample', enabled: true, unit: 'piece', grams: 30,
    name: { th: 'สินค้าทดลอง', en: 'Product sample' },
    note: { th: 'เฉพาะของที่ปิดผนึก คุณส่งสินค้ามาให้เรา', en: 'Sealed items only. You supply them.' },
    price: 400, walkerShare: WALKER_SHARE, makePrice: 0, makeCost: 0, makePer: 'piece', unitsPerShift: 80, minUnits: 240, photoProof: 'required' },
  { id: 'wearable', icon: 'cap', enabled: true, unit: 'day', grams: 200,
    name: { th: 'หมวก กระเป๋า หรือผ้ากันเปื้อน', en: 'Cap, bag or apron' },
    note: { th: 'คนเดินใส่แบรนด์ของคุณตลอดรอบ', en: 'Worn for the whole shift' },
    price: 30000, walkerShare: WALKER_SHARE, makePrice: 15000, makeCost: 15000, makePer: 'walker', unitsPerShift: 1, minUnits: 3, photoProof: 'required' },
  { id: 'survey', icon: 'survey', enabled: true, unit: 'response', grams: 0,
    name: { th: 'แบบสอบถามหรือสมัครสมาชิก', en: 'Survey or sign-up' },
    note: { th: 'คนเดินให้ลูกค้าสแกน QR เพื่อตอบ', en: 'People answer by scanning the walker’s QR' },
    price: 3000, walkerShare: WALKER_SHARE, makePrice: 0, makeCost: 0, makePer: 'piece', unitsPerShift: 10, minUnits: 30, photoProof: 'optional' },
  { id: 'tray', icon: 'tray', enabled: false, unit: 'day', grams: 80,
    name: { th: 'ป้ายติดแผง', en: 'Tray panel' },
    note: { th: 'ยังไม่เปิดใช้ รอยืนยันว่าทำได้', en: 'Off until confirmed as allowed' },
    price: 30000, walkerShare: WALKER_SHARE, makePrice: 10000, makeCost: 10000, makePer: 'walker', unitsPerShift: 1, minUnits: 3, photoProof: 'required' },
];

export const CATEGORIES = ['food', 'retail', 'beauty', 'services', 'education', 'events', 'property', 'other',
  'gambling', 'loans', 'alcohol', 'tobacco', 'cannabis', 'adult', 'political', 'weapons', 'medicine'] as const;
export const BLOCKED_BY_DEFAULT = ['gambling', 'loans', 'alcohol', 'tobacco', 'cannabis', 'adult', 'political', 'weapons', 'medicine'];
