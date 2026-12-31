import { alpha, box, clamp, ease, glow, lerp, lin, mix, seeded, type Ctx } from './draw';
import { coupon, PEOPLE, person, WALKER, type Look, type Pose } from './people';
import { boat, BASE, GROUND, LONG, MOODS, train, viaduct, type Mood } from './places';
import { paint, SHAPE, type Layer } from './tiles';

/**
 * A walk through Bangkok, drawn on one canvas. Above the pavement is real life; below it, each card becomes a square that fills in when the card is scanned.
 * It is an illustration: nothing here is live data, and the real app never follows a walker between Start and Finish.
 */
export interface Words { given: string; scanned: string; used: string }
interface Meet { at: number; look: Look; scans: boolean; uses: boolean; place: number; n: number }
interface Drop { x: number; y: number; t: number; place: number; n: number; fill: boolean }
const N = 5, TOTAL = LONG * N, REACH = 103, PER = 4, SPEED = 128, wrap = (v: number, m: number) => ((v % m) + m) % m;
const MEETS: Meet[] = Array.from({ length: N * PER }, (_, i) => { const place = (i / PER) | 0, n = i % PER, order = [0, 5, 2, 3, 6, 1, 0, 3, 2, 6, 3, 1, 1, 6, 5, 0, 2, 7, 0, 3]; return { at: place * LONG + 330 + n * 385, look: PEOPLE[order[i]], scans: i % 7 !== 3, uses: i % 4 === 1, place, n }; });

// Cards go to adults, the school gate included. Passers-by get other shirts so the crowd does not repeat.
const TOPS = ['#6F8FA8', '#D9CBB2', '#A9604F', '#FFFFFF', '#54736B', '#C7A86B', '#7C7796'];

export class Street {
  pos = 90; place = 0; private v = 0; private phase = 0; private hold = -1; private next = 0; private t = 0; private met = new Map<number, number>(); private marks: number[][] = Array.from({ length: N }, () => Array(PER).fill(0)); private drops: Drop[] = [];
  private w = 0; private h = 0; private k = 1; private sceneH = 0; private tiles = new Map<string, HTMLCanvasElement | ImageBitmap>(); private painter?: Worker; private c: Ctx; private grain?: CanvasPattern; private strangers: { at: number; v: number; look: Look; far: number; ph: number }[];
  onPlace?: (i: number) => void;
  constructor(private el: HTMLCanvasElement, private words: Words | null, private o: { data?: boolean; zoom?: number; focus?: number; columns?: () => { x: number; w: number }[] } = {}) {
    this.c = el.getContext('2d')!; const r = seeded(99); this.strangers = Array.from({ length: 16 }, (_, i) => ({ at: (i / 16) * TOTAL + r() * 200, v: (r() > 0.5 ? 1 : -1) * (34 + r() * 34), look: { ...PEOPLE[(i * 3 + 1) % 8], top: TOPS[i % TOPS.length] }, far: r(), ph: r() * 6 })); this.size();
  }
  size() {
    const r = this.el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, r.width < 700 ? 1.75 : 2); if (!r.width || (Math.abs(r.width - this.w) < 1 && Math.abs(r.height - this.h) < 1)) return;
    this.w = r.width; this.h = r.height; this.el.width = Math.round(r.width * dpr); this.el.height = Math.round(r.height * dpr); this.sceneH = r.height - (this.o.data ? 74 : 0); this.k = (this.sceneH / 545) * (this.o.zoom ?? 1); this.c.setTransform(dpr, 0, 0, dpr, 0, 0); this.tiles.clear();
    const g = document.createElement('canvas'); g.width = g.height = 128; const x = g.getContext('2d')!, d = x.createImageData(128, 128), n = seeded(7); for (let i = 0; i < d.data.length; i += 4) { const v = n() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 13; } x.putImageData(d, 0, 0); this.grain = this.c.createPattern(g, 'repeat')!;
  }
  /** Jump to a neighbourhood, a few steps before someone waiting there. */
  go(i: number) { this.pos = i * LONG + 170; this.hold = -1; this.v = SPEED; this.next = i * PER; for (let k = 0; k < PER; k++) { this.met.delete(i * PER + k); this.marks[i][k] = 0; } this.drops = []; this.setPlace(); }
  /** A finished frame for people who prefer no movement, and for still pictures. */
  still(i: number, n = 1, at = 1.02) { this.go(i); this.next = i * PER + n; this.pos = MEETS[this.next].at - REACH; this.v = 0; this.hold = at; this.phase = 1.2; for (let k = 0; k < n; k++) this.marks[i][k] = 2; this.draw(); }
  private setPlace() { const i = clamp(Math.floor((this.pos + 120) / LONG) % N, 0, N - 1); if (i !== this.place) this.place = i; this.onPlace?.(i); }
  step(dt: number) {
    this.t += dt; const m = MEETS[this.next], left = wrap(m.at - REACH - this.pos, TOTAL);
    if (this.hold >= 0) { const was = this.hold; this.hold += dt; this.v = this.hold > 1.75 ? lerp(this.v, SPEED, 1 - Math.exp(-dt * 3)) : 0; if (was < 1.05 && this.hold >= 1.05) { this.met.set(this.next, 0); this.drop(m, false); } if (this.hold > 1.9) { this.hold = -1; this.next = (this.next + 1) % MEETS.length; if (this.next === 0) { this.marks.forEach((x) => x.fill(0)); this.met.clear(); } } }
    else if (left < 1.5) { this.v = 0; this.hold = 0; } else this.v = lerp(this.v, left < 95 ? Math.max(26, SPEED * Math.sqrt(left / 95)) : SPEED, 1 - Math.exp(-dt * 7));
    this.pos = wrap(this.pos + Math.min(this.v * dt, this.hold < 0 ? Math.max(left, 0.5) : 99), TOTAL); this.phase += (this.v * dt * Math.PI * 2) / 158;
    for (const [i, s] of this.met) { const n = s + dt; this.met.set(i, n); if (MEETS[i].scans && s < 1.7 && n >= 1.7) this.drop(MEETS[i], true); }
    this.drops = this.drops.filter((d) => { d.t += dt / 0.85; if (d.t < 1) return true; this.marks[d.place][d.n] = Math.max(this.marks[d.place][d.n], d.fill ? 2 : 1); return false; });
    this.strangers.forEach((s) => { s.at = wrap(s.at + s.v * dt, TOTAL); s.ph += (Math.abs(s.v) * dt * 6.28) / 120; }); this.setPlace();
  }
  private cam() { return this.pos - this.view() * (this.w < 700 ? 0.27 : 0.36) * (this.o.focus ?? 1); }
  private view() { return this.w / this.k; }
  private at(x: number) { return (wrap(x - this.cam() + TOTAL / 2, TOTAL) - TOTAL / 2) * this.k; }
  private y(v: number) { return this.sceneH - (545 - v) * this.k; }
  private drop(m: Meet, fill: boolean) { if (this.o.data) this.drops.push({ x: this.at(m.at) + (fill ? -28 : -44) * this.k, y: this.y(fill ? GROUND - 118 : GROUND - 122), t: 0, place: m.place, n: m.n, fill }); }
  private quality() { return this.k * Math.min(devicePixelRatio || 1, this.w < 700 ? 1.5 : 1.75); }
  private tile(layer: Layer, i: number) { const key = layer + i; let e = this.tiles.get(key); if (!e) this.tiles.set(key, (e = paint(document.createElement('canvas'), layer, i, this.quality()))); return e; }
  /** Has the scenery that is not on screen yet painted in the background, one piece at a time, nearest first. */
  ahead() {
    if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return;
    const ask = () => { for (let d = 0; d < N; d++) for (const layer of ['near', 'mid', 'far'] as const) { const i = (this.place + d) % N; if (!this.tiles.has(layer + i)) return this.painter!.postMessage({ layer, i, q: this.quality() }); } this.painter!.terminate(); this.painter = undefined; };
    if (this.painter) return; this.painter = new Worker(new URL('./painter.ts', import.meta.url), { type: 'module' });
    this.painter.onmessage = ({ data }) => { if (data.q === this.quality() && !this.tiles.has(data.layer + data.i)) this.tiles.set(data.layer + data.i, data.picture); else data.picture.close(); ask(); };
    this.painter.onerror = () => { this.painter?.terminate(); this.painter = undefined; }; ask();
  }
  private mood(): Mood { const u = this.pos / LONG, i = Math.floor(u) % N, t = ease((u - Math.floor(u) - 0.84) / 0.16), a = MOODS[i], b = MOODS[(i + 1) % N], o = { ...a }; if (t > 0) for (const k of ['low', 'mid', 'haze', 'glow', 'tint', 'rim', 'shade'] as const) o[k] = mix(a[k], b[k], t); o.wash = lerp(a.wash, b.wash, t); o.lamps = lerp(a.lamps, b.lamps, t); return o; }

  draw() {
    const c = this.c, k = this.k, m = this.mood(), cam = this.cam(), view = this.view(), W = this.w, H = this.sceneH, Y = (v: number) => this.y(v); c.clearRect(0, 0, W, this.h);
    // Sky fades up into the white page.
    c.fillStyle = lin(c, 0, 0, 0, Y(BASE), alpha(m.mid, 0), alpha(m.mid, 0.75), m.low); c.fillRect(0, 0, W, H); glow(c, W * 0.72, Y(290), Math.min(W * 0.5, 430 * k), m.glow, 0.5);
    const blit = (layer: Layer, i: number, x: number, a = 1) => { const { w } = SHAPE[layer]; if (x > W || x + w * k < 0) return; const e = this.tile(layer, i); c.globalAlpha = a; c.drawImage(e, Math.round(x * 2) / 2, Y(-60), w * k + 0.8, 600 * k); c.globalAlpha = 1; };
    const near: number[] = []; for (let i = 0; i < N; i++) { const x = this.at(i * LONG + LONG / 2) - (LONG / 2) * k; if (x < W && x + LONG * k > 0) near.push(i); }
    // Skyline: crossfades with the time of day, drifting slowly.
    { const u = this.pos / LONG, i = Math.floor(u) % N, t = ease((u - Math.floor(u) - 0.8) / 0.2); for (const [j, a] of [[i, 1 - t], [(i + 1) % N, t]] as const) if (a > 0.01) for (let q = -1; q < 3; q++) blit('far', j, (q * 1500 - wrap(cam * 0.12, 1500)) * k, a); }
    // Landmarks, centred when she is in the middle of the neighbourhood.
    for (let i = 0; i < N; i++) { const mid = i * LONG + LONG / 2, d = wrap(mid - (cam + view / 2) + TOTAL / 2, TOTAL) - TOTAL / 2, a = ease((1180 - Math.abs(d)) / 420); if (a > 0) blit('mid', i, W / 2 + (d * 0.5 - 860) * k, a); }
    if (near.includes(1)) this.river(m);
    if (near.includes(3)) { const x0 = this.at(3.5 * LONG) - (LONG / 2) * k, a = ease((W - x0) / (260 * k)) * ease((x0 + LONG * k) / (260 * k)); c.save(); c.translate(x0, Y(0)); c.scale(k, k); c.globalAlpha = a; c.beginPath(); c.rect(0, 0, LONG, 600); c.clip(); train(c, wrap(this.t * 235, 3600) - 950, m); viaduct(c, 0, LONG, m); c.restore(); }
    for (const i of near) blit('near', i, this.at(i * LONG + LONG / 2) - (LONG / 2) * k);
    if (near.includes(2)) this.flag(this.at(2 * LONG + 560), Y(480));
    this.pavement(m);
    // People further back first, then the ones she meets, then her.
    const put = (x: number, g: number, f: 1 | -1, l: Look, p: Pose, s = 1, a = 1) => { const px = this.at(x); if (px < -90 * k || px > W + 90 * k) return; c.save(); c.translate(px, Y(g)); c.scale(k * s, k * s); person(c, 0, 0, f, l, p, m, a); c.restore(); };
    [...this.strangers].sort((a, b) => a.far - b.far).forEach((s) => put(s.at, 482 + s.far * 8, s.v > 0 ? 1 : -1, s.look, { phase: s.ph, amp: 0.82, near: [-20 * Math.cos(s.ph), 18], far: [20 * Math.cos(s.ph), 18] }, 0.84 + s.far * 0.06));
    MEETS.forEach((q, i) => {
      const s = this.met.get(i), giving = i === this.next && this.hold >= 0, reach = giving ? ease((this.hold - 0.5) / 0.5) * (1 - ease((this.hold - 1.1) / 0.5)) : 0; let p: Pose;
      if (s === undefined) p = { phase: 1.2, amp: 0.13, near: [6, 10], far: [lerp(8, 66, reach), lerp(14, 12, reach)], nod: reach * 5 };
      else { const up = ease(s / 0.75), off = s > 4.4 ? ease((s - 4.4) / 0.6) : 0, ph = Math.max(0, s - 4.4) * 4.6; p = { phase: 1.2 + ph, amp: lerp(0.13, 0.85, off), near: [lerp(lerp(6, 26, up), -18 * Math.cos(ph), off), lerp(lerp(10, 92, up), 20, off)], far: [lerp(lerp(66, 24, up), 20 * Math.cos(ph), off), lerp(lerp(12, 84, up), 24, off)], phone: up * (1 - off), card: 'far', nod: 12 * up * (1 - off) }; if (s > 60) return; const aside = ease(s / 1.1); put(q.at + 16 * aside - Math.max(0, s - 4.5) * 88, GROUND + 2 - 9 * aside, -1, q.look, p, 1 - 0.04 * aside); return; }
      put(q.at, GROUND + 2, -1, q.look, p); });
    const g = this.hold < 0 ? 0 : ease(this.hold / 0.55) * (1 - ease((this.hold - 1.15) / 0.5)), amp = clamp(this.v / SPEED), sw = Math.cos(this.phase);
    put(this.pos, GROUND + 4, 1, WALKER, { phase: this.hold < 0 ? this.phase : lerp(this.phase, 1.2, 1), amp: Math.max(amp, 0.1), near: [lerp(16 - 15 * sw * amp, 69, g), lerp(56, 13, g)], far: [30, 62], card: this.hold > 0.12 && this.hold < 1.05 ? 'near' : undefined, nod: g * 5, lean: g * 3 });
    // One wash of light over everything ties the drawing together.
    c.save(); c.beginPath(); c.rect(0, 0, W, Y(545)); c.clip(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = lin(c, 0, Y(120), W, Y(540), alpha(m.tint, m.wash), alpha(m.tint, m.wash * 2), alpha(m.shade, m.wash)); c.fillRect(0, 0, W, Y(545)); if (this.grain) { c.globalCompositeOperation = 'overlay'; c.fillStyle = this.grain; c.fillRect(0, 0, W, Y(545)); } c.restore();
    { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = lin(c, 0, 0, 0, Math.max(Y(230), 60), 'rgba(0,0,0,1)', 'rgba(0,0,0,.62)', 'rgba(0,0,0,.2)', 'rgba(0,0,0,0)'); if (!this.o.zoom) c.fillRect(0, 0, W, Math.max(Y(230), 60)); if (this.o.data) { c.fillStyle = lin(c, 0, Y(518), 0, Y(545), 'rgba(0,0,0,0)', 'rgba(0,0,0,1)'); c.fillRect(0, Y(518), W, this.h); } c.restore(); }
    this.scans(); if (this.o.data) this.below();
  }
  private river(m: Mood) {
    const c = this.c, k = this.k, x0 = this.at(1.5 * LONG) - (LONG / 2 - 150) * k, w = (LONG - 240) * k, top = this.y(400), h = this.y(486) - top; c.save(); c.beginPath(); c.rect(x0, top - 70 * k, w, h + 70 * k); c.clip();
    c.fillStyle = lin(c, 0, top, 0, top + h, mix('#9CC3CC', m.low, 0.4), '#5E97A6', '#3F7787'); c.fillRect(x0, top, w, h);
    for (let i = 0; i < 46; i++) { const v = (i * 0.618) % 1, y = top + 3 + v * v * h, len = (14 + v * 60) * k, x = x0 + wrap(i * 173 * k + this.t * (7 + v * 12) * (i % 2 ? 1 : -1) * k, w); c.fillStyle = alpha(i % 3 ? '#FFFFFF' : '#24586A', (0.1 + 0.22 * Math.abs(Math.sin(this.t * 1.1 + i))) * (0.5 + v * 0.5)); c.beginPath(); c.ellipse(x, y, len, (0.7 + v * 1.5) * k, 0, 0, 7); c.fill(); }
    glow(c, this.w * 0.7, top + h * 0.4, 190 * k, '#FFF7DC', 0.42); c.save(); c.translate(x0, this.y(0)); c.scale(k, k); boat(c, wrap(-this.t * 27 + 900, 1900) - 200, 417, 0.62, m, false); boat(c, wrap(this.t * 62, 2100) - 250, 442, 0.92, m, true); c.restore(); c.restore();
  }
  private flag(x: number, y: number) { const c = this.c, k = this.k; if (x < -90 * k || x > this.w + 20) return; box(c, x - 1.6 * k, y - 330 * k, 3.2 * k, 300 * k, '#F2F2EF'); const cols = ['#C8323C', '#FFFFFF', '#2B3A78', '#2B3A78', '#FFFFFF', '#C8323C']; cols.forEach((f, r) => { c.fillStyle = f; c.beginPath(); for (let s = 0; s <= 12; s++) { const u = s / 12; c.lineTo(x + (2 + u * 58) * k, y + (-326 + r * 6.3 + Math.sin(this.t * 3.4 - u * 5) * 3.6 * u) * k); } for (let s = 12; s >= 0; s--) { const u = s / 12; c.lineTo(x + (2 + u * 58) * k, y + (-319.4 + r * 6.3 + Math.sin(this.t * 3.4 - u * 5) * 3.6 * u) * k); } c.fill(); }); }
  private pavement(m: Mood) {
    const c = this.c, k = this.k, y = (v: number) => this.y(v), f = mix('#CFC6BF', m.low, 0.25); c.fillStyle = lin(c, 0, y(480), 0, y(545), mix(f, m.shade, 0.24), f, mix(f, '#FFFFFF', 0.35)); c.fillRect(0, y(480), this.w, y(545) - y(480) + 1);
    c.strokeStyle = alpha(m.shade, 0.12); c.lineWidth = 1; for (const v of [486, 495, 508, 526]) { c.beginPath(); c.moveTo(0, y(v)); c.lineTo(this.w, y(v)); c.stroke(); } const cam = this.cam(), mid = this.w / 2; for (let i = Math.floor(cam / 46) - 8; i < (cam + this.view()) / 46 + 8; i++) { const x = (i * 46 - cam) * k; c.beginPath(); c.moveTo(mid + (x - mid) * 0.97, y(480)); c.lineTo(mid + (x - mid) * 1.1, y(545)); c.stroke(); }
    if (m.lamps > 0.3) glow(c, this.w * 0.55, y(500), 330 * k, m.glow, 0.2 * m.lamps);
  }
  /** Brackets close round the card as the phone reads it. */
  private scans() {
    const c = this.c, k = this.k; for (const [i, s] of this.met) { const q = MEETS[i]; if (s > 4.6) continue; const x = this.at(q.at) - 22 * k, y = this.y(GROUND - 138), on = q.scans && s > 0.9, a = on ? ease((s - 0.9) / 0.3) * (1 - ease((s - 3.9) / 0.5)) : 0;
      if (a > 0) { const r = lerp(40, 23, ease((s - 0.9) / 0.6)) * Math.max(k, 0.7); c.globalAlpha = a; c.strokeStyle = '#F04E23'; c.lineWidth = 2; c.lineCap = 'round'; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(x + u * r, y + v * (r - 9)); c.lineTo(x + u * r, y + v * r); c.lineTo(x + u * (r - 9), y + v * r); c.stroke(); } if (s < 1.75) { const l = y - r + 2 * r * wrap((s - 0.9) * 1.25, 1); c.fillStyle = lin(c, x - r, 0, x + r, 0, alpha('#F04E23', 0), '#F04E23', alpha('#F04E23', 0)); c.fillRect(x - r, l, r * 2, 2); } c.globalAlpha = 1; }
      if (!this.words) continue; const word = !q.scans || s < 1.6 ? this.words.given : q.uses && s > 3 ? this.words.used : this.words.scanned, b = ease((s - 0.12) / 0.25) * (1 - ease((s - 4.1) / 0.4)); if (b > 0) this.label(x + 6 * k, this.y(GROUND - 232) - (1 - b) * 6, word, b, word !== this.words.given); }
  }
  private label(x: number, y: number, s: string, a: number, done: boolean) { const c = this.c; c.save(); c.globalAlpha = a; c.font = "500 14px 'Bricolage Grotesque Variable', 'Noto Sans Thai Variable', sans-serif"; const w = c.measureText(s).width + 38; x = clamp(x, w / 2 + 8, this.w - w / 2 - 8); c.shadowColor = 'rgba(31,27,58,.22)'; c.shadowBlur = 16; c.shadowOffsetY = 4; box(c, x - w / 2, y - 16, w, 32, '#FFFFFF', 8); c.shadowColor = 'transparent'; if (done) box(c, x - w / 2 + 11, y - 5, 10, 10, '#F04E23', 2); else { c.strokeStyle = '#F04E23'; c.lineWidth = 1.6; c.strokeRect(x - w / 2 + 11.8, y - 4.2, 8.4, 8.4); } c.fillStyle = '#1F1B3A'; c.textBaseline = 'middle'; c.fillText(s, x - w / 2 + 28, y + 1); c.restore(); }
  /** Under the street: one square per card, filled when it is scanned. */
  private below() {
    const c = this.c, cols = this.o.columns?.() ?? [], y = this.h - 20, slot = (p: number, n: number): [number, number] => { const q = cols[p]; return q ? [q.x + 1 + n * Math.min(17, (q.w - 8) / PER - 0.5), y] : [0, y]; };
    cols.forEach((_, p) => { for (let n = 0; n < PER; n++) { const [x, yy] = slot(p, n), v = this.marks[p][n]; const q = Math.min(12, (cols[p].w - 8) / PER - 3.5); if (v === 2) box(c, x, yy, q, q, '#F04E23', 2); else { c.strokeStyle = v ? '#F04E23' : '#CFCAD8'; c.lineWidth = v ? 1.8 : 1.2; c.strokeRect(x + 1, yy + 1, q - 2, q - 2); } } });
    for (const d of this.drops) { const [tx, ty] = slot(d.place, d.n), t = ease(d.t), sx = d.x + 6, ex = tx + 6, turn = this.y(545) + 8, down = clamp(t / 0.55), side = clamp((t - 0.55) / 0.45), px = lerp(sx, ex, ease(side)), py = side > 0 ? lerp(turn, ty + 6, side * side) : lerp(d.y, turn, down); c.strokeStyle = alpha('#F04E23', 0.55 * (1 - Math.max(0, d.t - 0.8) * 5)); c.lineWidth = 1.4; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(sx, d.y); c.lineTo(sx, Math.min(py, turn)); if (side > 0) c.lineTo(px, turn); c.stroke(); c.setLineDash([]); if (d.fill) box(c, px - 6, py - 6, 12, 12, '#F04E23', 2); else coupon(c, px, py, lerp(k1(this.k), 0.8, t)); }
  }
}
const k1 = (k: number) => Math.max(1, k * 1.06);
