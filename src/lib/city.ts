import { readFileSync } from 'node:fs';
/** Turns the real boundaries into small SVG paths at build time, so the home page needs no map library. */
export function cityPaths() {
  const f = JSON.parse(readFileSync('public/data/areas.json', 'utf8')).features as any[];
  const all = f.flatMap((x) => (x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates).flat(2)) as [number, number][];
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.cos((13.75 * Math.PI) / 180), W = 1000, s = W / ((x1 - x0) * k), H = Math.round((y1 - y0) * s);
  const at = ([x, y]: [number, number]) => [Math.round((x - x0) * k * s), Math.round((y1 - y) * s)];
  const ring = (r: [number, number][]) => { let last = ''; const out: string[] = []; for (const p of r) { const t = at(p).join(' '); if (t !== last) out.push(t); last = t; } return out.length > 3 ? 'M' + out.join('L') + 'z' : ''; };
  // The home page shows the inner city, where areas are large enough to tap.
  const [cx0, cy0] = at([100.462, 13.835]), [cx1, cy1] = at([100.622, 13.69]);
  return { W, H, centre: `${cx0} ${cy0} ${cx1 - cx0} ${cy1 - cy0}`, areas: f.map((x) => ({ ...x.properties, d: (x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates).map((poly: any) => poly.map(ring).join('')).join('') })) };
}
export const langPaths = () => [{ params: { lang: 'th' } }, { params: { lang: 'en' } }];
