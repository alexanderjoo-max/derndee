import type { Payout } from '../../domain/types';
import { markPaid } from '../../data/actions';
import { toCsv } from '../../domain/csv';
import { bangkokDate } from '../../domain/time';
import { baht, stamp } from '../../lib/format';
import { download, Sure } from '../ui';
import type { AdminProps } from './shared';

export function PayoutsTab({ state, lang, m, run }: AdminProps) {
  const t = m.admin, by = (s: Payout['status']) => state.payouts.filter((p) => p.status === s), ready = by('approved');
  const person = (p: Payout) => state.walkers.find((w) => w.id === p.walkerId), thb = (n: number) => (n / 100).toFixed(2), sum = (l: Payout[]) => baht(l.reduce((n, p) => n + p.base + p.bonus, 0), lang);
  // The full PromptPay number is never kept here, so the file carries the last four digits to match against the team's own list.
  const csv = () => download(`derndee-payouts-${bangkokDate()}.csv`, toCsv([t.csvHead, ...ready.map((p) => [p.id, person(p)?.name ?? '–', person(p)?.promptpayLast4 ?? '', bangkokDate(new Date(p.at)), thb(p.base), thb(p.bonus), thb(p.base + p.bonus)])]), 'text/csv;charset=utf-8');
  const Table = ({ list, act }: { list: Payout[]; act?: boolean }) => <div class="scroll" role="region" tabIndex={0} aria-label={t.tabs.payouts}><table><thead><tr>{t.csvHead.slice(1).map((h) => <th key={h}>{h}</th>)}{act && <th><span class="sr">{t.markPaid}</span></th>}</tr></thead><tbody>{list.slice(0, 50).map((p) => <tr key={p.id}><td>{person(p)?.name ?? '–'}</td><td class="num">{person(p)?.promptpayLast4 ?? '–'}</td><td>{stamp(p.paidAt ?? p.at, lang)}</td><td class="num">{thb(p.base)}</td><td class="num">{thb(p.bonus)}</td><td class="num"><b>{thb(p.base + p.bonus)}</b></td>{act && <td><button class="btn plain slim" onClick={() => run((s) => void markPaid(s, [p.id]))}>{t.markPaid}</button></td>}</tr>)}</tbody></table></div>;
  return <div class="stack-l"><section class="stack"><div class="row between"><h2>{t.ready} <span class="tag num">{ready.length}</span></h2><b class="total num">{sum(ready)}</b></div>
    {ready.length ? <><p>{t.payNote}</p><div class="row"><button class="btn" onClick={csv}>{t.csv}</button><Sure cls="btn plain" ask={`${t.markPaid}: ${ready.length}, ${sum(ready)}?`} yes={m.common.yes} no={m.common.no} run={() => run((s) => void markPaid(s, ready.map((p) => p.id)))}>{t.markPaid}: {m.common.all}</Sure></div><Table list={ready} act /></> : <p class="muted">{t.nothing}</p>}</section>
    {(['pending', 'paid'] as const).map((k) => by(k).length > 0 && <section class="stack" key={k}><h2>{k === 'paid' ? t.alreadyPaid : t.waitingProof} <span class="tag num">{by(k).length}</span></h2><Table list={[...by(k)].reverse()} /></section>)}</div>;
}
