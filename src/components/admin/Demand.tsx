import { demandByArea } from '../../domain/report';
import { areaById } from '../../data/store';
import { hhmm } from '../../domain/time';
import { baht, stamp } from '../../lib/format';
import type { AdminProps } from './shared';

export function DemandTab({ state, lang, m }: AdminProps) {
  const t = m.admin, rows = demandByArea(state.requests, state.walkers), max = Math.max(1, ...rows.flatMap((r) => [r.wanted, r.walkers]));
  if (!rows.length) return <p class="muted">{t.noDemand}</p>;
  const name = (id: string) => areaById(id)?.name[lang] ?? id;
  return <div class="stack-l"><p>{t.demandText}</p>
    <div class="scroll" role="region" tabIndex={0} aria-label={t.tabs.demand}><table><thead><tr><th>{t.area}</th><th>{t.asked}</th><th>{t.have}</th></tr></thead><tbody>{rows.map((r) => <tr key={r.areaId}><td>{name(r.areaId)}</td>{[r.wanted, r.walkers].map((n, i) => <td class="num" key={i}><span class={`bar ${i ? 'have' : ''}`} style={{ width: `${(n / max) * 60}%` }} /> {n}</td>)}</tr>)}</tbody></table></div>
    <section><h2>{t.requests}</h2><ul class="grid2" style={{ marginTop: '1rem' }}>{[...state.requests].reverse().map((r) => <li class="card stack-s" key={r.id}><b>{r.areaIds.map(name).join(', ')} {r.demo && <span class="tag off">{m.common.demoTag}</span>}</b><span class="small">{r.weekdays.length ? r.weekdays.map((d) => m.days[d]).join(' ') : m.common.everyDay} {hhmm(r.from)}–{hhmm(r.to)} · {state.products.find((p) => p.id === r.productId)?.name[lang]}{r.budget ? ` · ${baht(r.budget, lang)}` : ''}</span><span class="small muted">{r.contact} · {stamp(r.at, lang)}</span></li>)}</ul></section></div>;
}
