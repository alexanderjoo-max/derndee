import type { Shift } from '../../domain/types';
import { areaById } from '../../data/store';
import { reviewProof } from '../../data/actions';
import { day, fill, num, stamp } from '../../lib/format';
import Icon from '../Icon';
import { Img } from '../ui';
import type { AdminProps } from './shared';

export function ProofCard({ x, state, lang, m, run }: AdminProps & { x: Shift }) {
  const t = m.admin, c = state.campaigns.find((y) => y.id === x.campaignId)!, w = state.walkers.find((y) => y.id === x.walkerId);
  return <li class="card stack-s"><div class="row between"><b>{w?.name ?? '–'}</b>{x.proof === 'query' && <span class="tag wait">{t.queried}</span>}</div><span class="small">{c.headline} · {areaById(x.areaId)?.name[lang]} · {day(x.date, lang)}</span>
    {([[m.biz.start, x.checkIn], [m.biz.finish, x.checkOut]] as const).map(([k, v]) => <div class="row small" key={k}><b>{k}</b> {v && stamp(v.at, lang)} <span class={`tag ${v?.point ? 'good' : 'off'}`}><Icon name="pin" />{v?.point ? t.hasPoint : t.noPoint}</span><Img id={v?.photoId} alt="" cls="thumb" /></div>)}
    <span>{fill(t.left, { n: num(x.leftover ?? 0, lang) })}</span><div class="row"><button class="btn leaf" onClick={() => run((s) => reviewProof(s, x.id, true))}>{t.proofOk}</button>{x.proof !== 'query' && <button class="btn plain" onClick={() => run((s) => reviewProof(s, x.id, false))}>{t.proofAsk}</button>}</div></li>;
}
