import { useState } from 'preact/hooks';
import { change, resetDemo, useStore } from '../data/store';
import type { State } from '../domain/types';
import { Err, Gate, Sure } from './ui';
import { Queue, type AdminProps } from './admin/shared';
import { WalkerCard, WalkersTab } from './admin/Walkers';
import { DemandTab } from './admin/Demand';

const TABS = ['todo', 'walkers', 'demand'] as const;
export default function Admin({ lang, m }: Pick<AdminProps, 'lang' | 'm'>) {
  const { state, failed, retry } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('todo'), [err, setErr] = useState<string | null>(null), t = m.admin;
  if (!state) return <Gate failed={failed} retry={retry} m={m} />;
  const run = (f: (s: State) => void) => { const e = change(f); setErr(e); return !e; };
  const p: AdminProps = { lang, m, state, run, open: () => {} };
  const waiting = state.walkers.filter((w) => w.status === 'pending').sort((a, b) => +!!a.demo - +!!b.demo);
  return <div class="wrap admin"><div class="page-head"><h1>{t.title}</h1></div><p class="note">{t.demo}</p>
    <div class="chips tabs" role="group" aria-label={t.title}>{TABS.map((k) => <button class="chip" key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t.tabs[k]}</button>)}</div>
    <Err code={err} m={m} />
    {tab === 'todo' && <Queue title={t.qWalkers} n={waiting.length}>{waiting.map((w) => <WalkerCard key={w.id} {...p} w={w} review />)}</Queue>}
    {tab === 'walkers' && <WalkersTab {...p} />}
    {tab === 'demand' && <DemandTab {...p} />}
    <div class="reset"><Sure ask={t.resetSure} yes={t.resetYes} no={m.common.cancel} run={() => void resetDemo()}>{t.reset}</Sure></div></div>;
}
