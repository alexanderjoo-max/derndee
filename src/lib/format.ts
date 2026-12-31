import type { Lang, Satang, DateStr } from '../domain/types';

/** Fills {name} slots. {n|day|days} picks the word that goes with the number. */
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (_, k, one, many) => (Number(v[k]) === 1 ? one : many)).replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? `{${k}}`));
const loc = (l: Lang) => (l === 'th' ? 'th-TH-u-ca-gregory-nu-latn' : 'en-GB');
export const num = (n: number, l: Lang) => n.toLocaleString(loc(l));
export const baht = (s: Satang, l: Lang) => {
  const n = (s / 100).toLocaleString(loc(l), { minimumFractionDigits: s % 100 ? 2 : 0, maximumFractionDigits: 2 });
  return l === 'th' ? `${n} บาท` : `${n} THB`;
};
export const day = (d: DateStr, l: Lang, long = false) => new Date(d + 'T00:00:00Z').toLocaleDateString(loc(l), { weekday: 'short', day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' });
export const stamp = (iso: string, l: Lang) => new Date(iso).toLocaleString(loc(l), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' });
/** Lets people type "เขตปทุมวัน" or "สถานีอโศก" as well as the bare name. */
export const plainQuery = (q: string) => q.trim().toLowerCase().replace(/^(เขต|แขวง|สถานี|ตลาด(?=\s))\s*/, '');
