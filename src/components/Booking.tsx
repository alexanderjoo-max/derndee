import type { ComponentChildren } from 'preact';
import type { Filters, PublicCount } from '../domain/supply';
import type { Draft } from '../lib/draft';
import { fill } from '../lib/format';
import type { Base } from './ui';
import type { MapMessages } from './MapApp';

export interface BookingProps extends Base<MapMessages> { d: Draft; up: (p: Partial<Draft>) => void; setD: (d: Draft) => void; counts: Record<string, PublicCount>; f: Filters; areasStep: ComponentChildren; askArea: () => void; grow: () => void }
export default function Booking({ m, d, areasStep, askArea }: BookingProps) {
  return <><div class="panel-body">{areasStep}</div><div class="panel-foot"><p>{d.areas.length ? fill(m.map.chosen, { n: d.areas.length }) : m.map.chosenNone}</p><button class="btn big wide" disabled={!d.areas.length} onClick={askArea}>{m.map.request}</button></div></>;
}
