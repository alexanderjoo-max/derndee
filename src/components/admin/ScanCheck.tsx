import type { Campaign, State } from '../../domain/types';
import { fraudFlags, scanTotals } from '../../domain/scans';
import { areaById } from '../../data/store';
import { baht, fill, num } from '../../lib/format';
import { MODE } from '../../config/brand';
import { Fact, type AdminProps } from './shared';

/** Totals and warning signs for a person to look at. Nothing here changes pay. */
export function ScanCheck({ c, state, lang, m, run }: AdminProps & { c: Campaign }) {
  const t = m.admin, b = m.biz, jobs = state.assignments.filter((a) => a.campaignId === c.id), scans = state.scans.filter((x) => x.campaignId === c.id), n = scanTotals(scans);
  const flags = fraudFlags(scans, Object.fromEntries(jobs.map((a) => [a.code, areaById(a.areaId)!.center]))), bonus = state.payouts.filter((p) => p.campaignId === c.id).reduce((x, p) => x + p.bonus, 0);
  const used = state.coupons.filter((k) => k.campaignId === c.id && k.redeemedAt).length, live = jobs.filter((a) => a.status === 'accepted');
  // Tested here, not through MODE, so the live bundler drops the import and the sample data with it.
  const pretend = async () => { if (import.meta.env.PUBLIC_MODE === 'live') return; const { simulateScans } = await import('../../data/demo'); run((s: State) => { for (const a of live) simulateScans(s, a.code, 12, new Date(Date.now() - 3 * 3600_000)); }); };
  const words = { spike: t.flagSpike, repeat: t.flagRepeat, far: t.flagFar };
  return <section class="card stack"><h2>{b.scans}</h2><dl class="facts"><Fact k={b.scans}>{num(n.total, lang)}</Fact><Fact k={b.unique}>{num(n.unique, lang)}</Fact><Fact k={b.redeemed}>{num(used, lang)}</Fact><Fact k={t.bots}>{num(n.bots, lang)}</Fact>{c.bonusPerRedemption > 0 && <Fact k={t.afterBonus}><span class="leaf">{baht(c.quote.margin - bonus, lang)}</span></Fact>}</dl>
    <h3>{t.flags}</h3>{flags.length ? <ul class="stack-s">{flags.map((f) => <li key={f.kind + f.code}><span class="tag wait">{state.walkers.find((w) => w.id === f.walkerId)?.name ?? '–'}</span> {fill(words[f.kind], { n: f.n })}</li>)}</ul> : <p class="muted">{t.noFlags}</p>}<p class="small muted">{t.flagNote}</p>
    {MODE === 'demo' && live.length > 0 && <button class="btn plain start" onClick={() => void pretend()}>{t.simulate}</button>}</section>;
}
