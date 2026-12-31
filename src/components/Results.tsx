import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Campaign, State } from '../domain/types';
import { areaById } from '../data/store';
import { campaignReport } from '../domain/report';
import { bangkokDate } from '../domain/time';
import { baht, day, fill, num, stamp } from '../lib/format';
import { Img, type Base } from './ui';

type P = Base<'biz' | 'states' | 'map'> & { c: Campaign; state: State };

/** What the business paid for. No walker names, no exact positions. */
export default function Results({ lang, m, c, state }: P) {
  const t = m.biz, r = campaignReport(state, c.id), money = (n: number | null) => (n === null ? t.noneYet : baht(n, lang));
  const done = state.shifts.filter((x) => x.campaignId === c.id && x.checkIn), photos = done.flatMap((x) => [x.checkIn?.photoId, x.checkOut?.photoId]).filter((x): x is string => !!x);
  const tiles: [string, string][] = [[t.handed, num(r.handedOut, lang)], [t.unique, num(r.unique, lang)], [t.redeemed, num(r.redeemed, lang)], [t.shifts, `${num(r.shiftsDone, lang)} / ${num(r.shiftsPlanned, lang)}`], [t.perScan, money(r.costPerScan)], [t.perRedeem, money(r.costPerRedemption)]];
  return <section class="results stack"><div class="row between"><h2>{t.results}</h2><button class="btn plain no-print" onClick={() => print()}>{t.print}</button></div><p class="only-print small">{fill(t.reportOn, { date: stamp(new Date().toISOString(), lang) })}</p>
    <dl class="tiles">{tiles.map(([k, v]) => <div key={k}><dt>{k}</dt><dd class={v === t.noneYet ? 'none' : ''}>{v}</dd></div>)}</dl>
    <ByDay {...{ lang, m, c, state }} total={r.total} />
    <div class="cols"><section class="stack-s"><h3>{t.checkins}</h3><p class="small muted">{t.checkinsText}</p><ul class="picked">{c.areaIds.map((id) => { const here = done.filter((x) => x.areaId === id); return <li key={id} class="row between"><span>{areaById(id)?.name[lang]}</span><b class="num">{num(here.length, lang)}</b></li>; })}</ul><CheckinMap {...{ lang, m }} areaIds={c.areaIds} counts={Object.fromEntries(c.areaIds.map((id) => [id, done.filter((x) => x.areaId === id).length]))} /></section>
      <section class="stack-s"><h3>{t.photos}</h3>{photos.length ? <div class="photos">{photos.map((id) => <Img key={id} id={id} alt={t.photos} />)}</div> : <p class="muted">{t.noPhotos}</p>}</section></div></section>;
}

type MapProps = Pick<P, 'lang' | 'm'> & { areaIds: string[]; counts: Record<string, number> };
/** Whole areas only. The map code is large, so it loads after the numbers are on screen. */
function CheckinMap(p: MapProps) {
  const [M, set] = useState<ComponentType<MapProps> | null>(null);
  useEffect(() => { import('./admin/MatchMap').then((x) => set(() => x.default), () => {}); }, []);
  return M ? <div class="no-print checkin-map"><M {...p} /></div> : null;
}

/** One series, so one colour and no legend. The table under it holds the same numbers. */
function ByDay({ lang, m, c, state, total }: P & { total: number }) {
  const t = m.biz, [at, setAt] = useState<number | null>(null);
  if (!total) return null;
  const count = new Map<string, number>(c.dates.map((d) => [d, 0]));
  for (const s of state.scans) if (s.campaignId === c.id && !s.bot) { const d = bangkokDate(new Date(s.at)); count.set(d, (count.get(d) ?? 0) + 1); }
  const rows = [...count].sort(([a], [b]) => a.localeCompare(b)), top = Math.max(...rows.map(([, n]) => n)), step = Math.max(1, 10 ** Math.floor(Math.log10(top)) / 2), max = Math.ceil(top / step) * step;
  const few = rows.length <= 8;
  return <figure class="chart"><figcaption><h3>{t.chart}</h3></figcaption>
    <div class="plot" aria-hidden="true" onMouseLeave={() => setAt(null)}><span class="grid-top num">{num(max, lang)}</span>{rows.map(([d, n], i) => <div key={d} class={`col ${at === i ? 'on' : ''}`} onMouseEnter={() => setAt(i)} onClick={() => setAt(at === i ? null : i)}>{(few || at === i) && <b class="num" style={{ bottom: `calc(${(n / max) * 100}% + 4px)` }}>{num(n, lang)}</b>}<i style={{ height: `${(n / max) * 100}%` }} /></div>)}</div>
    <div class="ticks" aria-hidden="true">{rows.map(([d], i) => <span key={d}>{(few || i === 0 || i === rows.length - 1) && day(d, lang)}</span>)}</div>
    <p class="tip small" aria-hidden="true">{at !== null && <>{day(rows[at][0], lang, true)}: <b>{num(rows[at][1], lang)}</b></>}</p>
    <details><summary>{t.asTable}</summary><table><thead><tr><th>{t.dayCol}</th><th>{t.scans}</th></tr></thead><tbody>{rows.map(([d, n]) => <tr key={d}><td>{day(d, lang, true)}</td><td class="num">{num(n, lang)}</td></tr>)}</tbody></table></details></figure>;
}
