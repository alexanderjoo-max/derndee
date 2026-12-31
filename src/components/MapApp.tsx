import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { areaShapes, change, read, useStore, type Place } from '../data/store';
import { requestArea } from '../data/actions';
import { areaMatches, publicSupply, type Filters, type PublicCount } from '../domain/supply';
import { distanceKm } from '../domain/geo';
import { parseBaht } from '../domain/pricing';
import { DAY_END, DAY_START, hhmm, TIME_SLOTS } from '../domain/time';
import { PLACE_TYPES, type Area, type Weekday } from '../domain/types';
import { asset } from '../lib/paths';
import { fill, plainQuery } from '../lib/format';
import { loadDraft, saveDraft, type Draft } from '../lib/draft';
import { MODE } from '../config/brand';
import AreaMap, { SHADES } from './AreaMap';
import Booking from './Booking';
import Handoff from './Handoff';
import Icon from './Icon';
import { Days, Dialog, Err, Gate, whereAmI, type Base } from './ui';

export type MapMessages = 'map' | 'days' | 'daysLong' | 'slots' | 'places' | 'units' | 'categories' | 'handoff';
type P = Base<MapMessages>;
type Hit = { kind: string; th: string; en: string; sub: string; areas: string[]; point?: [number, number]; key: string };

export default function MapApp({ lang, m }: P) {
  const { state, failed, retry } = useStore();
  const [d, setD] = useState<Draft>(loadDraft);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [tip, setTip] = useState<string | null>(null);
  const [focus, setFocus] = useState<string[] | null>(null);
  const [shop, setShop] = useState<[number, number] | null>(null);
  const [km, setKm] = useState(1.5);
  const [near, setNear] = useState(false);
  const [filters, setFilters] = useState(false);
  const [ask, setAsk] = useState(false);
  const [mapBroke, setMapBroke] = useState(false);
  const [sheet, setSheet] = useState<'peek' | 'half' | 'full'>('half');
  const t = m.map;
  const up = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  useEffect(() => saveDraft(d), [d]);

  const shapes = areaShapes();
  useEffect(() => { // Links like ?area=TH100703 from the home page.
    if (!state) return;
    const id = new URLSearchParams(location.search).get('area');
    if (id && shapes.some((s) => s.properties.id === id)) { up({ areas: d.areas.includes(id) ? d.areas : [...d.areas, id], step: 0 }); setTip(id); setFocus([id]); history.replaceState(null, '', location.pathname); }
    else if (d.areas.length) setFocus(d.areas);
  }, [!!state]);

  const f: Filters = { weekdays: d.weekdays, from: d.from, to: d.to, places: d.places, english: d.english, productId: d.productId };
  const { counts, dim, ms } = useMemo(() => {
    if (!state) return { counts: {}, dim: new Set<string>(), ms: 0 };
    const t0 = performance.now(), counts = publicSupply(state.walkers, shapes.map((s) => s.properties), f);
    const dim = new Set(shapes.filter((s) => !areaMatches(s.properties, d.places)).map((s) => s.properties.id));
    return { counts, dim, ms: performance.now() - t0 };
  }, [state, d.weekdays, d.from, d.to, d.places, d.english, d.productId]);

  if (!state) return <Gate failed={failed} retry={retry} m={m} />;
  const toggle = (id: string) => { setTip(id); up({ areas: d.areas.includes(id) ? d.areas.filter((x) => x !== id) : [...d.areas, id] }); };
  const byId = (id: string) => shapes.find((s) => s.properties.id === id)!.properties;
  const show = (c?: PublicCount) => (c?.kind === 'count' ? fill(t.walkers, { n: c.n }) : t.limited);
  const within = shop ? shapes.filter((s) => distanceKm(s.geometry, shop) <= km).map((s) => s.properties.id) : [];
  const on = +!!d.weekdays.length + +(d.from !== DAY_START || d.to !== DAY_END) + +!!d.places.length + +d.english + +!!d.productId;
  const listed = view === 'list' || mapBroke;
  const pickHit = (h: Hit) => { if (near && h.point) setShop(h.point); else up({ areas: [...new Set([...d.areas, ...h.areas])] }); setTip(h.areas[0] ?? null); setFocus(h.areas); };

  const areasStep = <div class="stack">
    <div class="row between"><h1 class="panel-title">{t.title}</h1><button class="btn plain slim view-switch" onClick={() => setView(listed ? 'map' : 'list')} disabled={mapBroke}><Icon name={listed ? 'map' : 'list'} />{listed ? t.asMap : t.asList}</button></div>
    {mapBroke && <p class="note">{t.mapFail}</p>}
    <Search {...{ lang, m }} areas={shapes.map((s) => s.properties)} pick={pickHit} find={(p) => shapes.find((s) => distanceKm(s.geometry, p) === 0)?.properties.id} />
    <div class="row">
      <button class="chip" aria-pressed={near} onClick={() => { setNear(!near); if (near) setShop(null); }}><Icon name="shop" />{t.nearShop}</button>
      <button class="chip" aria-expanded={filters} onClick={() => setFilters(!filters)}><Icon name="filter" />{t.filters}{on > 0 && <span class="tag wait">{fill(t.filtersOn, { n: on })}</span>}</button>
    </div>
    {near && <div class="card stack-s">
      {!shop ? <><p>{t.nearHint}</p><button class="btn plain" onClick={async () => { const w = await whereAmI(); if (w) { setShop([w.lng, w.lat]); setTip(null); } else setTip('fail'); }}><Icon name="pin" />{t.useLocation}</button>{tip === 'fail' && <p class="error" role="alert">{t.locationFail}</p>}</>
        : <><label class="label" for="km">{fill(t.within, { km })}</label><input id="km" type="range" min="0.5" max="5" step="0.5" value={km} onInput={(e) => setKm(+e.currentTarget.value)} />
          <button class="btn" disabled={!within.length} onClick={() => { up({ areas: [...new Set([...d.areas, ...within])] }); setFocus(within); }}>{fill(t.addNear, { n: within.length })}</button><button class="link" onClick={() => setShop(null)}>{t.clearShop}</button></>}
    </div>}
    {filters && <FilterPanel {...{ lang, m, d, up, on }} products={state.products} />}
    {listed && <AreaList {...{ lang, m, shapes: shapes.map((s) => s.properties), counts, dim, toggle }} selected={d.areas} />}
    {d.areas.length > 0 && <ul class="picked" aria-label={fill(t.chosen, { n: d.areas.length })}>{d.areas.map((id) => { const a = byId(id); return <li key={id}><button class="pick-name" onClick={() => setFocus([id])}><b>{a.name[lang]}</b><span class="muted small">{a.district[lang]}</span></button><span class={`tag ${counts[id]?.kind === 'count' ? '' : 'off'}`}>{show(counts[id])}</span><button class="round" aria-label={`${t.remove} ${a.name[lang]}`} onClick={() => toggle(id)}><Icon name="close" /></button></li>; })}</ul>}
    <button class="link start" onClick={() => setAsk(true)} disabled={!d.areas.length} hidden={!d.areas.length}>{t.request}</button>
  </div>;

  const tipArea = tip && tip !== 'fail' ? shapes.find((s) => s.properties.id === tip)?.properties : null;
  return <div class={`map-app ${listed && d.step === 0 ? 'as-list' : ''}`} data-sheet={sheet} data-filter-ms={ms.toFixed(1)}>
    <div class="map-side">
      {!mapBroke && <AreaMap {...{ shapes, lang, counts, dim, shop, km, focus }} selected={d.areas} label={t.mapLabel} limited={t.limited} pad={innerWidth < 861 ? innerHeight * 0.35 : 0} onTap={toggle} onPoint={near && !shop ? (p) => { setShop(p); setTip(null); } : undefined} onFail={() => setMapBroke(true)} />}
      <div class="tip" role="status">{near && !shop ? t.nearTap : tipArea && <><b>{tipArea.name[lang]}</b> <span>{counts[tipArea.id]?.kind === 'count' ? show(counts[tipArea.id]) : t.limitedLong}</span>{d.areas.includes(tipArea.id) && <Icon name="check" />}</>}</div>
      <div class="legend"><b>{t.legend}</b><div class="row"><span class="sw hatch" /><span>{t.limited}</span>{SHADES.map((c, i) => <><span class="sw" style={{ background: c }} /><span>{['3+', '6+', '12+', '24+'][i]}</span></>)}</div></div>
    </div>
    <section class="panel" aria-label={t.steps[d.step]}>
      <Handle {...{ sheet, setSheet }} label={sheet === 'full' ? t.collapse : t.expand} />
      <Booking {...{ lang, m, d, up, setD, counts, f }} areasStep={areasStep} askArea={() => setAsk(true)} grow={() => setSheet('full')} />
    </section>
    {ask && <AskArea {...{ lang, m, d }} names={d.areas.map((id) => byId(id).name[lang])} close={() => setAsk(false)} />}
  </div>;
}

function Handle({ sheet, setSheet, label }: { sheet: string; setSheet: (s: 'peek' | 'half' | 'full') => void; label: string }) {
  const y = useRef<number | null>(null), order = ['peek', 'half', 'full'] as const, at = order.indexOf(sheet as any), dragged = useRef(false);
  return <button class="handle" aria-label={label} aria-expanded={sheet === 'full'}
    onPointerDown={(e) => { y.current = e.clientY; dragged.current = false; e.currentTarget.setPointerCapture(e.pointerId); }}
    onPointerUp={(e) => { const dy = e.clientY - (y.current ?? e.clientY); if (Math.abs(dy) > 30) { dragged.current = true; setSheet(order[Math.max(0, Math.min(2, at + (dy < 0 ? 1 : -1) * (Math.abs(dy) > 260 ? 2 : 1)))]); } }}
    onClick={() => { if (!dragged.current) setSheet(sheet === 'full' ? 'half' : 'full'); dragged.current = false; }}><span /></button>;
}

function Search({ lang, m, areas, pick, find }: P & { areas: Area[]; pick: (h: Hit) => void; find: (p: [number, number]) => string | undefined }) {
  const [q, setQ] = useState(''), [places, setPlaces] = useState<Place[]>([]), [wait, setWait] = useState(true), [i, setI] = useState(0), asked = useRef(false);
  const t = m.map, kinds: Record<string, string> = { district: t.kindDistrict, area: t.kindArea, station: t.kindStation, mall: t.kindMall, market: t.kindMarket, university: t.kindUniversity, park: t.kindPark, sight: t.kindSight };
  // Asked for as the page opens, so the first search already knows the stations. If it fails, the next key press tries again.
  const load = () => { if (asked.current) return; asked.current = true; setWait(true); fetch(asset('data/places.json')).then((r) => { if (!r.ok) throw 0; return r.json(); }).then(setPlaces).catch(() => { asked.current = false; }).finally(() => setWait(false)); };
  useEffect(load, []);
  const hits = useMemo(() => {
    const s = plainQuery(q); if (!s) return [];
    const rank = (th: string, en: string, ref = '') => { const e = en.toLowerCase(); return ref.toLowerCase().split(' ').includes(s) || e === s || th === s ? 0 : e.startsWith(s) || th.startsWith(s) ? 1 : e.includes(s) || th.includes(s) ? 2 : 9; };
    const ds = [...new Map(areas.map((a) => [a.districtId, a])).values()];
    const all: (Hit & { r: number })[] = [
      ...ds.map((a) => ({ kind: 'district', ...a.district, sub: '', areas: areas.filter((x) => x.districtId === a.districtId).map((x) => x.id), key: a.districtId, r: rank(a.district.th, a.district.en) })),
      ...places.map((p, n) => ({ kind: p.k, th: p.th, en: p.en, sub: p.ref, areas: [] as string[], point: p.p, key: `p${n}`, r: rank(p.th, p.en, p.ref) + (p.k === 'station' ? 0 : 0.5) })),
      ...areas.map((a) => ({ kind: 'area', ...a.name, sub: a.district[lang], areas: [a.id], key: a.id, r: rank(a.name.th, a.name.en) + 0.2 })),
    ];
    return all.filter((h) => h.r < 9).sort((a, b) => a.r - b.r).slice(0, 7);
  }, [q, places, lang]);
  const go = (h: Hit) => { const id = h.point && find(h.point); pick({ ...h, areas: h.areas.length ? h.areas : id ? [id] : [] }); setQ(''); };
  return <div class="search field"><div class="search-in"><Icon name="search" /><input type="text" enterkeyhint="search" autocomplete="off" role="combobox" aria-expanded={!!q} aria-controls="hits" aria-autocomplete="list" aria-activedescendant={hits[i] ? `hit-${i}` : undefined} aria-label={t.search} placeholder={t.search} value={q} onFocus={load} onInput={(e) => { setQ(e.currentTarget.value); setI(0); load(); }}
    onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(hits.length - 1, i + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, i - 1)); } else if (e.key === 'Enter' && hits[i]) go(hits[i]); else if (e.key === 'Escape') setQ(''); }} /></div>
    {q && <ul id="hits" class="hits" role="listbox">{hits.map((h, n) => <li key={h.key} id={`hit-${n}`} role="option" aria-selected={n === i} onPointerDown={(e) => e.preventDefault()} onClick={() => go(h)}><b>{h[lang]}</b><span class="muted small">{kinds[h.kind]}{h.sub && ` · ${h.sub}`}</span></li>)}{!hits.length && <li class="muted" role="option" aria-selected="false" aria-disabled="true">{wait ? m.common.loading : t.searchNone}</li>}</ul>}</div>;
}

function FilterPanel({ lang, m, d, up, products, on }: P & { d: Draft; up: (p: Partial<Draft>) => void; products: ReturnType<typeof read>['products']; on: number }) {
  const t = m.map, slots = { ...TIME_SLOTS, allDay: [DAY_START, DAY_END] } as Record<string, readonly [number, number]>;
  const has = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  return <div class="card stack filters">
    <div class="stack-s"><span class="label">{t.days}</span><Days value={d.weekdays} set={(w) => up({ weekdays: w as Weekday[] })} names={m.days} long={m.daysLong} label={t.days} /></div>
    <div class="stack-s"><span class="label">{t.time}: <span class="num">{hhmm(d.from)}–{hhmm(d.to)}</span></span>
      <div class="chips" role="group" aria-label={t.time}>{Object.entries(slots).map(([k, [a, b]]) => <button class="chip" key={k} aria-pressed={d.from === a && d.to === b} onClick={() => up({ from: a, to: b })}>{k !== 'allDay' && <Icon name={k} />}{(m.slots as any)[k]}</button>)}</div>
      <div class="two-range"><label>{t.timeFrom}<input type="range" min={DAY_START} max={DAY_END - 60} step="30" value={d.from} aria-valuetext={hhmm(d.from)} onInput={(e) => { const v = +e.currentTarget.value; up({ from: v, to: Math.max(d.to, v + 60) }); }} /></label><label>{t.timeTo}<input type="range" min={DAY_START + 60} max={DAY_END} step="30" value={d.to} aria-valuetext={hhmm(d.to)} onInput={(e) => { const v = +e.currentTarget.value; up({ to: v, from: Math.min(d.from, v - 60) }); }} /></label></div></div>
    <div class="stack-s"><span class="label">{t.placeType}</span><div class="chips" role="group" aria-label={t.placeType}>{PLACE_TYPES.map((k) => <button class="chip" key={k} aria-pressed={d.places.includes(k)} onClick={() => up({ places: has(d.places, k) })}><Icon name={k} />{m.places[k]}</button>)}</div></div>
    <div class="stack-s"><span class="label">{t.language}</span><div class="chips" role="group" aria-label={t.language}><button class="chip" aria-pressed={!d.english} onClick={() => up({ english: false })}>{t.thai}</button><button class="chip" aria-pressed={d.english} onClick={() => up({ english: true })}>{t.english}</button></div></div>
    <div class="stack-s"><span class="label">{t.carries}</span><div class="chips" role="group" aria-label={t.carries}><button class="chip" aria-pressed={!d.productId} onClick={() => up({ productId: null })}>{t.any}</button>{products.filter((p) => p.enabled).map((p) => <button class="chip" key={p.id} aria-pressed={d.productId === p.id} onClick={() => up({ productId: p.id })}><Icon name={p.icon} />{p.name[lang]}</button>)}</div></div>
    {on > 0 && <button class="link start" onClick={() => up({ weekdays: [], from: DAY_START, to: DAY_END, places: [], english: false, productId: null })}>{t.clear}</button>}
  </div>;
}

function AreaList({ lang, m, shapes, counts, dim, toggle, selected }: P & { shapes: Area[]; counts: Record<string, PublicCount>; dim: Set<string>; toggle: (id: string) => void; selected: string[] }) {
  const groups = useMemo(() => { const g = new Map<string, Area[]>(); for (const a of shapes) if (!dim.has(a.id)) g.set(a.district[lang], [...(g.get(a.district[lang]) ?? []), a]); return [...g].sort((a, b) => a[0].localeCompare(b[0], lang)); }, [shapes, dim, lang]);
  return <div class="area-list">{groups.map(([name, list]) => <details key={name} open={list.some((a) => selected.includes(a.id))}><summary>{name}</summary>{list.map((a) => <label class="check" key={a.id}><input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} /><span class="grow">{a.name[lang]}</span><span class="small muted">{counts[a.id]?.kind === 'count' ? fill(m.map.walkers, { n: (counts[a.id] as any).n }) : m.map.limited}</span></label>)}</details>)}</div>;
}

/** Thin supply is never a dead end. What people ask for here decides where to sign up walkers next. */
function AskArea({ lang, m, d, names, close }: P & { d: Draft; names: string[]; close: () => void }) {
  const t = m.map, [contact, setContact] = useState(d.contact), [budget, setBudget] = useState(''), [err, setErr] = useState<string | null>(null), [done, setDone] = useState(false);
  const [productId, setProduct] = useState(d.productId ?? 'coupon'), [days, setDays] = useState<number[]>(d.weekdays);
  const products = read().products.filter((p) => p.enabled);
  const send = (e: Event) => {
    e.preventDefault();
    const b = budget.trim() ? parseBaht(budget) : undefined; if (b === null) return setErr('amount');
    const bad = change((s) => void requestArea(s, { areaIds: d.areas, weekdays: days as Weekday[], from: d.from, to: d.to, productId, budget: b, contact }));
    setErr(bad); if (!bad) setDone(true);
  };
  if (done) return <Dialog title={t.requestDone} close={close} m={m}><p>{t.requestDoneText}</p>{MODE === 'live' && <Handoff m={m} text={[`${t.requestTitle}: ${names.join(', ')}`, `${t.days}: ${days.length ? days.map((x) => m.daysLong[x]).join(', ') : m.common.everyDay}`, `${t.time}: ${hhmm(d.from)}–${hhmm(d.to)}`, products.find((p) => p.id === productId)!.name[lang], budget && `${t.requestBudget}: ${budget}`, contact].filter(Boolean).join('\n')} />}<button class="btn" onClick={close}>{m.common.close}</button></Dialog>;
  return <Dialog title={t.requestTitle} close={close} m={m}><form class="stack" onSubmit={send} noValidate>
    <p>{t.requestText}</p><p><b>{names.join(', ')}</b></p>
    <Days value={days} set={setDays} names={m.days} long={m.daysLong} label={t.days} />
    <div class="field"><label for="rq-p">{t.carries}</label><select id="rq-p" value={productId} onChange={(e) => setProduct(e.currentTarget.value)}>{products.map((p) => <option value={p.id}>{p.name[lang]}</option>)}</select></div>
    <div class="field"><label for="rq-b">{t.requestBudget} ({m.common.optional})</label><input id="rq-b" inputMode="decimal" value={budget} onInput={(e) => setBudget(e.currentTarget.value)} /></div>
    <div class="field"><label for="rq-c">{t.requestContact}</label><input id="rq-c" autocomplete="email" value={contact} onInput={(e) => setContact(e.currentTarget.value)} /></div>
    <Err code={err} m={m} /><button class="btn big">{t.requestSend}</button></form></Dialog>;
}
