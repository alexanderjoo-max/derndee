import { alpha, box, clamp, glow, lerp, limb, lin, mix, path, type Ctx } from './draw';

/** Adults about seven heads tall, drawn from the side on a simple skeleton so they walk, reach and scan. Nobody real. */
export interface Look { skin: string; hair: string; style: 'bob' | 'pony' | 'short' | 'long' | 'bun' | 'grey'; hat?: 'straw'; top: string; collar?: string; legs: string; skirt?: boolean; shoes: string; bag?: 'back' | 'tote'; vest?: string; tray?: boolean; size: number }
export interface Pose { phase: number; amp: number; near: [number, number]; far: [number, number]; lean?: number; nod?: number; card?: 'near' | 'far'; phone?: number }
export interface Light { rim: string; shade: string; amount: number }
const D = Math.PI / 180, INK = '#17152B';

export const WALKER: Look = { skin: '#B97B52', hair: '#1D1720', style: 'pony', hat: 'straw', top: '#2F6F73', collar: '#DCE9E4', legs: '#2B3350', shoes: '#E9E4DC', tray: true, size: 1.06 };

export function person(c: Ctx, x: number, ground: number, face: 1 | -1, k: Look, p: Pose, l: Light, fade = 1) {
  const sh = (h: string, t: number) => mix(h, l.shade, t), body = (h: string) => lin(c, -16, 0, 18, 0, face > 0 ? sh(h, 0.42) : mix(h, l.rim, 0.22), h, face > 0 ? mix(h, l.rim, 0.24) : sh(h, 0.4));
  c.save(); c.translate(x, ground); c.globalAlpha = fade;
  // Contact shadow, long and soft, falling away from the light.
  c.save(); c.scale(1, 0.13); glow(c, -10, 0, 62 * k.size, INK, 0.5); c.restore();
  c.scale(face * k.size, k.size);
  const leg = (ph: number) => { const th = p.amp * 27 * D * Math.cos(ph) + 1.5 * D, kn = (4 + p.amp * 54 * Math.pow(Math.max(0, -Math.sin(ph)), 1.25)) * D, sn = th - kn; const kx = Math.sin(th) * 44, ky = Math.cos(th) * 44, ax = kx + Math.sin(sn) * 41, ay = ky + Math.cos(sn) * 41, tip = clamp(-sn * 0.75, -0.35, 0.8); return { kx, ky, ax, ay, tip, low: ay + Math.max(7 * Math.cos(tip), 7 * Math.cos(tip) + 13 * Math.sin(tip)) }; };
  const a = leg(p.phase), b = leg(p.phase + Math.PI), hip = -Math.max(a.low, b.low), lean = (p.lean ?? 0) + p.amp * 2.2, sx = lean, sy = hip - 53;
  const drawLeg = (g: typeof a, dx: number, dark: number) => {
    const cloth = sh(k.legs, dark), bare = k.skirt ? sh(k.skin, dark) : cloth;
    limb(c, g.ax + dx, hip + g.ay - 4, 4, g.ax + dx, hip + g.ay + 2, 3.6, sh(k.skin, dark + 0.1));
    limb(c, dx, hip + 2, k.skirt ? 8 : 10, g.kx + dx, hip + g.ky, k.skirt ? 6 : 7.6, bare); limb(c, g.kx + dx, hip + g.ky, k.skirt ? 5.8 : 7.6, g.ax + dx, hip + g.ay - (k.skirt ? 0 : 6), k.skirt ? 3.9 : 6.4, bare);
    c.save(); c.translate(g.ax + dx, hip + g.ay); c.rotate(g.tip); path(c, 'M-6 -1C-7.5 3 -7.5 6 -6.5 7H15C17 7 16.5 3.5 13 2.3C8 1 5 -.5 4 -3.5Z', sh(k.shoes, dark)); path(c, 'M-6.5 6H15.5V7.6H-6.5Z', sh('#FFFFFF', dark + 0.12)); c.restore();
  };
  const arm = ([s, e]: [number, number], dx: number, dark: number, holds: boolean) => {
    const a1 = s * D, a2 = (s + e) * D, x0 = sx + dx, y0 = sy + 5, ex = x0 + Math.sin(a1) * 26, ey = y0 + Math.cos(a1) * 26, hx = ex + Math.sin(a2) * 24, hy = ey + Math.cos(a2) * 24, cloth = sh(k.top, dark);
    limb(c, ex, ey, 4.3, hx, hy, 3.3, sh(k.skin, dark)); limb(c, x0, y0, 7, ex, ey, 5.7, cloth); limb(c, ex, ey, 5.7, lerp(ex, hx, 0.62), lerp(ey, hy, 0.62), 4.9, cloth);
    if (holds) { c.save(); c.translate(hx + 3, hy - 4); c.rotate(-0.25 + (a2 - 1.4) * -0.3); coupon(c, 0, 0, 1); c.restore(); }
    c.fillStyle = sh(k.skin, dark); c.beginPath(); c.ellipse(hx + Math.sin(a2) * 2.5, hy + Math.cos(a2) * 2.5, 4.3, 3.7, a2, 0, 7); c.fill();
    if (p.phone && dark < 0.3) { c.save(); c.translate(hx + 4, hy - 5); c.rotate(-0.35); box(c, -4.5, -9, 9, 17, INK, 1.8); box(c, -3.6, -7.8, 7.2, 14.5, '#DDF3FF', 1); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 22, '#9ED8FF', 0.4 * p.phone); c.restore(); }
    return [hx, hy];
  };
  if (k.bag === 'back') { box(c, sx - 25, sy + 3, 17, 34, lin(c, -26, 0, -6, 0, sh('#35406B', 0.35), '#35406B'), 7); box(c, sx - 26, sy + 18, 8, 15, sh('#4A578A', 0.2), 4); }
  const far = arm(p.far, 3, 0.42, p.card === 'far');
  drawLeg(b, 2.5, 0.42); drawLeg(a, -1.5, 0.06);
  if (k.skirt) path(c, `M${sx - 11} ${hip - 12}C-15 ${hip} -18 ${hip + 24} -19 ${hip + 38}C-6 ${hip + 42} 10 ${hip + 42} 20 ${hip + 37}C17 ${hip + 20} 14 ${hip} ${sx + 10} ${hip - 12}Z`, body(k.legs));
  path(c, `M${sx - 5} ${sy - 5}C${sx - 13} ${sy - 3} ${sx - 16} ${sy + 5} ${sx - 14.5} ${sy + 18}C-13 ${hip - 20} -14 ${hip - 6} -14.5 ${hip + (k.skirt ? -6 : 9)}C-4 ${hip + (k.skirt ? -3 : 12)} 6 ${hip + (k.skirt ? -3 : 12)} 14 ${hip + (k.skirt ? -7 : 8)}C15 ${hip - 12} 13 ${hip - 22} ${sx + 14} ${sy + 18}C${sx + 14} ${sy + 6} ${sx + 12} ${sy - 3} ${sx + 6} ${sy - 5}Z`, body(k.top));
  path(c, `M${sx - 4} ${sy + 22}C-6 ${hip - 18} -2 ${hip - 8} -5 ${hip + 4}M${sx + 7} ${sy + 24}C9 ${hip - 18} 6 ${hip - 10} 9 ${hip + 2}`, undefined, alpha(sh(k.top, 0.7), 0.5), 1.2);
  if (k.vest) path(c, `M${sx - 13} ${sy + 1}C-16 ${sy + 22} -14 ${hip - 10} -14 ${hip + 2}H5C3 ${hip - 20} ${sx + 2} ${sy + 14} ${sx + 2} ${sy - 3}Z`, body(k.vest));
  limb(c, sx + 1, sy, 6, sx + 3, sy - 11, 5.2, sh(k.skin, 0.3)); if (k.collar) path(c, `M${sx - 7} ${sy - 6}L${sx + 9} ${sy - 7}L${sx + 11} ${sy + 3}L${sx + 3} ${sy}L${sx - 5} ${sy + 2}Z`, k.collar);
  if (k.bag) path(c, `M${sx + 6} ${sy - 3}C${sx + 10} ${sy + 12} 6 ${hip - 26} ${k.bag === 'back' ? -8 : -12} ${hip - 14}`, undefined, sh('#35406B', 0.2), 3);
  if (k.bag === 'tote') box(c, -19, hip - 14, 21, 25, lin(c, -19, 0, 2, 0, '#BFA98B', '#E6D6BE'), 2);
  if (k.tray) tray(c, sx, sy, hip, sh);
  head(c, sx + 3, sy - 23, k, p.nod ?? 0, sh, l); arm(p.near, -1, 0, p.card === 'near');
  void far; c.restore();
}

function head(c: Ctx, x: number, y: number, k: Look, nod: number, sh: (h: string, t: number) => string, l: Light) {
  c.save(); c.translate(x, y); c.rotate(nod * D); const skin = lin(c, -10, 0, 14, 0, sh(k.skin, 0.32), k.skin, mix(k.skin, l.rim, 0.3)), hair = lin(c, -14, -12, 10, 8, mix(k.hair, l.rim, 0.22), k.hair, k.hair);
  if (k.style === 'long') path(c, 'M-4 -15C-16 -14 -18 2 -17 20C-12 24 -4 24 1 20L-1 -6Z', hair);
  if (k.style === 'pony') path(c, 'M-9 -3C-19 0 -20 14 -15 26C-10 22 -7 12 -6 5Z', hair);
  if (k.style === 'bun') path(c, 'M-10 -8C-19 -13 -22 -3 -15 1C-11 3 -8 0 -8 -3Z', hair);
  path(c, 'M-6 -13C4 -16.5 11 -11 11.6 -4.5C12 -2.5 14.6 .8 14.3 2.2C14 3.3 12.2 3.3 12 4C11.8 5 12.5 5.6 12.3 6.8C12.1 8 11.4 8.2 11.5 9.3C11.5 12 8.5 14.3 5 14C1 13.6 -4 11 -6 7C-12 4 -12 -9 -6 -13Z', skin);
  path(c, 'M12 6.3C10 9.3 7 9.3 5 6.5C7.5 7.3 9.5 7.2 12 6.3Z', '#FFFFFF', sh(k.skin, 0.62), 0.7); path(c, 'M6 -1.8Q8 -3.9 10 -2', undefined, INK, 1.25); path(c, 'M5.3 -5.6Q8 -7.6 10.6 -6', undefined, k.style === 'grey' ? '#8E8A94' : k.hair, 1.1);
  c.save(); c.globalAlpha *= 0.5; glow(c, 5, 3, 6, '#E2674A', 0.5); c.restore();
  const cap = { bob: 'M9 -10C4 -18 -12 -18 -14 -4C-15 4 -14 9 -10 11C-4 11 -3 4 -2 -2C1 -4 6 -6 9 -10Z', pony: 'M9.5 -10C4 -18 -12 -17 -12.5 -4C-12 2 -9 4 -6 4C-4 0 -3 -3 0 -5C4 -6 8 -7 9.5 -10Z', bun: 'M9.5 -10C4 -18 -12 -17 -12.5 -4C-12 2 -9 4 -6 4C-4 0 -3 -3 0 -5C4 -6 8 -7 9.5 -10Z', long: 'M9.5 -10C4 -18 -13 -18 -14 -3C-14 6 -8 10 -4 9C-3 3 -3 -2 0 -5C4 -6 8 -7 9.5 -10Z', short: 'M11 -8C9 -18 -10 -19 -12.5 -5C-13 0 -10 5 -7 5C-6 1 -5 0 -3 0L-2 -5C3 -5 8 -6 11 -8Z', grey: 'M11 -8C9 -18 -10 -19 -12.5 -5C-13 0 -10 5 -7 5C-6 1 -5 0 -3 0L-2 -5C3 -5 8 -6 11 -8Z' }[k.style];
  path(c, cap, hair); c.fillStyle = sh(k.skin, 0.12); c.beginPath(); c.ellipse(-3.5, 1, 2.3, 3.3, 0.1, 0, 7); c.fill();
  if (k.hat) { const straw = lin(c, -16, -20, 14, -8, '#A9783C', '#E9C98C', '#F6E2B4'); path(c, 'M-12 -9C-12 -22 -6 -25 1 -25C8 -25 12 -20 12.5 -9Z', straw); path(c, 'M-12 -12.5C-4 -10 6 -10 12.5 -12.5L12.7 -8.5H-12Z', '#B5330F'); path(c, 'M-25 -5C-20 -11 -8 -10 1 -10C12 -10 22 -10 25 -5C16 -7.5 -12 -7.5 -25 -5Z', straw); path(c, 'M-25 -5C-12 -7.5 16 -7.5 25 -5C14 -3.8 -12 -3.8 -25 -5Z', '#7A5426'); }
  c.restore();
}
/** Orange coupon with a small code. */
export function coupon(c: Ctx, x: number, y: number, s: number) { c.save(); c.translate(x, y); c.scale(s, s); box(c, -5, -8, 10.5, 15, lin(c, -5, -8, 6, 7, '#FF7A4D', '#E8431A'), 1.2); box(c, -3, -5.8, 6.5, 6.5, '#FFFFFF', 0.5); c.fillStyle = INK; for (const [i, j] of [[0, 0], [2, 0], [0, 2], [1, 1], [2, 2]]) c.fillRect(-2.4 + i * 1.9, -5.2 + j * 1.9, 1.5, 1.5); box(c, -3, 2.5, 6.5, 1.2, '#FFFFFF'); c.restore(); }
/** Wooden ticket tray on a strap. Plain paper slips only. */
function tray(c: Ctx, sx: number, sy: number, hip: number, sh: (h: string, t: number) => string) {
  const h = hip - 6, at = (u: number, v: number): [number, number] => [lerp(lerp(11, 53, u), lerp(17, 62, u), v), lerp(lerp(h - 19, h - 24, u), lerp(h - 3, h - 9, u), v)], quad = (u0: number, v0: number, u1: number, v1: number, f: string | CanvasGradient) => { const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]; c.fillStyle = f; c.beginPath(); q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); };
  path(c, `M${sx + 2} ${sy - 5}C${sx + 12} ${sy + 8} 34 ${h - 40} 52 ${h - 23}`, undefined, sh('#6B4022', 0.15), 2.2); path(c, `M17 ${h - 3}L62 ${h - 9}V${h - 3}L17 ${h + 3.5}Z`, sh('#8A5A30', 0.25)); quad(0, 0, 1, 1, lin(c, 11, 0, 62, 0, '#8A5A30', '#C08A50'));
  const slips = ['#F2B8CB', '#F4D58A', '#A9D4E8', '#BFDCC0', '#D9C4EA', '#F4D58A', '#A9D4E8', '#F2B8CB', '#BFDCC0', '#F2B8CB'];
  slips.forEach((f, i) => { const u = 0.05 + (i % 5) * 0.185, v = i < 5 ? 0.1 : 0.54; quad(u, v, u + 0.165, v + 0.36, '#FFFDF8'); quad(u, v, u + 0.06, v + 0.36, f); });
  const [cx, cy] = at(0.88, 0.32); coupon(c, cx, cy - 5, 0.9); 
}
export const PEOPLE: Look[] = [
  { skin: '#E0AE86', hair: '#241B26', style: 'long', top: '#F3EFE8', legs: '#4C5A7D', shoes: '#C9BBA8', bag: 'tote', size: 1.02 },
  { skin: '#C48E63', hair: '#1B1822', style: 'short', top: '#8FA9BF', legs: '#3A3D4E', shoes: '#2B2A33', size: 1.1 },
  { skin: '#D6A075', hair: '#2A2028', style: 'bob', top: '#B65A48', legs: '#2F2C3C', shoes: '#E7E0D6', size: 1 },
  { skin: '#CB946A', hair: '#A9A5AE', style: 'grey', top: '#D8C7A3', legs: '#5A5348', shoes: '#4A3A30', size: 1.05 },
  { skin: '#E3B48E', hair: '#1D1922', style: 'pony', top: '#FFFFFF', legs: '#23263A', skirt: true, shoes: '#22212B', bag: 'back', size: 0.99 },
  { skin: '#B9835A', hair: '#1A1720', style: 'short', top: '#3C4254', vest: '#E8641F', legs: '#2C3040', shoes: '#25242C', size: 1.1 },
  { skin: '#DDA880', hair: '#2B2029', style: 'bun', top: '#5D7F74', legs: '#2C2A38', skirt: true, shoes: '#3B3038', bag: 'tote', size: 1.02 },
  { skin: '#D29B70', hair: '#201A24', style: 'short', top: '#FFFFFF', legs: '#262A3E', shoes: '#25242C', bag: 'back', size: 1.09 },
];
