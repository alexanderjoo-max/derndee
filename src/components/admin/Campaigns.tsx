import { useState } from 'preact/hooks';
import type { Campaign } from '../../domain/types';
import { areaById } from '../../data/store';
import { reviewCampaign, reviewPayment } from '../../data/actions';
import { parseBaht } from '../../domain/pricing';
import { hhmm } from '../../domain/time';
import { baht, day } from '../../lib/format';
import { stateTone } from '../Campaigns';
import { Err, Img } from '../ui';
import { Fact, type AdminProps } from './shared';

export const Money = ({ c, lang, m }: { c: Campaign } & Pick<AdminProps, 'lang' | 'm'>) => <dl class="facts"><Fact k={m.admin.charge}>{baht(c.quote.total, lang)}</Fact><Fact k={m.admin.walkerPay}>{baht(c.quote.walkerPayTotal, lang)}</Fact><Fact k={m.admin.makeCost}>{baht(c.quote.makeCostTotal, lang)}</Fact><Fact k={m.admin.margin}><span class="leaf">{baht(c.quote.margin, lang)}</span></Fact></dl>;

export function ReviewCampaign({ c, ...p }: AdminProps & { c: Campaign }) {
  const { lang, m, run } = p, t = m.admin, [no, setNo] = useState(false), [reason, setReason] = useState(''), [bonus, setBonus] = useState('0'), [bad, setBad] = useState<string | null>(null);
  return <li class="card stack"><div class="row between"><h3>{c.headline}</h3><span class="tag">{(m.categories as Record<string, string>)[c.category]}</span></div>
    <p>{c.offer}{c.url && <><br /><span class="small muted">{c.url}</span></>}</p><Img id={c.artworkId} alt={t.artwork} cls="proof" />{c.needsDesign && <p><span class="tag wait">{t.needsDesign}</span></p>}
    <p class="small">{c.businessName} · {t.customer}: {c.contact}<br />{c.areaIds.map((a) => areaById(a)?.name[lang]).join(', ')}<br />{c.dates.map((d) => day(d, lang)).join(', ')} {hhmm(c.from)}–{hhmm(c.to)}<br />{c.product.name[lang]}: {c.walkers} × {c.dates.length}</p><Money {...{ c, lang, m }} />
    {no ? <div class="stack-s"><div class="field"><label for={`r-${c.id}`}>{t.reason}</label><textarea id={`r-${c.id}`} rows={2} value={reason} onInput={(e) => setReason(e.currentTarget.value)} /></div><div class="row"><button class="btn ink" onClick={() => run((s) => reviewCampaign(s, c.id, false, { reason }))}>{t.reject}</button><button class="btn plain" onClick={() => setNo(false)}>{m.common.cancel}</button></div></div>
      : <><div class="field short"><label for={`b-${c.id}`}>{t.bonus}</label><input id={`b-${c.id}`} inputMode="decimal" value={bonus} onInput={(e) => setBonus(e.currentTarget.value)} /></div><Err code={bad} m={m} /><div class="row"><button class="btn leaf" onClick={() => { const b = parseBaht(bonus); setBad(b === null ? 'amount' : null); if (b !== null) run((s) => reviewCampaign(s, c.id, true, { bonus: b })); }}>{t.approve}</button><button class="btn plain" onClick={() => setNo(true)}>{t.reject}</button></div></>}</li>;
}

export function ReviewPayment({ c, state, lang, m, run }: AdminProps & { c: Campaign }) {
  const t = m.admin, p = state.payments.find((x) => x.campaignId === c.id && x.status === 'slip_sent')!;
  return <li class="card stack"><div class="row between"><h3>{c.businessName}</h3><b class="total num">{baht(p.amount, lang)}</b></div>{p.slipId ? <Img id={p.slipId} alt={t.viewSlip} cls="proof" /> : <p class="muted">{t.sampleSlip}</p>}<div class="row"><button class="btn leaf" onClick={() => run((s) => reviewPayment(s, c.id, true))}>{t.confirm}</button><button class="btn plain" onClick={() => run((s) => reviewPayment(s, c.id, false))}>{t.refuse}</button></div></li>;
}

export function CampaignList({ state, lang, m, open }: AdminProps) {
  return <ul class="grid2">{[...state.campaigns].reverse().map((c) => <li key={c.id}><button class="card camp" onClick={() => open(c.id)}><span class="row between"><span class={`tag ${stateTone(c.state)}`}>{m.states[c.state]}</span>{c.demo && <span class="tag off">{m.common.demoTag}</span>}</span><b>{c.headline}</b><span class="muted small">{c.businessName}</span><span class="small num">{baht(c.quote.total, lang)} · {m.admin.margin} {baht(c.quote.margin, lang)}</span></button></li>)}</ul>;
}
