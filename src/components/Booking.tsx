import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { areaById, change, read } from '../data/store';
import { earliestStart, submitCampaign } from '../data/actions';
import { CATEGORIES } from '../data/products';
import { selectionSupply, type Filters, type PublicCount } from '../domain/supply';
import { quote } from '../domain/pricing';
import { campaignDates, hhmm } from '../domain/time';
import { isContact, safeUrl } from '../domain/validate';
import type { Campaign, Lang, Product } from '../domain/types';
import type { Messages } from '../lib/i18n';
import { blankDraft, type Draft } from '../lib/draft';
import { baht, day, fill, num } from '../lib/format';
import { asset, page } from '../lib/paths';
import { brand, MODE } from '../config/brand';
import Handoff from './Handoff';
import Icon from './Icon';
import { QuoteBox, unitWord } from './Price';
import { Err, Img, PickImage, Qr, type Base } from './ui';
import type { MapMessages } from './MapApp';

export interface BookingProps extends Base<MapMessages> { d: Draft; up: (p: Partial<Draft>) => void; setD: (d: Draft) => void; counts: Record<string, PublicCount>; f: Filters; areasStep: ComponentChildren; askArea: () => void; grow: () => void }
const MAX_DAYS = 14;

export default function Booking(p: BookingProps) {
  const { lang, m, d, up, setD, f, areasStep, askArea, grow } = p, t = m.map, s = read();
  const [err, setErr] = useState<string | null>(null), [sent, setSent] = useState<Campaign | null>(null);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => { setErr(null); body.current?.scrollTo(0, 0); if (d.step > 0) body.current?.querySelector<HTMLElement>('h1')?.focus(); }, [d.step, sent]);

  const startOn = d.startOn >= earliestStart() ? d.startOn : earliestStart();
  const product = s.products.find((x) => x.id === d.productId && x.enabled) ?? null;
  const dates = useMemo(() => campaignDates(startOn, d.weekdays, d.days), [startOn, d.weekdays, d.days]);
  const sel = useMemo(() => selectionSupply(s.walkers, s.shifts, d.areas, f, dates), [s, d.areas, dates, d.weekdays, d.from, d.to, d.english, d.productId]);
  const max = sel.maxWalkers, walkers = Math.min(d.walkers, max || d.walkers);
  const q = product && quote(product, walkers, dates.length);
  const thin = <div class="note stack-s"><p><b>{t.togetherLimited}</b></p><button class="btn ink" onClick={askArea}>{t.request}</button></div>;

  if (sent) return <div class="panel-body" ref={body}><div class="stack"><img class="cheer" src={asset('scenes/thanks.webp')} alt="" width="840" height="520" /><h1 tabIndex={-1}>{t.doneTitle}</h1><p>{t.doneText}</p>
    {MODE === 'live' && <Handoff m={m} text={[`${brand.name}: ${sent.businessName}`, sent.contact, sent.areaIds.map((id) => areaById(id)!.name[lang]).join(', '), `${sent.dates.map((x) => day(x, lang)).join(', ')} ${hhmm(sent.from)}–${hhmm(sent.to)}`, `${sent.product.name[lang]}: ${sent.walkers} × ${sent.dates.length}`, `${t.total}: ${baht(sent.quote.total, lang)}`, sent.headline, sent.offer, sent.url, sent.needsDesign && t.design].filter(Boolean).join('\n')} />}
    <a class="btn big" href={`${page(lang, 'campaigns')}?c=${sent.id}`}>{t.doneCta}</a><button class="link" onClick={() => { setSent(null); setD({ ...blankDraft(), businessName: d.businessName, contact: d.contact, category: d.category }); }}>{t.again}</button></div></div>;

  const artOk = !!d.headline.trim() && (!!d.artworkId || d.needsDesign) && (!d.url.trim() || !!safeUrl(d.url));
  const reach = !d.areas.length ? 0 : !product ? 1 : !max || q!.belowMinimum ? 2 : !artOk ? 3 : 4;
  const go = (step: number) => { if (step > 0) grow(); up({ step, ...(step === 1 && !d.productId ? { productId: 'coupon' } : {}), ...(step >= 3 ? { startOn, walkers } : {}) }); };
  const next = () => {
    if (d.step === 3) { const e = !d.headline.trim() ? 'headline' : d.url.trim() && !safeUrl(d.url) ? 'url' : !d.artworkId && !d.needsDesign ? 'artwork' : null; if (e) return setErr(e); }
    if (d.step < 4) return go(d.step + 1);
    let made: Campaign | null = null;
    const e = change((st) => { made = submitCampaign(st, { ...d, areaIds: d.areas, startOn, walkers, productId: d.productId! }); });
    if (e) return setErr(e);
    setSent(made); up({ runAgainOf: undefined });
  };
  const foot = <div class="panel-foot">
    {d.step === 0 ? <div class="stack-s"><p>{!d.areas.length ? t.chosenNone : sel.count.kind === 'count' ? fill(t.together, { n: sel.count.n }) : t.togetherLimited}</p>{sel.limited.length > 0 && sel.count.kind === 'count' && <p class="small muted">{fill(t.someLimited, { names: sel.limited.map((id) => areaById(id)!.name[lang]).join(', ') })}</p>}</div>
      : q && max > 0 && <p class="row between"><span class="muted">{t.total}</span><b class="total num">{baht(q.total, lang)}</b></p>}
    <Err code={err} m={m} />
    <div class="row">{d.step > 0 && <button class="btn plain big" aria-label={m.common.back} onClick={() => go(d.step - 1)}><Icon name="back" /></button>}
      {d.step === 0 && d.areas.length > 0 && sel.count.kind === 'limited' ? <button class="btn big grow" onClick={askArea}>{t.request}</button>
        : <button class="btn big grow" disabled={d.step < 3 && reach <= d.step} onClick={next}>{d.step === 4 ? t.send : m.common.next}{d.step < 4 && <Icon name="next" />}</button>}</div></div>;

  return <>
    <ol class="steps">{t.steps.map((name, i) => <li key={name} class={i === d.step ? 'now' : i < d.step ? 'past' : ''}><button aria-current={i === d.step ? 'step' : undefined} disabled={i > reach} onClick={() => go(i)}>{name}</button></li>)}</ol>
    <div class="panel-body" ref={body}>
      {d.step === 0 && areasStep}
      {d.step === 1 && <div class="stack"><h1 class="panel-title" tabIndex={-1}>{t.productTitle}</h1>
        <div class="products">{s.products.map((x) => <button key={x.id} class="product" disabled={!x.enabled} aria-pressed={d.productId === x.id} onClick={() => up({ productId: x.id })}><Picture p={x} /><span class="stack-s grow"><b>{x.name[lang]}</b><span class="small">{x.note[lang]}</span><span class="small price">{x.enabled ? fill(t.perUnit, { price: baht(x.price, lang), unit: m.units[x.unit] }) : t.off}</span>{x.recommended && <span class="tag wait">{t.best}</span>}{x.enabled && x.id === 'sample' && <span class="tag off">{t.approval}</span>}</span></button>)}</div></div>}
      {d.step === 2 && product && <div class="stack-l"><h1 class="panel-title" tabIndex={-1}>{t.sizeTitle}</h1>
        {max > 0 ? <div><label class="label" for="w">{t.walkersLabel}: <span class="num">{walkers}</span></label><input id="w" type="range" min={Math.min(1, max)} max={max} value={walkers} onInput={(e) => up({ walkers: +e.currentTarget.value })} /><p class="small muted">{fill(t.upTo, { n: max })}</p></div> : thin}
        <div><label class="label" for="dd">{t.daysLabel}: <span class="num">{d.days}</span></label><input id="dd" type="range" min="1" max={MAX_DAYS} value={d.days} onInput={(e) => up({ days: +e.currentTarget.value })} /></div>
        <div class="field"><label for="so">{t.startLabel}</label><input id="so" type="date" min={earliestStart()} value={startOn} onChange={(e) => up({ startOn: e.currentTarget.value })} /><p class="small muted">{t.datesAre}: {dates.map((x) => day(x, lang)).join(', ')} · {hhmm(d.from)}–{hhmm(d.to)}</p></div>
        {max > 0 && <QuoteBox q={q!} p={product} {...{ lang, m }} />}</div>}
      {d.step === 3 && product && <div class="stack"><h1 class="panel-title" tabIndex={-1}>{t.artTitle}</h1>
        <Card {...{ d, lang, m }} label={t.preview} />
        <div class="field"><label for="hl">{t.headline}</label><input id="hl" maxLength={80} placeholder={t.headlineEg} value={d.headline} onInput={(e) => { setErr(null); up({ headline: e.currentTarget.value }); }} /></div>
        <div class="field"><label for="of">{t.offer} ({m.common.optional})</label><input id="of" maxLength={140} placeholder={t.offerEg} value={d.offer} onInput={(e) => up({ offer: e.currentTarget.value })} /></div>
        <div class="row"><PickImage label={d.artworkId ? t.replace : t.upload} icon="plus" onDone={(artworkId) => up({ artworkId })} onError={setErr} /></div>
        <label class="check boxed"><input type="checkbox" checked={d.needsDesign} onChange={(e) => { setErr(null); up({ needsDesign: e.currentTarget.checked }); }} /><span>{t.design}</span></label>
        <div class="field"><label for="ur">{t.url} ({m.common.optional})</label><input id="ur" inputMode="url" value={d.url} aria-describedby="urh" onInput={(e) => { setErr(null); up({ url: e.currentTarget.value }); }} /><p id="urh" class="small muted">{t.urlHint}</p></div></div>}
      {d.step === 4 && product && q && <div class="stack"><h1 class="panel-title" tabIndex={-1}>{t.sendTitle}</h1>
        <dl class="sum-list"><div><dt>{t.summaryAreas}</dt><dd>{d.areas.map((id) => areaById(id)!.name[lang]).join(', ')}</dd></div><div><dt>{t.summaryWhen}</dt><dd>{dates.map((x) => day(x, lang)).join(', ')}, {hhmm(d.from)}–{hhmm(d.to)}</dd></div><div><dt>{product.name[lang]}</dt><dd>{num(walkers, lang)} × {fill(t.dayUnit, { n: dates.length })}, {num(q.units, lang)} {unitWord(m, product)} ({m.common.estimate})</dd></div></dl>
        <div class="field"><label for="bn">{t.business}</label><input id="bn" autocomplete="organization" value={d.businessName} onInput={(e) => up({ businessName: e.currentTarget.value })} /></div>
        <div class="field"><label for="ct">{t.contact}</label><input id="ct" autocomplete="email" value={d.contact} aria-invalid={!!d.contact && !isContact(d.contact)} onInput={(e) => up({ contact: e.currentTarget.value })} /></div>
        <div class="field"><label for="cg">{t.category}</label><select id="cg" value={d.category} onChange={(e) => { const category = e.currentTarget.value; up({ category }); setErr(s.settings.blockedCategories.includes(category) ? 'blocked' : null); }}><option value="">{t.choose}</option>{CATEGORIES.map((c) => <option value={c}>{m.categories[c]}</option>)}</select></div>
        <QuoteBox q={q} p={product} {...{ lang, m }} /><p class="note good">{t.payLater}</p></div>}
    </div>{foot}</>;
}

/** Simple pictures of each product, built from the same shapes as the icons. */
const Picture = ({ p }: { p: Product }) => <span class={`picture pic-${p.id}`}><Icon name={p.icon} size={44} /></span>;

/** What the printed piece could look like. The QR here goes to the home page: each walker gets their own once matched. */
export function Card({ d, lang, m, label }: { d: { headline: string; offer: string; artworkId?: string; product?: Product }; lang: Lang; m: Pick<Messages, 'map'>; label: string }) {
  void lang;
  return <figure class="ad-card" aria-label={label}>{d.artworkId && <Img id={d.artworkId} alt={m.map.previewAlt} cls="art" />}<figcaption><div class="grow"><b>{d.headline || m.map.headlineEg}</b><span>{d.offer || m.map.offerEg}</span></div><div class="ad-qr"><Qr text={`https://${brand.domain}`} label={m.map.previewScan} /><small>{m.map.previewScan}</small></div></figcaption></figure>;
}
