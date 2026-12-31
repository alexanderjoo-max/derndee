import { useState } from 'preact/hooks';
import type { Walker } from '../../domain/types';
import { areaById } from '../../data/store';
import { reviewWalker, viewPersonalData } from '../../data/actions';
import { hhmm } from '../../domain/time';
import { fill } from '../../lib/format';
import Icon from '../Icon';
import { Img } from '../ui';
import { Fact, type AdminProps } from './shared';

export function WalkerCard({ w, lang, m, run, review }: AdminProps & { w: Walker; review?: boolean }) {
  const t = m.admin, [see, setSee] = useState(false);
  const areas = [...new Set(w.availability.map((a) => a.areaId))];
  const hours = (id: string) => { const a = w.availability.filter((x) => x.areaId === id); return `${a.map((x) => m.days[x.weekday]).join(' ')} ${hhmm(a[0].start)}–${hhmm(a[0].end)}`; };
  return <li class="card stack-s">
    <div class="row between"><h3>{w.name} {w.demo && <span class="tag off">{m.common.demoTag}</span>} {w.paused && <span class="tag wait">{t.paused}</span>}</h3><span class="row">{w.products.map((p) => <Icon key={p} name={p === 'wearable' ? 'cap' : p} />)}</span></div>
    <p class="small">{areas.map((id) => <span key={id} style={{ display: 'block' }}><b>{areaById(id)?.name[lang] ?? id}</b> {hours(id)}</span>)}</p>
    {see ? <dl class="facts"><Fact k={t.phone}>{w.phoneLast4 ?? '–'}</Fact><Fact k={t.promptpay}>{w.promptpayLast4 ?? '–'}</Fact><Fact k={t.mobility}>{w.mobility || '–'}</Fact><Fact k={t.referrer}>{[w.consent.agentName, w.association].filter(Boolean).join(', ') || '–'}</Fact><Img id={w.photoId} alt="" cls="face" /></dl>
      : <button class="link start" title={t.personalNote} onClick={() => { if (run((s) => viewPersonalData(s, w.id))) setSee(true); }}>{t.personal}</button>}
    {review && <div class="row"><button class="btn leaf" onClick={() => run((s) => reviewWalker(s, w.id, true))}>{t.approve}</button><button class="btn plain" onClick={() => run((s) => reviewWalker(s, w.id, false))}>{t.reject}</button></div>}
  </li>;
}

export function WalkersTab(p: AdminProps) {
  const [q, setQ] = useState(''), t = p.m.admin, s = q.trim().toLowerCase();
  const all = p.state.walkers.filter((w) => !s || w.name.toLowerCase().includes(s) || w.availability.some((a) => { const x = areaById(a.areaId); return x && (x.name.th.includes(s) || x.name.en.toLowerCase().includes(s)); }));
  const real = all.filter((w) => !w.demo), demo = all.filter((w) => w.demo), few = demo.slice(0, 12);
  return <div class="stack"><div class="field"><label for="wq">{t.search}</label><input id="wq" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></div>
    <ul class="grid2">{[...real, ...few].map((w) => <WalkerCard key={w.id} {...p} w={w} review={w.status === 'pending'} />)}</ul>
    {demo.length > few.length && <p class="muted">{fill(t.sampleHidden, { n: demo.length, m: few.length })}</p>}</div>;
}
