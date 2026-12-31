import type { ComponentChildren } from 'preact';
import type { State } from '../../domain/types';
import { change } from '../../data/store';
import type { Base } from '../ui';

export type AdminProps = Base<'admin' | 'days' | 'daysLong' | 'states' | 'units' | 'categories' | 'map' | 'biz'> & { state: State; run: (f: (s: State) => void) => boolean; open: (campaignId: string) => void };
export const Queue = ({ title, n, children }: { title: string; n: number; children: ComponentChildren }) => <section class="queue"><h2>{title} <span class={`tag ${n ? 'wait' : 'good'} num`}>{n}</span></h2>{n > 0 && <ul class="stack">{children}</ul>}</section>;
export const Fact = ({ k, children }: { k: string; children: ComponentChildren }) => <div><dt>{k}</dt><dd class="num">{children}</dd></div>;
export { change };
