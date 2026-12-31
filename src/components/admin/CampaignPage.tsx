import { useState } from 'preact/hooks';
import type { Campaign, State } from '../../domain/types';
import { areaById } from '../../data/store';
import { answerJob, completeCampaign, coverage, dropOut, moveStock, offerJob, setPickup, shiftsOf, stockOf } from '../../data/actions';
import { rankWalkers } from '../../domain/matching';
import { bangkokDate, hhmm } from '../../domain/time';
import { baht, day, fill, num } from '../../lib/format';
import { asset } from '../../lib/paths';
import { stateTone } from '../Campaigns';
import Icon from '../Icon';
import { Sure } from '../ui';
import { Money } from './Campaigns';
import { Fact, type AdminProps } from './shared';
import { ScanCheck } from './ScanCheck';
import MatchMap from './MatchMap';

export function CampaignPage({ c, back, ...p }: AdminProps & { c: Campaign; back: () => void }) {
  const { state, lang, m, run } = p, t = m.admin;
  const [pickup, setPick] = useState(c.pickup ?? ''), [saved, setSaved] = useState(false);
  const name = (id: string) => state.walkers.find((w) => w.id === id)?.name ?? '–', area = (id: string) => areaById(id)?.name[lang] ?? id;
  const cover = coverage(state, c), gaps = cover.some((d) => d.held < d.need), open = ['matching', 'scheduled', 'live'].includes(c.state);
  const ranked = open && gaps ? rankWalkers({ ...c, dates: cover.filter((d) => d.held < d.need).map((d) => d.date) }, state.walkers, state.shifts, bangkokDate()).filter((k) => !state.assignments.some((a) => a.campaignId === c.id && a.walkerId === k.walker.id && a.status !== 'dropped')) : [];
  const jobs = state.assignments.filter((a) => a.campaignId === c.id), short = Math.max(0, ...cover.map((d) => d.need - d.held));
  const offerBest = () => run((s: State) => { for (const k of ranked) { const now = coverage(s, s.campaigns.find((x) => x.id === c.id)!); if (now.every((d) => d.held >= d.need)) break; if (k.dates.some((d) => now.find((x) => x.date === d && x.held < x.need))) offerJob(s, c.id, k.walker.id, k.areaId); } });
  return <div class="stack-l"><div class="stack-s"><button class="link" onClick={back}><Icon name="back" />{t.tabs.campaigns}</button><div class="row between"><h2>{c.headline}</h2><span class={`tag ${stateTone(c.state)}`}>{m.states[c.state]}</span></div><p class="muted">{c.businessName} · {c.contact} · {c.product.name[lang]} · {hhmm(c.from)}–{hhmm(c.to)}</p></div>
    <Money {...{ c, lang, m }} />
    <section class="stack"><h2>{t.coverage}</h2><ul class="cover">{cover.map((d) => <li key={d.date} class="card"><b>{day(d.date, lang)}</b><span class="meter" aria-hidden="true">{Array.from({ length: d.need }, (_, i) => <i key={i} class={i < d.accepted ? 'yes' : i < d.held ? 'held' : ''} />)}</span><span class="small">{fill(t.accepted, { a: d.accepted, h: d.held, n: d.need })}</span></li>)}</ul></section>
    {open && gaps && <section class="stack"><div class="row between"><h2>{t.matching}</h2>{ranked.length > 0 && <button class="btn" onClick={offerBest}>{fill(t.offerTop, { n: Math.min(short, ranked.length) })}</button>}</div>
      {ranked.length ? <div class="match"><MatchMap {...{ lang, m }} areaIds={c.areaIds} counts={Object.fromEntries(c.areaIds.map((id) => [id, ranked.filter((k) => k.areaId === id).length]))} />
        <div class="scroll" role="region" tabIndex={0} aria-label={t.matching}><table><thead><tr><th>{t.tabs.walkers}</th><th>{t.area}</th><th>{t.covers}</th><th>{t.reliable}</th><th>{t.rested}</th><th>{t.score}</th><th /></tr></thead><tbody>{ranked.slice(0, 15).map((k) => <tr key={k.walker.id}><td>{k.walker.name}</td><td>{area(k.areaId)}</td><td class="num">{k.dates.length}/{cover.filter((d) => d.held < d.need).length}</td><td class="num">{Math.round(k.reliability * 100)}%</td><td class="num">{k.rested >= 30 ? '30+' : k.rested}</td><td class="num"><b>{k.score}</b></td><td><button class="btn plain slim" onClick={() => run((s) => void offerJob(s, c.id, k.walker.id, k.areaId))}>{t.offer}</button></td></tr>)}</tbody></table></div></div> : <p class="note">{t.noCandidates}</p>}</section>}
    {jobs.length > 0 && <section class="stack"><h2>{t.assigned}</h2><ul class="grid2">{jobs.map((a) => <li class="card stack-s" key={a.id}><div class="row between"><b>{name(a.walkerId)}</b><span class={`tag ${a.status === 'accepted' ? 'good' : a.status === 'offered' ? 'wait' : 'off'}`}>{t.status[a.status]}</span></div>
      <span class="small">{area(a.areaId)} · {baht(a.pay, lang)} · {t.trackLink} <a href={asset(`${lang}/r/?c=${a.code}`)}>{a.code}</a></span>
      <span class="small muted">{shiftsOf(state, a.id).map((x) => day(x.date, lang)).join(', ')}</span>
      {a.status === 'offered' && <button class="btn leaf slim start" onClick={() => run((s) => answerJob(s, a.id, true))}>{t.acceptDemo}</button>}
      {['offered', 'accepted'].includes(a.status) && shiftsOf(state, a.id).some((x) => x.status === 'planned') && <Sure cls="link start" ask={`${t.drop}?`} yes={m.common.yes} no={m.common.no} run={() => run((s) => dropOut(s, a.id))}>{t.drop}</Sure>}</li>)}</ul></section>}
    {['paid', 'matching', 'scheduled', 'live', 'completed'].includes(c.state) && <div class="grid2"><section class="card stack"><h2>{t.pickup}</h2><div class="field"><label class="sr" for="pu">{t.pickup}</label><input id="pu" value={pickup} onInput={(e) => { setSaved(false); setPick(e.currentTarget.value); }} /></div><div class="row"><button class="btn plain" onClick={() => setSaved(run((s) => setPickup(s, c.id, pickup)))}>{m.common.save}</button>{saved && <span role="status">{m.common.saved}</span>}</div></section><Stock {...p} c={c} />{jobs.length > 0 && <ScanCheck {...p} c={c} />}</div>}
    {c.state === 'live' && <Sure cls="btn plain start" ask={`${t.finish}?`} yes={m.common.yes} no={m.common.no} run={() => run((s) => completeCampaign(s, c.id))}>{t.finish}</Sure>}</div>;
}

function Stock({ c, state, lang, m, run }: AdminProps & { c: Campaign }) {
  const t = m.admin, b = stockOf(state, c.id), [kind, setKind] = useState<'printed' | 'delivered' | 'given' | 'returned'>('printed'), [n, setN] = useState(''), [who, setWho] = useState('');
  const people = state.assignments.filter((a) => a.campaignId === c.id && a.status === 'accepted');
  return <section class="card stack"><h2>{t.stock}</h2><dl class="facts">{(['printed', 'delivered', 'given', 'returned'] as const).map((k) => <Fact key={k} k={t[k]}>{num(b[k], lang)}</Fact>)}<Fact k={t.atPickup}><span class="leaf">{num(b.atPickup, lang)}</span></Fact></dl>
    <div class="form-grid"><div class="field"><label for="sk">{t.stock}</label><select id="sk" value={kind} onChange={(e) => setKind(e.currentTarget.value as typeof kind)}>{(['printed', 'delivered', 'given', 'returned'] as const).map((k) => <option value={k}>{t[k]}</option>)}</select></div><div class="field"><label for="sq">{t.quantity}</label><input id="sq" inputMode="numeric" value={n} onInput={(e) => setN(e.currentTarget.value)} /></div>
      {(kind === 'given' || kind === 'returned') && <div class="field"><label for="sw">{t.tabs.walkers}</label><select id="sw" value={who} onChange={(e) => setWho(e.currentTarget.value)}><option value="">–</option>{people.map((a) => <option value={a.walkerId}>{state.walkers.find((w) => w.id === a.walkerId)?.name}</option>)}</select></div>}</div>
    <button class="btn plain start" onClick={() => { if (run((s) => moveStock(s, c.id, kind, Number(n), who || undefined))) setN(''); }}>{t.record}</button></section>;
}
