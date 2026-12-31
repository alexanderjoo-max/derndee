import { useState } from 'preact/hooks';
import { change, resetDemo, useStore } from '../data/store';
import type { State } from '../domain/types';
import { baht } from '../lib/format';
import { Err, Gate, Sure } from './ui';
import { Queue, type AdminProps } from './admin/shared';
import { WalkerCard, WalkersTab } from './admin/Walkers';
import { DemandTab } from './admin/Demand';
import { CampaignList, ReviewCampaign, ReviewPayment } from './admin/Campaigns';
import { CampaignPage } from './admin/CampaignPage';
import { ProofCard } from './admin/Proof';
import { coverage } from '../data/actions';
import { PayoutsTab } from './admin/Payouts';
import { LogTab, SettingsTab } from './admin/Settings';

const TABS = ['todo', 'campaigns', 'walkers', 'payouts', 'demand', 'settings', 'log'] as const;
export default function Admin({ lang, m }: Pick<AdminProps, 'lang' | 'm'>) {
  const { state, failed, retry } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('todo'), [err, setErr] = useState<string | null>(null), [cid, setCid] = useState<string | null>(null), t = m.admin;
  if (!state) return <Gate failed={failed} retry={retry} m={m} />;
  const run = (f: (s: State) => void) => { const e = change(f); setErr(e); return !e; };
  const p: AdminProps = { lang, m, state, run, open: (id) => { setTab('campaigns'); setCid(id); setErr(null); scrollTo(0, 0); } };
  const current = state.campaigns.find((c) => c.id === cid);
  const waiting = state.walkers.filter((w) => w.status === 'pending').sort((a, b) => +!!a.demo - +!!b.demo);
  const review = state.campaigns.filter((c) => c.state === 'submitted'), slips = state.campaigns.filter((c) => c.state === 'awaiting_payment' && state.payments.some((x) => x.campaignId === c.id && x.status === 'slip_sent'));
  const thin = state.campaigns.filter((c) => ['matching', 'scheduled', 'live'].includes(c.state) && coverage(state, c).some((d) => d.held < d.need)), due = state.payouts.filter((x) => x.status === 'approved'), proof = state.shifts.filter((x) => x.status === 'finished' && x.proof !== 'accepted');
  return <div class="wrap admin"><div class="page-head"><h1>{t.title}</h1></div><p class="note">{t.demo}</p>
    <div class="chips tabs" role="group" aria-label={t.title}>{TABS.map((k) => <button class="chip" key={k} aria-pressed={tab === k} onClick={() => { setTab(k); setCid(null); setErr(null); }}>{t.tabs[k]}</button>)}</div>
    <Err code={err} m={m} />
    {tab === 'todo' && <><Queue title={t.qCampaigns} n={review.length}>{review.map((c) => <ReviewCampaign key={c.id} {...p} c={c} />)}</Queue>
      <Queue title={t.qPayments} n={slips.length}>{slips.map((c) => <ReviewPayment key={c.id} {...p} c={c} />)}</Queue>
      <Queue title={t.qMatching} n={thin.length}>{thin.map((c) => <li class="card stack-s" key={c.id}><b>{c.headline}</b><span class="small muted">{c.businessName}</span><button class="btn start" onClick={() => p.open(c.id)}>{t.matching}</button></li>)}</Queue>
      <Queue title={t.qProof} n={proof.length}>{proof.map((x) => <ProofCard key={x.id} {...p} x={x} />)}</Queue>
      {due.length > 0 && <Queue title={t.qPayouts} n={due.length}><li class="card stack-s"><b class="total num">{baht(due.reduce((n, x) => n + x.base + x.bonus, 0), lang)}</b><button class="btn start" onClick={() => { setTab('payouts'); scrollTo(0, 0); }}>{t.tabs.payouts}</button></li></Queue>}
      <Queue title={t.qWalkers} n={waiting.length}>{waiting.map((w) => <WalkerCard key={w.id} {...p} w={w} review />)}</Queue></>}
    {tab === 'campaigns' && (current ? <CampaignPage key={current.id} {...p} c={current} back={() => setCid(null)} /> : <CampaignList {...p} />)}
    {tab === 'settings' && <SettingsTab {...p} />}
    {tab === 'log' && <LogTab {...p} />}
    {tab === 'walkers' && <WalkersTab {...p} />}
    {tab === 'payouts' && <PayoutsTab {...p} />}
    {tab === 'demand' && <DemandTab {...p} />}
    <div class="reset"><Sure ask={t.resetSure} yes={t.resetYes} no={m.common.cancel} run={() => void resetDemo()}>{t.reset}</Sure></div></div>;
}
