import { useState } from 'preact/hooks';
import type { Product } from '../../domain/types';
import { saveProduct, saveSettings } from '../../data/actions';
import { CATEGORIES } from '../../data/products';
import { bahtInput, parseBaht, quote } from '../../domain/pricing';
import { baht } from '../../lib/format';
import Icon from '../Icon';
import { Err } from '../ui';
import type { AdminProps } from './shared';

function ProductForm({ p, lang, m, run }: AdminProps & { p: Product }) {
  const t = m.admin, [v, setV] = useState({ th: p.name.th, en: p.name.en, price: bahtInput(p.price), pay: String(p.walkerShare), make: bahtInput(p.makePrice), cost: bahtInput(p.makeCost), per: String(p.unitsPerShift), min: String(p.minUnits), on: p.enabled }), [bad, setBad] = useState<string | null>(null), [ok, setOk] = useState(false);
  const set = (k: keyof typeof v) => (e: any) => { setOk(false); setV({ ...v, [k]: e.currentTarget.value }); };
  const amounts = [v.price, v.make, v.cost].map(parseBaht), whole = [v.per, v.min, v.pay].map((x) => (/^\d+$/.test(x) ? +x : null));
  const next = [...amounts, ...whole].some((x) => x === null) || whole[2]! > 100 ? null : { ...p, name: { th: v.th, en: v.en }, price: amounts[0]!, walkerShare: whole[2]!, makePrice: amounts[1]!, makeCost: amounts[2]!, unitsPerShift: whole[0]!, minUnits: whole[1]!, enabled: v.on };
  const f = (k: 'th' | 'en' | 'price' | 'pay' | 'make' | 'cost' | 'per' | 'min', label: string) => <div class="field"><label for={`${p.id}-${k}`}>{label}</label><input id={`${p.id}-${k}`} inputMode={k === 'th' || k === 'en' ? 'text' : 'decimal'} value={v[k]} onInput={set(k)} /></div>;
  return <details class="card"><summary class="row between"><span class="row"><Icon name={p.icon} /><b>{p.name[lang]}</b></span><span class="num">{baht(p.price, lang)}{!p.enabled && <> <span class="tag off">{m.map.off}</span></>}</span></summary>
    <div class="form-grid">{f('th', t.nameTh)}{f('en', t.nameEn)}{f('price', t.price)}{f('pay', t.payEach)}{f('make', t.makePrice)}{f('cost', t.makeCostEdit)}{f('per', t.perShift)}{f('min', t.minOrder)}</div>
    <label class="check"><input type="checkbox" checked={v.on} onChange={(e) => { setOk(false); setV({ ...v, on: e.currentTarget.checked }); }} /><span>{t.on}</span></label>{next && <p>{t.margin}: <b>{baht(quote(next, 1, 1).margin, lang)}</b> {m.units.day}</p>}<Err code={bad} m={m} />
    <div class="row"><button class="btn" onClick={() => { setBad(next ? null : 'amount'); if (next) setOk(run((s) => saveProduct(s, next))); }}>{m.common.save}</button>{ok && <span role="status">{m.common.saved}</span>}</div></details>;
}

export function SettingsTab(p: AdminProps) {
  const { state, m, run } = p, t = m.admin, s = state.settings, [pp, setPp] = useState(s.promptpayId), [bank, setBank] = useState(s.bankDetails), [keep, setKeep] = useState(String(s.retentionDays)), [ok, setOk] = useState(false);
  return <div class="stack-l"><section class="stack"><h2>{t.products}</h2><p class="muted">{t.priceNote}</p>{state.products.map((x) => <ProductForm key={x.id} {...p} p={x} />)}</section>
    <section class="stack"><h2>{t.blocked}</h2><div class="chips">{CATEGORIES.map((c) => <button class="chip" key={c} aria-pressed={s.blockedCategories.includes(c)} onClick={() => run((x) => saveSettings(x, { blockedCategories: s.blockedCategories.includes(c) ? s.blockedCategories.filter((y) => y !== c) : [...s.blockedCategories, c] }))}>{m.categories[c]}</button>)}</div></section>
    <section class="stack"><h2>{t.payTo}</h2><div class="field"><label for="ppi">{t.ppId}</label><input id="ppi" inputMode="numeric" value={pp} onInput={(e) => { setOk(false); setPp(e.currentTarget.value); }} /></div><div class="field"><label for="bk">{t.bankInfo}</label><textarea id="bk" rows={3} value={bank} onInput={(e) => { setOk(false); setBank(e.currentTarget.value); }} /></div><div class="field short"><label for="rt">{t.retention}</label><input id="rt" inputMode="numeric" value={keep} onInput={(e) => { setOk(false); setKeep(e.currentTarget.value); }} /></div>
      <div class="row"><button class="btn" onClick={() => setOk(run((x) => saveSettings(x, { promptpayId: pp.trim(), bankDetails: bank, retentionDays: Math.max(1, parseInt(keep) || 90) })))}>{m.common.save}</button>{ok && <span role="status">{m.common.saved}</span>}</div></section></div>;
}
export function LogTab({ state, lang, m }: AdminProps) {
  return <div class="scroll" role="region" tabIndex={0} aria-label={m.admin.tabs.log}><table><tbody>{[...state.audit].reverse().slice(0, 300).map((a) => <tr key={a.id}><td class="num">{new Date(a.at).toLocaleString(lang === 'th' ? 'th-TH-u-ca-gregory' : 'en-GB', { timeZone: 'Asia/Bangkok' })}</td><td>{a.actor}</td><td><code>{a.action}</code></td><td class="small">{a.target}</td><td class="small">{a.detail}</td></tr>)}</tbody></table></div>;
}
