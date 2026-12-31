import { useEffect, useState } from 'preact/hooks';
import { areaById, change, read, useStore } from '../data/store';
import { cancelCampaign, sendSlip } from '../data/actions';
import { canMove } from '../domain/campaign-state';
import { manualPayments } from '../domain/payments';
import { hhmm } from '../domain/time';
import type { Campaign, State } from '../domain/types';
import { baht, day, fill, num, stamp } from '../lib/format';
import { page } from '../lib/paths';
import { MODE } from '../config/brand';
import { Card } from './Booking';
import { again } from '../lib/draft';
import Icon from './Icon';
import Results from './Results';
import { QuoteBox } from './Price';
import { Err, Gate, PickImage, Qr, Sure, type Base } from './ui';

type P = Base<'biz' | 'states' | 'map' | 'units' | 'days'>;
export const stateTone = (s: Campaign['state']) => (['completed', 'live', 'scheduled', 'paid'].includes(s) ? 'good' : ['rejected', 'cancelled'].includes(s) ? 'off' : 'wait');

export default function Campaigns({ lang, m }: P) {
  const { state, failed, retry } = useStore(), [id, setId] = useState<string | null>(null), t = m.biz;
  const pickId = () => setId(new URLSearchParams(location.search).get('c'));
  useEffect(() => { pickId(); addEventListener('popstate', pickId); return () => removeEventListener('popstate', pickId); }, []);
  if (!state) return <Gate failed={failed} retry={retry} m={m} />;
  const open = (x: string | null) => { history.pushState(null, '', x ? `?c=${x}` : location.pathname); setId(x); scrollTo(0, 0); };
  const c = state.campaigns.find((x) => x.id === id);
  if (c) return <Detail {...{ lang, m, c, state }} back={() => open(null)} />;
  return <div class="wrap"><div class="page-head"><h1>{t.title}</h1></div>
    {!state.campaigns.length ? <div class="card stack"><h2>{t.empty}</h2><p>{t.emptyText}</p><p><a class="btn" href={page(lang, 'map')}>{t.cta}</a></p></div>
      : <ul class="grid2">{[...state.campaigns].reverse().map((x) => <li key={x.id}><button class="card camp" onClick={() => open(x.id)}><span class="row between"><span class={`tag ${stateTone(x.state)}`}>{m.states[x.state]}</span>{x.demo && <span class="tag off">{m.common.demoTag}</span>}</span><b>{x.headline}</b><span class="muted small">{x.areaIds.map((a) => areaById(a)?.name[lang]).join(', ')}</span><span class="small">{day(x.dates[0], lang)} – {day(x.dates.at(-1)!, lang)} · {baht(x.quote.total, lang)}</span></button></li>)}</ul>}</div>;
}

function Detail({ lang, m, c, state, back }: P & { c: Campaign; state: State; back: () => void }) {
  const t = m.biz, [err, setErr] = useState<string | null>(null);
  const run = (f: (s: State) => void) => { const e = change(f); setErr(e); };
  return <div class="wrap detail"><button class="link no-print" onClick={back}><Icon name="back" />{t.title}</button>
    <div class="row between"><h1>{c.headline}</h1><div class="row"><span class={`tag ${stateTone(c.state)}`}>{m.states[c.state]}</span>{['completed', 'live', 'cancelled'].includes(c.state) && <button class="btn no-print" onClick={() => { again(c); location.href = page(lang, 'map'); }}>{t.again}</button>}</div></div>
    <p class="muted">{c.businessName}{c.demo && <> <span class="tag off">{m.common.demoTag}</span></>}</p><Err code={err} m={m} />
    {c.state === 'rejected' && <p class="note"><b>{t.rejected}:</b> {c.rejectReason}</p>}
    {c.state === 'awaiting_payment' && <Pay {...{ lang, m, c, run, setErr }} />}
    {(['live', 'completed'].includes(c.state) || state.shifts.some((x) => x.campaignId === c.id && x.checkIn)) && <Results {...{ lang, m, c, state }} />}
    <div class="cols">
      <section class="card stack"><h2>{t.history}</h2><ol class="timeline">{c.history.filter((h) => h.state !== 'draft').map((h, i, all) => <li key={h.at + h.state} class={i === all.length - 1 ? 'now' : ''}><b>{m.states[h.state]}</b><span class="muted small">{stamp(h.at, lang)}</span></li>)}</ol>
        <div class="no-print">{canMove(c.state, 'cancelled') && c.state !== 'live' && <Sure ask={t.cancelSure} yes={t.cancelYes} no={t.keep} run={() => run((s) => cancelCampaign(s, c.id))}>{t.cancel}</Sure>}</div></section>
      <section class="stack"><h2>{t.details}</h2><dl class="sum-list"><div><dt>{m.map.summaryAreas}</dt><dd>{c.areaIds.map((a) => areaById(a)?.name[lang]).join(', ')}</dd></div><div><dt>{m.map.summaryWhen}</dt><dd>{c.dates.map((x) => day(x, lang)).join(', ')}, {hhmm(c.from)}–{hhmm(c.to)}</dd></div><div><dt>{c.product.name[lang]}</dt><dd>{num(c.walkers, lang)} × {fill(m.map.dayUnit, { n: c.dates.length })}</dd></div></dl><Card d={c} {...{ lang, m }} label={m.map.preview} /><QuoteBox q={c.quote} p={c.product} {...{ lang, m }} /></section>
    </div></div>;
}

function Pay({ lang, m, c, run, setErr }: Pick<P, 'lang' | 'm'> & { c: Campaign; run: (f: (s: State) => void) => void; setErr: (e: string | null) => void }) {
  const t = m.biz, s = read(), pay = s.payments.find((p) => p.campaignId === c.id)!, how = manualPayments.instructions(pay.amount, s.settings);
  return <section class="pay card stack"><h2>{t.payTitle}</h2><p>{t.payAmount} <b class="total num">{baht(pay.amount, lang)}</b></p>
    {how.qr && <div class="stack-s"><h3>{t.promptpay}</h3><div class="pay-qr"><Qr text={how.qr} label={t.promptpay} /></div></div>}{how.bank && <div class="stack-s"><h3>{t.bank}</h3><p style={{ whiteSpace: 'pre-line' }}>{how.bank}</p></div>}
    {!how.qr && !how.bank && <p class="note">{t.noAccount}</p>}
    {pay.status === 'slip_sent' ? <p class="note good">{t.slipSent}</p> : <>{pay.status === 'refused' && <p class="error">{t.slipRefused}</p>}
      <div class="row"><PickImage label={t.slip} icon="plus" cls="btn" onDone={(id) => run((x) => sendSlip(x, c.id, id, how.qr ? 'promptpay' : 'bank'))} onError={setErr} />{MODE === 'demo' && <button class="btn plain" onClick={() => run((x) => sendSlip(x, c.id, '', 'promptpay'))}>{t.slipDemo}</button>}</div></>}</section>;
}
