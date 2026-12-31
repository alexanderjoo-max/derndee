// Builds public/data/areas.json (Bangkok subdistricts) and places.json (stations and landmarks).
// Usage: node scripts/build-areas.mjs <admin3.geojson> <osm.json>
// Sources and licences: DATA_SOURCES.md. Boundaries are only simplified, never drawn by hand.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , admin3, osmFile] = process.argv;
const PROVINCE = process.env.PROVINCE ?? 'TH10';
const tmp = join(mkdtempSync(join(tmpdir(), 'areas-')), 'out.json');
// Shared borders stay shared because mapshaper simplifies the whole mesh at once.
execFileSync('npx', ['mapshaper-xl', admin3, '-filter', `adm1_srcid == "${PROVINCE}"`, '-clean', '-simplify', '9%', 'keep-shapes', '-each', 'cx=this.innerX, cy=this.innerY', '-o', tmp, 'format=geojson', 'precision=0.00001'], { stdio: 'inherit' });
const geo = JSON.parse(readFileSync(tmp, 'utf8'));
const osm = JSON.parse(readFileSync(osmFile, 'utf8')).elements.map((e) => ({ t: e.tags, p: [e.lon ?? e.center?.lon, e.lat ?? e.center?.lat] })).filter((e) => e.p[0]);

const inRing = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const inside = (g, p) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some((s) => inRing(p, s[0]) && !s.slice(1).some((h) => inRing(p, h)));

// A place type is set when OpenStreetMap lists at least this many matching places inside the area.
const RULES = {
  market: [1, (t) => t.amenity === 'marketplace'],
  office: [8, (t) => t.office || t.building === 'office'],
  transit: [1, (t) => t.railway === 'station' || t.amenity === 'bus_station'],
  restaurants: [25, (t) => ['restaurant', 'cafe', 'fast_food', 'food_court'].includes(t.amenity)],
  residential: [15, (t) => t.landuse === 'residential'],
  university: [1, (t) => t.amenity === 'university'],
  tourist: [8, (t) => ['attraction', 'museum', 'hotel', 'hostel', 'guest_house'].includes(t.tourism)],
};
const title = (s) => (s ?? '').trim();
const features = geo.features.map((f) => {
  const p = f.properties, hits = osm.filter((e) => inside(f.geometry, e.p));
  return {
    type: 'Feature', geometry: f.geometry,
    properties: {
      id: p.adm3_srcid, name: { th: title(p.adm3_name1), en: title(p.adm3_name) }, districtId: p.adm2_srcid,
      // The source notes a wrong Thai name for this one district and gives the correct spelling.
      district: { th: p.adm2_srcid === 'TH1008' ? 'ป้อมปราบศัตรูพ่าย' : title(p.adm2_name1), en: title(p.adm2_name) },
      center: [+p.cx.toFixed(5), +p.cy.toFixed(5)],
      places: Object.entries(RULES).filter(([, [min, test]]) => hits.filter((h) => test(h.t)).length >= min).map(([k]) => k),
    },
  };
}).sort((a, b) => a.properties.id.localeCompare(b.properties.id));
writeFileSync('public/data/areas.json', JSON.stringify({ type: 'FeatureCollection', features }));

const kind = (t) => (t.railway === 'station' ? 'station' : t.shop === 'mall' ? 'mall' : t.amenity === 'marketplace' ? 'market' : t.amenity === 'university' ? 'university' : t.leisure === 'park' ? 'park' : t.tourism === 'attraction' || t.tourism === 'museum' ? 'sight' : null);
const seen = new Map();
for (const { t, p } of osm) {
  const k = kind(t), th = title(t['name:th'] ?? t.name), en = title(t['name:en'] ?? (/[a-z]/i.test(t.name ?? '') ? t.name : ''));
  if (!k || !th || !en) continue; // both languages or not at all
  const key = `${k}|${en.toLowerCase()}`, ref = k === 'station' ? title(t.ref).replace(/;/g, ' ') : '';
  const old = seen.get(key);
  if (old) { if (ref && !old.ref.includes(ref)) old.ref = `${old.ref} ${ref}`.trim(); continue; }
  seen.set(key, { k, th, en, ref, p: p.map((n) => +n.toFixed(5)) });
}
const places = [...seen.values()].sort((a, b) => (a.k === 'station' ? 0 : 1) - (b.k === 'station' ? 0 : 1) || a.en.localeCompare(b.en));
writeFileSync('public/data/places.json', JSON.stringify(places));
const count = (k) => features.filter((f) => f.properties.places.includes(k)).length;
console.log(`${features.length} areas, ${new Set(features.map((f) => f.properties.districtId)).size} districts, ${places.length} places`, Object.fromEntries(Object.keys(RULES).map((k) => [k, count(k)])));
const bad = features.filter((f) => !f.properties.name.th || !f.properties.name.en || !f.geometry);
if (bad.length) { console.error('Incomplete areas', bad.map((f) => f.properties)); process.exit(1); }
