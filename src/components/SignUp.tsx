import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { areaShapes, change, useStore } from '../data/store';
import { registerWalker } from '../data/actions';
import { hhmm } from '../domain/time';
import { isThaiMobile, last4 } from '../domain/validate';
import type { Area, Availability, Weekday } from '../domain/types';
import { fill, plainQuery } from '../lib/format';
import { page } from '../lib/paths';
import { MODE } from '../config/brand';
import AreaMap from './AreaMap';
import Handoff from './Handoff';
import Icon from './Icon';
import Seller from './Seller';
import { Days, Err, Gate, Img, Listen, PickImage, type Base } from './ui';

type P = Base<'walk' | 'days' | 'daysLong' | 'handoff' | 'map' | 'work'> & { assisted?: boolean };
interface Hours { days: number[]; from: number; to: number }
const START = { days: [1, 2, 3, 4, 5, 6] as number[], from: 480, to: 1020 };
const TIMES = Array.from({ length: 35 }, (_, i) => 300 + i * 30);

export default function SignUp({ lang, m, assisted = false }: P) {
  const { state, failed, retry } = useStore();
  const t = m.walk, [n, setN] = useState(0), [err, setErr] = useState<string | null>(null), [done, setDone] = useState(false);
  const [agent, setAgent] = useState({ name: '', group: '' });
  const [w, setW] = useState({ via: '' as '' | 'line' | 'phone', phone: '', name: '', photoId: undefined as string | undefined, over20: false, areas: [] as string[], same: true, hours: {} as Record<string, Hours>, all: START, products: [] as string[], kg: 2, english: false, mobility: '', pay: '', consent: false });
  const up = (p: Partial<typeof w>) => { setErr(null); setW((x) => ({ ...x, ...p })); };
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [n, done]);
  if (!state) return <Gate failed={failed} retry={retry} m={m} />;
  const areas = areaShapes().map((s) => s.properties), chosen = w.areas.map((id) => areas.find((a) => a.id === id)!);
  const availability = (): Availability[] => w.areas.flatMap((areaId) => { const h = w.same ? w.all : w.hours[areaId] ?? w.all; return h.days.map((d) => ({ areaId, weekday: d as Weekday, start: h.from, end: h.to })); });

  const steps: { key: string; title: string; say: string; body: preact.ComponentChildren; bad?: () => string | null }[] = [
    ...(assisted ? [{ key: 'agent', title: t.agent, say: t.agentSay, bad: () => (agent.name.trim() ? null : 'agentName'), body: <>
      <div class="field"><label for="ag">{t.agentName}</label><input id="ag" autocomplete="name" value={agent.name} onInput={(e) => { setErr(null); setAgent({ ...agent, name: e.currentTarget.value }); }} /></div>
      <div class="field"><label for="as">{t.association} ({m.common.optional})</label><input id="as" value={agent.group} onInput={(e) => setAgent({ ...agent, group: e.currentTarget.value })} /></div></> }]
      : [{ key: 'who', title: t.who, say: t.whoSay, bad: () => (!w.via || (w.via === 'phone' && !isThaiMobile(w.phone)) ? 'phone' : null), body: <>
      <div class="big-choices"><button class="choice" aria-pressed={w.via === 'line'} onClick={() => up({ via: 'line' })}><Icon name="line" size={40} />{t.line}</button><button class="choice" aria-pressed={w.via === 'phone'} onClick={() => up({ via: 'phone' })}><Icon name="phone" size={40} />{t.phone}</button></div>
      {w.via === 'phone' && <div class="field"><label for="ph">{t.phoneLabel}</label><input id="ph" type="tel" inputMode="tel" autocomplete="tel" value={w.phone} onInput={(e) => up({ phone: e.currentTarget.value })} /></div>}
      {MODE === 'demo' && <p class="note">{w.via === 'phone' ? t.phoneDemo : t.whoDemo}</p>}</> }]),
    { key: 'name', title: t.name, say: t.nameSay, bad: () => (!w.name.trim() ? 'name' : !w.over20 ? 'over20' : null), body: <>
      <div class="field"><label for="nm">{t.nameLabel}</label><input id="nm" autocomplete="nickname" value={w.name} onInput={(e) => up({ name: e.currentTarget.value })} /></div>
      <div class="row"><Img id={w.photoId} alt="" cls="face" /><PickImage label={`${w.photoId ? t.photoChange : t.photo} (${m.common.optional})`} onDone={(photoId) => up({ photoId })} onError={setErr} /></div><p class="muted">{t.photoNote}</p>
      <label class="check boxed"><input type="checkbox" checked={w.over20} onChange={(e) => up({ over20: e.currentTarget.checked })} /><span>{t.over20}</span></label></> },
    { key: 'areas', title: t.areas, say: t.areasSay, bad: () => (w.areas.length ? null : 'areas'), body: <PickAreas {...{ lang, m, areas }} value={w.areas} set={(a) => up({ areas: a })} /> },
    { key: 'hours', title: t.hours, say: t.hoursSay, bad: () => { const a = availability(); return !a.length || w.areas.some((id) => !a.some((x) => x.areaId === id)) ? 'hours' : a.every((x) => x.end > x.start) ? null : 'hours'; }, body: <>
      {w.areas.length > 1 && <label class="check boxed"><input type="checkbox" checked={w.same} onChange={(e) => up({ same: e.currentTarget.checked, hours: Object.fromEntries(w.areas.map((id) => [id, w.hours[id] ?? w.all])) })} /><span>{t.sameAll}</span></label>}
      {w.same ? <HourPick {...{ m, lang }} id="all" value={w.all} set={(all) => up({ all })} /> : chosen.map((a) => <fieldset class="per" key={a.id}><legend>{fill(t.forArea, { name: a.name[lang] })}</legend><HourPick {...{ m, lang }} id={a.id} value={w.hours[a.id] ?? w.all} set={(h) => up({ hours: { ...w.hours, [a.id]: h } })} /></fieldset>)}</> },
    { key: 'carry', title: t.carry, say: t.carrySay, bad: () => (w.products.length ? null : 'products'), body: <>
      <div class="big-choices">{state.products.filter((p) => p.enabled).map((p) => <button class="choice" key={p.id} aria-pressed={w.products.includes(p.id)} onClick={() => up({ products: w.products.includes(p.id) ? w.products.filter((x) => x !== p.id) : [...w.products, p.id] })}><Icon name={p.icon} size={40} />{p.name[lang]}</button>)}</div>
      <div class="stack-s"><span class="label">{t.weight}</span><div class="chips" role="group" aria-label={t.weight}>{[1, 2, 3, 5].map((k) => <button class="chip" key={k} aria-pressed={w.kg === k} onClick={() => up({ kg: k })}>{fill(t.kg, { n: k })}</button>)}</div></div>
      <label class="check boxed"><input type="checkbox" checked={w.english} onChange={(e) => up({ english: e.currentTarget.checked })} /><span>{t.english}</span></label>
      <div class="field"><label for="mb">{t.mobility} ({m.common.optional})</label><textarea id="mb" rows={2} value={w.mobility} onInput={(e) => up({ mobility: e.currentTarget.value })} aria-describedby="mbh" /><p id="mbh" class="muted">{t.mobilityHint}</p></div></> },
    // The live build never asks for a payment number: it has nowhere safe to keep one.
    ...(MODE === 'demo' ? [{ key: 'pay', title: t.pay, say: t.paySay, bad: () => (isThaiMobile(w.pay) ? null : 'phone'), body: <>
      {w.via === 'phone' && isThaiMobile(w.phone) && <button class="btn plain" onClick={() => up({ pay: w.phone })}><Icon name="phone" />{t.paySame}</button>}
      <div class="field"><label for="pp">{t.payLabel}</label><input id="pp" type="tel" inputMode="tel" value={w.pay} onInput={(e) => up({ pay: e.currentTarget.value })} /></div><p class="note">{t.payDemo}</p></> }] : []),
    { key: 'ok', title: t.ok, say: `${t.okSay} ${t.consentPoints.join('. ')}`, bad: () => (w.consent ? null : 'consent'), body: <>
      <ul class="points">{t.consentPoints.map((c) => <li key={c}><Icon name="check" />{c}</li>)}</ul>
      <label class="check boxed"><input type="checkbox" checked={w.consent} onChange={(e) => up({ consent: e.currentTarget.checked })} /><span>{assisted ? t.agentConsent : t.agree}</span></label></> },
  ];

  if (done) return <div class="ask stack"><div class="cheer"><Seller kind="ponytail" right="wave" /></div><h1 ref={head} tabIndex={-1}>{t.done}</h1><p class="lead">{t.doneText}</p>
    {MODE === 'live' ? <Handoff m={m} note={t.liveNote} text={[t.title, w.name, chosen.map((a) => a.name[lang]).join(', '), ...[...new Map(availability().map((a) => [`${a.weekday}`, `${m.daysLong[a.weekday]} ${hhmm(a.start)}–${hhmm(a.end)}`])).values()], state.products.filter((p) => w.products.includes(p.id)).map((p) => p.name[lang]).join(', '), fill(t.kg, { n: w.kg }), agent.name && `${t.agentName}: ${agent.name} ${agent.group}`].filter(Boolean).join('\n')} />
      : <><p class="note">{t.doneDemo}</p><div class="row"><a class="btn" href={page(lang, 'work')}>{t.open}</a><a class="btn plain" href={page(lang, 'admin')}>{m.common.admin}</a></div></>}
    {assisted && <button class="btn ink" onClick={() => location.reload()}>{t.another}</button>}</div>;

  const s = steps[n], last = n === steps.length - 1;
  const next = () => {
    const bad = s.bad?.() ?? null; setErr(bad); if (bad) return;
    if (!last) return setN(n + 1);
    const phone = w.via === 'phone' ? last4(w.phone) : undefined;
    const e = change((st) => void registerWalker(st, { name: w.name, english: w.english, availability: availability(), products: w.products, maxKg: w.kg, mobility: w.mobility, phoneLast4: phone, promptpayLast4: w.pay ? last4(w.pay) : undefined, signInWith: assisted ? 'agent' : w.via === 'phone' ? 'phone' : 'line', association: agent.group, photoId: w.photoId, over20: w.over20, consent: w.consent, agentName: assisted ? agent.name : undefined }));
    setErr(e); if (!e) setDone(true);
  };
  return <div class="ask">
    <div class="ask-top"><progress value={n + 1} max={steps.length} aria-label={fill(t.step, { n: n + 1, total: steps.length })} /><span class="muted">{fill(t.step, { n: n + 1, total: steps.length })}</span></div>
    <div class="row between top"><h1 ref={head} tabIndex={-1}>{s.title}</h1><Listen text={s.say} lang={lang} m={m} /></div>
    <div class="stack-m" key={s.key}>{s.body}</div>
    <div class="ask-foot"><Err code={err} m={m} /><div class="row">{n > 0 && <button class="btn plain big" onClick={() => { setErr(null); setN(n - 1); }}><Icon name="back" />{m.common.back}</button>}<button class="btn big grow" onClick={next}>{last ? t.finish : m.common.next}<Icon name={last ? 'check' : 'next'} /></button></div></div>
  </div>;
}

function HourPick({ m, id, value, set, lang }: Pick<P, 'm' | 'lang'> & { id: string; value: Hours; set: (h: Hours) => void }) {
  const t = m.walk, every = value.days.length === 7; void lang;
  return <div class="stack"><button class="chip start" aria-pressed={every} onClick={() => set({ ...value, days: every ? [] : [0, 1, 2, 3, 4, 5, 6] })}>{m.common.everyDay}</button>
    <Days value={value.days} set={(days) => set({ ...value, days })} names={m.days} long={m.daysLong} label={t.hours} />
    <div class="two-range"><div class="field"><label for={`f-${id}`}>{t.from}</label><select id={`f-${id}`} value={value.from} onChange={(e) => set({ ...value, from: +e.currentTarget.value })}>{TIMES.map((x) => <option value={x}>{hhmm(x)}</option>)}</select></div><div class="field"><label for={`t-${id}`}>{t.to}</label><select id={`t-${id}`} value={value.to} onChange={(e) => set({ ...value, to: +e.currentTarget.value })}>{TIMES.map((x) => <option value={x}>{hhmm(x)}</option>)}</select></div></div></div>;
}

function PickAreas({ lang, m, areas, value, set }: Pick<P, 'lang' | 'm'> & { areas: Area[]; value: string[]; set: (a: string[]) => void }) {
  const t = m.walk, [q, setQ] = useState(''), [open, setOpen] = useState<string | null>(null), [map, setMap] = useState(false);
  const toggle = (id: string) => set(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const groups = useMemo(() => [...areas.reduce((g, a) => g.set(a.districtId, [...(g.get(a.districtId) ?? []), a]), new Map<string, Area[]>()).values()].sort((a, b) => a[0].district[lang].localeCompare(b[0].district[lang], lang)), [areas, lang]);
  const s = plainQuery(q), shown = s ? groups.filter((g) => g.some((a) => [a.name.th, a.name.en, a.district.th, a.district.en].some((x) => x.toLowerCase().includes(s)))) : groups;
  return <div class="stack">
    <div class="row"><button class="chip" aria-pressed={!map} onClick={() => setMap(false)}><Icon name="list" />{m.map.asList}</button><button class="chip" aria-pressed={map} onClick={() => setMap(true)}><Icon name="map" />{m.map.asMap}</button></div>
    {value.length > 0 && <div class="chips">{value.map((id) => { const a = areas.find((x) => x.id === id)!; return <button class="chip" key={id} aria-label={`${m.map.remove} ${a.name[lang]}`} onClick={() => toggle(id)}>{a.name[lang]}<Icon name="close" /></button>; })}</div>}
    {map ? <div class="walk-map"><AreaMap shapes={areaShapes()} {...{ lang }} selected={value} label={m.map.mapLabel} limited="" onTap={toggle} onFail={() => setMap(false)} /></div>
      : <><div class="field"><label for="aq">{t.areasFind}</label><input id="aq" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></div>
        <div class="districts">{shown.map((g) => { const id = g[0].districtId, on = open === id || shown.length <= 2; return <div key={id}><button class="district" aria-expanded={on} onClick={() => setOpen(on ? null : id)}><span class="grow">{g[0].district[lang]}</span>{g.some((a) => value.includes(a.id)) && <Icon name="check" />}<Icon name={on ? 'minus' : 'plus'} /></button>{on && <div class="chips inside">{g.map((a) => <button class="chip" key={a.id} aria-pressed={value.includes(a.id)} onClick={() => toggle(a.id)}>{a.name[lang]}</button>)}</div>}</div>; })}</div></>}
  </div>;
}
