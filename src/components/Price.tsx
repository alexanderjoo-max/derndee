import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Lang, Product, Quote } from '../domain/types';
import type { Messages } from '../lib/i18n';
import { quote } from '../domain/pricing';
import { PRODUCTS } from '../data/products';
import { baht, fill, num } from '../lib/format';
import Icon from './Icon';

export const unitWord = (m: Pick<Messages, 'units'>, p: Product) => m.units[p.unit === 'piece' ? 'pieces' : p.unit === 'day' ? 'days' : 'responses'];

/** The same quote box everywhere, so the numbers never disagree. */
export function QuoteBox({ q, p, lang, m, children }: { q: Quote; p: Product; lang: Lang; m: Pick<Messages, 'map' | 'units'>; children?: ComponentChildren }) {
  const t = m.map;
  return <div class="quote" aria-live="polite"><h2>{t.quote}</h2><dl>
    <div><dt>{t.shifts}</dt><dd>{num(q.shifts, lang)}</dd></div>
    <div><dt>{t.handed}</dt><dd>{num(q.units, lang)} {unitWord(m, p)}</dd></div>
    <div><dt>{t.handing} ({baht(q.pricePerUnit, lang)})</dt><dd>{baht(q.distribution, lang)}</dd></div>
    {q.making > 0 && <div><dt>{t.printing}</dt><dd>{baht(q.making, lang)}</dd></div>}
    <div class="sum"><dt>{t.total}</dt><dd data-total={q.total}>{baht(q.total, lang)}</dd></div></dl>
    <p class="pays"><Icon name="walk" />{fill(t.walkerGets, { pay: baht(q.payPerShift, lang) })}</p>
    {q.belowMinimum && <p class="error">{fill(t.min, { n: num(p.minUnits, lang), unit: unitWord(m, p) })}</p>}{children}</div>;
}

export default function Calculator({ lang, m }: { lang: Lang; m: Pick<Messages, 'map' | 'units' | 'pricing'> }) {
  const on = PRODUCTS.filter((p) => p.enabled), [id, setId] = useState('coupon'), [w, setW] = useState(5), [d, setD] = useState(3), p = on.find((x) => x.id === id)!, t = m.pricing;
  return <div class="calc"><div class="stack"><h2>{t.calcTitle}</h2>
    <div class="chips" role="group" aria-label={t.product}>{on.map((x) => <button class="chip" key={x.id} aria-pressed={x.id === id} onClick={() => setId(x.id)}><Icon name={x.icon} />{x.name[lang]}</button>)}</div>
    <label class="label">{t.walkers}: <span class="num">{w}</span><input type="range" min="1" max="30" value={w} onInput={(e) => setW(+e.currentTarget.value)} /></label>
    <label class="label">{t.days}: <span class="num">{d}</span><input type="range" min="1" max="14" value={d} onInput={(e) => setD(+e.currentTarget.value)} /></label></div>
    <QuoteBox q={quote(p, w, d)} {...{ p, lang, m }} /></div>;
}
