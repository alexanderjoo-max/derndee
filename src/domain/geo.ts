export type Ring = [number, number][];
export interface Geometry { type: 'Polygon' | 'MultiPolygon'; coordinates: any }
const KM = 111.32;

const polys = (g: Geometry): Ring[][] => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);

function inRing([x, y]: [number, number], r: Ring) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export const contains = (g: Geometry, p: [number, number]) => polys(g).some((rings) => inRing(p, rings[0]) && !rings.slice(1).some((h) => inRing(p, h)));

/** Kilometres from a point to the nearest edge, 0 when inside. Flat-earth maths is accurate enough across one city. */
export function distanceKm(g: Geometry, p: [number, number]): number {
  if (contains(g, p)) return 0;
  const k = Math.cos((p[1] * Math.PI) / 180);
  let best = Infinity;
  for (const rings of polys(g)) for (const r of rings) for (let i = 1; i < r.length; i++) {
    const ax = (r[i - 1][0] - p[0]) * k, ay = r[i - 1][1] - p[1];
    const dx = (r[i][0] - r[i - 1][0]) * k, dy = r[i][1] - r[i - 1][1];
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best * KM;
}
export const pointKm = (a: [number, number], b: [number, number]) =>
  Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * KM;
