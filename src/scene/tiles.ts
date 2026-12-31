import { LONG, MID, MOODS, NEAR, skyline, wires } from './places';
import type { Ctx } from './draw';
/** Scenery is painted once into pictures: skyline, landmarks and street front for each neighbourhood. */
export type Layer = 'far' | 'mid' | 'near';
export const SHAPE: Record<Layer, { w: number; x0: number; paint: (c: Ctx, i: number) => void }> = {
  far: { w: 1500, x0: 0, paint: (c, i) => skyline(c, 1500, MOODS[i], 11) },
  mid: { w: 1720, x0: -860, paint: (c, i) => MID[i](c, MOODS[i]) },
  near: { w: LONG, x0: 0, paint: (c, i) => { NEAR[i](c, MOODS[i]); if (i === 0 || i === 4) wires(c, MOODS[i], [170, 510, 850, 1190, 1530]); } },
};
export function paint<T extends HTMLCanvasElement | OffscreenCanvas>(e: T, layer: Layer, i: number, q: number): T { const s = SHAPE[layer]; e.width = Math.ceil(s.w * q); e.height = Math.ceil(600 * q); const c = e.getContext('2d') as Ctx; c.scale(q, q); c.translate(-s.x0, 60); s.paint(c, i); return e; }
