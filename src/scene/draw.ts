/** Small drawing helpers shared by the street scene. No page code, no copy. */
export type Ctx = CanvasRenderingContext2D;
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const alpha = (h: string, a: number) => `rgba(${hex(h).join(',')},${a})`;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Repeatable randomness, so the street looks the same on every visit. */
export const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export function lin(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
export function glow(c: Ctx, x: number, y: number, r: number, colour: string, a: number) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(colour, a)); g.addColorStop(0.35, alpha(colour, a * 0.42)); g.addColorStop(1, alpha(colour, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
export const path = (c: Ctx, d: string, fill?: string | CanvasGradient, stroke?: string, w = 1) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p); } };
export const box = (c: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = 0) => { c.fillStyle = fill; if (!r) return c.fillRect(x, y, w, h); c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
/** A limb: two circles and the skin between them. */
export function limb(c: Ctx, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, fill: string | CanvasGradient) {
  const a = Math.atan2(y2 - y1, x2 - x1), n = a + Math.PI / 2; c.fillStyle = fill; c.beginPath(); c.arc(x1, y1, r1, n, n + Math.PI); c.arc(x2, y2, r2, n + Math.PI, n + Math.PI * 2); c.closePath(); c.fill();
}
