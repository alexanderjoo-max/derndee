import { useEffect, useRef, useState } from 'preact/hooks';
import type { Map as MlMap, GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { AreaShape } from '../data/store';
import type { Lang } from '../domain/types';
import type { PublicCount } from '../domain/supply';
import { MAP_STYLE } from '../config/brand';

export interface Props {
  shapes: AreaShape[]; lang: Lang; selected: string[]; label: string; limited: string;
  /** Left out on walker screens, where numbers are not needed. */
  counts?: Record<string, PublicCount>;
  dim?: Set<string>; shop?: [number, number] | null; km?: number; focus?: string[] | null; pad?: number;
  onTap: (id: string) => void; onPoint?: (p: [number, number]) => void; onFail: () => void;
}
const STEPS = [6, 12, 24];
export const SHADES = ['#FFE1CC', '#FFC29B', '#FB9466', '#F0683B'];

export default function AreaMap(p: Props) {
  const box = useRef<HTMLDivElement>(null), map = useRef<MlMap | null>(null), live = useRef(p), last = useRef(new Map<string, string>());
  const [up, setUp] = useState(false);
  live.current = p;

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const ml = await import('maplibre-gl');
        ml.setWorkerUrl(workerUrl);
        if (off || !box.current) return;
        const m = new ml.Map({ container: box.current, style: MAP_STYLE, center: [100.545, 13.755], zoom: 11, minZoom: 8.5, maxZoom: 16, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: false });
        map.current = m;
        if (live.current.pad) m.setPadding({ top: 0, left: 0, right: 0, bottom: live.current.pad });
        m.touchZoomRotate.disableRotation();
        m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
        const slow = setTimeout(() => { if (!m.isStyleLoaded() && !m.getSource('areas')) live.current.onFail(); }, 15000);
        m.on('load', () => {
          clearTimeout(slow);
          // Quieter, warmer base map with labels in the page's language.
          for (const l of m.getStyle().layers) {
            if (l.type === 'background') m.setPaintProperty(l.id, 'background-color', '#FFF9F0');
            if (l.type === 'symbol' && l.layout?.['text-field'] && !/shield/.test(l.id)) m.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', p.lang === 'th' ? 'name:th' : 'name:en'], ['get', 'name']]);
          }
          const c = document.createElement('canvas'); c.width = c.height = 12;
          const g = c.getContext('2d')!; g.strokeStyle = 'rgba(31,27,58,.28)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 12); g.lineTo(12, 0); g.moveTo(-3, 3); g.lineTo(3, -3); g.moveTo(9, 15); g.lineTo(15, 9); g.stroke();
          m.addImage('hatch', g.getImageData(0, 0, 12, 12));
          m.addSource('areas', { type: 'geojson', data: { type: 'FeatureCollection', features: p.shapes as any }, promoteId: 'id' });
          m.addSource('points', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addSource('near', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          const under = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
          const s = (k: string) => ['boolean', ['feature-state', k], false] as any;
          m.addLayer({ id: 'fill', type: 'fill', source: 'areas', paint: {
            'fill-color': ['case', s('on'), '#1F1B3A', ['step', ['number', ['feature-state', 'n'], 0], '#FFFFFF', 1, SHADES[0], STEPS[0], SHADES[1], STEPS[1], SHADES[2], STEPS[2], SHADES[3]]],
            'fill-opacity': ['case', s('dim'), 0.12, s('on'), 0.72, 0.74] } }, under);
          m.addLayer({ id: 'hatch', type: 'fill', source: 'areas', filter: ['in', ['get', 'id'], ['literal', []]], paint: { 'fill-pattern': 'hatch' } }, under);
          m.addLayer({ id: 'line', type: 'line', source: 'areas', paint: { 'line-color': '#1F1B3A', 'line-opacity': ['case', s('on'), 1, 0.35], 'line-width': ['case', s('on'), 3, 1] } }, under);
          m.addLayer({ id: 'near', type: 'line', source: 'near', paint: { 'line-color': '#B5330F', 'line-width': 3, 'line-dasharray': [1.5, 1.5] } });
          m.addLayer({ id: 'names', type: 'symbol', source: 'points', minzoom: 10.6, layout: { 'text-field': ['format', ['get', 'name'], {}, '\n', {}, ['get', 'count'], { 'font-scale': 1.15 }], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 10.6, 11, 14, 15], 'text-max-width': 7, 'text-padding': 3 }, paint: { 'text-color': ['case', ['get', 'on'], '#FFFFFF', '#1F1B3A'], 'text-halo-color': ['case', ['get', 'on'], '#1F1B3A', '#FFF6E9'], 'text-halo-width': 1.6 } });
          m.on('click', (e) => {
            const now = live.current;
            if (now.onPoint) return now.onPoint([e.lngLat.lng, e.lngLat.lat]);
            const f = m.queryRenderedFeatures(e.point, { layers: ['fill'] })[0]; if (f) now.onTap(f.properties.id);
          });
          m.on('mousemove', 'fill', () => (m.getCanvas().style.cursor = 'pointer')); m.on('mouseleave', 'fill', () => (m.getCanvas().style.cursor = ''));
          setUp(true);
        });
        m.on('error', () => { if (!m.getStyle()?.layers?.length) { clearTimeout(slow); live.current.onFail(); } });
      } catch (e) { console.error(e); live.current.onFail(); }
    })();
    return () => { off = true; map.current?.remove(); };
  }, []);

  useEffect(() => {
    const m = map.current; if (!up || !m) return;
    const low: string[] = [];
    const points = p.shapes.map(({ properties: a }) => {
      const c = p.counts?.[a.id], on = p.selected.includes(a.id), dim = !!p.dim?.has(a.id);
      if (c?.kind === 'limited' && !dim) low.push(a.id);
      const next = { n: c?.kind === 'count' ? c.n : p.counts ? 0 : 1, on, dim }, key = JSON.stringify(next);
      if (last.current.get(a.id) !== key) { last.current.set(a.id, key); m.setFeatureState({ source: 'areas', id: a.id }, next); }
      return { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: a.center }, properties: { on, name: (on ? '✓ ' : '') + a.name[p.lang], count: dim || !c ? '' : c.kind === 'count' ? String(c.n) : p.limited } };
    });
    m.setFilter('hatch', ['in', ['get', 'id'], ['literal', low]]);
    m.getSource<GeoJSONSource>('points')!.setData({ type: 'FeatureCollection', features: points });
  }, [up, p.counts, p.selected, p.dim, p.lang]);

  useEffect(() => {
    const m = map.current; if (!up || !m) return;
    const ring = p.shop && Array.from({ length: 65 }, (_, i) => { const t = (i / 64) * 2 * Math.PI, r = p.km ?? 1; return [p.shop![0] + (r / 111.32 / Math.cos((p.shop![1] * Math.PI) / 180)) * Math.cos(t), p.shop![1] + (r / 111.32) * Math.sin(t)]; });
    m.getSource<GeoJSONSource>('near')!.setData({ type: 'FeatureCollection', features: ring ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring } }] : [] });
  }, [up, p.shop, p.km]);

  useEffect(() => {
    const m = map.current; if (!up || !m || !p.focus?.length) return;
    const pts = p.shapes.filter((s) => p.focus!.includes(s.properties.id)).flatMap((s) => (s.geometry.type === 'Polygon' ? s.geometry.coordinates[0] : s.geometry.coordinates.flatMap((x: any) => x[0]))) as [number, number][];
    if (!pts.length) return;
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    m.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: { top: 70, left: 40, right: 50, bottom: 40 }, maxZoom: 13.5, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700 });
  }, [up, p.focus]);

  return <div class="map-box" ref={box} role="region" aria-label={p.label} data-ready={up} />;
}
