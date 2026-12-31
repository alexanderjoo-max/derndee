const digits = (s: string) => s.replace(/[\s-]/g, '').replace(/^\+66/, '0');
/** Thai mobile numbers only. A 13-digit national ID is refused on purpose: v1 does not collect them. */
export const isThaiMobile = (s: string) => /^0[689]\d{8}$/.test(digits(s));
export const last4 = (s: string) => digits(s).slice(-4);

/** Only plain web links, so a QR can never open something else. */
export function safeUrl(s: string): string | null {
  const t = s.trim();
  if (!t) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') && !u.username ? u.href : null;
  } catch { return null; }
}
export const isContact = (s: string) => isThaiMobile(s) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim()) || /^@?[a-z0-9._-]{4,20}$/i.test(s.trim());

const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
/** Easy to read aloud: no 0/O, 1/I/L. */
export function randomCode(n: number) {
  const max = 256 - (256 % ABC.length);
  let out = '';
  while (out.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < max && out.length < n) out += ABC[b % ABC.length];
  return out;
}
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
