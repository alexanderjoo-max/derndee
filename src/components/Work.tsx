import { useEffect, useRef, useState } from 'preact/hooks';
import { areaById, change, useStore } from '../data/store';
import { deleteImages } from '../data/images';
import { answerJob, deleteWalker, dropOut, finishShift, setPaused, shiftsOf, startShift } from '../data/actions';
import { bangkokDate, hhmm } from '../domain/time';
import type { Assignment, Campaign, Shift, State, Walker } from '../domain/types';
import { baht, day, fill, num, stamp } from '../lib/format';
import { asset, page } from '../lib/paths';
import { brand } from '../config/brand';
import Icon from './Icon';
import Seller from './Seller';
import { Dialog, download, Err, Gate, Img, Listen, PickImage, Qr, Sure, whereAmI, type Base } from './ui';

type P = Base<'work' | 'days' | 'walk' | 'units'>;
const WHO = 'derndee-demo-walker';

export default function Work({ lang, m }: P) {
  const { state, failed, retry } = useStore(), t = m.work;
  const [who, setWho] = useState(''), [tab, setTab] = useState(0), [err, setErr] = useState<string | null>(null), [help, setHelp] = useState(false), [gone, setGone] = useState(false);
  useEffect(() => setWho(localStorage.getItem(WHO) ?? ''), []);
  const shown = useRef('');
  if (!state) return <Gate failed={failed} retry={retry} m={m} />;
  // Demo only: people who signed up here, plus sample walkers who have a job.
  const busy = new Set(state.assignments.filter((a) => !state.campaigns.find((c) => c.id === a.campaignId)?.demo).map((a) => a.walkerId));
  const mine = state.walkers.filter((w) => !w.demo || busy.has(w.id)), fallback = state.walkers.find((w) => state.assignments.some((a) => a.walkerId === w.id));
  const people = mine.length ? mine : fallback ? [fallback] : [];
  // Stays on the same person after they answer an offer, instead of jumping to the next one waiting.
  const w = people.find((x) => x.id === who) ?? people.find((x) => x.id === shown.current) ?? people.find((x) => state.assignments.some((a) => a.walkerId === x.id && a.status === 'offered')) ?? people.at(-1);
  if (w) shown.current = w.id;
  const run = (f: (s: State) => void) => { const e = change(f); setErr(e); if (w) localStorage.setItem(WHO, w.id); return !e; };
  if (gone) return <div class="ask stack"><Icon name="check" size={64} /><h1>{t.deleted}</h1></div>;
  if (!w) return <div class="ask stack"><div class="cheer"><Seller kind="bucket" right="wave" /></div><h1>{t.none}</h1><p>{t.noneText}</p><a class="btn big" href={page(lang, 'walk')}>{t.signup}</a></div>;
  const pick = (id: string) => { setWho(id); setErr(null); localStorage.setItem(WHO, id); };
  return <div class="ask work"><div class="field who"><label for="who">{t.whoHint}</label><select id="who" value={w.id} onChange={(e) => pick(e.currentTarget.value)}>{people.map((x) => <option value={x.id}>{x.name}</option>)}</select></div>
    <div class="row between"><h1>{t.title}</h1><button class="btn ink big" onClick={() => setHelp(true)}><Icon name="help" />{t.help}</button></div>
    <div class="work-tabs" role="group" aria-label={t.title}>{t.tabs.map((x, i) => <button key={x} aria-pressed={tab === i} onClick={() => setTab(i)}><Icon name={['bag', 'money', 'me'][i]} size={30} />{x}</button>)}</div>
    <Err code={err} m={m} />
    {w.status === 'pending' && <p class="note">{t.pending}</p>}{w.status === 'rejected' && <p class="note">{t.rejected}</p>}
    {tab === 0 && <Jobs {...{ lang, m, state, w, run, setErr }} />}{tab === 1 && <Money {...{ lang, m, state, w }} />}
    {tab === 2 && <Me {...{ lang, m, state, w, run }} done={() => { if (w.photoId) void deleteImages([w.photoId]); setGone(true); }} />}
    {help && <Dialog title={t.help} close={() => setHelp(false)} m={m}><p>{t.helpText}</p><div class="row"><a class="btn ink big" href="tel:1669">1669</a><a class="btn ink big" href="tel:191">191</a>{brand.support.phone && <a class="btn big" href={`tel:${brand.support.phone}`}>{t.call} {brand.name}</a>}{brand.support.lineId && <a class="btn leaf big" href={`https://line.me/R/ti/p/${encodeURIComponent(brand.support.lineId)}`}>LINE</a>}</div>{!brand.support.phone && !brand.support.lineId && <p class="note">{t.helpSoon}</p>}</Dialog>}</div>;
}
type Sub = P & { state: State; w: Walker };
type Run = { run: (f: (s: State) => void) => boolean };

function Jobs({ lang, m, state, w, run, setErr }: Sub & Run & { setErr: (e: string | null) => void }) {
  const t = m.work, camp = (id: string) => state.campaigns.find((c) => c.id === id)!;
  const offers = state.assignments.filter((a) => a.walkerId === w.id && a.status === 'offered'), jobs = state.assignments.filter((a) => a.walkerId === w.id && a.status === 'accepted' && shiftsOf(state, a.id).some((x) => x.status !== 'finished'));
  return <div class="stack-l"><section class="stack"><h2>{t.offers}</h2>{offers.length ? offers.map((a) => <Offer key={a.id} {...{ lang, m, state, a, run }} c={camp(a.campaignId)} />) : <p class="muted">{t.noOffers}. {t.noOffersText}</p>}</section>
    <section class="stack"><h2>{t.mine}</h2>{!jobs.length && <p class="muted">{t.noShifts}</p>}{jobs.map((a) => <Job key={a.id} {...{ lang, m, state, a, run, setErr }} c={camp(a.campaignId)} />)}</section></div>;
}

const when = (xs: Shift[], lang: P['lang']) => [...new Set(xs.map((x) => `${hhmm(x.start)}–${hhmm(x.end)}`))].length === 1 ? `${xs.map((x) => day(x.date, lang)).join(', ')} · ${hhmm(xs[0].start)}–${hhmm(xs[0].end)}` : xs.map((x) => `${day(x.date, lang)} ${hhmm(x.start)}–${hhmm(x.end)}`).join(', ');

function Offer({ lang, m, state, a, c, run }: P & Run & { state: State; a: Assignment; c: Campaign }) {
  const t = m.work, xs = shiftsOf(state, a.id), kg = (c.product.grams * (c.product.unit === 'piece' ? c.product.unitsPerShift : 1)) / 1000;
  const rows: [string, string, string][] = [['bag', t.carry, `${c.product.name[lang]}${kg ? `, ${fill(t.weight, { kg: num(Math.max(0.1, Math.round(kg * 10) / 10), lang) })}` : ''}`], ['pin', t.where, areaById(a.areaId)!.name[lang]], ['calendar', t.when, when(xs, lang)], ['market', t.pickup, c.pickup || t.pickupSoon]];
  const pay = fill(t.earnNote, { pay: baht(c.quote.payPerShift, lang), n: xs.length });
  return <article class="offer"><div class="offer-pay"><span>{t.earn}</span><b class="num">{baht(a.pay, lang)}</b><p>{pay}</p>{c.bonusPerRedemption > 0 && <p>{fill(t.bonus, { pay: baht(c.bonusPerRedemption, lang) })}</p>}</div>
    <dl>{rows.map(([i, k, v]) => <div key={k}><Icon name={i} size={30} /><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <div class="stack"><Listen lang={lang} m={m} text={`${t.offer}. ${rows.map(([, k, v]) => `${k} ${v}`).join('. ')}. ${t.earn} ${baht(a.pay, lang)}. ${pay} ${t.declineNote}`} /><button class="btn leaf big wide" onClick={() => run((s) => answerJob(s, a.id, true))}><Icon name="check" />{t.accept}</button><button class="btn plain big wide" onClick={() => run((s) => answerJob(s, a.id, false))}>{t.decline}</button><p class="muted">{t.declineNote}</p></div></article>;
}

function Job({ lang, m, state, a, c, run, setErr }: P & Run & { state: State; a: Assignment; c: Campaign; setErr: (e: string | null) => void }) {
  const t = m.work, xs = shiftsOf(state, a.id).sort((x, y) => x.date.localeCompare(y.date)), next = xs.find((x) => x.status === 'started') ?? xs.find((x) => x.status === 'planned');
  const [photo, setPhoto] = useState<string>(), [left, setLeft] = useState(''), [wait, setWait] = useState(false), [qr, setQr] = useState(false);
  if (!next) return null;
  const on = next.status === 'started', early = next.date > bangkokDate(), need = c.product.photoProof === 'required';
  const go = async () => {
    setWait(true); const point = await whereAmI(); setWait(false);
    const ok = on ? run((s) => finishShift(s, next.id, { point, photoId: photo }, left.trim() === '' ? 0 : Number(left))) : run((s) => startShift(s, next.id, { point, photoId: photo }));
    if (ok) { setPhoto(undefined); setLeft(''); }
  };
  return <article class={`offer job ${on ? 'on' : ''}`}><h3>{c.product.name[lang]}, {areaById(a.areaId)!.name[lang]}</h3><p>{day(next.date, lang, true)} · {hhmm(next.start)}–{hhmm(next.end)}</p>{on && <p><span class="tag good">{fill(t.started, { time: stamp(next.checkIn!.at, lang) })}</span></p>}<p><Icon name="market" /> {t.pickup}: {c.pickup || t.pickupSoon}</p>
    {on && <div class="field"><label for={`l-${a.id}`}>{t.left}</label><input id={`l-${a.id}`} inputMode="numeric" value={left} onInput={(e) => setLeft(e.currentTarget.value)} /><p class="muted">{t.leftNote}</p></div>}
    <div class="row"><Img id={photo} alt="" cls="thumb" /><PickImage capture label={photo ? t.photoAdded : t.photo} onDone={setPhoto} onError={setErr} cls="btn plain big" /></div><p class="muted">{need && <b>{t.photoNeed} </b>}{t.photoNote}</p>
    {early && !on && <p class="note">{t.demoEarly}</p>}
    <button class={`btn big wide huge ${on ? 'ink' : 'leaf'}`} disabled={wait || (need && on && !photo)} onClick={go}><Icon name={on ? 'stop' : 'play'} />{wait ? t.locating : on ? t.finish : t.start}</button><p class="muted">{t.locNote}</p>
    <button class="btn plain big wide" aria-expanded={qr} onClick={() => setQr(!qr)}><Icon name="coupon" />{t.code}</button>{qr && <div class="my-qr"><Qr text={new URL(asset(`r/${a.code}`), location.origin).href} label={t.code} /><p>{t.codeText}</p></div>}
    {xs.some((x) => x.status === 'planned') && !on && <Sure ask={t.cannotSure} yes={t.cannotYes} no={m.common.cancel} run={() => run((s) => dropOut(s, a.id))}>{t.cannot}</Sure>}</article>;
}

function Money({ lang, m, state, w }: Sub) {
  const t = m.work, all = state.payouts.filter((p) => p.walkerId === w.id), sum = (l: typeof all) => baht(l.reduce((n, p) => n + p.base + p.bonus, 0), lang), month = bangkokDate().slice(0, 7);
  if (!all.length) return <p class="muted">{t.noMoney}</p>;
  return <div class="stack"><div class="earn"><span>{t.thisMonth}</span><b class="num">{sum(all.filter((p) => bangkokDate(new Date(p.at)).startsWith(month)))}</b></div><div class="big-choices"><div class="card"><span class="muted">{t.paid}</span><p class="total num">{sum(all.filter((p) => p.status === 'paid'))}</p></div><div class="card"><span class="muted">{t.waiting}</span><p class="total num">{sum(all.filter((p) => p.status !== 'paid'))}</p></div></div>
    <h2>{t.eachJob}</h2><ul class="picked">{[...all].reverse().map((p) => <li key={p.id} class="row between" style={{ minHeight: '60px' }}><span><b>{baht(p.base + p.bonus, lang)}</b>{p.bonus > 0 && <span class="small muted"> ({t.bonusLabel} {baht(p.bonus, lang)})</span>}<br /><span class="small muted">{stamp(p.at, lang)}</span></span><span class={`tag ${p.status === 'paid' ? 'good' : 'wait'}`}>{p.status === 'paid' ? t.paid : t.waiting}</span></li>)}</ul></div>;
}

function Me({ lang, m, state, w, run, done }: Sub & Run & { done: () => void }) {
  const t = m.work, areas = [...new Set(w.availability.map((a) => a.areaId))];
  const mine = () => JSON.stringify({ walker: w, jobs: state.assignments.filter((a) => a.walkerId === w.id), shifts: state.shifts.filter((x) => x.walkerId === w.id), payouts: state.payouts.filter((p) => p.walkerId === w.id) }, null, 2);
  return <div class="stack"><p class={`note ${w.paused ? '' : 'good'}`}>{w.paused ? t.paused : t.active}</p><button class="btn big wide" onClick={() => run((s) => setPaused(s, w.id, !w.paused))}><Icon name={w.paused ? 'play' : 'pause'} />{w.paused ? t.resume : t.pause}</button>
    <h2>{t.myAreas}</h2><ul class="stack-s">{areas.map((id) => { const a = w.availability.filter((x) => x.areaId === id); return <li class="card" key={id}><b>{areaById(id)?.name[lang]}</b><br />{[1, 2, 3, 4, 5, 6, 0].filter((d) => a.some((x) => x.weekday === d)).map((d) => m.days[d]).join(' ')}<br />{hhmm(a[0].start)}–{hhmm(a[0].end)}</li>; })}</ul>
    <button class="btn plain big wide" onClick={() => download('derndee-my-data.json', mine(), 'application/json')}><Icon name="download" />{t.download}</button><Sure ask={t.deleteSure} yes={t.deleteYes} no={m.common.cancel} run={() => { if (run((s) => deleteWalker(s, w.id))) done(); }}>{t.delete}</Sure></div>;
}
