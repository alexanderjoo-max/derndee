import type { Satang } from './types';

/** Swap this for a real provider later. v1 is checked by hand. */
export interface PaymentProvider {
  id: string;
  /** What to show the business so they can pay. `qr` is null when no account has been set. */
  instructions(amount: Satang, account: { promptpayId: string; bankDetails: string }): { qr: string | null; bank: string | null };
}

const tag = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v;

export function crc16(s: string) {
  let c = 0xffff;
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

/** PromptPay QR text for a mobile number or a 13-digit tax ID. */
export function promptpayPayload(id: string, amount: Satang): string | null {
  const d = id.replace(/\D/g, '');
  const target = /^0\d{9}$/.test(d) ? tag('01', '0066' + d.slice(1)) : /^\d{13}$/.test(d) ? tag('02', d) : null;
  if (!target) return null;
  const body = tag('00', '01') + tag('01', '12') + tag('29', tag('00', 'A000000677010111') + target) + tag('53', '764')
    + tag('54', `${Math.floor(amount / 100)}.${String(amount % 100).padStart(2, '0')}`) + tag('58', 'TH') + '6304';
  return body + crc16(body);
}

export const manualPayments: PaymentProvider = {
  id: 'manual',
  instructions: (amount, a) => ({ qr: promptpayPayload(a.promptpayId, amount), bank: a.bankDetails.trim() || null }),
};
